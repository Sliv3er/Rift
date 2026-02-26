const { contextBridge, ipcRenderer } = require('electron');

console.log('🚀 PRELOAD SCRIPT STARTING...');

// Helper function to wrap IPC calls with error handling
function wrapIPC(channel, ...args) {
  console.log(`🔄 IPC Call: ${channel}`, args);
  return ipcRenderer.invoke(channel, ...args)
    .then(result => {
      console.log(`✅ IPC Success: ${channel}`, result);
      return result;
    })
    .catch(error => {
      console.error(`❌ IPC Error: ${channel}`, error);
      throw error;
    });
}

// Create the electronAPI object with ALL required functions
const electronAPI = {
  // Settings and paths
  getSettings: () => wrapIPC('get-settings'),
  saveSettings: (settings) => wrapIPC('save-settings', settings),
  setSetting: (key, value) => wrapIPC('set-setting', key, value),
  getDefaultPaths: () => wrapIPC('get-default-paths'),
  selectLeaguePath: () => wrapIPC('select-league-path'),
  selectFolder: () => {
    console.log('📁 SELECT FOLDER CALLED');
    return wrapIPC('select-folder');
  },
  selectFile: (filters) => wrapIPC('select-file', filters),
  testLeaguePath: (leaguePath) => wrapIPC('test-league-path', leaguePath),
  
  // CSLol Tools operations
  scanChampions: () => wrapIPC('scan-champions'),
  scanCustomSkins: () => wrapIPC('scan-custom-skins'),
  scanChromas: (skinsFolder) => wrapIPC('scan-chromas', skinsFolder),
  scanSkinsFolder: (folderPath) => wrapIPC('scan-skins-folder', folderPath),
  injectSkin: (championName, skinName, skinPath, chromaName, isOfficialSkin) => 
    wrapIPC('inject-skin', championName, skinName, skinPath, chromaName, isOfficialSkin),
  removeAllSkins: (toolsPath) => wrapIPC('remove-all-skins', toolsPath),
  getAppliedSkins: () => wrapIPC('get-applied-skins'),
  getAppliedMods: () => wrapIPC('get-applied-mods'),
  removeSpecificMod: (modPath, toolsPath, leagueGamePath) => 
    wrapIPC('remove-specific-mod', modPath, toolsPath, leagueGamePath),

  // License and storage functions
  store: {
    get: (key) => wrapIPC('store-get', key),
    set: (key, value) => wrapIPC('store-set', key, value),
    delete: (key) => wrapIPC('store-delete', key),
    clear: () => wrapIPC('store-clear')
  },

  // Hardware ID generation - moved to main process
  generateHWID: () => wrapIPC('generate-hwid'),
  
  // Open external URL in default browser
  openExternalURL: (url) => wrapIPC('open-external-url', url),
  
  // File operations
  uploadFantomeFile: (filePath) => wrapIPC('upload-fantome-file', filePath),
  saveUploadedMod: (fileData, fileName, folderType) => 
    wrapIPC('save-uploaded-mod', fileData, fileName, folderType),
  uploadManualFantome: (uploadData) => wrapIPC('upload-manual-fantome', uploadData),
  deleteCustomSkin: (skinPath) => wrapIPC('delete-custom-skin', skinPath),
  deleteDownloadedMod: (modPath) => wrapIPC('delete-downloaded-mod', modPath),
  deleteFile: (filePath) => wrapIPC('delete-file', filePath),
  openSkinsFolder: () => wrapIPC('open-skins-folder'),
  watchFolder: (folderPath) => wrapIPC('watch-folder', folderPath),
  
  // Find functions
  findSkinFiles: (skinsFolder, championName) => 
    wrapIPC('find-skin-files', skinsFolder, championName),
  findChromaFiles: (skinsFolder, championName, skinName) => 
    wrapIPC('find-chroma-files', skinsFolder, championName, skinName),
  
  // GitHub repository downloads - THE MAIN ISSUE!
  downloadRepository: (repoType) => {
    console.log('📥 DOWNLOAD REPOSITORY CALLED:', repoType);
    return wrapIPC('download-repository', repoType);
  },
  
  // GitHub download progress
  onGithubDownloadProgress: (callback) => {
    const wrappedCallback = (event, data) => callback(data);
    ipcRenderer.on('github-download-progress', wrappedCallback);
    return () => ipcRenderer.removeListener('github-download-progress', wrappedCallback);
  },
  
  // Window controls - MAIN WINDOW CONTROLS
  minimizeWindow: () => {
    console.log('🪟 MINIMIZE WINDOW CALLED');
    return wrapIPC('minimize-window');
  },
  maximizeWindow: () => {
    console.log('🪟 MAXIMIZE WINDOW CALLED');
    return wrapIPC('maximize-window');
  },
  closeWindow: () => {
    console.log('🪟 CLOSE WINDOW CALLED');
    return wrapIPC('close-window');
  },
  
  // Legacy window control names for backward compatibility
  windowMinimize: () => {
    console.log('🪟 LEGACY WINDOW MINIMIZE CALLED');
    return wrapIPC('minimize-window');
  },
  windowMaximize: () => {
    console.log('🪟 LEGACY WINDOW MAXIMIZE CALLED');
    return wrapIPC('maximize-window');
  },
  windowClose: () => {
    console.log('🪟 LEGACY WINDOW CLOSE CALLED');
    return wrapIPC('close-window');
  },

  // Download context management for Runeforge store
  setDownloadContext: (context) => wrapIPC('set-download-context', context),
  clearDownloadContext: () => wrapIPC('clear-download-context'),
  
  // Runeforge mod download
  downloadRuneforgeMod: (downloadData) => wrapIPC('download-runeforge-mod', downloadData),
  scanDownloadedMods: (folderType) => wrapIPC('scan-downloaded-mods', folderType),
  getDownloadFoldersInfo: () => wrapIPC('get-download-folders-info'),
  
  // Download progress listeners with proper cleanup
  onDownloadStarted: (callback) => {
    console.log('📥 Setting up download started listener');
    const wrappedCallback = (event, data) => {
      console.log('📥 Download started event:', data);
      callback(data);
    };
    ipcRenderer.on('download-started', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up download started listener');
      ipcRenderer.removeListener('download-started', wrappedCallback);
    };
  },
  onDownloadProgress: (callback) => {
    console.log('📊 Setting up download progress listener');
    const wrappedCallback = (event, data) => {
      console.log('📊 Download progress event:', data);
      callback(data);
    };
    ipcRenderer.on('download-progress', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up download progress listener');
      ipcRenderer.removeListener('download-progress', wrappedCallback);
    };
  },
  onDownloadCompleted: (callback) => {
    console.log('✅ Setting up download completed listener');
    const wrappedCallback = (event, data) => {
      console.log('✅ Download completed event:', data);
      callback(data);
    };
    ipcRenderer.on('download-completed', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up download completed listener');
      ipcRenderer.removeListener('download-completed', wrappedCallback);
    };
  },
  onDownloadFailed: (callback) => {
    console.log('❌ Setting up download failed listener');
    const wrappedCallback = (event, data) => {
      console.log('❌ Download failed event:', data);
      callback(data);
    };
    ipcRenderer.on('download-failed', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up download failed listener');
      ipcRenderer.removeListener('download-failed', wrappedCallback);
    };
  },
  
  // Specific download type listeners
  onFontDownloaded: (callback) => {
    const wrappedCallback = (event, data) => callback(data);
    ipcRenderer.on('font-downloaded', wrappedCallback);
    return () => ipcRenderer.removeListener('font-downloaded', wrappedCallback);
  },
  onCustomSkinDownloaded: (callback) => {
    const wrappedCallback = (event, data) => callback(data);
    ipcRenderer.on('custom-skin-downloaded', wrappedCallback);
    return () => ipcRenderer.removeListener('custom-skin-downloaded', wrappedCallback);
  },

  // Runeforge API calls (bypassing CORS)
  runeforgeFetchChampionSkins: (page, limit, searchTerm) => 
    wrapIPC('runeforge-fetch-champion-skins', page, limit, searchTerm),
  runeforgeFetchFonts: (page, limit, searchTerm) => 
    wrapIPC('runeforge-fetch-fonts', page, limit, searchTerm),

  // Tools availability check
  checkToolsAvailability: () => wrapIPC('check-tools-availability'),
  
  // File watching
  onFileAdded: (callback) => {
    const wrappedCallback = (event, filePath) => callback(filePath);
    ipcRenderer.on('file-added', wrappedCallback);
    return () => ipcRenderer.removeListener('file-added', wrappedCallback);
  },
  onFileRemoved: (callback) => {
    const wrappedCallback = (event, filePath) => callback(filePath);
    ipcRenderer.on('file-removed', wrappedCallback);
    return () => ipcRenderer.removeListener('file-removed', wrappedCallback);
  },

  // Auto-updater functions
  checkForUpdates: () => {
    console.log('🔄 CHECK FOR UPDATES CALLED');
    return wrapIPC('check-for-updates');
  },
  downloadUpdate: () => {
    console.log('📥 DOWNLOAD UPDATE CALLED');
    return wrapIPC('download-update');
  },
  installUpdate: () => {
    console.log('🚀 INSTALL UPDATE CALLED');
    return wrapIPC('install-update');
  },
  getUpdateInfo: () => {
    console.log('ℹ️ GET UPDATE INFO CALLED');
    return wrapIPC('get-update-info');
  },

  // Auto-updater event listeners
  onUpdateChecking: (callback) => {
    console.log('🔄 Setting up update checking listener');
    const wrappedCallback = (event, data) => {
      console.log('🔄 Update checking event:', data);
      callback(data);
    };
    ipcRenderer.on('update-checking', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up update checking listener');
      ipcRenderer.removeListener('update-checking', wrappedCallback);
    };
  },
  onUpdateAvailable: (callback) => {
    console.log('✅ Setting up update available listener');
    const wrappedCallback = (event, data) => {
      console.log('✅ Update available event:', data);
      callback(data);
    };
    ipcRenderer.on('update-available', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up update available listener');
      ipcRenderer.removeListener('update-available', wrappedCallback);
    };
  },
  onUpdateNotAvailable: (callback) => {
    console.log('ℹ️ Setting up update not available listener');
    const wrappedCallback = (event, data) => {
      console.log('ℹ️ Update not available event:', data);
      callback(data);
    };
    ipcRenderer.on('update-not-available', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up update not available listener');
      ipcRenderer.removeListener('update-not-available', wrappedCallback);
    };
  },
  onUpdateError: (callback) => {
    console.log('❌ Setting up update error listener');
    const wrappedCallback = (event, data) => {
      console.log('❌ Update error event:', data);
      callback(data);
    };
    ipcRenderer.on('update-error', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up update error listener');
      ipcRenderer.removeListener('update-error', wrappedCallback);
    };
  },
  onUpdateDownloadProgress: (callback) => {
    console.log('📊 Setting up update download progress listener');
    const wrappedCallback = (event, data) => {
      console.log('📊 Update download progress event:', data);
      callback(data);
    };
    ipcRenderer.on('update-download-progress', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up update download progress listener');
      ipcRenderer.removeListener('update-download-progress', wrappedCallback);
    };
  },
  onUpdateDownloaded: (callback) => {
    console.log('🎉 Setting up update downloaded listener');
    const wrappedCallback = (event, data) => {
      console.log('🎉 Update downloaded event:', data);
      callback(data);
    };
    ipcRenderer.on('update-downloaded', wrappedCallback);
    return () => {
      console.log('🧹 Cleaning up update downloaded listener');
      ipcRenderer.removeListener('update-downloaded', wrappedCallback);
    };
  },

  // Utility function to remove all update listeners
  removeAllListeners: (eventName) => {
    console.log(`🧹 Removing all listeners for: ${eventName}`);
    ipcRenderer.removeAllListeners(eventName);
  }
};

// Log all available functions for debugging
console.log('✅ ELECTRON API FUNCTIONS CREATED:', Object.keys(electronAPI).length);
console.log('📋 AVAILABLE FUNCTIONS:', Object.keys(electronAPI));

// Verify critical functions exist
const criticalFunctions = ['downloadRepository', 'selectFolder', 'minimizeWindow', 'maximizeWindow', 'closeWindow'];
console.log('🔍 VERIFYING CRITICAL FUNCTIONS:');
criticalFunctions.forEach(func => {
  if (electronAPI[func]) {
    console.log(`✅ ${func}: Available`);
  } else {
    console.error(`❌ ${func}: MISSING!`);
  }
});

// Expose the API to the renderer process
try {
  contextBridge.exposeInMainWorld('electronAPI', electronAPI);
  console.log('✅ ELECTRON API SUCCESSFULLY EXPOSED TO MAIN WORLD');
  
  // Verify exposure worked
  setTimeout(() => {
    try {
      if (typeof window !== 'undefined' && window.electronAPI) {
        console.log('✅ ELECTRON API VERIFIED ON WINDOW OBJECT');
        console.log('📋 WINDOW.ELECTRONAPI KEYS:', Object.keys(window.electronAPI).slice(0, 10), '...');
        
        // Test critical functions
        if (window.electronAPI.downloadRepository) {
          console.log('✅ downloadRepository AVAILABLE ON WINDOW');
        } else {
          console.error('❌ downloadRepository NOT AVAILABLE ON WINDOW');
        }
        
        if (window.electronAPI.selectFolder) {
          console.log('✅ selectFolder AVAILABLE ON WINDOW');
        } else {
          console.error('❌ selectFolder NOT AVAILABLE ON WINDOW');
        }
      } else {
        console.error('❌ ELECTRON API NOT FOUND ON WINDOW OBJECT');
      }
    } catch (error) {
      console.error('❌ ERROR VERIFYING WINDOW OBJECT:', error);
    }
  }, 100);
  
} catch (error) {
  console.error('❌ FAILED TO EXPOSE ELECTRON API:', error);
}

console.log('🎯 PRELOAD SCRIPT COMPLETED SUCCESSFULLY'); 