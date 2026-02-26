const { app, BrowserWindow, ipcMain, dialog, shell, Menu, session } = require('electron');
const path = require('path');
const os = require('os');
const isDev = require('electron-is-dev');
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const fsPromises = require('fs').promises;
const chokidar = require('chokidar');
const Store = require('electron-store');
const AdmZip = require('adm-zip');
const axios = require('axios');
// Initialize electron store for settings
const store = new Store();

// Add download context management
let currentDownloadContext = 'general'; // 'general', 'font', 'custom-skin'

let mainWindow;

// ===== CUSTOM PORTABLE AUTO-UPDATER =====
let updateState = {
  checking: false,
  available: false,
  downloading: false,
  downloaded: false,
  error: null,
  progress: 0,
  version: null,
  downloadUrl: null,
  newExecutablePath: null
};

const UPDATE_SERVER_URL = 'https://riftchanger.com/updates/';
const UPDATE_MANIFEST_URL = `${UPDATE_SERVER_URL}portable-manifest.json`;

// Custom portable updater functions
async function checkForPortableUpdates() {
  if (isDev) {
    console.log('🔧 Development mode - skipping update check');
    return;
  }

  try {
    console.log('🔍 Checking for portable updates...');
    updateState.checking = true;
    updateState.error = null;
    
    if (mainWindow) {
      mainWindow.webContents.send('update-checking');
    }

    // Download version manifest
    const response = await axios.get(UPDATE_MANIFEST_URL, {
      timeout: 10000,
      headers: {
        'User-Agent': 'RiftChanger-Portable/1.0.0',
        'Accept': 'application/json'
      }
    });

    const manifest = response.data;
    const currentVersion = app.getVersion();
    const latestVersion = manifest.version;

    console.log(`Current version: ${currentVersion}, Latest version: ${latestVersion}`);

    updateState.checking = false;

    if (compareVersions(latestVersion, currentVersion) > 0) {
      // Update available
      updateState.available = true;
      updateState.version = latestVersion;
      updateState.downloadUrl = manifest.downloadUrl;

      console.log(`✅ Update available: v${latestVersion}`);
      
      if (mainWindow) {
        mainWindow.webContents.send('update-available', {
          version: latestVersion,
          releaseNotes: manifest.releaseNotes,
          downloadUrl: manifest.downloadUrl,
          fileSize: manifest.fileSize
        });
      }
    } else {
      // No update available
      console.log('ℹ️ No update available. Current version is latest.');
      
      if (mainWindow) {
        mainWindow.webContents.send('update-not-available', {
          version: currentVersion
        });
      }
    }

  } catch (error) {
    console.error('❌ Update check failed:', error.message);
    updateState.checking = false;
    updateState.error = error.message;
    
    if (mainWindow) {
      mainWindow.webContents.send('update-error', {
        message: error.message
      });
    }
  }
}

async function downloadPortableUpdate() {
  if (!updateState.available || !updateState.downloadUrl) {
    throw new Error('No update available to download');
  }

  try {
    console.log('📥 Starting portable update download...');
    updateState.downloading = true;
    updateState.error = null;

    // Create temp directory for download
    const tempDir = path.join(os.tmpdir(), 'riftchanger-update');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const fileName = `RiftChanger-Portable-${updateState.version}.exe`;
    const tempPath = path.join(tempDir, fileName);
    updateState.newExecutablePath = tempPath;

    // Download with progress tracking
    const response = await axios({
      method: 'GET',
      url: updateState.downloadUrl,
      responseType: 'stream',
      timeout: 300000, // 5 minutes
      headers: {
        'User-Agent': 'RiftChanger-Portable/1.0.0'
      }
    });

    const totalBytes = parseInt(response.headers['content-length']) || 0;
    let downloadedBytes = 0;

    const writer = fs.createWriteStream(tempPath);
    
    response.data.on('data', (chunk) => {
      downloadedBytes += chunk.length;
      if (totalBytes > 0) {
        const progress = Math.round((downloadedBytes / totalBytes) * 100);
        updateState.progress = progress;
        
        if (mainWindow) {
          mainWindow.webContents.send('update-download-progress', {
            percent: progress,
            bytesPerSecond: 0, // Could calculate this if needed
            transferred: downloadedBytes,
            total: totalBytes
          });
        }
      }
    });

    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        updateState.downloading = false;
        updateState.downloaded = true;
        
        console.log('✅ Portable update downloaded successfully');
        
        if (mainWindow) {
          mainWindow.webContents.send('update-downloaded', {
            version: updateState.version,
            executablePath: tempPath
          });
        }
        
        resolve(tempPath);
      });

      writer.on('error', (error) => {
        updateState.downloading = false;
        updateState.error = error.message;
        reject(error);
      });

      response.data.on('error', (error) => {
        updateState.downloading = false;
        updateState.error = error.message;
        reject(error);
      });
    });

  } catch (error) {
    console.error('❌ Update download failed:', error.message);
    updateState.downloading = false;
    updateState.error = error.message;
    throw error;
  }
}

function installPortableUpdate() {
  if (!updateState.downloaded || !updateState.newExecutablePath) {
    throw new Error('No update downloaded to install');
  }

  try {
    console.log('🚀 Installing portable update...');
    
    // Get current executable path
    const currentExe = process.execPath;
    const currentDir = path.dirname(currentExe);
    const backupPath = path.join(currentDir, `RiftChanger-Portable-backup-${Date.now()}.exe`);
    const newExePath = path.join(currentDir, 'RiftChanger-Portable.exe');

    // Create backup of current executable
    fs.copyFileSync(currentExe, backupPath);
    console.log('✅ Backup created at:', backupPath);

    // Copy new executable
    fs.copyFileSync(updateState.newExecutablePath, newExePath);
    console.log('✅ New executable copied to:', newExePath);

    // Clean up temp file
    fs.unlinkSync(updateState.newExecutablePath);

    // Restart the application
    console.log('🔄 Restarting application with new version...');
    app.relaunch({ execPath: newExePath });
    app.quit();

  } catch (error) {
    console.error('❌ Update installation failed:', error.message);
    updateState.error = error.message;
    throw error;
  }
}

// Simple version comparison (assumes semantic versioning)
function compareVersions(a, b) {
  const aParts = a.split('.').map(Number);
  const bParts = b.split('.').map(Number);
  
  for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    const aPart = aParts[i] || 0;
    const bPart = bParts[i] || 0;
    
    if (aPart > bPart) return 1;
    if (aPart < bPart) return -1;
  }
  
  return 0;
}

// Wrapper functions for compatibility
function checkForUpdates() {
  return checkForPortableUpdates();
}

function downloadUpdate() {
  return downloadPortableUpdate();
}

function installUpdate() {
  return installPortableUpdate();
}

// Robust .exe detection with multi-layered fallback approach
class ExeDetector {
  static SETTINGS_FILE = 'portable-settings.json';
  
  static detectExeDirectory() {
    // Try cached location first
    const cachedDir = this.loadCachedDirectory();
    if (cachedDir && fs.existsSync(cachedDir)) {
      return cachedDir;
    }
    
    // Detect new location
    const detectedDir = this.detectPortableDirectory();
    this.saveCachedDirectory(detectedDir);
    return detectedDir;
  }
  
    static detectPortableDirectory() {
    const isDevelopment = process.env.NODE_ENV === 'development' || 
                         process.argv.includes('--dev') || 
                         process.execPath.includes('node_modules') || 
                         process.execPath.includes('electron') ||
                         !app.isPackaged;
    
    if (isDevelopment) {
      return path.join(__dirname, '..');
    }
    
    // PRODUCTION: Get directory of the ACTUAL executable
    console.log('🔍 Detecting portable directory...');
    console.log('📁 process.execPath:', process.execPath);
    console.log('📁 process.argv[0]:', process.argv[0]);
    console.log('📁 __dirname:', __dirname);
    
    // Method 1: Find RiftChanger-Portable.exe process using Windows commands
    try {
      const { execSync } = require('child_process');
      
      // Try PowerShell first (more reliable)
      try {
        const psCommand = 'powershell "Get-Process | Where-Object {$_.ProcessName -like \'*RiftChanger-Portable*\' -or $_.ProcessName -like \'*RiftChanger*\'} | Select-Object -ExpandProperty Path"';
        const psResult = execSync(psCommand, { encoding: 'utf8', timeout: 5000 });
        const executablePath = psResult.trim();
        
        if (executablePath && fs.existsSync(executablePath)) {
          const executableDir = path.dirname(executablePath);
          console.log('Found RiftChanger executable via PowerShell at:', executableDir);
          console.log('📁 Executable path:', executablePath);
          return executableDir;
        }
      } catch (psError) {
        console.log('PowerShell method failed:', psError.message);
      }
      
      // Fallback to wmic
      const wmicCommand = 'wmic process where "name like \'%RiftChanger%\'" get executablepath /format:value';
      const wmicResult = execSync(wmicCommand, { encoding: 'utf8', timeout: 5000 });
      
      const lines = wmicResult.split('\n').filter(line => line.trim().startsWith('ExecutablePath='));
      if (lines.length > 0) {
        const executablePath = lines[0].split('=')[1].trim();
        if (executablePath && fs.existsSync(executablePath)) {
          const executableDir = path.dirname(executablePath);
          console.log('✅ Found RiftChanger executable via wmic at:', executableDir);
          console.log('📁 Executable path:', executablePath);
          return executableDir;
        }
      }
    } catch (error) {
      console.log('⚠️ Could not use Windows commands to find portable exe:', error.message);
    }
    
    let executableDir = null;
    
    // Method 2: Use process.execPath directory (where the exe actually is)
    if (process.execPath && fs.existsSync(process.execPath)) {
      executableDir = path.dirname(process.execPath);
      console.log('📁 Method 2 - execPath directory:', executableDir);
      
      // Only reject if it's clearly a temp directory, otherwise use it
      const lowerPath = executableDir.toLowerCase();
      if (!lowerPath.includes('temp') && 
          !lowerPath.includes('tmp') && 
          !lowerPath.includes('\\appdata\\local\\temp') &&
          !lowerPath.includes('\\windows\\system32')) {
        console.log('✅ Using execPath directory:', executableDir);
        return executableDir;
      }
    }
    
    // Method 3: Try process.argv[0] if it's different from execPath
    if (process.argv[0] && process.argv[0] !== process.execPath && fs.existsSync(process.argv[0])) {
      executableDir = path.dirname(process.argv[0]);
      console.log('📁 Method 3 - argv[0] directory:', executableDir);
      
      const lowerPath = executableDir.toLowerCase();
      if (!lowerPath.includes('temp') && 
          !lowerPath.includes('tmp') && 
          !lowerPath.includes('\\appdata\\local\\temp') &&
          !lowerPath.includes('\\windows\\system32')) {
        console.log('✅ Using argv[0] directory:', executableDir);
        return executableDir;
      }
    }
    
    // Method 4: Search current working directory for RiftChanger.exe
    const cwd = process.cwd();
    console.log('📁 Method 4 - checking cwd:', cwd);
    if (fs.existsSync(cwd)) {
      try {
        const files = fs.readdirSync(cwd);
        const hasRiftChangerExe = files.some(f => 
          f.toLowerCase().endsWith('.exe') && 
          f.toLowerCase().includes('riftchanger')
        );
        if (hasRiftChangerExe) {
          console.log('✅ Found RiftChanger.exe in cwd:', cwd);
          return cwd;
        }
      } catch (error) {
        console.log('❌ Cannot read cwd:', error.message);
      }
    }
    
    // LAST RESORT: If running from temp, use the temp directory itself
    // User will have to manually place files there
    if (process.execPath) {
      const tempDir = path.dirname(process.execPath);
      console.log('⚠️ FALLBACK: Using temp directory:', tempDir);
      console.log('⚠️ You may need to manually copy files to this location');
      return tempDir;
    }
    
    // Final fallback
    const fallback = path.join(process.env.USERPROFILE || 'C:\\Users\\Public', 'RiftChanger');
    console.log('💀 FINAL FALLBACK:', fallback);
    return fallback;
  }
  
  static isSystemDirectory(dir) {
    const lowerDir = dir.toLowerCase();
    return lowerDir.includes('system32') ||
           lowerDir.includes('program files') ||
           lowerDir.includes('windows') ||
           lowerDir.includes('temp') ||
           lowerDir.includes('tmp') ||
           lowerDir.includes('appdata\\local\\temp') ||
           lowerDir.includes('appdata\\roaming\\temp');
  }
  
  static getSearchDirectories() {
    const userProfile = process.env.USERPROFILE || 'C:\\Users\\Public';
    const searchDirs = [
      path.join(userProfile, 'Desktop'),
      path.join(userProfile, 'Documents'),
      path.join(userProfile, 'Downloads'),
      'C:\\Users\\Public\\Desktop',
      'C:\\Users\\Public\\Documents'
    ];
    
    // Also search the current working directory if it's not in temp
    const cwd = process.cwd();
    if (!cwd.toLowerCase().includes('temp') && !cwd.toLowerCase().includes('tmp')) {
      searchDirs.unshift(cwd);
    }
    
    return searchDirs;
  }
  
  static findRiftChangerExeFiles(dir) {
    try {
      if (!fs.existsSync(dir)) return [];
      const files = fs.readdirSync(dir);
      return files.filter(f => 
        f.toLowerCase().endsWith('.exe') && 
        (f.toLowerCase().includes('riftchanger') || 
         f.toLowerCase().includes('rift-changer') ||
         f.toLowerCase().includes('rift_changer') ||
         f.toLowerCase().includes('portable') && f.toLowerCase().includes('rift'))
      );
    } catch (error) {
      return [];
    }
  }
  
  static loadCachedDirectory() {
    try {
      const settingsPath = path.join(process.cwd(), this.SETTINGS_FILE);
      if (fs.existsSync(settingsPath)) {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        const cachedDir = settings.portableDir;
        
        // Validate cached directory still exists and makes sense
        if (cachedDir && fs.existsSync(cachedDir) && !this.isSystemDirectory(cachedDir)) {
          return cachedDir;
        }
      }
    } catch (error) {
      // Silent error handling
    }
    return null;
  }
  
  static saveCachedDirectory(dir) {
    try {
      const settingsPath = path.join(process.cwd(), this.SETTINGS_FILE);
      const settings = { 
        portableDir: dir,
        detectedAt: new Date().toISOString(),
        execPath: process.execPath
      };
      fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    } catch (error) {
      // Silent error handling
    }
  }
}

// Get the correct portable directory next to the executable
function getPortableDir() {
  return ExeDetector.detectExeDirectory();
}

// Initialize portable folders next to the executable
function initializePortableFolders() {
  try {
    const appDir = getPortableDir();
    const customSkinsDir = path.join(appDir, 'custom_skins');
    const fontsDir = path.join(appDir, 'fonts');

    // DEBUG: Show detected directory in dialog for testing
    if (!app.isPackaged) {
      // Only show in development
      require('electron').dialog.showMessageBox(null, {
        type: 'info',
        title: 'Directory Detection',
        message: `Detected directory: ${appDir}`,
        detail: `execPath: ${process.execPath}\nargv[0]: ${process.argv[0]}`
      });
    }

    // Ensure the main directory exists first
    if (!fs.existsSync(appDir)) {
      fs.mkdirSync(appDir, { recursive: true });
    }

    // Create folders if they don't exist
    if (!fs.existsSync(customSkinsDir)) {
      fs.mkdirSync(customSkinsDir, { recursive: true });
    }
    
    if (!fs.existsSync(fontsDir)) {
      fs.mkdirSync(fontsDir, { recursive: true });
    }
  } catch (error) {
    // Silent error handling for production
  }
}

// Enhanced download handling setup
function setupDownloadHandling() {
  if (!mainWindow) return;
  
  try {
    const appDir = getPortableDir();
    const customSkinsDir = path.join(appDir, 'custom_skins');
    const fontsDir = path.join(appDir, 'fonts');
    
    // Ensure directories exist
    if (!fs.existsSync(customSkinsDir)) {
      fs.mkdirSync(customSkinsDir, { recursive: true });
    }
    if (!fs.existsSync(fontsDir)) {
      fs.mkdirSync(fontsDir, { recursive: true });
    }
    
    // Enhanced download interception with context awareness
    mainWindow.webContents.session.on('will-download', (event, item, webContents) => {
      const fileName = item.getFilename().toLowerCase();
      const downloadUrl = item.getURL();
      
      let isFont = false;
      let isCustomSkin = false;
      let isMap = false;
      
      // For Runeforge downloads, use enhanced categorization based on URL and filename
      if (downloadUrl.includes('runeforge.dev') || downloadUrl.includes('runeforge.io')) {
        console.log('Processing Runeforge download via browser fallback:', item.getFilename());
        
        // Enhanced categorization for Runeforge downloads
        isFont = (
          fileName.includes('font') ||
          downloadUrl.includes('categories%5B0%5D=font') ||
          downloadUrl.includes('categories[0]=font') ||
          downloadUrl.includes('category=font')
        );
        
        isMap = (
          fileName.includes('map') || 
          fileName.includes('rift') || 
          fileName.includes('terrain') ||
          fileName.includes('howling') ||
          downloadUrl.includes('map_skin') ||
          downloadUrl.includes('categories%5B0%5D=map_skin') ||
          downloadUrl.includes('categories[0]=map_skin') ||
          downloadUrl.includes('category=map')
        );
        
        isCustomSkin = !isFont && !isMap;
        
        console.log(`🔍 Runeforge categorization for ${item.getFilename()}:`);
        console.log(`  - URL: ${downloadUrl}`);
        console.log(`  - Filename: ${fileName}`);
        console.log(`  - Font checks: filename=${fileName.includes('font')}, url=${downloadUrl.includes('font')}`);
        console.log(`  - Map checks: filename=${fileName.includes('map')||fileName.includes('rift')||fileName.includes('terrain')}, url=${downloadUrl.includes('map_skin')||downloadUrl.includes('category=map')}`);
        console.log(`  - Result: Font: ${isFont}, Map: ${isMap}, Skin: ${isCustomSkin}`);
      } else {
        // Enhanced detection logic from Sliv3r Skins
        if (currentDownloadContext === 'font') {
          isFont = true;
        } else if (currentDownloadContext === 'custom-skin') {
          isCustomSkin = true;
        } else {
          // Auto-detection fallback
          isFont = (
            fileName.includes('font') ||
            fileName.includes('malgun') ||
            fileName.includes('batang') ||
            fileName.includes('arial') ||
            fileName.includes('times') ||
            fileName.includes('verdana') ||
            fileName.includes('calibri') ||
            fileName.includes('comic') ||
            fileName.includes('impact') ||
            fileName.includes('tahoma') ||
            fileName.includes('trebuchet') ||
            downloadUrl.includes('font') ||
            downloadUrl.includes('categories%5B0%5D=font') || // URL encoded
            downloadUrl.includes('categories[0]=font') ||     // Decoded
            downloadUrl.includes('category=font') ||
            (downloadUrl.includes('runeforge.dev') && 
             (downloadUrl.includes('font') || downloadUrl.includes('categories')))
          );
          
          if (!isFont) {
            // Check for map detection first to avoid misclassification
            isMap = (
              downloadUrl.includes('map_skin') ||
              downloadUrl.includes('categories%5B0%5D=map_skin') ||
              downloadUrl.includes('categories[0]=map_skin') ||
              downloadUrl.includes('category=map') ||
              fileName.includes('map') ||
              fileName.includes('rift') ||
              fileName.includes('terrain') ||
              fileName.includes('howling')
            );
            
            if (!isMap) {
              isCustomSkin = (
                downloadUrl.includes('champion_skin') ||
                downloadUrl.includes('categories%5B0%5D=champion_skin') ||
                downloadUrl.includes('categories[0]=champion_skin') ||
                downloadUrl.includes('category=champion_skin') ||
                fileName.includes('skin') ||
                // Only classify as skin from runeforge if it's explicitly champion_skin category
                (downloadUrl.includes('runeforge.dev') && 
                 (downloadUrl.includes('champion_skin') || downloadUrl.includes('skin')))
              );
            }
          }
        }
      }
      
      // Clear context after detection
      currentDownloadContext = 'general';
      
      let downloadPath;
      let downloadType;
      
      if (isFont) {
        downloadPath = path.join(fontsDir, item.getFilename());
        downloadType = 'font';
      } else if (isMap) {
        // Create maps directory if it doesn't exist
        const mapsDir = path.join(getPortableDir(), 'custom_maps');
        if (!fs.existsSync(mapsDir)) {
          fs.mkdirSync(mapsDir, { recursive: true });
        }
        downloadPath = path.join(mapsDir, item.getFilename());
        downloadType = 'map';
      } else if (isCustomSkin) {
        downloadPath = path.join(customSkinsDir, item.getFilename());
        downloadType = 'custom skin';
      } else {
        downloadPath = path.join(customSkinsDir, item.getFilename());
        downloadType = 'file';
      }
      
      item.setSavePath(downloadPath);
      
      // Enhanced progress tracking
      const itemName = path.basename(item.getFilename(), '.fantome').replace(/_/g, ' ');
      
      // Send download started notification
      mainWindow.webContents.send('download-started', {
        fileName: item.getFilename(),
        itemName: itemName,
        type: downloadType,
        totalBytes: item.getTotalBytes()
      });
      
      item.on('updated', (event, state) => {
        if (state === 'interrupted') {
          mainWindow.webContents.send('download-progress', {
            fileName: item.getFilename(),
            itemName: itemName,
            type: downloadType,
            progress: 0,
            status: 'interrupted',
            receivedBytes: item.getReceivedBytes(),
            totalBytes: item.getTotalBytes()
          });
        } else if (state === 'progressing') {
          if (item.isPaused()) {
            mainWindow.webContents.send('download-progress', {
              fileName: item.getFilename(),
              itemName: itemName,
              type: downloadType,
              progress: Math.round((item.getReceivedBytes() / item.getTotalBytes()) * 100),
              status: 'paused',
              receivedBytes: item.getReceivedBytes(),
              totalBytes: item.getTotalBytes()
            });
          } else {
            const progress = Math.round((item.getReceivedBytes() / item.getTotalBytes()) * 100);
            
            mainWindow.webContents.send('download-progress', {
              fileName: item.getFilename(),
              itemName: itemName,
              type: downloadType,
              progress: progress,
              status: 'downloading',
              receivedBytes: item.getReceivedBytes(),
              totalBytes: item.getTotalBytes()
            });
          }
        }
      });
      
      item.once('done', (event, state) => {
        if (state === 'completed') {
          console.log(`Download completed: ${downloadType} - ${item.getFilename()}`);
          
          // Verify file exists and has content before sending completion notification
          const verifyFileAndNotify = () => {
            try {
              if (fs.existsSync(downloadPath)) {
                const stats = fs.statSync(downloadPath);
                if (stats.size > 0) {
                  console.log(`✅ File verified: ${downloadPath} (${stats.size} bytes)`);
                  
                  // Send generic completion notification for internal tracking only
                  mainWindow.webContents.send('download-completed', {
                    fileName: item.getFilename(),
                    itemName: itemName,
                    type: downloadType,
                    downloadPath: downloadPath
                  });
                } else {
                  console.warn(`⚠️ Downloaded file has zero size: ${downloadPath}, retrying verification...`);
                  setTimeout(verifyFileAndNotify, 100);
                }
              } else {
                console.warn(`⚠️ Downloaded file not found: ${downloadPath}, retrying verification...`);
                setTimeout(verifyFileAndNotify, 100);
              }
            } catch (error) {
              console.error(`❌ Error verifying download: ${error.message}`);
              // Send notification anyway to avoid hanging
              mainWindow.webContents.send('download-completed', {
                fileName: item.getFilename(),
                itemName: itemName,
                type: downloadType,
                downloadPath: downloadPath
              });
            }
          };
          
          // Start verification with small delay to ensure file operations are complete
          setTimeout(verifyFileAndNotify, 50);
          
          // Send specific notifications for .fantome files for differentiation
          if (item.getFilename().endsWith('.fantome')) {
            setTimeout(() => {
              if (downloadType === 'font') {
                console.log(`🎨 Font download completed: ${itemName}`);
                mainWindow.webContents.send('font-downloaded', {
                  fileName: item.getFilename(),
                  fontName: itemName,
                  downloadPath: downloadPath
                });
              } else if (downloadType === 'custom skin') {
                console.log(`🎭 Custom skin download completed: ${itemName}`);
                mainWindow.webContents.send('custom-skin-downloaded', {
                  fileName: item.getFilename(),
                  skinName: itemName,
                  downloadPath: downloadPath
                });
              }
            }, 500);
          }
        } else {
          console.error(`❌ Download failed: ${downloadType} - ${item.getFilename()} - ${state}`);
          mainWindow.webContents.send('download-failed', {
            fileName: item.getFilename(),
            itemName: itemName,
            type: downloadType,
            error: `Download failed: ${state}`
          });
        }
      });
    });
  } catch (error) {
    console.error('Download handler setup error:', error);
  }
}

function createWindow() {
  // Prevent multiple windows - if mainWindow already exists, just show it
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }

  // Set application name for Task Manager
  app.setName('RiftChanger');


  
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: true, // Enable web security but configure webview properly
      webviewTag: true, // Enable webview tag
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      preload: path.join(__dirname, 'preload.js')
    },
    frame: false, // Custom title bar for modern look
    titleBarStyle: 'hidden',
    backgroundColor: '#1e1e2f',
    show: true, // Show immediately to prevent invisible window issue
    center: true, // Center the window on screen
    icon: (() => {
      let iconPath;
      if (isDev) {
        iconPath = path.join(__dirname, '../public/logo.ico');
      } else {
        // Try multiple locations for the icon in production
        const possiblePaths = [
          path.join(__dirname, '../logo.ico'),           // Root of app
          path.join(__dirname, 'logo.ico'),              // Same dir as main.js  
          path.join(process.resourcesPath, 'logo.ico'),  // Resources root
          path.join(process.resourcesPath, 'public/logo.ico'), // Resources/public
          path.join(__dirname, '../public/logo.ico'),    // App/public
          path.join(path.dirname(process.execPath), 'logo.ico') // Next to exe
        ];
        
        iconPath = possiblePaths.find(p => {
          try {
            return fs.existsSync(p);
          } catch (e) {
            return false;
          }
        });
        
        if (!iconPath) {
          // Icon file not found in any expected location
          iconPath = possiblePaths[0]; // fallback
        }
      }
      return iconPath;
    })(),
    title: 'RiftChanger'
  });

  // Ensure window is visible and focused
  mainWindow.setAlwaysOnTop(true);
  setTimeout(() => {
    mainWindow.setAlwaysOnTop(false);
    mainWindow.focus();
  }, 1000);

  // Load the app
  let startUrl;
  if (isDev) {
    startUrl = 'http://localhost:3000';
  } else {
    // In production, try multiple possible build locations
    const buildPaths = [
      path.join(__dirname, '../build/index.html'),
      path.join(__dirname, 'build/index.html'),
      path.join(__dirname, '../../build/index.html'),
      path.join(process.resourcesPath, 'app/build/index.html'),
      path.join(app.getAppPath(), 'build/index.html')
    ];
    
    let buildPath = null;
    for (const testPath of buildPaths) {
      try {
        if (fs.existsSync(testPath)) {
          buildPath = testPath;
          console.log('Found build at:', buildPath);
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    if (buildPath) {
      startUrl = `file://${buildPath}`;
    } else {
      console.error('Could not find build files, using fallback');
      startUrl = `file://${path.join(__dirname, '../build/index.html')}`;
    }
  }
  
  console.log('Loading URL:', startUrl);
  mainWindow.loadURL(startUrl);

  // Add comprehensive error handling for loading issues
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    console.error('Failed to load:', errorDescription, 'at', validatedURL);
    console.error('Error code:', errorCode, 'Main frame:', isMainFrame);
    
    if (!isDev && isMainFrame) {
      console.log('Trying alternative build paths...');
      
      // Show a basic error page
      const errorHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>RiftChanger - Loading...</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              background: #1e1e2f; 
              color: white; 
              display: flex; 
              justify-content: center; 
              align-items: center; 
              height: 100vh; 
              margin: 0;
            }
            .container { text-align: center; }
            .spinner { 
              border: 4px solid #f3f3f3; 
              border-top: 4px solid #3498db; 
              border-radius: 50%; 
              width: 40px; 
              height: 40px; 
              animation: spin 2s linear infinite; 
              margin: 20px auto; 
            }
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>RiftChanger</h1>
            <div class="spinner"></div>
            <p>Loading application...</p>
            <p><small>Build path: ${startUrl}</small></p>
          </div>
          <script>
            setTimeout(() => {
              location.reload();
            }, 3000);
          </script>
        </body>
        </html>
      `;
      
      mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(errorHTML)}`);
      
      // Keep trying to find and load the correct build
      setTimeout(() => {
        const alternatives = [
          path.join(__dirname, 'build', 'index.html'),
          path.join(__dirname, '..', '..', 'build', 'index.html'),
          path.join(process.resourcesPath, 'app', 'build', 'index.html'),
          path.join(app.getAppPath(), 'build', 'index.html')
        ];
        
        for (const altPath of alternatives) {
          try {
            if (fs.existsSync(altPath)) {
              console.log('Found build files at:', altPath);
              mainWindow.loadURL(`file://${altPath}`);
              return;
            }
          } catch (e) {
            continue;
          }
        }
      }, 2000);
    }
  });

  // Show window when ready (but it's already shown above as fallback)
  mainWindow.once('ready-to-show', () => {
    console.log('Window ready to show');
    mainWindow.show();
    mainWindow.focus();
    
    // Open DevTools in development
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  // Additional safety net - force show after 5 seconds if not shown
  setTimeout(() => {
    if (mainWindow && !mainWindow.isVisible()) {
      console.log('Force showing window after timeout');
      mainWindow.show();
      mainWindow.focus();
    }
  }, 5000);

  // Additional load event handlers for optimization

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App event listeners
app.whenReady().then(() => {
  createWindow();
  
  // Initialize portable folders asynchronously after window creation
  setTimeout(() => {
    initializePortableFolders();
    setupDownloadHandling();
    
    // Check for updates 5 seconds after app startup
    setTimeout(() => {
      checkForUpdates();
    }, 5000);
  }, 100);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handlers
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// Auto-updater IPC handlers
ipcMain.handle('check-for-updates', async () => {
  try {
    if (isDev) {
      return { 
        success: false, 
        error: 'Updates not available in development mode',
        isDev: true 
      };
    }
    
    console.log('🔍 Manual update check requested');
    checkForUpdates();
    return { success: true, message: 'Checking for updates...' };
  } catch (error) {
    console.error('Failed to check for updates:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('download-update', async () => {
  try {
    if (isDev) {
      return { 
        success: false, 
        error: 'Updates not available in development mode',
        isDev: true 
      };
    }
    
    console.log('📥 Manual update download requested');
    autoUpdater.downloadUpdate();
    return { success: true, message: 'Downloading update...' };
  } catch (error) {
    console.error('Failed to download update:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('install-update', async () => {
  try {
    if (isDev) {
      return { 
        success: false, 
        error: 'Updates not available in development mode',
        isDev: true 
      };
    }
    
    console.log('🚀 Manual update installation requested');
    installUpdate();
    return { success: true, message: 'Installing update and restarting...' };
  } catch (error) {
    console.error('Failed to install update:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-update-info', async () => {
  try {
    return {
      success: true,
      currentVersion: app.getVersion(),
      isDev: isDev,
      updateUrl: 'https://riftchanger.com/updates/'
    };
  } catch (error) {
    console.error('Failed to get update info:', error);
    return { success: false, error: error.message };
  }
});

// Window controls - removed duplicate handlers (proper handlers are defined later with null checks)

// Settings management
ipcMain.handle('get-settings', () => {
  const settings = store.store;
  
  // Auto-populate default paths if they're not set
  try {
    const exeDir = ExeDetector.detectExeDirectory();
    
    // Set default paths if they don't exist
    if (!settings.cslolToolsPath) {
      settings.cslolToolsPath = path.join(exeDir, 'cslol-manager', 'cslol-manager', 'cslol-tools');
    }
    if (!settings.skinsFolder) {
      settings.skinsFolder = path.join(exeDir, 'lol-skins-main', 'skins');
    }
    
    // Auto-correct CSLol Tools path if it doesn't exist
    console.log('🔍 Auto-detecting correct CSLol Tools path from exe dir:', exeDir);
    
    const possibleCslolPaths = [
      path.join(exeDir, 'cslol-manager', 'cslol-manager', 'cslol-tools'),  // Most likely location
      path.join(exeDir, 'cslol-manager', 'cslol-tools'),  // Fallback location
      settings.cslolToolsPath // Keep user's existing setting as a fallback
    ].filter(p => p); // Remove any undefined paths
    
    let foundCorrectCslolPath = false;
    
    for (const testPath of possibleCslolPaths) {
      console.log('   🔍 Checking CSLol path:', testPath);
      if (fs.existsSync(testPath)) {
        // Verify it's actually a CSLol tools folder by checking for mod-tools.exe
        try {
          const modToolsPath = path.join(testPath, 'mod-tools.exe');
          if (fs.existsSync(modToolsPath)) {
            console.log('✅ Found valid CSLol Tools folder with mod-tools.exe at:', testPath);
            settings.cslolToolsPath = testPath;
            store.set('cslolToolsPath', testPath); // Save the corrected path
            foundCorrectCslolPath = true;
            break;
          } else {
            console.log('   ❌ Path exists but mod-tools.exe not found');
          }
        } catch (err) {
          console.log('   ❌ Error reading directory:', err.message);
        }
      } else {
        console.log('   ❌ Path does not exist');
      }
    }
    
    if (!foundCorrectCslolPath) {
      console.log('⚠️ Could not auto-detect CSLol Tools folder. Using configured path:', settings.cslolToolsPath);
    }
    
    // Auto-detect correct skinsFolder path
    console.log('🔍 Auto-detecting correct skins folder from exe dir:', exeDir);
    
    const possiblePaths = [
      path.join(exeDir, 'release', 'lol-skins-main', 'skins'),  // Most likely location
      path.join(exeDir, 'lol-skins-main', 'skins'),
      path.join(exeDir, '..', 'lol-skins-main', 'skins'),
      path.join(exeDir, 'release', 'lol-skins-main', 'skins'),
      // Additional possible locations
      settings.skinsFolder // Keep user's existing setting as a fallback
    ].filter(p => p); // Remove any undefined paths
    
    let foundCorrectPath = false;
    
    for (const testPath of possiblePaths) {
      console.log('   🔍 Checking path:', testPath);
      if (fs.existsSync(testPath)) {
        // Verify it's actually a skins folder by checking for champion directories
        try {
          const contents = fs.readdirSync(testPath);
          const hasChampions = contents.some(item => {
            const fullPath = path.join(testPath, item);
            return fs.statSync(fullPath).isDirectory() && 
                   (item === 'Darius' || item === 'Jinx' || item === 'Ahri'); // Check for common champions
          });
          
          if (hasChampions) {
            console.log('✅ Found valid skins folder with champions at:', testPath);
            settings.skinsFolder = testPath;
            store.set('skinsFolder', testPath); // Save the corrected path
            foundCorrectPath = true;
            break;
          } else {
            console.log('   ❌ Path exists but no champion folders found');
          }
        } catch (err) {
          console.log('   ❌ Error reading directory:', err.message);
        }
      } else {
        console.log('   ❌ Path does not exist');
      }
    }
    
    if (!foundCorrectPath) {
      console.log('⚠️ Could not auto-detect skins folder. Using configured path:', settings.skinsFolder);
    }
    // Don't auto-set League path as it needs to be user-configured
    
    console.log('📋 Getting settings (with defaults applied):', {
    cslolToolsPath: settings.cslolToolsPath,
    skinsFolder: settings.skinsFolder,
    leagueGamePath: settings.leagueGamePath
  });
  } catch (error) {
    console.error('❌ Failed to apply default paths:', error);
  }
  
  return settings;
});

ipcMain.handle('get-default-paths', () => {
  try {
    const exeDir = ExeDetector.detectExeDirectory();
    const defaultPaths = {
      exeLocation: exeDir,
      cslolToolsPath: path.join(exeDir, 'cslol-manager', 'cslol-manager', 'cslol-tools'),
      skinsFolder: path.join(exeDir, 'lol-skins-main', 'skins'),
      leagueGamePath: store.get('leagueGamePath') || '' // Keep user's League path as it's not relative to exe
    };
    
    console.log('📋 Default paths generated:', defaultPaths);
    return defaultPaths;
  } catch (error) {
    console.error('❌ Failed to generate default paths:', error);
    return {
      exeLocation: '',
      cslolToolsPath: '',
      skinsFolder: '',
      leagueGamePath: ''
    };
  }
});

ipcMain.handle('save-settings', (event, settings) => {
  // Save all settings at once
  Object.keys(settings).forEach(key => {
    store.set(key, settings[key]);
  });
  return store.store;
});

ipcMain.handle('set-setting', (event, key, value) => {
  console.log(`💾 Setting ${key} to:`, value);
  store.set(key, value);
  const savedValue = store.get(key);
  console.log(`✅ Confirmed ${key} saved as:`, savedValue);
  return savedValue;
});

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  return result.filePaths[0];
});

ipcMain.handle('select-file', async (event, filters = []) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: filters
  });
  return result.filePaths[0];
});

// Skin management
ipcMain.handle('scan-skins-folder', async (event, folderPath) => {
  try {
    if (!fs.existsSync(folderPath)) {
      return { success: false, error: 'Folder does not exist' };
    }

    const champions = {};
    const champFolders = fs.readdirSync(folderPath, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);

    for (const champName of champFolders) {
      const champPath = path.join(folderPath, champName);
      const skinFiles = fs.readdirSync(champPath)
        .filter(file => file.endsWith('.zip') || file.endsWith('.fantome'))
        .map(file => ({
          name: file.replace(/\.(zip|fantome)$/, ''),
          filename: file,
          path: path.join(champPath, file),
          size: fs.statSync(path.join(champPath, file)).size
        }));

      if (skinFiles.length > 0) {
        champions[champName] = skinFiles;
      }
    }

    return { success: true, champions };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Chroma scanning
ipcMain.handle('scan-chromas', async (event, skinsFolder) => {
  try {
    console.log('🔍 Scanning chromas in folder:', skinsFolder);
    
    if (!skinsFolder || skinsFolder === 'undefined') {
      console.error('❌ scanChromas: Invalid skinsFolder parameter:', skinsFolder);
      return { success: false, error: 'Skins folder path is not set or invalid' };
    }
    
    if (!fs.existsSync(skinsFolder)) {
      console.log('❌ Skins folder does not exist:', skinsFolder);
      
      // Try to find alternative paths with proper validation
      const exeDir = ExeDetector.detectExeDirectory();
      const possiblePaths = [
        path.join(exeDir, 'release', 'lol-skins-main', 'skins'),  // Most likely location
        path.join(exeDir, 'lol-skins-main', 'skins'),
        path.join(exeDir, '..', 'lol-skins-main', 'skins')
      ];
      
      console.log('🔍 Trying alternative paths for chroma scanning...');
      let foundValidPath = false;
      
      for (const altPath of possiblePaths) {
        console.log('   🔍 Checking:', altPath);
        if (fs.existsSync(altPath)) {
          // Verify it's actually a skins folder by checking for champion directories
          try {
            const contents = fs.readdirSync(altPath);
            const hasChampions = contents.some(item => {
              const fullPath = path.join(altPath, item);
              return fs.statSync(fullPath).isDirectory() && 
                     (item === 'Darius' || item === 'Jinx' || item === 'Ahri');
            });
            
            if (hasChampions) {
              console.log('✅ Found valid skins folder for chromas at:', altPath);
              skinsFolder = altPath;
              foundValidPath = true;
              break;
            }
          } catch (err) {
            console.log('   ❌ Error reading directory:', err.message);
          }
        } else {
          console.log('   ❌ Path does not exist');
        }
      }
      
      if (!foundValidPath) {
        return { success: false, error: `No valid skins folder found. Original path: ${skinsFolder}. Tried: ${possiblePaths.join(', ')}` };
      }
    }

    const chromaData = {};
    const champFolders = fs.readdirSync(skinsFolder, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);

    for (const champName of champFolders) {
      const champPath = path.join(skinsFolder, champName);
      const chromasPath = path.join(champPath, 'chromas');
      
      if (fs.existsSync(chromasPath)) {
        const skinFolders = fs.readdirSync(chromasPath, { withFileTypes: true })
          .filter(dirent => dirent.isDirectory())
          .map(dirent => dirent.name);

        for (const skinName of skinFolders) {
          const skinChromasPath = path.join(chromasPath, skinName);
          const readmePath = path.join(skinChromasPath, 'README.md');
          
          let chromas = [];
          
          // First, try to parse from README.md if it exists
          if (fs.existsSync(readmePath)) {
            try {
              const readmeContent = fs.readFileSync(readmePath, 'utf8');
              chromas = parseChromasFromReadme(readmeContent);
            } catch (err) {
              console.error(`Error reading README for ${champName}/${skinName}:`, err);
            }
          }
          
          // If no README or no chromas found in README, scan for actual chroma files
          if (chromas.length === 0 && fs.existsSync(skinChromasPath)) {
            try {
              const files = fs.readdirSync(skinChromasPath);
              
              for (const file of files) {
                if (file.endsWith('.zip') || file.endsWith('.fantome')) {
                  const filePath = path.join(skinChromasPath, file);
                  const stats = fs.statSync(filePath);
                  
                  // Extract chroma ID from filename if possible
                  let chromaId = null;
                  const idPatterns = [
                    /(\d{6})/,  // 6-digit IDs
                    /(\d{5})/,  // 5-digit IDs  
                    /(\d{4})/,  // 4-digit IDs
                    /_(\d+)/,   // ID after underscore
                    /-(\d+)/,   // ID after dash
                  ];
                  
                  for (const pattern of idPatterns) {
                    const match = file.match(pattern);
                    if (match) {
                      chromaId = match[1];
                      break;
                    }
                  }
                  
                  // Create chroma object from file
                  chromas.push({
                    id: chromaId || `file_${chromas.length + 1}`,
                    name: file.replace(/\.(zip|fantome)$/, '').replace(/_/g, ' '),
                    imageUrl: null, // No image URL available from files
                    imageId: null,
                    filePath: filePath,
                    fileSize: stats.size
                  });
                }
              }
            } catch (err) {
              console.error(`Error scanning chroma files for ${champName}/${skinName}:`, err);
            }
          }
          
          // Add chromas to data if any were found
          if (chromas.length > 0) {
            if (!chromaData[champName]) {
              chromaData[champName] = {};
            }
            chromaData[champName][skinName] = chromas;
          }
        }
      }
    }

    return { success: true, chromas: chromaData };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Helper function to parse chromas from README content
function parseChromasFromReadme(content) {
  const chromas = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    // Look for markdown table rows with Community Dragon URLs
    const match = line.match(/\|\s*!\[(\d+)\]\((https:\/\/raw\.communitydragon\.org\/[^)]+)\)\s*\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|/);
    
    if (match) {
      const [, imageId, imageUrl, chromaId, name] = match;
      chromas.push({
        id: chromaId.trim(),
        name: name.trim(),
        imageUrl: imageUrl.trim(),
        imageId: imageId.trim()
      });
    }
  }
  
  return chromas;
}

// Global state for tracking applied mods
let appliedMods = new Map(); // modPath -> { name, type, profilePath }

// CSLol Tools integration - Proper CSLol Manager workflow for multiple mods
ipcMain.handle('inject-skin', async (event, championName, skinName, skinPath, chromaName, isOfficialSkin = false) => {
  return new Promise((resolve) => {
    try {
      // Get settings directly from store - they are stored as individual keys
      const toolsPath = store.get('cslolToolsPath');
      const leagueGamePath = store.get('leagueGamePath');
      
      console.log('Inject skin called with:', { championName, skinName, skinPath });
      console.log('Retrieved settings:', { toolsPath, leagueGamePath });
      
      if (!toolsPath) {
        console.error('CSLol Tools path not configured');
        resolve({ success: false, error: 'CSLol Tools path not configured in Settings' });
        return;
      }
      
      if (!leagueGamePath) {
        console.error('League game path not configured');
        resolve({ success: false, error: 'League of Legends path not configured in Settings' });
        return;
      }
      
      const modToolsPath = path.join(toolsPath, 'mod-tools.exe');
      
      if (!fs.existsSync(modToolsPath)) {
        console.error('mod-tools.exe not found at:', modToolsPath);
        resolve({ success: false, error: 'mod-tools.exe not found in CSLol Tools path' });
        return;
      }

      if (!fs.existsSync(skinPath)) {
        console.error('Skin file not found at:', skinPath);
        resolve({ success: false, error: 'Mod file not found' });
        return;
      }

      if (!fs.existsSync(leagueGamePath)) {
        console.error('League game path not found at:', leagueGamePath);
        resolve({ success: false, error: 'League of Legends game path not found. Please configure it in Settings.' });
        return;
      }

      // CSLol Manager workflow directories
      const installedDir = path.join(toolsPath, 'installed');
      const profilesDir = path.join(toolsPath, 'profiles');
      
      // Create directories if they don't exist
      if (!fs.existsSync(installedDir)) {
        fs.mkdirSync(installedDir, { recursive: true });
      }
      if (!fs.existsSync(profilesDir)) {
        fs.mkdirSync(profilesDir, { recursive: true });
      }

      // Check if this exact mod is already applied to avoid duplicates
      if (appliedMods.has(skinPath)) {
        console.log('Mod already applied:', skinPath);
        resolve({ 
          success: true, 
          message: 'Mod is already applied',
          modName: appliedMods.get(skinPath).name,
          profilePath: appliedMods.get(skinPath).profilePath
        });
        return;
      }
      
      console.log('Adding new mod to existing overlay...');
      
      // Kill any existing overlay processes before making changes
      const killProcess = spawn('taskkill', ['/F', '/IM', 'mod-tools.exe'], { 
        stdio: 'ignore',
        windowsHide: true 
      });

      setTimeout(() => {
        try {
          // Don't clear existing mods - keep them and add the new one
          // Create unique profile name for this mod to avoid conflicts
          const modName = path.basename(skinPath)
            .replace('.zip', '')
            .replace('.fantome', '')
            .replace('.wad', '')
            .replace('.client', '');
          const safeModName = modName.replace(/[^a-zA-Z0-9]/g, '_'); // Make filename safe
          const profileName = `RiftChanger_${safeModName}`;
          const profilePath = path.join(profilesDir, profileName);
          const configPath = profilePath + '.config';
          
          console.log('Cleanup completed, proceeding with mod installation...');

      // modName already declared above for profile path
      const modInstallPath = path.join(installedDir, modName);

      // Check file size to determine appropriate timeout (moved to top for proper scope)
      const stats = fs.statSync(skinPath);
      const fileSizeMB = stats.size / (1024 * 1024);
      console.log(`Mod file size: ${fileSizeMB.toFixed(2)} MB`);
      
      // Dynamic timeout based on file size
      let importTimeout = 45000; // Default 45 seconds
      if (fileSizeMB > 100) {
        importTimeout = 600000; // 10 minutes for files > 100MB
        console.log('Very large file detected (>100MB), using extended timeout of 10 minutes');
      } else if (fileSizeMB > 50) {
        importTimeout = 300000; // 5 minutes for files > 50MB
        console.log('Large file detected (>50MB), using extended timeout of 5 minutes');
      } else if (fileSizeMB > 20) {
        importTimeout = 120000; // 2 minutes for files > 20MB
        console.log('Medium file detected (>20MB), using extended timeout of 2 minutes');
      }

      console.log('Installing mod with CSLol Manager workflow:', skinPath);
      
      // Warn about processing time for large files
      if (fileSizeMB > 50) {
        console.log(`⚠️  WARNING: Large mod detected (${fileSizeMB.toFixed(1)}MB). Processing may take several minutes.`);
        console.log('📋 For best results with large mods:');
        console.log('   - Ensure League of Legends is completely closed');
        console.log('   - Free up at least 2GB of disk space');
        console.log('   - Be patient - large terrain/map mods take time to process');
      }
      
      // Step 1: Import the mod using mod-tools import
      console.log('Step 1: Importing mod...');
      
      const importProcess = execFile(modToolsPath, [
        'import',
        skinPath,
        modInstallPath,
        `--game:${leagueGamePath}`,
        '--noTFT'
      ], { 
        timeout: importTimeout,
        killSignal: 'SIGTERM',
        maxBuffer: 1024 * 1024 * 10 // 10MB buffer for large outputs
      }, (importError, importStdout, importStderr) => {
        console.log('Import completed');
        console.log('stdout:', importStdout);
        console.log('stderr:', importStderr);
        
        if (fileSizeMB > 50) {
          console.log(`✅ Large mod import completed successfully (${fileSizeMB.toFixed(1)}MB)`);
        }
        
        if (importError) {
          console.error('Import error:', importError);
          let errorMessage = `Failed to import mod: ${importError.message}`;
          
          // Provide specific guidance for large files
          if (importError.code === 'ETIMEDOUT' || importError.message.includes('timeout')) {
            errorMessage = `Mod import timed out. This can happen with very large files (${fileSizeMB.toFixed(1)}MB). Try with a smaller mod or ensure League of Legends is not running.`;
          } else if (importError.message.includes('Command failed')) {
            errorMessage = `Import failed. Large mods (${fileSizeMB.toFixed(1)}MB) may take longer to process. Ensure you have enough disk space and League is not running.`;
          }
          
          resolve({ success: false, error: errorMessage, stderr: importStderr });
          return;
        }

            // Add all mods to applied mods list, but flag official skins
        appliedMods.set(skinPath, {
          name: modName,
          type: skinPath.toLowerCase().includes('font') ? 'font' : 'skin',
          profilePath: modInstallPath,
          championName: championName,
          isOfficial: isOfficialSkin // Flag to distinguish official vs custom mods
        });
        
        if (isOfficialSkin) {
          console.log(`Added official skin to appliedMods: ${modName}`);
        } else {
          console.log(`Added custom mod to appliedMods: ${modName}`);
        }

            // Step 2: Create unified overlay with all mods
        console.log('Step 2: Creating unified overlay with all active mods...');
        
        if (fileSizeMB > 50) {
          console.log(`Creating overlay with large mod (${fileSizeMB.toFixed(1)}MB) - this may take several minutes...`);
        }
        
        // Get all mod names for unified overlay
        const allModNames = Array.from(appliedMods.values()).map(mod => mod.name);
        console.log('All active mods for unified overlay:', allModNames);
        
        // Create unified profile name
        const unifiedProfileName = 'RiftChanger_Unified';
        const unifiedProfilePath = path.join(profilesDir, unifiedProfileName);
        
        const overlayArgs = [
          'mkoverlay',
          installedDir,
          unifiedProfilePath,
          `--game:${leagueGamePath}`,
          `--mods:${allModNames.join('/')}`,
          '--noTFT',
          '--ignoreConflict'
        ];

        // Use same timeout as import for overlay creation
        const overlayTimeout = importTimeout;
        console.log(`Creating unified overlay with timeout: ${overlayTimeout/1000} seconds`);
        
        const overlayProcess = execFile(modToolsPath, overlayArgs, { 
          timeout: overlayTimeout,
          killSignal: 'SIGTERM',
          maxBuffer: 1024 * 1024 * 10 // 10MB buffer for large outputs
        }, (overlayError, overlayStdout, overlayStderr) => {
          console.log('Unified overlay creation completed');
          console.log('stdout:', overlayStdout);
          console.log('stderr:', overlayStderr);
          
          if (overlayError && !overlayStdout.includes('Done!')) {
            console.error('Overlay error:', overlayError);
            
            // Provide more specific error context based on file size and content
            console.log(`Debug: Overlay creation failed for mod of size ${fileSizeMB.toFixed(1)}MB)`);
          }
          
          if (overlayError) {
            console.error('Overlay error:', overlayError);
            // Remove from applied mods if overlay creation failed
            appliedMods.delete(skinPath);
            
            let errorMessage = `Failed to create overlay: ${overlayError.message}`;
            
            // Provide specific guidance based on error type and file size
            if (overlayError.code === 'ETIMEDOUT' || overlayError.message.includes('timeout')) {
              if (fileSizeMB > 100) {
                errorMessage = `Overlay creation timed out for large mod (${fileSizeMB.toFixed(1)}MB). This is normal for very large maps/terrain mods. Try closing League of Legends completely and try again.`;
              } else {
                errorMessage = `Overlay creation timed out for ${modName}. Ensure League of Legends is completely closed and try again.`;
              }
            } else if (overlayError.message.includes('Command failed')) {
              errorMessage = `Failed to create overlay for ${modName}. Ensure League of Legends is completely closed and you have sufficient disk space.`;
            }
            
            resolve({ success: false, error: errorMessage, stderr: overlayStderr });
            return;
          }

          // Step 3: Start unified overlay for all mods
          console.log(`Step 3: Starting unified overlay with ${allModNames.length} mods`);
          const configPath = path.join(unifiedProfilePath + '.config');
          
          // Start unified overlay process that handles all mods together
          const runProcess = spawn(modToolsPath, [
            'runoverlay',
            unifiedProfilePath,
            configPath,
            `--game:${leagueGamePath}`,
            '--opts:none'
          ], { 
                stdio: 'pipe',
                windowsHide: true,
                detached: false
          });

              let overlayActive = false;
              let outputBuffer = '';
          
          runProcess.stdout.on('data', (data) => {
            const output = data.toString();
                outputBuffer += output;
                console.log('Run overlay stdout:', output.trim());
              
                if (output.includes('Waiting for league match to start') || 
                    output.includes('Found League') || 
                    output.includes('Init done!')) {
                  overlayActive = true;
              }
            });

            runProcess.stderr.on('data', (data) => {
                console.log('Run overlay stderr:', data.toString());
              });
              
              runProcess.on('close', (code) => {
                console.log('Run overlay process closed with code:', code);
            });

            runProcess.on('error', (error) => {
                console.error('Run overlay error:', error);
                resolve({ success: false, error: `Failed to start overlay: ${error.message}` });
                return;
            });

              // Wait a moment to see if overlay starts successfully
            setTimeout(() => {
              console.log(`Unified overlay successfully started with ${allModNames.length} mods:`, allModNames);
              console.log(`Overlay waiting for League of Legends to start...`);
              console.log(`Total active mods: ${appliedMods.size}`);
              resolve({ 
                success: true, 
                modName,
                  profilePath: modInstallPath,
                overlayActive: true,
                  appliedMods: Array.from(appliedMods.values())
                });
              }, 2000);
        });
      });

        } catch (cleanupError) {
          console.error('Cleanup error:', cleanupError);
          resolve({ success: false, error: `Failed to clean up previous mods: ${cleanupError.message}` });
        }
      }, 1000); // Give time for processes to be killed

    } catch (error) {
      console.error('Exception in inject-skin:', error);
      resolve({ success: false, error: error.message });
    }
  });
});

// Remove a specific mod
ipcMain.handle('remove-specific-mod', async (event, modPath, toolsPath, leagueGamePath) => {
  return new Promise((resolve) => {
    try {
      if (!appliedMods.has(modPath)) {
        resolve({ success: false, error: 'Mod is not currently applied' });
        return;
      }

      const modInfo = appliedMods.get(modPath);
      appliedMods.delete(modPath);

      // If no mods left, just stop overlay
      if (appliedMods.size === 0) {
        console.log('No mods left, stopping overlay...');
        const killProcess = spawn('taskkill', ['/F', '/IM', 'mod-tools.exe'], { 
          stdio: 'ignore',
          windowsHide: true 
        });
        
        setTimeout(() => {
              resolve({ 
            success: true, 
            message: `Removed ${modInfo.name}. No active mods remaining.`,
            appliedMods: []
          });
        }, 500);
        return;
      }

      // Recreate overlay with remaining mods
      const modToolsPath = path.join(toolsPath, 'mod-tools.exe');
      const gamePathToUse = leagueGamePath || 'C:\\Riot Games\\League of Legends\\Game';
      const installedDir = path.join(toolsPath, 'installed');
      const profilesDir = path.join(toolsPath, 'profiles');
      const profileName = 'RiftChanger_Unified';
      const profilePath = path.join(profilesDir, profileName);

      // Get remaining mod names
      const remainingModNames = Array.from(appliedMods.values()).map(mod => mod.name);
      console.log('Recreating overlay with remaining mods:', remainingModNames);

      // Kill existing overlay
      const killProcess = spawn('taskkill', ['/F', '/IM', 'mod-tools.exe'], { 
        stdio: 'ignore',
        windowsHide: true 
      });

      setTimeout(() => {
        // Create new overlay with remaining mods
        const overlayArgs = [
          'mkoverlay',
          installedDir,
          profilePath,
          `--game:${gamePathToUse}`,
          `--mods:${remainingModNames.join('/')}`,
          '--noTFT',
          '--ignoreConflict'
        ];

        const overlayProcess = execFile(modToolsPath, overlayArgs, { 
          timeout: 180000, // 3 minutes for overlay recreation
          killSignal: 'SIGTERM',
          maxBuffer: 1024 * 1024 * 10 // 10MB buffer for large outputs
        }, (overlayError, overlayStdout, overlayStderr) => {
          if (overlayError) {
            console.error('Failed to recreate overlay:', overlayError);
            resolve({ success: false, error: `Failed to recreate overlay: ${overlayError.message}` });
            return;
          }

          // Start new overlay
          const configPath = path.join(profilePath + '.config');
          const runProcess = spawn(modToolsPath, [
            'runoverlay',
            profilePath,
            configPath,
            `--game:${gamePathToUse}`,
            '--opts:none'
          ], { 
            detached: false,
            stdio: ['pipe', 'pipe', 'pipe']
          });

          let overlayStarted = false;
          
          runProcess.stdout.on('data', (data) => {
            const output = data.toString();
            if (output.includes('Waiting for league match to start') && !overlayStarted) {
              overlayStarted = true;
              resolve({ 
                success: true, 
                message: `Removed ${modInfo.name}. ${remainingModNames.length} mods still active.`,
                appliedMods: remainingModNames
              });
            }
          });

          setTimeout(() => {
            if (!overlayStarted) {
              resolve({ success: false, error: 'Failed to restart overlay after mod removal' });
            }
          }, 10000);
        });
      }, 1000);

    } catch (error) {
      console.error('Exception in remove-specific-mod:', error);
      resolve({ success: false, error: error.message });
    }
  });
});

// Get currently applied mods (custom mods only, official skins are handled separately)
ipcMain.handle('get-applied-mods', async () => {
  try {
    // Filter out official skins since they're managed separately in React state
    const applied = Array.from(appliedMods.entries())
      .filter(([path, info]) => !info.isOfficial) // Only return custom mods
      .map(([path, info]) => ({
        path,
        name: info.name,
        type: info.type,
        championName: info.championName
      }));
    
    return { success: true, appliedMods: applied };
  } catch (error) {
    console.error('Failed to get applied mods:', error);
    return { success: false, error: error.message, appliedMods: [] };
  }
});

// Test League of Legends path
ipcMain.handle('test-league-path', async (event, leaguePath) => {
  try {
    if (!leaguePath) {
      return { success: false, error: 'No path provided' };
    }

    const leagueExePath = path.join(leaguePath, 'League of Legends.exe');
    
    if (fs.existsSync(leagueExePath)) {
      return { success: true, message: 'League of Legends.exe found' };
    } else {
      return { success: false, error: 'League of Legends.exe not found in specified path' };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('remove-all-skins', async (event, toolsPath) => {
  return new Promise((resolve) => {
    try {
      // If toolsPath is not provided, get it from settings
      let actualToolsPath = toolsPath;
      if (!actualToolsPath) {
        actualToolsPath = store.get('cslolToolsPath');
      }
      
      console.log('Remove all skins called with toolsPath:', actualToolsPath);
      
      if (!actualToolsPath) {
        resolve({ success: false, error: 'CSLol Tools path not configured in Settings' });
        return;
      }
      
      const modToolsPath = path.join(actualToolsPath, 'mod-tools.exe');
      
      if (!fs.existsSync(modToolsPath)) {
        console.error('mod-tools.exe not found at:', modToolsPath);
        resolve({ success: false, error: 'mod-tools.exe not found in CSLol Tools path' });
        return;
      }

      console.log('Stopping CSLol Manager overlay...');
      
      // Kill any existing overlay processes
      const killProcess = spawn('taskkill', ['/F', '/IM', 'mod-tools.exe'], { 
        stdio: 'ignore',
        windowsHide: true 
      });

      setTimeout(() => {
        try {
          // Clear the installed directory to remove all mods
          const installedDir = path.join(actualToolsPath, 'installed');
          if (fs.existsSync(installedDir)) {
            fs.rmSync(installedDir, { recursive: true, force: true });
          }
          
          // Clear all RiftChanger profile directories (since each mod has its own profile now)
          const profilesDir = path.join(actualToolsPath, 'profiles');
          if (fs.existsSync(profilesDir)) {
            const profileFiles = fs.readdirSync(profilesDir);
            const riftChangerProfiles = profileFiles.filter(file => 
              file.startsWith('RiftChanger_') || file.includes('RiftChanger')
            );
            
            for (const profile of riftChangerProfiles) {
              const profilePath = path.join(profilesDir, profile);
              if (fs.existsSync(profilePath)) {
                if (fs.statSync(profilePath).isDirectory()) {
                  fs.rmSync(profilePath, { recursive: true, force: true });
                } else {
                  fs.unlinkSync(profilePath); // For .config files
                }
                console.log('Removed profile:', profile);
              }
            }
          }

          // Clear the applied mods map
          appliedMods.clear();
        
        console.log('Successfully removed active skin overlay');
        resolve({ 
          success: true, 
          message: 'All skins removed successfully. Please restart League if it was running.' 
        });
        
      } catch (cleanupError) {
        console.error('Cleanup error:', cleanupError);
        resolve({ 
          success: false, 
          error: `Failed to remove skins: ${cleanupError.message}` 
        });
      }
      }, 1000); // Give time for processes to be killed

    } catch (error) {
      console.error('Exception in remove-all-skins:', error);
      resolve({ success: false, error: error.message });
    }
  });
});

// Find chroma files for a specific champion and skin
ipcMain.handle('find-chroma-files', async (event, skinsFolder, championName, skinName) => {
  try {
    if (!fs.existsSync(skinsFolder)) {
      return { success: false, error: 'Skins folder does not exist' };
    }

    const chromaFiles = [];
    
    // Helper function to normalize names for matching
    const normalizeName = (name) => {
      if (!name) return '';
      return name
        .toLowerCase()
        .replace(/['"]/g, '') // Remove quotes
        .replace(/[\\\/]/g, '') // Remove slashes
        .replace(/\s+/g, ' ') // Normalize spaces
        .replace(/[-_]/g, ' ') // Convert dashes and underscores to spaces
        .trim();
    };

    // Try multiple possible paths for chromas
    const possiblePaths = [
      path.join(skinsFolder, championName, 'chromas', skinName),
      path.join(skinsFolder, championName, 'chromas', normalizeName(skinName)),
      path.join(skinsFolder, championName, 'chromas', skinName.replace(/\s+/g, '_')),
      path.join(skinsFolder, championName, 'chromas', skinName.replace(/\s+/g, '')),
    ];
    
    for (const chromasPath of possiblePaths) {
    if (fs.existsSync(chromasPath)) {
      const files = fs.readdirSync(chromasPath);
      
      for (const file of files) {
        if (file.endsWith('.zip') || file.endsWith('.fantome')) {
          const filePath = path.join(chromasPath, file);
          const stats = fs.statSync(filePath);
          
            // Extract chroma ID from filename if possible (try multiple patterns)
            let chromaId = null;
            
            // Try various ID extraction patterns
            const idPatterns = [
              /(\d{6})/,  // 6-digit IDs
              /(\d{5})/,  // 5-digit IDs  
              /(\d{4})/,  // 4-digit IDs
              /_(\d+)/,   // ID after underscore
              /-(\d+)/,   // ID after dash
            ];
            
            for (const pattern of idPatterns) {
              const match = file.match(pattern);
              if (match) {
                chromaId = match[1];
                break;
              }
            }
          
          chromaFiles.push({
            name: file.replace(/\.(zip|fantome)$/, ''),
            filename: file,
            path: filePath,
            size: stats.size,
              chromaId,
              normalizedName: normalizeName(file.replace(/\.(zip|fantome)$/, ''))
          });
        }
        }
        
        // If we found files in this path, break to avoid duplicates
        if (chromaFiles.length > 0) break;
      }
    }

    return { success: true, chromaFiles };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Find skin files for a specific champion
ipcMain.handle('find-skin-files', async (event, skinsFolder, championName) => {
  try {
    if (!fs.existsSync(skinsFolder)) {
      return { success: false, error: 'Skins folder does not exist' };
    }

    const skinFiles = [];
    
    // Helper function to normalize names for matching
    const normalizeName = (name) => {
      if (!name) return '';
      return name
        .toLowerCase()
        .replace(/['"]/g, '') // Remove quotes
        .replace(/[\\\/]/g, '') // Remove slashes
        .replace(/\s+/g, ' ') // Normalize spaces
        .replace(/[-_]/g, ' ') // Convert dashes and underscores to spaces
        .trim();
    };

    const championPath = path.join(skinsFolder, championName);
    
    if (fs.existsSync(championPath)) {
      const files = fs.readdirSync(championPath);
      
      for (const file of files) {
        if (file.endsWith('.zip') || file.endsWith('.fantome')) {
          const filePath = path.join(championPath, file);
          const stats = fs.statSync(filePath);
          
          skinFiles.push({
            name: file.replace(/\.(zip|fantome)$/, ''),
            filename: file,
            path: filePath,
            size: stats.size,
            normalizedName: normalizeName(file.replace(/\.(zip|fantome)$/, ''))
          });
        }
      }
    }

    return { success: true, skinFiles };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// File system operations
ipcMain.handle('watch-folder', (event, folderPath) => {
  if (global.watcher) {
    global.watcher.close();
  }

  if (folderPath && fs.existsSync(folderPath)) {
    global.watcher = chokidar.watch(folderPath, {
      ignored: /[\/\\]\./, // ignore dotfiles
      persistent: true
    });

    global.watcher.on('add', (path) => {
      mainWindow.webContents.send('file-added', path);
    });

    global.watcher.on('unlink', (path) => {
      mainWindow.webContents.send('file-removed', path);
    });

    return { success: true };
  }

  return { success: false, error: 'Invalid folder path' };
});

ipcMain.handle('delete-file', async (event, filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return { success: true };
    }
    return { success: false, error: 'File not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
  });

  // Handle webview permissions and errors
  if (contents.getType() === 'webview') {
    // Allow certain permissions for webview functionality
    contents.session.setPermissionRequestHandler((webContents, permission, callback) => {
      const allowedPermissions = ['notifications'];
      callback(allowedPermissions.includes(permission));
    });

    // Handle webview crashes gracefully
    contents.on('crashed', () => {
      console.log('Webview crashed, attempting to reload...');
    });

    contents.on('unresponsive', () => {
      console.log('Webview became unresponsive');
    });
  }
}); 

// Save uploaded mod from file data (for drag & drop or file input)
ipcMain.handle('save-uploaded-mod', async (event, fileData, fileName, folderType) => {
  return new Promise(async (resolve) => {
    try {
      if (!fileData || !fileName) {
        resolve({ success: false, error: 'Invalid file data or name' });
        return;
      }

      // Create download folders next to the executable for portability
      const appDir = getPortableDir();
      let targetFolder;
      
      if (folderType === 'fonts') {
        targetFolder = path.join(appDir, 'fonts');
      } else {
        // For skins, use default CustomSkins folder
        targetFolder = path.join(appDir, 'custom_skins', 'CustomSkins');
      }

      // Ensure folders exist with proper error handling
      try {
        if (folderType === 'fonts') {
          if (!fs.existsSync(path.join(appDir, 'fonts'))) {
            fs.mkdirSync(path.join(appDir, 'fonts'), { recursive: true });
          }
        } else {
          if (!fs.existsSync(path.join(appDir, 'custom_skins'))) {
            fs.mkdirSync(path.join(appDir, 'custom_skins'), { recursive: true });
          }
          if (!fs.existsSync(targetFolder)) {
            fs.mkdirSync(targetFolder, { recursive: true });
          }
        }
      } catch (dirError) {
        console.error('Failed to create directories:', dirError);
        resolve({ success: false, error: `Failed to create folder: ${dirError.message}` });
        return;
      }

      // Generate safe filename
      const safeFilename = fileName.replace(/[^a-zA-Z0-9\s\-_.]/g, '').trim();
      const finalFilename = safeFilename.endsWith('.fantome') ? safeFilename : safeFilename + '.fantome';
      const filePath = path.join(targetFolder, finalFilename);
      
      // Check if file already exists
      if (fs.existsSync(filePath)) {
        resolve({ 
          success: false, 
          error: 'File already exists',
          alreadyExists: true,
          filePath 
        });
        return;
      }

      console.log(`Saving uploaded file ${fileName} to ${filePath}`);

      // Convert ArrayBuffer to Buffer and write to file
      const buffer = Buffer.from(fileData);
      fs.writeFileSync(filePath, buffer);

      // Get file stats
      const stats = fs.statSync(filePath);
      
      console.log(`Successfully saved: ${finalFilename}`);
      resolve({
        success: true,
        message: `Successfully uploaded ${fileName}`,
        filePath,
        modData: {
          name: fileName.replace('.fantome', ''),
          filename: finalFilename,
          path: filePath,
          size: stats.size,
          championName: folderType === 'fonts' ? null : 'CustomSkins',
          uploadedAt: new Date().toISOString(),
          category: folderType === 'fonts' ? 'font' : 'champion_skin'
        }
      });

    } catch (error) {
      console.error('Exception in save-uploaded-mod:', error);
      resolve({ success: false, error: error.message });
    }
  });
});

// Upload a manual .fantome file
ipcMain.handle('upload-manual-fantome', async (event, uploadData) => {
  return new Promise(async (resolve) => {
    try {
      const { filePath, type, championName, customName } = uploadData;
      
      if (!fs.existsSync(filePath)) {
        resolve({ success: false, error: 'Source file does not exist' });
        return;
      }

      // Create download folders next to the executable for portability
      const appDir = getPortableDir();
      let targetFolder;
      
      if (type === 'font') {
        targetFolder = path.join(appDir, 'fonts');
      } else {
        const champFolderName = championName || 'CustomSkins';
        targetFolder = path.join(appDir, 'custom_skins', champFolderName);
      }

      // Ensure folders exist with proper error handling
      try {
        if (type === 'font') {
          if (!fs.existsSync(path.join(appDir, 'fonts'))) {
            fs.mkdirSync(path.join(appDir, 'fonts'), { recursive: true });
          }
        } else {
          if (!fs.existsSync(path.join(appDir, 'custom_skins'))) {
            fs.mkdirSync(path.join(appDir, 'custom_skins'), { recursive: true });
          }
          if (!fs.existsSync(targetFolder)) {
            fs.mkdirSync(targetFolder, { recursive: true });
          }
        }
      } catch (dirError) {
        console.error('Failed to create directories:', dirError);
        resolve({ success: false, error: `Failed to create folder: ${dirError.message}` });
        return;
      }

      // Generate filename
      const originalName = path.basename(filePath, '.fantome');
      const finalName = customName || originalName;
      const cleanName = finalName.replace(/[^a-zA-Z0-9\s\-_.]/g, '').trim();
      const filename = cleanName + '.fantome';
      const targetPath = path.join(targetFolder, filename);
      
      // Check if file already exists
      if (fs.existsSync(targetPath)) {
        resolve({ 
          success: false, 
          error: 'File already exists in target location',
          alreadyExists: true,
          targetPath 
        });
        return;
      }

      // Copy the file
      console.log(`Copying ${filePath} to ${targetPath}`);
      fs.copyFileSync(filePath, targetPath);

      // Get file stats
      const stats = fs.statSync(targetPath);
      
      resolve({
        success: true,
        message: `Successfully uploaded ${finalName}`,
        filePath: targetPath,
        modData: {
          name: finalName,
          filename: filename,
          path: targetPath,
          size: stats.size,
          championName: type === 'font' ? null : (championName || 'CustomSkins'),
          uploadedAt: new Date().toISOString(),
          category: type === 'font' ? 'font' : 'champion_skin'
        }
      });

    } catch (error) {
      console.error('Exception in upload-manual-fantome:', error);
      resolve({ 
        success: false, 
        error: error.message 
      });
    }
  });
});

// Download a mod from Runeforge
ipcMain.handle('download-runeforge-mod', async (event, modData) => {
  return new Promise(async (resolve) => {
    try {
      const { id, name, downloadUrl, folderType, championName, filename } = modData;
      

      
      if (!downloadUrl) {
        resolve({ success: false, error: 'No download URL provided' });
        return;
      }

      // Create download folders next to the executable for portability (same as upload)
      const appDir = getPortableDir();
      let targetFolder;
      
      if (folderType === 'fonts') {
        targetFolder = path.join(appDir, 'fonts');
      } else {
        // For skins, use champion name or default to CustomSkins
        const champFolderName = championName || 'CustomSkins';
        targetFolder = path.join(appDir, 'custom_skins', champFolderName);
      }

      // Ensure folders exist with proper error handling
      try {
        if (folderType === 'fonts') {
          if (!fs.existsSync(path.join(appDir, 'fonts'))) {
            fs.mkdirSync(path.join(appDir, 'fonts'), { recursive: true });
          }
        } else {
          if (!fs.existsSync(path.join(appDir, 'custom_skins'))) {
            fs.mkdirSync(path.join(appDir, 'custom_skins'), { recursive: true });
          }
          if (!fs.existsSync(targetFolder)) {
            fs.mkdirSync(targetFolder, { recursive: true });
          }
        }
      } catch (dirError) {
        console.error('Failed to create directories:', dirError);
        resolve({ success: false, error: `Failed to create folder: ${dirError.message}` });
        return;
      }

      // Generate safe filename
      const safeFilename = filename.replace(/[^a-zA-Z0-9\s\-_.]/g, '').trim();
      const finalFilename = safeFilename.endsWith('.fantome') ? safeFilename : safeFilename + '.fantome';
      const filePath = path.join(targetFolder, finalFilename);
      
      // Check if file already exists
      if (fs.existsSync(filePath)) {
        resolve({ 
          success: false, 
          error: 'File already exists',
          alreadyExists: true,
          filePath 
        });
        return;
      }



      // Import axios for HTTP requests
      const axios = require('axios');
      
      try {
        // Download the file with proper headers and timeout
        const response = await axios({
          method: 'GET',
          url: downloadUrl,
          responseType: 'stream',
          timeout: 60000, // 60 seconds timeout
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/octet-stream,*/*'
          }
        });

        // Create write stream
        const writer = fs.createWriteStream(filePath);
        
        // Pipe the response to the file
        response.data.pipe(writer);

        writer.on('finish', () => {
          resolve({
            success: true,
            message: `Successfully downloaded ${name}`,
            filePath,
            modData: {
              id,
              name,
              championName,
              filename: finalFilename,
              path: filePath,
              downloadedAt: new Date().toISOString(),
              category: folderType === 'fonts' ? 'font' : 'champion_skin'
            }
          });
        });

        writer.on('error', (writeError) => {
          console.error('Failed to write file:', writeError);
          
          // Clean up partial file
          if (fs.existsSync(filePath)) {
            try {
              fs.unlinkSync(filePath);
            } catch (cleanupError) {
              console.error('Failed to clean up partial file:', cleanupError);
            }
          }
          
          resolve({
            success: false,
            error: `Failed to save file: ${writeError.message}`
          });
        });

        // Handle download errors
        response.data.on('error', (downloadError) => {
          console.error('Download stream error:', downloadError);
          
          // Clean up partial file
          if (fs.existsSync(filePath)) {
            try {
              fs.unlinkSync(filePath);
            } catch (cleanupError) {
              console.error('Failed to clean up partial file:', cleanupError);
            }
          }
          
          resolve({
            success: false,
            error: `Download failed: ${downloadError.message}`
          });
        });

      } catch (networkError) {
        console.error('Network error:', networkError);
        resolve({
          success: false,
          error: `Network error: ${networkError.message}`
        });
      }

    } catch (error) {
      console.error('Exception in download-runeforge-mod:', error);
      resolve({ success: false, error: error.message });
    }
  });
});

// Scan downloaded Runeforge mods
ipcMain.handle('scan-downloaded-mods', async (event, folderType = 'custom_skins') => {
  try {
    const appDir = getPortableDir();
    let scanPath;
    
    console.log(`🔍 Scanning mods for folder type: ${folderType}`);
    
    if (folderType === 'fonts') {
      scanPath = path.join(appDir, 'fonts');
    } else if (folderType === 'custom_maps') {
      scanPath = path.join(appDir, 'custom_maps');
    } else {
      scanPath = path.join(appDir, 'custom_skins');
    }

    console.log(`📂 Scanning path: ${scanPath}`);
    console.log(`📁 Directory exists: ${fs.existsSync(scanPath)}`);

    if (!fs.existsSync(scanPath)) {
      console.log(`⚠️ Directory ${scanPath} does not exist, returning empty list`);
      return { success: true, mods: [] };
    }

    const mods = [];

    if (folderType === 'fonts') {
      // Scan fonts directory
      const fontFiles = fs.readdirSync(scanPath)
        .filter(file => file.endsWith('.fantome'))
        .map(file => {
          const filePath = path.join(scanPath, file);
          const stats = fs.statSync(filePath);
          
          return {
            name: file.replace('.fantome', ''),
            filename: file,
            path: filePath,
            size: stats.size,
            downloadedAt: stats.mtime,
            category: 'font',
            type: 'font' // Add type for search filtering
          };
        });
      
      mods.push(...fontFiles);
    } else if (folderType === 'custom_maps') {
      // Scan maps directory
      const mapFiles = fs.readdirSync(scanPath)
        .filter(file => file.endsWith('.fantome'))
        .map(file => {
          const filePath = path.join(scanPath, file);
          const stats = fs.statSync(filePath);
          
          return {
            name: file.replace('.fantome', ''),
            filename: file,
            path: filePath,
            size: stats.size,
            downloadedAt: stats.mtime,
            category: 'map_skin',
            type: 'map' // Add type for search filtering
          };
        });
      
      mods.push(...mapFiles);
    } else {
      // Scan custom skins directory - same as fonts and maps, just direct files
      const skinFiles = fs.readdirSync(scanPath)
        .filter(file => file.endsWith('.fantome'))
        .map(file => {
          const filePath = path.join(scanPath, file);
          const stats = fs.statSync(filePath);
          
          return {
            name: file.replace('.fantome', ''),
            filename: file,
            path: filePath,
            size: stats.size,
            downloadedAt: stats.mtime,
            category: 'champion_skin',
            type: 'skin' // Add type for search filtering
          };
        });
      
      mods.push(...skinFiles);
    }

    console.log(`✅ Scan completed for ${folderType}: Found ${mods.length} mods`);
    if (mods.length > 0) {
      console.log(`📋 Mods found: ${mods.map(m => m.filename).join(', ')}`);
    }
    
    return { success: true, mods };
  } catch (error) {
    console.error('Failed to scan downloaded mods:', error);
    return { success: false, error: error.message, mods: [] };
  }
});

// Delete a downloaded mod
ipcMain.handle('delete-downloaded-mod', async (event, modPath) => {
  try {
    if (fs.existsSync(modPath)) {
      fs.unlinkSync(modPath);
      return { success: true, message: 'Mod deleted successfully' };
    } else {
      return { success: false, error: 'File not found' };
    }
  } catch (error) {
    console.error('Failed to delete mod:', error);
    return { success: false, error: error.message };
  }
});

// Download GitHub repository with progress tracking
ipcMain.handle('download-github-repo', async (event, repoData) => {
  return new Promise(async (resolve) => {
    try {
      const { repoUrl, repoName, targetType } = repoData; // targetType: 'cslol-manager' or 'lol-skins'
      
      if (!repoUrl) {
        resolve({ success: false, error: 'No repository URL provided' });
        return;
      }

      // Get app directory for portable installation
      const appDir = getPortableDir();
      const downloadDir = path.join(appDir, 'temp_downloads');
      
      // Ensure temp download directory exists
      if (!fs.existsSync(downloadDir)) {
        fs.mkdirSync(downloadDir, { recursive: true });
      }

      // Generate download URL for latest release
      let downloadUrl;
      if (repoUrl.includes('github.com')) {
        // Convert GitHub repo URL to zip download URL
        const repoPath = repoUrl.replace('https://github.com/', '').replace('.git', '');
        downloadUrl = `https://github.com/${repoPath}/archive/refs/heads/main.zip`;
      } else {
        resolve({ success: false, error: 'Only GitHub repositories are supported' });
        return;
      }

      const zipFileName = `${repoName}-${Date.now()}.zip`;
      const zipFilePath = path.join(downloadDir, zipFileName);
      


      // Import axios for HTTP requests
      const axios = require('axios');
      
      try {
        // Start download with progress tracking
        const response = await axios({
          method: 'GET',
          url: downloadUrl,
          responseType: 'stream',
          timeout: 300000, // 5 minutes timeout
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/zip,application/octet-stream,*/*'
          },
          onDownloadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const progress = Math.round((progressEvent.loaded / progressEvent.total) * 50); // Use 50% for download
              // Send progress update to renderer
              event.sender.send('github-download-progress', { 
                repoName, 
                progress, 
                stage: 'downloading' 
              });
            }
          }
        });

        // Create write stream for zip file
        const writer = fs.createWriteStream(zipFilePath);
        let downloadedBytes = 0;
        const totalBytes = parseInt(response.headers['content-length']) || 0;

        // Track download progress
        response.data.on('data', (chunk) => {
          downloadedBytes += chunk.length;
          if (totalBytes > 0) {
            const progress = Math.round((downloadedBytes / totalBytes) * 50); // 50% for download
            event.sender.send('github-download-progress', { 
              repoName, 
              progress, 
              stage: 'downloading' 
            });
          }
        });

        // Pipe the response to the file
        response.data.pipe(writer);

        writer.on('finish', async () => {
          
          // Update progress to 60% - extraction starting
          event.sender.send('github-download-progress', { 
            repoName, 
            progress: 60, 
            stage: 'extracting' 
          });

          try {
            // Extract the zip file
            const zip = new AdmZip(zipFilePath);
            const entries = zip.getEntries();
            
            if (entries.length === 0) {
              throw new Error('Downloaded archive is empty');
            }

            // Determine target directory based on repo type
            let targetDir;
            if (targetType === 'cslol-manager') {
              targetDir = path.join(appDir, 'cslol-manager');
            } else if (targetType === 'lol-skins') {
              targetDir = path.join(appDir, 'lol-skins-main');
            } else {
              throw new Error('Unknown target type');
            }

            // Remove existing directory if it exists
            if (fs.existsSync(targetDir)) {
              fs.rmSync(targetDir, { recursive: true, force: true });
            }

            // Create target directory
            fs.mkdirSync(targetDir, { recursive: true });

            // Progress tracking for extraction
            let extractedCount = 0;
            const totalEntries = entries.length;

            // Extract all files
            entries.forEach((entry) => {
              if (!entry.isDirectory) {
                // Remove the root folder from the entry path (e.g., "repo-main/file.txt" -> "file.txt")
                const entryPath = entry.entryName;
                const pathParts = entryPath.split('/');
                pathParts.shift(); // Remove the first directory (repo-main)
                const relativePath = pathParts.join('/');
                
                if (relativePath) {
                  const targetPath = path.join(targetDir, relativePath);
                  const targetDirPath = path.dirname(targetPath);
                  
                  // Ensure directory exists
                  if (!fs.existsSync(targetDirPath)) {
                    fs.mkdirSync(targetDirPath, { recursive: true });
                  }
                  
                  // Extract file
                  fs.writeFileSync(targetPath, entry.getData());
                }
              }
              
              extractedCount++;
              const extractProgress = 60 + Math.round((extractedCount / totalEntries) * 30); // 60-90%
              event.sender.send('github-download-progress', { 
                repoName, 
                progress: extractProgress, 
                stage: 'extracting' 
              });
            });

            // Update progress to 95% - cleaning up
            event.sender.send('github-download-progress', { 
              repoName, 
              progress: 95, 
              stage: 'finalizing' 
            });

            // Clean up zip file
            if (fs.existsSync(zipFilePath)) {
              fs.unlinkSync(zipFilePath);
            }

            // Clean up temp directory if empty
            try {
              if (fs.readdirSync(downloadDir).length === 0) {
                fs.rmdirSync(downloadDir);
              }
            } catch (cleanupError) {
              // Ignore cleanup errors
              console.warn('Failed to clean up temp directory:', cleanupError);
            }

            // Complete progress
            event.sender.send('github-download-progress', { 
              repoName, 
              progress: 100, 
              stage: 'complete' 
            });


            resolve({
              success: true,
              message: `Successfully downloaded and extracted ${repoName}`,
              targetPath: targetDir,
              extractedFiles: extractedCount
            });

          } catch (extractError) {
            console.error('Extraction error:', extractError);
            
            // Clean up zip file
            if (fs.existsSync(zipFilePath)) {
              try {
                fs.unlinkSync(zipFilePath);
              } catch (cleanupError) {
                console.error('Failed to clean up zip file:', cleanupError);
              }
            }
            
            resolve({
              success: false,
              error: `Failed to extract archive: ${extractError.message}`
            });
          }
        });

        writer.on('error', (writeError) => {
          console.error('Failed to write file:', writeError);
          
          // Clean up partial file
          if (fs.existsSync(zipFilePath)) {
            try {
              fs.unlinkSync(zipFilePath);
            } catch (cleanupError) {
              console.error('Failed to clean up partial file:', cleanupError);
            }
          }
          
          resolve({
            success: false,
            error: `Failed to save file: ${writeError.message}`
          });
        });

        // Handle download errors
        response.data.on('error', (downloadError) => {
          console.error('Download stream error:', downloadError);
          
          // Clean up partial file
          if (fs.existsSync(zipFilePath)) {
            try {
              fs.unlinkSync(zipFilePath);
            } catch (cleanupError) {
              console.error('Failed to clean up partial file:', cleanupError);
            }
          }
          
          resolve({
            success: false,
            error: `Download failed: ${downloadError.message}`
          });
        });

      } catch (networkError) {
        console.error('Network error:', networkError);
        resolve({
          success: false,
          error: `Network error: ${networkError.message}`
        });
      }

    } catch (error) {
      console.error('Exception in download-github-repo:', error);
      resolve({ success: false, error: error.message });
    }
  });
});

// Get download folders info
ipcMain.handle('get-download-folders-info', async () => {
  try {
    const appDir = getPortableDir();
    const customSkinsPath = path.join(appDir, 'custom_skins');
    const fontsPath = path.join(appDir, 'fonts');

    const info = {
      baseDownloadPath: appDir,
      customSkinsPath,
      fontsPath,
      customSkinsExists: fs.existsSync(customSkinsPath),
      fontsExists: fs.existsSync(fontsPath)
    };

    // Count files in each directory
    if (info.customSkinsExists) {
      let skinCount = 0;
      const champFolders = fs.readdirSync(customSkinsPath, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory());
      
      for (const folder of champFolders) {
        const champPath = path.join(customSkinsPath, folder.name);
        const files = fs.readdirSync(champPath).filter(file => file.endsWith('.fantome'));
        skinCount += files.length;
      }
      info.customSkinsCount = skinCount;
    } else {
      info.customSkinsCount = 0;
    }

    if (info.fontsExists) {
      const fontFiles = fs.readdirSync(fontsPath).filter(file => file.endsWith('.fantome'));
      info.fontsCount = fontFiles.length;
    } else {
      info.fontsCount = 0;
    }

    return { success: true, info };
  } catch (error) {
    console.error('Failed to get download folders info:', error);
    return { success: false, error: error.message };
  }
});

// Runeforge API handlers to bypass CORS restrictions
ipcMain.handle('runeforge-fetch-champion-skins', async (event, page = 1, limit = 20, searchTerm = '') => {
  try {
    const axios = require('axios');
    
    const params = new URLSearchParams({
      'categories[0]': 'champion_skin',
      page: page.toString(),
      limit: limit.toString(),
      ...(searchTerm && { search: searchTerm })
    });

    const response = await axios.get(`https://runeforge.io/api/mods?${params}`, {
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RiftChanger/1.0.0'
      }
    });
    
    if (response.data && response.data.mods) {
      const processedMods = response.data.mods.map(mod => ({
        id: mod.id,
        name: mod.name || mod.title,
        description: mod.description || mod.summary,
        author: mod.author?.name || mod.creator || 'Unknown',
        downloads: mod.download_count || mod.downloads || 0,
        rating: mod.rating || mod.score || 0,
        imageUrl: mod.image_url || mod.preview_image,
        downloadUrl: mod.download_url || mod.file_url,
        fileSize: mod.file_size || 0,
        championName: extractChampionName(mod.name || mod.title),
        category: 'champion_skin'
      }));

      return {
        success: true,
        mods: processedMods,
        totalPages: Math.ceil((response.data.total || processedMods.length) / limit),
        currentPage: page
      };
    }

    return {
      success: false,
      error: 'Invalid API response structure',
      mods: [],
      totalPages: 1
    };

  } catch (error) {
    console.error('Failed to fetch champion skins:', error);
    
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return {
        success: false,
        error: 'Runeforge API is currently unavailable. Please try again later.',
        mods: [],
        totalPages: 1
      };
    }

    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch skins from Runeforge',
      mods: [],
      totalPages: 1
    };
  }
});

ipcMain.handle('runeforge-fetch-fonts', async (event, page = 1, limit = 20, searchTerm = '') => {
  try {
    const axios = require('axios');
    
    const params = new URLSearchParams({
      'categories[0]': 'font',
      page: page.toString(),
      limit: limit.toString(),
      ...(searchTerm && { search: searchTerm })
    });

    const response = await axios.get(`https://runeforge.io/api/mods?${params}`, {
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RiftChanger/1.0.0'
      }
    });
    
    if (response.data && response.data.mods) {
      const processedMods = response.data.mods.map(mod => ({
        id: mod.id,
        name: mod.name || mod.title,
        description: mod.description || mod.summary,
        author: mod.author?.name || mod.creator || 'Unknown',
        downloads: mod.download_count || mod.downloads || 0,
        rating: mod.rating || mod.score || 0,
        imageUrl: mod.image_url || mod.preview_image,
        downloadUrl: mod.download_url || mod.file_url,
        fileSize: mod.file_size || 0,
        category: 'font'
      }));

      return {
        success: true,
        mods: processedMods,
        totalPages: Math.ceil((response.data.total || processedMods.length) / limit),
        currentPage: page
      };
    }

    return {
      success: false,
      error: 'Invalid API response structure',
      mods: [],
      totalPages: 1
    };

  } catch (error) {
    console.error('Failed to fetch fonts:', error);
    
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return {
        success: false,
        error: 'Runeforge API is currently unavailable. Please try again later.',
        mods: [],
        totalPages: 1
      };
    }

    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Failed to fetch fonts from Runeforge',
      mods: [],
      totalPages: 1
    };
  }
});


// Enhanced download context handlers
ipcMain.handle('set-download-context', async (event, context) => {
  try {
    currentDownloadContext = context || 'general';
    console.log('📝 Download context set to:', currentDownloadContext);
    return { success: true, context: currentDownloadContext };
  } catch (error) {
    console.error('Failed to set download context:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('clear-download-context', async (event) => {
  try {
    currentDownloadContext = 'general';
    console.log('🧹 Download context cleared');
    return { success: true };
  } catch (error) {
    console.error('Failed to clear download context:', error);
    return { success: false, error: error.message };
  }
});

// Helper function for extracting champion names
function extractChampionName(title) {
  if (!title) return 'Unknown';
  
  const patterns = [
    /^([A-Za-z']+)\s+[-–—]\s+/, // "Ahri - Skin Name"
    /^([A-Za-z']+)\s+\|/, // "Ahri | Skin Name"
    /^([A-Za-z']+)\s+:/, // "Ahri: Skin Name"
    /^([A-Za-z']+)\s+\(/, // "Ahri (Skin Name)"
    /^([A-Za-z']+)\s+Skin/, // "Ahri Skin"
    /^([A-Za-z']+)\s+[A-Z]/ // "Ahri SkinName"
  ];

  for (const pattern of patterns) {
    const match = title.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  const firstWord = title.split(' ')[0];
  if (firstWord && firstWord.length > 2) {
    return firstWord;
  }

        return 'Unknown';
}

// Window control handlers
ipcMain.handle('minimize-window', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.handle('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('close-window', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});

// Get applied skins/mods for tracking
ipcMain.handle('get-applied-skins', async () => {
  try {
    return { 
      success: true, 
      appliedMods: Array.from(appliedMods.values()) 
    };
  } catch (error) {
    console.error('Failed to get applied skins:', error);
    return { success: false, error: error.message };
  }
});

// License storage handlers
ipcMain.handle('store-get', (event, key) => {
  try {
    return store.get(key);
  } catch (error) {
    console.error('Error getting store value:', error);
    return null;
  }
});

ipcMain.handle('store-set', (event, key, value) => {
  try {
    store.set(key, value);
    return true;
  } catch (error) {
    console.error('Error setting store value:', error);
    return false;
  }
});

ipcMain.handle('store-delete', (event, key) => {
  try {
    store.delete(key);
    return true;
  } catch (error) {
    console.error('Error deleting store value:', error);
    return false;
  }
});

ipcMain.handle('store-clear', () => {
  try {
    store.clear();
    return true;
  } catch (error) {
    console.error('Error clearing store:', error);
    return false;
  }
});

// Single instance enforcement - prevent multiple app instances
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  // Another instance is running, quit this one
  app.quit();
} else {
  // Handle second instance attempt
  app.on('second-instance', () => {
    // Someone tried to run a second instance, focus our window instead
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
      mainWindow.show();
    }
  });
}

// Remove the duplicate app.whenReady() call - the main one is at line 613

// Repository download handler - Updated with correct GitHub URLs
ipcMain.handle('download-repository', async (event, repoType) => {
  try {
    console.log('📥 Starting repository download for:', repoType);
    
    const repositories = {
      'cslol-manager': {
        url: 'https://github.com/LeagueToolkit/cslol-manager/releases/download/2025-06-26-a2fb470/cslol-manager.zip',
        repoName: 'cslol-manager',
        extractFolder: 'cslol-manager-2025-06-26-a2fb470',
        finalFolder: 'cslol-manager'
      },
      'lol-skins': {
        url: 'https://github.com/darkseal-org/lol-skins/archive/refs/heads/main.zip',
        repoName: 'lol-skins', 
        extractFolder: 'lol-skins-main',
        finalFolder: 'lol-skins-main'
      }
    };

    const repoData = repositories[repoType];
    if (!repoData) {
      console.error('❌ Unknown repository type:', repoType);
      return { success: false, error: 'Unknown repository type' };
    }

    // Get the portable directory next to the executable
    const portableDir = getPortableDir();
    console.log('📁 Downloading to portable directory:', portableDir);
    const downloadPath = path.join(portableDir, `${repoData.repoName}.zip`);
    const extractPath = path.join(portableDir, repoData.finalFolder);

    // Check if already exists and remove for re-download
    if (fs.existsSync(extractPath)) {
      console.log('ℹ️ Repository already exists, removing for re-download:', extractPath);
      try {
        fs.rmSync(extractPath, { recursive: true, force: true });
        console.log('✅ Existing repository removed successfully');
      } catch (removeError) {
        console.warn('⚠️ Could not remove existing repository:', removeError.message);
      }
    }

    // Ensure portable directory exists
    if (!fs.existsSync(portableDir)) {
      console.log('📁 Creating portable directory:', portableDir);
      fs.mkdirSync(portableDir, { recursive: true });
    }

    console.log('📊 Starting download progress...');
    event.sender.send('download-progress', { repoType, progress: 0, status: 'starting' });

    // Download the repository
    console.log('🌐 Downloading from:', repoData.url);
    const response = await axios({
      method: 'GET',
      url: repoData.url,
      responseType: 'stream',
      timeout: 300000, // 5 minute timeout
      headers: {
        'User-Agent': 'RiftChanger/1.0.0',
        'Accept': 'application/vnd.github.v3+json'
      }
    });

    const totalLength = parseInt(response.headers['content-length'], 10);
    let downloadedLength = 0;

    const writer = fs.createWriteStream(downloadPath);
    
    response.data.on('data', (chunk) => {
      downloadedLength += chunk.length;
      const progress = totalLength ? Math.round((downloadedLength / totalLength) * 70) : 0; // 70% for download
      event.sender.send('download-progress', { repoType, progress, status: 'downloading' });
    });

    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on('finish', resolve);
      writer.on('error', reject);
    });

    event.sender.send('download-progress', { repoType, progress: 75, status: 'extracting' });

    // Extract the zip file
    console.log('📦 Extracting archive...');
    const AdmZip = require('adm-zip');
    const zip = new AdmZip(downloadPath);
    
    // Extract to temporary directory first
    const tempExtractPath = path.join(portableDir, 'temp_extract');
    zip.extractAllTo(tempExtractPath, true);

    event.sender.send('download-progress', { repoType, progress: 90, status: 'organizing' });

    // Move the extracted folder to final location
    const extractedFolder = path.join(tempExtractPath, repoData.extractFolder);
    console.log('📁 Looking for extracted folder:', extractedFolder);
    if (fs.existsSync(extractedFolder)) {
      // Move to final location
      console.log('📁 Moving to final location:', extractPath);
      fs.renameSync(extractedFolder, extractPath);
    } else {
      // Fallback: move the entire temp folder contents
      console.log('📁 Using fallback: moving entire temp folder');
      fs.renameSync(tempExtractPath, extractPath);
    }

    // Clean up
    try {
      if (fs.existsSync(downloadPath)) {
        fs.unlinkSync(downloadPath); // Remove zip file
      }
      if (fs.existsSync(tempExtractPath)) {
        fs.rmSync(tempExtractPath, { recursive: true, force: true }); // Remove temp folder
      }
    } catch (cleanupError) {
      console.warn('Cleanup warning:', cleanupError.message);
    }

    console.log('✅ Download completed successfully!');
    event.sender.send('download-progress', { repoType, progress: 100, status: 'completed' });

    // For cslol-manager, automatically save the path
    if (repoType === 'cslol-manager') {
      const cslolToolsPath = path.join(extractPath, 'cslol-tools');
      console.log('🔍 Looking for cslol-tools path:', cslolToolsPath);
      if (fs.existsSync(cslolToolsPath)) {
        console.log('✅ CSLol tools found, auto-saving path');
        // CRITICAL FIX: Actually save the path to store
        store.set('cslolToolsPath', cslolToolsPath);
        console.log('💾 Saved cslolToolsPath to store:', cslolToolsPath);
        return { 
          success: true, 
          message: `${repoData.repoName} downloaded successfully and path saved automatically`,
          suggestedPath: cslolToolsPath,
          extractPath: extractPath,
          autoSaved: true
        };
      } else {
        console.log('⚠️ CSLol tools folder not found in expected location');
      }
    }

    // For lol-skins, automatically save the path
    if (repoType === 'lol-skins') {
      const skinsPath = path.join(extractPath, 'skins');
      console.log('🔍 Looking for skins path:', skinsPath);
      if (fs.existsSync(skinsPath)) {
        console.log('✅ Skins folder found, auto-saving path');
        // CRITICAL FIX: Actually save the path to store
        store.set('skinsFolder', skinsPath);
        console.log('💾 Saved skinsFolder to store:', skinsPath);
        return { 
          success: true, 
          message: `${repoData.repoName} downloaded successfully and path saved automatically`,
          suggestedPath: skinsPath,
          extractPath: extractPath,
          autoSaved: true
        };
      } else {
        console.log('⚠️ Skins folder not found in expected location');
      }
    }

    return { 
      success: true, 
      message: `${repoData.repoName} downloaded and extracted successfully to ${portableDir}`,
      extractPath: extractPath
    };

  } catch (error) {
    console.error('❌ Repository download failed:', error);
    
    // Clean up on error
    try {
      const portableDir = getPortableDir();
      const repositories = {
        'cslol-manager': { repoName: 'cslol-manager' },
        'lol-skins': { repoName: 'lol-skins' }
      };
      const repoData = repositories[repoType];
      if (repoData) {
        const downloadPath = path.join(portableDir, `${repoData.repoName}.zip`);
        if (fs.existsSync(downloadPath)) {
          console.log('🧹 Cleaning up partial download:', downloadPath);
          fs.unlinkSync(downloadPath);
        }
        
        // Also clean up temp extraction directory
        const tempExtractPath = path.join(portableDir, 'temp_extract');
        if (fs.existsSync(tempExtractPath)) {
          console.log('🧹 Cleaning up temp extraction folder');
          fs.rmSync(tempExtractPath, { recursive: true, force: true });
        }
      }
    } catch (cleanupError) {
      console.warn('⚠️ Cleanup error (non-critical):', cleanupError.message);
    }

    event.sender.send('download-progress', { repoType, progress: 0, status: 'failed' });

    return { 
      success: false, 
      error: error.response?.data?.message || error.message || 'Download failed' 
    };
  }
});



// Open external URL in default browser
ipcMain.handle('open-external-url', async (event, url) => {
  try {
    await shell.openExternal(url);
    return { success: true };
  } catch (error) {
    console.error('Failed to open external URL:', error);
    return { success: false, error: error.message };
  }
});

// Hardware ID generation - moved from preload script
ipcMain.handle('generate-hwid', () => {
  try {
    const os = require('os');
    const crypto = require('crypto');
    
    const machineId = [
      os.hostname(),
      os.platform(),
      os.arch(),
      os.cpus()[0].model,
      process.env.PROCESSOR_IDENTIFIER || 'unknown',
      process.env.COMPUTERNAME || os.hostname(),
      process.env.USERNAME || 'user',
      os.totalmem(),
      Object.keys(os.networkInterfaces()).length || 'unknown'
    ].join('|');

    const hash = crypto.createHash('sha256').update(machineId).digest('hex');
    return `HWID-${hash.substring(0, 32).toUpperCase()}`;
  } catch (error) {
    console.error('Error generating HWID:', error);
    // Fallback HWID generation
    const crypto = require('crypto');
    const fallback = `FALLBACK-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    return crypto.createHash('sha256').update(fallback).digest('hex').substring(0, 32).toUpperCase();
  }
});

// Check tools availability in executable directory only
ipcMain.handle('check-tools-availability', async () => {
  try {
    const exeDir = getPortableDir();
    console.log('🔍 Checking tools availability in exe directory:', exeDir);
    
    const availability = {
      'cslol-manager': false,
      'lol-skins': false
    };
    
    // Check CSLol Manager - look in exe_dir/cslol-manager/cslol-manager/cslol-tools
    const cslolManagerPath = path.join(exeDir, 'cslol-manager', 'cslol-manager');
    const cslolToolsPath = path.join(cslolManagerPath, 'cslol-tools');
    
    if (fs.existsSync(cslolToolsPath)) {
      availability['cslol-manager'] = true;
      console.log('✅ CSLol Manager found at:', cslolToolsPath);
    } else {
      console.log('❌ CSLol Manager not found at:', cslolToolsPath);
    }
    
    // Check LOL Skins - only look in exe_dir/lol-skins-main
    const lolSkinsPath = path.join(exeDir, 'lol-skins-main');
    
    if (fs.existsSync(lolSkinsPath)) {
      availability['lol-skins'] = true;
      console.log('✅ LOL Skins found at:', lolSkinsPath);
    } else {
      console.log('❌ LOL Skins not found at:', lolSkinsPath);
    }
    
    console.log('📋 Tools availability:', availability);
    return availability;
  } catch (error) {
    console.error('❌ Failed to check tools availability:', error);
    return {
      'cslol-manager': false,
      'lol-skins': false
    };
  }
});