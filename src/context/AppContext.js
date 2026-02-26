import React, { createContext, useContext, useReducer, useEffect } from 'react';

// Initial state
const initialState = {
  // Settings
  settings: {
    cslolToolsPath: '',
    leagueGamePath: '',
    skinsFolder: '',
    theme: 'dark'
  },
  
  // Skins data
  champions: {},
  customSkins: {},
  chromas: {},
  appliedSkins: {
    active: {},  // Map of champion -> {skinName, path, appliedAt, modName}
    history: []  // List of all applied skins for history
  },
  
  // UI state
  loading: false,
  error: null,
  notification: null,
  
  // App state
  isScanning: false,
  scanProgress: 0,
  
  // Download progress state
  downloadProgress: {
    isVisible: false,
    downloads: new Map() // Map of fileName -> {fileName, itemName, type, progress, status, etc.}
  }
};

// Action types
const ActionTypes = {
  SET_SETTINGS: 'SET_SETTINGS',
  UPDATE_SETTING: 'UPDATE_SETTING',
  SET_CHAMPIONS: 'SET_CHAMPIONS',
  SET_CUSTOM_SKINS: 'SET_CUSTOM_SKINS',
  SET_CHROMAS: 'SET_CHROMAS',
  SET_ACTIVE_SKIN: 'SET_ACTIVE_SKIN',
  REMOVE_ACTIVE_SKIN: 'REMOVE_ACTIVE_SKIN',
  ADD_TO_HISTORY: 'ADD_TO_HISTORY',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_NOTIFICATION: 'SET_NOTIFICATION',
  CLEAR_NOTIFICATION: 'CLEAR_NOTIFICATION',
  SET_SCANNING: 'SET_SCANNING',
  SET_SCAN_PROGRESS: 'SET_SCAN_PROGRESS',
  
  // Download progress actions
  SET_DOWNLOAD_VISIBILITY: 'SET_DOWNLOAD_VISIBILITY',
  ADD_DOWNLOAD: 'ADD_DOWNLOAD',
  UPDATE_DOWNLOAD: 'UPDATE_DOWNLOAD',
  REMOVE_DOWNLOAD: 'REMOVE_DOWNLOAD',
  CLEAR_DOWNLOADS: 'CLEAR_DOWNLOADS'
};

// Reducer function
function appReducer(state, action) {
  switch (action.type) {
    case ActionTypes.SET_SETTINGS:
      return {
        ...state,
        settings: { ...state.settings, ...action.payload }
      };
      
    case ActionTypes.UPDATE_SETTING:
      return {
        ...state,
        settings: {
          ...state.settings,
          [action.payload.key]: action.payload.value
        }
      };
      
    case ActionTypes.SET_CHAMPIONS:
      return {
        ...state,
        champions: action.payload
      };
      
    case ActionTypes.SET_CUSTOM_SKINS:
      return {
        ...state,
        customSkins: action.payload
      };
      
    case ActionTypes.SET_CHROMAS:
      return {
        ...state,
        chromas: action.payload
      };
      
    case ActionTypes.SET_ACTIVE_SKIN:
      return {
        ...state,
        appliedSkins: {
          ...state.appliedSkins,
          active: {
            ...state.appliedSkins.active,
            [action.payload.champion]: action.payload.skinData
          }
        }
      };
      
    case ActionTypes.REMOVE_ACTIVE_SKIN:
      const { [action.payload]: removed, ...remainingActive } = state.appliedSkins.active;
      return {
        ...state,
        appliedSkins: {
          ...state.appliedSkins,
          active: remainingActive
        }
      };
      
    case ActionTypes.ADD_TO_HISTORY:
      return {
        ...state,
        appliedSkins: {
          ...state.appliedSkins,
          history: [action.payload, ...state.appliedSkins.history]
        }
      };
      
    case ActionTypes.SET_LOADING:
      return {
        ...state,
        loading: action.payload
      };
      
    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload
      };
      
    case ActionTypes.SET_NOTIFICATION:
      return {
        ...state,
        notification: action.payload
      };
      
    case ActionTypes.CLEAR_NOTIFICATION:
      return {
        ...state,
        notification: null
      };
      
    case ActionTypes.SET_SCANNING:
      return {
        ...state,
        isScanning: action.payload
      };
      
    case ActionTypes.SET_SCAN_PROGRESS:
      return {
        ...state,
        scanProgress: action.payload
      };
      
    // Download progress cases
    case ActionTypes.SET_DOWNLOAD_VISIBILITY:
      return {
        ...state,
        downloadProgress: {
          ...state.downloadProgress,
          isVisible: action.payload
        }
      };
      
    case ActionTypes.ADD_DOWNLOAD:
      const newDownloads = new Map(state.downloadProgress.downloads);
      newDownloads.set(action.payload.fileName, action.payload);
      return {
        ...state,
        downloadProgress: {
          ...state.downloadProgress,
          downloads: newDownloads,
          isVisible: true // Show when new download starts
        }
      };
      
    case ActionTypes.UPDATE_DOWNLOAD:
      const updatedDownloads = new Map(state.downloadProgress.downloads);
      const existing = updatedDownloads.get(action.payload.fileName);
      if (existing) {
        updatedDownloads.set(action.payload.fileName, { ...existing, ...action.payload });
      }
      return {
        ...state,
        downloadProgress: {
          ...state.downloadProgress,
          downloads: updatedDownloads
        }
      };
      
    case ActionTypes.REMOVE_DOWNLOAD:
      const filteredDownloads = new Map(state.downloadProgress.downloads);
      filteredDownloads.delete(action.payload);
      return {
        ...state,
        downloadProgress: {
          ...state.downloadProgress,
          downloads: filteredDownloads
        }
      };
      
    case ActionTypes.CLEAR_DOWNLOADS:
      return {
        ...state,
        downloadProgress: {
          ...state.downloadProgress,
          downloads: new Map()
        }
      };
      
    default:
      return state;
  }
}

// Create context
const AppContext = createContext();

// Provider component
export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        if (window.electronAPI) {
          const savedSettings = await window.electronAPI.getSettings();
          dispatch({
            type: ActionTypes.SET_SETTINGS,
            payload: savedSettings
          });
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };

    loadSettings();
  }, []);

  // Actions
  const actions = {
    // Settings actions
    updateSetting: async (key, value) => {
      try {
        if (window.electronAPI) {
          await window.electronAPI.setSetting(key, value);
        }
        dispatch({
          type: ActionTypes.UPDATE_SETTING,
          payload: { key, value }
        });
      } catch (error) {
        console.error('Failed to update setting:', error);
        actions.showError(`Failed to update ${key}: ${error.message}`);
      }
    },

    // Skin management actions
    scanSkinsFolder: async (folderPath) => {
      dispatch({ type: ActionTypes.SET_SCANNING, payload: true });
      dispatch({ type: ActionTypes.SET_SCAN_PROGRESS, payload: 0 });
      
      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.scanSkinsFolder(folderPath);
          
          if (result.success) {
            dispatch({
              type: ActionTypes.SET_CUSTOM_SKINS,
              payload: result.champions
            });
            console.log(`Found skins for ${Object.keys(result.champions).length} champions`);
          } else {
            actions.showError(result.error);
          }
        }
      } catch (error) {
        console.error('Failed to scan skins folder:', error);
        actions.showError('Failed to scan skins folder');
      } finally {
        dispatch({ type: ActionTypes.SET_SCANNING, payload: false });
        dispatch({ type: ActionTypes.SET_SCAN_PROGRESS, payload: 100 });
      }
    },

    scanChromas: async (skinsFolder) => {
      try {
        console.log('🎯 AppContext.scanChromas called with path:', skinsFolder);
        if (!skinsFolder) {
          console.error('❌ AppContext.scanChromas: skinsFolder is undefined/null!');
          return;
        }
        if (window.electronAPI) {
          console.log('📞 Calling electronAPI.scanChromas with:', skinsFolder);
          const result = await window.electronAPI.scanChromas(skinsFolder);
          
          if (result.success) {
            dispatch({
              type: ActionTypes.SET_CHROMAS,
              payload: result.chromas
            });
            const totalChromas = Object.values(result.chromas).reduce((total, champion) => 
              total + Object.values(champion).reduce((champTotal, skins) => champTotal + skins.length, 0), 0
            );
            if (totalChromas > 0) {
              console.log(`✅ Found ${totalChromas} chromas for ${Object.keys(result.chromas).length} champions`);
            } else {
              console.log('ℹ️ No chromas found in skins folder');
            }
          } else {
            console.error('Failed to scan chromas:', result.error);
            if (result.error.includes('does not exist')) {
              actions.showError('Skins folder not found. Please check your settings and ensure LOL Skins is downloaded.');
            }
          }
        }
      } catch (error) {
        console.error('Failed to scan chromas:', error);
      }
    },

    // Check if a champion already has an active skin
    hasActiveSkin: (championName) => {
      return !!state.appliedSkins.active[championName];
    },

    // Get active skin info for a champion
    getActiveSkin: (championName) => {
      return state.appliedSkins.active[championName];
    },

    injectSkin: async (skinPath, skinName, championName) => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: true });
      
      try {
        // Check if champion already has an active official skin/chroma - block if found
        const existingActiveSkin = state.appliedSkins.active[championName];
        
        if (existingActiveSkin) {
          dispatch({ type: ActionTypes.SET_LOADING, payload: false });
          actions.showError(`Cannot apply ${skinName}. ${championName} already has an active official skin: "${existingActiveSkin.skinName}". Please remove it first before applying a new one.`);
          return { success: false, error: 'Champion already has an active official skin' };
        }
        
        if (window.electronAPI && state.settings.cslolToolsPath) {

          // Also check for and remove any custom mods for the same champion
          try {
            const appliedModsResult = await window.electronAPI.getAppliedMods();
            if (appliedModsResult.success) {
              const conflictingCustomMod = appliedModsResult.appliedMods.find(mod => 
                mod.name.toLowerCase().includes(championName.toLowerCase()) ||
                mod.path.toLowerCase().includes(championName.toLowerCase())
              );
              
              if (conflictingCustomMod) {
                console.log(`Removing conflicting custom mod for ${championName}: ${conflictingCustomMod.name}`);
                await window.electronAPI.removeSpecificMod(
                  conflictingCustomMod.path,
                  state.settings.cslolToolsPath,
                  state.settings.leagueGamePath
                );
                
                // Notify that custom mods have changed so Applied Skins page can refresh
                window.dispatchEvent(new CustomEvent('customModsChanged'));
              }
            }
          } catch (customModError) {
            console.warn('Could not check for conflicting custom mods:', customModError);
          }

          // Now apply the new skin with original parameter order: championName, skinName, skinPath
          // Pass true flag to indicate this is an official skin, not a custom mod
          const result = await window.electronAPI.injectSkin(
            championName,
            skinName,
            skinPath,
            null, // chromaName
            true  // isOfficialSkin flag
          );

          if (result.success) {
            const skinData = {
              skinName,
              path: skinPath,
              appliedAt: new Date().toISOString(),
              modName: result.modName,
              profilePath: result.profilePath,
              overlayActive: result.overlayActive
            };

            // Set as active skin for this champion
            dispatch({
              type: ActionTypes.SET_ACTIVE_SKIN,
              payload: { champion: championName, skinData }
            });

            // Add to history
            dispatch({
              type: ActionTypes.ADD_TO_HISTORY,
              payload: {
                champion: championName,
                ...skinData
              }
            });
            
            const actionText = existingActiveSkin ? 'replaced' : 'applied';
            console.log(`Successfully ${actionText} ${skinName} for ${championName}`);
          } else {
            actions.showError(result.error);
          }
        }
      } catch (error) {
        console.error('Failed to inject skin:', error);
        // Check error message for common patterns indicating game is running
        if (error.message && (error.message.includes('EBUSY') || error.message.includes('resource busy') || error.message.includes('locked'))) {
          actions.showError('Cannot apply skin while League of Legends is running. Please close the game first and try again.');
        } else {
          actions.showError(error.message || 'Failed to inject skin');
        }
      } finally {
        dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      }
    },

    removeAllSkins: async () => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: true });
      
      try {
        if (window.electronAPI && state.settings.cslolToolsPath) {
          const result = await window.electronAPI.removeAllSkins(state.settings.cslolToolsPath);
          
          if (result.success) {
            // Clear all active skins but keep history
            Object.keys(state.appliedSkins.active).forEach(champion => {
              dispatch({
                type: ActionTypes.REMOVE_ACTIVE_SKIN,
                payload: champion
              });
            });

            console.log(`${result.message || 'All skins removed successfully'}`);
          } else {
            // Check for specific error types to provide better messages
            if (result.error && (result.error.includes('EBUSY') || result.error.includes('resource busy') || result.error.includes('locked'))) {
              actions.showError('Cannot remove skins while League of Legends is running. Please close the game first and try again.');
            } else {
              actions.showError(result.error);
            }
          }
        }
      } catch (error) {
        console.error('Failed to remove skins:', error);
        // Check error message for common patterns indicating game is running
        if (error.message && (error.message.includes('EBUSY') || error.message.includes('resource busy') || error.message.includes('locked'))) {
          actions.showError('Cannot remove skins while League of Legends is running. Please close the game first and try again.');
        } else {
          actions.showError('Failed to remove skins');
        }
      } finally {
        dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      }
    },

    // Remove a specific champion's skin
    removeSkin: async (championName) => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: true });
      
      try {
        const activeSkin = state.appliedSkins.active[championName];
        if (!activeSkin) {
          throw new Error(`No active skin found for ${championName}`);
        }

        // Remove from overlay using the skin path
        if (window.electronAPI && state.settings.cslolToolsPath && activeSkin.path) {
          console.log(`Removing official skin from overlay: ${activeSkin.skinName} at ${activeSkin.path}`);
          const result = await window.electronAPI.removeSpecificMod(
            activeSkin.path,
            state.settings.cslolToolsPath,
            state.settings.leagueGamePath
          );
          
          if (!result.success) {
            console.warn('Failed to remove from overlay:', result.error);
            // Continue anyway to remove from React state
          } else {
            console.log(`Successfully removed ${activeSkin.skinName} from overlay`);
          }
        }

        // Remove from official skins state
        dispatch({
          type: ActionTypes.REMOVE_ACTIVE_SKIN,
          payload: championName
        });
        
        // Notify UI components that official skins have changed
        window.dispatchEvent(new CustomEvent('officialSkinsChanged'));

        console.log(`Successfully removed ${championName}'s skin`);
      } catch (error) {
        console.error('Failed to remove skin:', error);
          actions.showError(error.message || 'Failed to remove skin');
      } finally {
        dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      }
    },

    // Remove a specific mod by path
    removeSpecificMod: async (modPath) => {
      try {
        if (window.electronAPI && state.settings.cslolToolsPath) {
          const result = await window.electronAPI.removeSpecificMod(
            modPath,
            state.settings.cslolToolsPath,
            state.settings.leagueGamePath
          );
          
          return result;
        }
        return { success: false, error: 'ElectronAPI not available' };
      } catch (error) {
        console.error('Failed to remove specific mod:', error);
        return { success: false, error: error.message || 'Failed to remove mod' };
      }
    },

    // UI actions
    showNotification: (message, type = 'info', actions = null) => {
      dispatch({
        type: ActionTypes.SET_NOTIFICATION,
        payload: { message, type, actions }
      });
      
      // Auto-clear notification after 5 seconds if no actions
      if (!actions) {
        setTimeout(() => {
          dispatch({ type: ActionTypes.CLEAR_NOTIFICATION });
        }, 5000);
      }
    },

    showDownloadCompleteNotification: (fileName, downloadType) => {
      const actions = [
        {
          label: 'View Downloaded',
          action: () => {
            // This will be called when user clicks the button
            // Navigate to custom skins page
            window.dispatchEvent(new CustomEvent('navigate-to-downloads'));
            dispatch({ type: ActionTypes.CLEAR_NOTIFICATION });
          },
          type: 'primary'
        },
        {
          label: 'Dismiss',
          action: () => {
            dispatch({ type: ActionTypes.CLEAR_NOTIFICATION });
          },
          type: 'secondary'
        }
      ];

      dispatch({
        type: ActionTypes.SET_NOTIFICATION,
        payload: { 
          message: `Successfully downloaded ${fileName}!`, 
          type: 'success',
          actions,
          persistent: true // Don't auto-dismiss
        }
      });
    },

    showError: (message) => {
      actions.showNotification(message, 'error');
    },

    clearNotification: () => {
      dispatch({ type: ActionTypes.CLEAR_NOTIFICATION });
    },

    setLoading: (loading) => {
      dispatch({ type: ActionTypes.SET_LOADING, payload: loading });
    },

    // Download progress actions
    setDownloadVisibility: (isVisible) => {
      dispatch({ type: ActionTypes.SET_DOWNLOAD_VISIBILITY, payload: isVisible });
    },

    addDownload: (downloadData) => {
      dispatch({ type: ActionTypes.ADD_DOWNLOAD, payload: downloadData });
    },

    updateDownload: (updateData) => {
      dispatch({ type: ActionTypes.UPDATE_DOWNLOAD, payload: updateData });
    },

    removeDownload: (fileName) => {
      dispatch({ type: ActionTypes.REMOVE_DOWNLOAD, payload: fileName });
    },

    clearDownloads: () => {
      dispatch({ type: ActionTypes.CLEAR_DOWNLOADS });
    }
  };

  return (
    <AppContext.Provider value={{ state, actions }}>
      {children}
    </AppContext.Provider>
  );
}

// Custom hook to use the context
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
} 