import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useLicense } from '../context/LicenseContext';
import ConfirmModal from '../components/ConfirmModal';

const Settings = () => {
  const { state, actions } = useApp();
  const { 
    isValid, 
    isTrial, 
    daysLeft, 
    licenseType, 
    maxHwids,
    expiresAt,
    activatedAt,
    hwid,
    clearLicense
  } = useLicense();

  const [tempSettings, setTempSettings] = useState({ ...state.settings });
  const [testingPath, setTestingPath] = useState(null);
  const [testResults, setTestResults] = useState({});
  const [downloadingRepos, setDownloadingRepos] = useState(new Set()); // Changed to Set for concurrent downloads
  const [downloadProgress, setDownloadProgress] = useState({});
  const [downloadStatus, setDownloadStatus] = useState({});
  const [toolsAvailability, setToolsAvailability] = useState({
    'cslol-manager': false,
    'lol-skins': false
  });
  const [showResetLicenseModal, setShowResetLicenseModal] = useState(false);

  // Helper function to check if a repo is downloading
  const isRepoDownloading = (repoType) => downloadingRepos.has(repoType);

  useEffect(() => {
    console.log('📋 Settings component loaded, checking tools availability...');
    setTempSettings({ ...state.settings });
    checkToolsAvailability();
    
    // Also check current CSLol Tools path if it exists
    if (state.settings.cslolToolsPath) {
      setTimeout(() => {
        testPath('cslolTools', state.settings.cslolToolsPath);
      }, 500);
    }
  }, [state.settings]);

  // Debug effect to log availability changes
  useEffect(() => {
    console.log('🔄 Tools availability changed:', toolsAvailability);
  }, [toolsAvailability]);

  // Check if tools are already available
  const checkToolsAvailability = async () => {
    console.log('🔍 Checking tools availability...');
    if (window.electronAPI && window.electronAPI.checkToolsAvailability) {
      try {
        const availability = await window.electronAPI.checkToolsAvailability();
        console.log('📋 Tools availability result:', availability);
        setToolsAvailability(availability);
      } catch (error) {
        console.log('❌ Could not check tools availability:', error);
        setToolsAvailability({
          'cslol-manager': false,
          'lol-skins': false
        });
      }
    } else {
      console.log('❌ checkToolsAvailability function not available in electronAPI');
    }
  };

  const handleSaveSettings = async () => {
    try {
      for (const [key, value] of Object.entries(tempSettings)) {
        if (state.settings[key] !== value) {
          await actions.updateSetting(key, value);
        }
      }
      actions.showNotification('Settings saved successfully', 'success');
    } catch (error) {
      console.error('Failed to save settings:', error);
      actions.showError('Failed to save settings');
    }
  };

  // Auto-save and auto-test path changes
  const handlePathChange = async (settingKey, value, pathType) => {
    // Update temp settings first
    setTempSettings(prev => ({ ...prev, [settingKey]: value }));
    
    // Auto-save the setting immediately
    try {
      await actions.updateSetting(settingKey, value);
      console.log(`✅ Auto-saved ${settingKey}:`, value);
    } catch (error) {
      console.error(`❌ Failed to auto-save ${settingKey}:`, error);
    }
    
    // Auto-test the path if it's not empty
    if (value && value.trim()) {
      console.log(`🧪 Auto-testing ${pathType}:`, value);
      setTimeout(() => {
        testPath(pathType, value);
      }, 300); // Small delay to avoid too many rapid tests
    }
  };

  const handleSelectFolder = async (settingKey) => {
    console.log('🔍 handleSelectFolder called with:', settingKey);
    
    try {
      if (window.electronAPI && window.electronAPI.selectFolder) {
        console.log('✅ Calling selectFolder...');
        const folderPath = await window.electronAPI.selectFolder();
        console.log('✅ selectFolder result:', folderPath);
        if (folderPath) {
          // Determine the pathType for auto-testing
          let pathType;
          if (settingKey === 'cslolToolsPath') pathType = 'cslolTools';
          else if (settingKey === 'leagueGamePath') pathType = 'leagueGame';
          else if (settingKey === 'skinsFolder') pathType = 'skinsFolder';
          
          // Use the new auto-save and auto-test handler
          await handlePathChange(settingKey, folderPath, pathType);
        }
      } else {
        console.error('❌ electronAPI or selectFolder not available');
        actions.showError('Browse functionality not available');
      }
    } catch (error) {
      console.error('❌ Failed to select folder:', error);
      actions.showError('Failed to select folder');
    }
  };

  const testPath = async (pathType, path) => {
    if (!path) return;
    
    setTestingPath(pathType);
    setTestResults(prev => ({ ...prev, [pathType]: null }));

    try {
      let result = { success: false, message: 'Unknown error' };

      if (pathType === 'cslolTools') {
        if (window.electronAPI) {
          result = await window.electronAPI.scanSkinsFolder(path);
          if (result.success) {
            result = { success: true, message: 'CSLol Tools path is valid' };
            // Update tools availability when custom path is valid
            setToolsAvailability(prev => ({ ...prev, 'cslol-manager': true }));
          } else {
            result = { success: false, message: 'mod-tools.exe not found in specified path' };
            // Update tools availability when custom path is invalid
            setToolsAvailability(prev => ({ ...prev, 'cslol-manager': false }));
          }
        }
      } else if (pathType === 'skinsFolder') {
        if (window.electronAPI) {
          result = await window.electronAPI.scanSkinsFolder(path);
          if (result.success) {
            const count = Object.keys(result.champions || {}).length;
            result = { 
              success: true, 
              message: `Found ${count} champion folders with skins` 
            };
          }
        }
      } else if (pathType === 'leagueGame') {
        if (window.electronAPI) {
          const testResult = await window.electronAPI.testLeaguePath(path);
          if (testResult.success) {
            result = { success: true, message: 'League of Legends game path is valid' };
          } else {
            result = { success: false, message: 'League of Legends.exe not found in specified path' };
          }
        }
      }

      setTestResults(prev => ({ ...prev, [pathType]: result }));
    } catch (error) {
      setTestResults(prev => ({ 
        ...prev, 
        [pathType]: { success: false, message: error.message } 
      }));
    } finally {
      setTestingPath(null);
    }
  };

  const downloadRepository = async (repoType) => {
    console.log('🔍 downloadRepository called with:', repoType);
    console.log('🔍 window object:', typeof window);
    console.log('🔍 window.electronAPI:', typeof window.electronAPI);
    console.log('🔍 window.electronAPI keys:', window.electronAPI ? Object.keys(window.electronAPI) : 'undefined');
    console.log('🔍 window.electronAPI.downloadRepository:', typeof window.electronAPI?.downloadRepository);
    
    if (!window.electronAPI || !window.electronAPI.downloadRepository) {
      console.error('❌ Download functionality not available');
      console.error('❌ window.electronAPI:', window.electronAPI);
      console.error('❌ Available keys:', window.electronAPI ? Object.keys(window.electronAPI) : 'none');
      actions.showError('Download functionality not available');
      return;
    }

    try {
      console.log('✅ Starting download...');
      setDownloadingRepos(prev => new Set([...prev, repoType])); // Add to downloading set
      setDownloadProgress(prev => ({ ...prev, [repoType]: 0 }));

      // Set up progress listener
      const progressHandler = (data) => {
        console.log('📊 Download progress:', data);
        if (data.repoType === repoType) {
          setDownloadProgress(prev => ({ ...prev, [repoType]: data.progress }));
          setDownloadStatus(prev => ({ ...prev, [repoType]: data.status }));
        }
      };

      if (window.electronAPI.onDownloadProgress) {
        window.electronAPI.onDownloadProgress(progressHandler);
      }

      console.log('✅ Calling downloadRepository...');
      const result = await window.electronAPI.downloadRepository(repoType);
      console.log('✅ Download result:', result);
      
      if (result.success) {
        actions.showNotification(
          result.message || `${repoType} downloaded successfully!`,
          'success'
        );

        // If path was auto-saved, refresh settings to show the saved path
        if (result.autoSaved) {
          console.log('🔄 Path was auto-saved, refreshing settings...');
          // Refresh settings from store to show auto-saved paths
          const refreshedSettings = await window.electronAPI.getSettings();
          console.log('📋 Refreshed settings:', refreshedSettings);
          setTempSettings(refreshedSettings);
          
          // Also refresh the global app state
          setTimeout(() => {
            window.location.reload(); // Force full UI refresh to ensure paths are visible
          }, 500);
          
          // Additional recheck after reload
          setTimeout(() => {
            checkToolsAvailability();
          }, 3000);
        }

        // Auto-fill path if suggested (fallback for cases where auto-save didn't work)
        if (result.suggestedPath && !result.autoSaved) {
          if (repoType === 'cslol-manager') {
            setTempSettings(prev => ({ ...prev, cslolToolsPath: result.suggestedPath }));
          } else if (repoType === 'lol-skins') {
            setTempSettings(prev => ({ ...prev, skinsFolder: result.suggestedPath }));
          }
        }

        // Test the path to validate it
        if (result.suggestedPath) {
          setTimeout(() => {
            if (repoType === 'cslol-manager') {
              testPath('cslolTools', result.suggestedPath);
            } else if (repoType === 'lol-skins') {
              testPath('skinsFolder', result.suggestedPath);
            }
          }, 500);
        }

        // Update availability immediately
        setToolsAvailability(prev => ({ ...prev, [repoType]: true }));
        
        // Recheck tools availability to get updated status from backend
        setTimeout(() => {
          checkToolsAvailability();
        }, 2000);  // Increased timeout to ensure files are written
      } else {
        actions.showError(`Failed to download ${repoType}: ${result.error}`);
      }
    } catch (error) {
      console.error('❌ Download failed:', error);
      actions.showError(`Download failed: ${error.message}`);
    } finally {
      setDownloadingRepos(prev => {
        const newSet = new Set(prev);
        newSet.delete(repoType);
        return newSet;
      }); // Remove from downloading set
      setTimeout(() => {
        setDownloadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[repoType];
          return newProgress;
        });
        setDownloadStatus(prev => {
          const newStatus = { ...prev };
          delete newStatus[repoType];
          return newStatus;
        });
        // Refresh tools availability after download
        checkToolsAvailability();
      }, 3000);
    }
  };

  // Note: Auto-save is enabled, so no need to track unsaved changes
  const hasUnsavedChanges = false;

  return (
    <div className="h-full overflow-auto scrollbar-thin bg-dark-900">
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-400">
            Configure RiftChanger paths and preferences
          </p>
        </div>



        <div className="space-y-8">
          {/* Paths Configuration */}
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold text-white mb-6">Path Configuration</h3>
            
            <div className="space-y-6">
              {/* CSLol Tools Path */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-300">
                    CSLol Tools Path
                    <span className="text-red-400 ml-1">*</span>
                  </label>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    toolsAvailability['cslol-manager'] 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                  }`}>
                                            {toolsAvailability['cslol-manager'] ? '✅ Available' : '⚪ Not found'}
                  </div>
                </div>
                <p className="text-sm text-gray-500 mb-3">
                  Path to your CSLol Tools installation (folder containing mod-tools.exe and cslol-manager.exe)
                </p>
                <div className="flex space-x-3">
                  <input
                    type="text"
                    value={tempSettings.cslolToolsPath || ''}
                                          onChange={(e) => handlePathChange('cslolToolsPath', e.target.value, 'cslolTools')}
                    placeholder="C:\path\to\cslol-tools"
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => handleSelectFolder('cslolToolsPath')}
                    className="btn-secondary px-4 py-2 whitespace-nowrap"
                  >
                    Browse
                  </button>

                  <button
                    onClick={() => downloadRepository('cslol-manager')}
                    disabled={isRepoDownloading('cslol-manager') || toolsAvailability['cslol-manager']}
                    className={`font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center ${
                      toolsAvailability['cslol-manager'] 
                        ? 'bg-gray-600 hover:bg-gray-700 text-white' 
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                    title={toolsAvailability['cslol-manager'] ? "CSLol Manager already available" : "Download CSLol Manager (can run simultaneously with LOL Skins download)"}
                  >
                    {isRepoDownloading('cslol-manager') ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : toolsAvailability['cslol-manager'] ? (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Installed
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download
                      </>
                    )}
                  </button>
                </div>
                {testResults.cslolTools && (
                  <div className={`mt-2 p-3 rounded-lg text-sm ${
                    testResults.cslolTools.success 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {testResults.cslolTools.message}
                  </div>
                )}
                {downloadProgress['cslol-manager'] !== undefined && isRepoDownloading('cslol-manager') && (
                  <div className="mt-2 p-3 rounded-lg text-sm bg-gold-500/10 text-gold-400 border border-gold-500/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center">
                        <div className="w-4 h-4 border-2 border-gold-400 border-t-transparent rounded-full animate-spin mr-2"></div>
                        {downloadStatus['cslol-manager'] === 'starting' && 'Starting download...'}
                        {downloadStatus['cslol-manager'] === 'downloading' && 'Downloading CSLol Manager...'}
                        {downloadStatus['cslol-manager'] === 'extracting' && 'Extracting files...'}
                        {downloadStatus['cslol-manager'] === 'organizing' && 'Organizing folders...'}
                        {downloadStatus['cslol-manager'] === 'completed' && 'Download completed!'}
                        {!downloadStatus['cslol-manager'] && 'Processing...'}
                      </span>
                      <span className="font-medium">{downloadProgress['cslol-manager'] || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-gold-500 to-gold-400 h-2 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${downloadProgress['cslol-manager'] || 0}%` }}
                      ></div>
                    </div>
                    <div className="text-xs opacity-80 mt-1">
                      Downloading to portable directory next to RiftChanger.exe
                    </div>
                  </div>
                )}
              </div>

              {/* League Game Path */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  League of Legends Game Path
                  <span className="text-red-400 ml-1">*</span>
                </label>
                <p className="text-sm text-gray-500 mb-3">
                  Path to your League of Legends game installation (folder containing League of Legends.exe)
                </p>
                <div className="flex space-x-3">
                  <input
                    type="text"
                    value={tempSettings.leagueGamePath || ''}
                                          onChange={(e) => handlePathChange('leagueGamePath', e.target.value, 'leagueGame')}
                    placeholder="C:\Riot Games\League of Legends\Game"
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => handleSelectFolder('leagueGamePath')}
                    className="btn-secondary px-4 py-2 whitespace-nowrap"
                  >
                    Browse
                  </button>

                </div>
                {testResults.leagueGame && (
                  <div className={`mt-2 p-3 rounded-lg text-sm ${
                    testResults.leagueGame.success 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {testResults.leagueGame.message}
                  </div>
                )}
              </div>

              {/* Skins Folder Path */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-300">
                    Skins Folder Path
                    <span className="text-red-400 ml-1">*</span>
                  </label>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    toolsAvailability['lol-skins'] 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                      : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
                  }`}>
                                            {toolsAvailability['lol-skins'] ? '✅ Available' : '⚪ Not found'}
                  </div>
                </div>
                <p className="text-sm text-gray-500 mb-3">
                  Path to your custom skins folder (should contain champion subfolders)
                </p>
                <div className="flex space-x-3">
                  <input
                    type="text"
                    value={tempSettings.skinsFolder || ''}
                                          onChange={(e) => handlePathChange('skinsFolder', e.target.value, 'skinsFolder')}
                    placeholder="C:\Path\To\lol-skins\skins"
                    className="input-field flex-1"
                  />
                  <button
                    onClick={() => handleSelectFolder('skinsFolder')}
                    className="btn-secondary px-4 py-2 whitespace-nowrap"
                  >
                    Browse
                  </button>

                  <button
                    onClick={() => downloadRepository('lol-skins')}
                    disabled={isRepoDownloading('lol-skins') || toolsAvailability['lol-skins']}
                    className={`font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center ${
                      toolsAvailability['lol-skins'] 
                        ? 'bg-gray-600 hover:bg-gray-700 text-white' 
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                    title={toolsAvailability['lol-skins'] ? "LOL Skins already available" : "Download LOL Skins (can run simultaneously with CSLol Manager download)"}
                  >
                    {isRepoDownloading('lol-skins') ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : toolsAvailability['lol-skins'] ? (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Installed
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download
                      </>
                    )}
                  </button>
                </div>
                {testResults.skinsFolder && (
                  <div className={`mt-2 p-3 rounded-lg text-sm ${
                    testResults.skinsFolder.success 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {testResults.skinsFolder.message}
                  </div>
                )}
                {downloadProgress['lol-skins'] !== undefined && isRepoDownloading('lol-skins') && (
                  <div className="mt-2 p-3 rounded-lg text-sm bg-gold-500/10 text-gold-400 border border-gold-500/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center">
                        <div className="w-4 h-4 border-2 border-gold-400 border-t-transparent rounded-full animate-spin mr-2"></div>
                        {downloadStatus['lol-skins'] === 'starting' && 'Starting download...'}
                        {downloadStatus['lol-skins'] === 'downloading' && 'Downloading LOL Skins repository...'}
                        {downloadStatus['lol-skins'] === 'extracting' && 'Extracting skin files...'}
                        {downloadStatus['lol-skins'] === 'organizing' && 'Organizing champion folders...'}
                        {downloadStatus['lol-skins'] === 'completed' && 'Download completed!'}
                        {!downloadStatus['lol-skins'] && 'Processing...'}
                      </span>
                      <span className="font-medium">{downloadProgress['lol-skins'] || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-gold-500 to-gold-400 h-2 rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${downloadProgress['lol-skins'] || 0}%` }}
                      ></div>
                    </div>
                    <div className="text-xs opacity-80 mt-1">
                      Downloading to portable directory next to RiftChanger.exe
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between items-center mt-6">
              <button
                onClick={checkToolsAvailability}
                className="btn-secondary px-4 py-2 flex items-center"
                title="Re-check if tools are available in portable directory"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh Tools Status
              </button>
              <div className="flex items-center space-x-3">
                <div className="text-sm text-gold-400 font-medium flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Settings auto-save & auto-test
                </div>
              </div>
            </div>
          </div>

          {/* License Information Section */}
          <div className="bg-black/80 backdrop-blur-sm rounded-lg border border-gold-500/30 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">License Information</h3>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                isValid 
                  ? isTrial 
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/30'
                    : 'bg-green-500/20 text-green-300 border border-green-500/30'
                  : 'bg-red-500/20 text-red-300 border border-red-500/30'
              }`}>
                {isValid 
                  ? isTrial 
                    ? `Trial (${daysLeft || 0} days left)`
                    : 'Licensed'
                  : 'Unlicensed'
                }
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-black/60 rounded-lg p-4 border border-gold-500/20">
                  <p className="text-gray-400 text-sm mb-1">License Type</p>
                  <p className="text-white font-medium">
                    {licenseType || 'Not Available'} {maxHwids ? `(${maxHwids} Device${maxHwids > 1 ? 's' : ''})` : ''}
                  </p>
                </div>
                
                <div className="bg-black/60 rounded-lg p-4 border border-gold-500/20">
                  <p className="text-gray-400 text-sm mb-1">Status</p>
                  <p className="text-white font-medium">
                    {isValid ? 'Active' : 'Inactive'}
                  </p>
                </div>
                
                <div className="bg-black/60 rounded-lg p-4 border border-gold-500/20">
                  <p className="text-gray-400 text-sm mb-1">Expires</p>
                  <p className="text-white font-medium">
                    {expiresAt === 'Never' ? 'Never' : 
                     expiresAt ? new Date(expiresAt).toLocaleDateString() : 'Not Available'}
                  </p>
                </div>
                
                <div className="bg-black/60 rounded-lg p-4 border border-gold-500/20">
                  <p className="text-gray-400 text-sm mb-1">Activated</p>
                  <p className="text-white font-medium">
                    {activatedAt ? new Date(activatedAt).toLocaleDateString() : 'Not Available'}
                  </p>
                </div>
              </div>
              
              {/* HWID Display */}
              <div className="bg-black/60 rounded-lg p-4 border border-gold-500/20">
                <p className="text-gray-400 text-sm mb-2">Device ID (HWID)</p>
                <div className="flex items-center justify-between">
                  <p className="text-white font-mono text-sm break-all mr-4">
                    {hwid || 'Not Available'}
                  </p>
                  {hwid && (
                    <button
                      onClick={() => navigator.clipboard.writeText(hwid)}
                      className="px-3 py-1 bg-gold-600 hover:bg-gold-700 text-black text-xs rounded transition-colors"
                    >
                      Copy
                    </button>
                  )}
                </div>
                <p className="text-gray-500 text-xs mt-1">
                  Use this ID for license support or activation
                </p>
              </div>
              
              {/* Actions */}
              <div className="flex gap-3 pt-4">
                {isValid && (
                  <button
                    onClick={() => setShowResetLicenseModal(true)}
                    className="px-4 py-2 bg-red-600/80 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
                  >
                    Reset License
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reset License Confirmation Modal */}
      <ConfirmModal
        isOpen={showResetLicenseModal}
        onClose={() => setShowResetLicenseModal(false)}
        onConfirm={() => {
          clearLicense();
          setShowResetLicenseModal(false);
        }}
        title="Reset License"
        message="Are you sure you want to reset your license? This will clear your current license key and require you to re-enter it. This action cannot be undone and may count towards your activation limit."
        confirmText="Reset License"
        cancelText="Cancel"
      />
    </div>
  );
};

export default Settings;