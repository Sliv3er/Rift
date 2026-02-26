import React, { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useApp } from '../context/AppContext';
import ConfirmModal from '../components/ConfirmModal';

// Champion image helper functions (same as Skins.js)
const currentVersion = '14.23.1'; // League version for API

const getChampionIcon = (championKey) => {
  return `https://ddragon.leagueoflegends.com/cdn/${currentVersion}/img/champion/${championKey}.png`;
};

const getSkinSplash = (championKey, skinNum) => {
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${championKey}_${skinNum}.jpg`;
};

// Helper to convert champion name to champion key for API
const getChampionKeyFromName = (championName) => {
  const championMap = {
    'Aatrox': 'Aatrox',
    'Ahri': 'Ahri', 
    'Akali': 'Akali',
    'Akshan': 'Akshan',
    'Alistar': 'Alistar',
    'Ammu': 'Amumu',
    'Anivia': 'Anivia',
    'Annie': 'Annie',
    'Aphelios': 'Aphelios',
    'Ashe': 'Ashe',
    'Aurelion Sol': 'AurelionSol',
    'Azir': 'Azir',
    'Bard': 'Bard',
    'Blitzcrank': 'Blitzcrank',
    'Brand': 'Brand',
    'Braum': 'Braum',
    'Caitlyn': 'Caitlyn',
    'Camille': 'Camille',
    'Cassiopeia': 'Cassiopeia',
    "Cho'Gath": 'Chogath',
    'Corki': 'Corki',
    'Darius': 'Darius',
    'Diana': 'Diana',
    'Dr. Mundo': 'DrMundo',
    'Draven': 'Draven',
    'Ekko': 'Ekko',
    'Elise': 'Elise',
    'Evelynn': 'Evelynn',
    'Ezreal': 'Ezreal',
    'Fiddlesticks': 'Fiddlesticks',
    'Fiora': 'Fiora',
    'Fizz': 'Fizz',
    'Galio': 'Galio',
    'Gangplank': 'Gangplank',
    'Garen': 'Garen',
    'Gnar': 'Gnar',
    'Gragas': 'Gragas',
    'Graves': 'Graves',
    'Gwen': 'Gwen',
    'Hecarim': 'Hecarim',
    'Heimerdinger': 'Heimerdinger',
    'Illaoi': 'Illaoi',
    'Irelia': 'Irelia',
    'Ivern': 'Ivern',
    'Janna': 'Janna',
    'Jarvan IV': 'JarvanIV',
    'Jax': 'Jax',
    'Jayce': 'Jayce',
    'Jhin': 'Jhin',
    'Jinx': 'Jinx',
    "Kai'Sa": 'Kaisa',
    'Kalista': 'Kalista',
    'Karma': 'Karma',
    'Karthus': 'Karthus',
    'Kassadin': 'Kassadin',
    'Katarina': 'Katarina',
    'Kayle': 'Kayle',
    'Kayn': 'Kayn',
    'Kennen': 'Kennen',
    "Kha'Zix": 'Khazix',
    'Kindred': 'Kindred',
    'Kled': 'Kled',
    "Kog'Maw": 'KogMaw',
    'LeBlanc': 'Leblanc',
    'Lee Sin': 'LeeSin',
    'Leona': 'Leona',
    'Lillia': 'Lillia',
    'Lissandra': 'Lissandra',
    'Lucian': 'Lucian',
    'Lulu': 'Lulu',
    'Lux': 'Lux',
    'Malphite': 'Malphite',
    'Malzahar': 'Malzahar',
    'Maokai': 'Maokai',
    'Master Yi': 'MasterYi',
    'Miss Fortune': 'MissFortune',
    'Mordekaiser': 'Mordekaiser',
    'Morgana': 'Morgana',
    'Nami': 'Nami',
    'Nasus': 'Nasus',
    'Nautilus': 'Nautilus',
    'Neeko': 'Neeko',
    'Nidalee': 'Nidalee',
    'Nocturne': 'Nocturne',
    'Nunu & Willump': 'Nunu',
    'Olaf': 'Olaf',
    'Orianna': 'Orianna',
    'Ornn': 'Ornn',
    'Pantheon': 'Pantheon',
    'Poppy': 'Poppy',
    'Pyke': 'Pyke',
    'Qiyana': 'Qiyana',
    'Quinn': 'Quinn',
    'Rakan': 'Rakan',
    'Rammus': 'Rammus',
    "Rek'Sai": 'RekSai',
    'Rell': 'Rell',
    'Renekton': 'Renekton',
    'Rengar': 'Rengar',
    'Riven': 'Riven',
    'Rumble': 'Rumble',
    'Ryze': 'Ryze',
    'Samira': 'Samira',
    'Sejuani': 'Sejuani',
    'Senna': 'Senna',
    'Seraphine': 'Seraphine',
    'Sett': 'Sett',
    'Shaco': 'Shaco',
    'Shen': 'Shen',
    'Shyvana': 'Shyvana',
    'Singed': 'Singed',
    'Sion': 'Sion',
    'Sivir': 'Sivir',
    'Skarner': 'Skarner',
    'Sona': 'Sona',
    'Soraka': 'Soraka',
    'Swain': 'Swain',
    'Sylas': 'Sylas',
    'Syndra': 'Syndra',
    'Tahm Kench': 'TahmKench',
    'Taliyah': 'Taliyah',
    'Talon': 'Talon',
    'Taric': 'Taric',
    'Teemo': 'Teemo',
    'Thresh': 'Thresh',
    'Tristana': 'Tristana',
    'Trundle': 'Trundle',
    'Tryndamere': 'Tryndamere',
    'Twisted Fate': 'TwistedFate',
    'Twitch': 'Twitch',
    'Udyr': 'Udyr',
    'Urgot': 'Urgot',
    'Varus': 'Varus',
    'Vayne': 'Vayne',
    'Veigar': 'Veigar',
    "Vel'Koz": 'Velkoz',
    'Vex': 'Vex',
    'Vi': 'Vi',
    'Viego': 'Viego',
    'Viktor': 'Viktor',
    'Vladimir': 'Vladimir',
    'Volibear': 'Volibear',
    'Warwick': 'Warwick',
    'Wukong': 'MonkeyKing',
    'Xayah': 'Xayah',
    'Xerath': 'Xerath',
    'Xin Zhao': 'XinZhao',
    'Yasuo': 'Yasuo',
    'Yone': 'Yone',
    'Yorick': 'Yorick',
    'Yuumi': 'Yuumi',
    'Zac': 'Zac',
    'Zed': 'Zed',
    'Zeri': 'Zeri',
    'Ziggs': 'Ziggs',
    'Zilean': 'Zilean',
    'Zoe': 'Zoe',
    'Zyra': 'Zyra'
  };
  
  return championMap[championName] || championName.replace(/[^a-zA-Z]/g, '');
};

const AppliedSkins = () => {
  const { state, actions } = useApp();
  const activeSkinsArray = Object.entries(state.appliedSkins.active);
  
  // Helper to get total applied count
  const getTotalAppliedCount = () => {
    return Object.keys(state.appliedSkins.active).length + appliedCustomMods.length;
  };
  
  // Downloaded mods state
  const [downloadedSkins, setDownloadedSkins] = useState([]);
  const [downloadedFonts, setDownloadedFonts] = useState([]);
  const [downloadedMaps, setDownloadedMaps] = useState([]);
  const [loadingDownloaded, setLoadingDownloaded] = useState(false);
  const [removingAll, setRemovingAll] = useState(false);
  const [removingIndividual, setRemovingIndividual] = useState(new Set());
  const [applyingMods, setApplyingMods] = useState(new Set());
  
  // Applied custom mods state
  const [appliedCustomMods, setAppliedCustomMods] = useState([]);
  const [loadingAppliedMods, setLoadingAppliedMods] = useState(false);
  
  // Modal state
  const [showRemoveAllModal, setShowRemoveAllModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  const handleRemoveAllSkins = async () => {
    const totalApplied = Object.keys(state.appliedSkins.active).length + appliedCustomMods.length;
    if (totalApplied === 0) {
      console.log('No skins currently applied');
      return;
    }
    
    setShowRemoveAllModal(true);
  };

  const confirmRemoveAll = async () => {
    setShowRemoveAllModal(false);
      setRemovingAll(true);
      try {
      // Remove official skins
      if (Object.keys(state.appliedSkins.active).length > 0) {
        await actions.removeAllSkins();
      }
      
      // Remove custom mods
      if (appliedCustomMods.length > 0) {
        await window.electronAPI.removeAllSkins(state.settings.cslolToolsPath);
        setAppliedCustomMods([]); // Clear the list
      }
      
      // Refresh applied mods list
      await loadAppliedCustomMods();
      } finally {
        setRemovingAll(false);
    }
  };

  const handleRemoveIndividualSkin = async (championName) => {
    setRemovingIndividual(prev => new Set([...prev, championName]));
    try {
      await actions.removeSkin(championName);
    } finally {
      setRemovingIndividual(prev => {
        const newSet = new Set(prev);
        newSet.delete(championName);
        return newSet;
      });
    }
  };

  const handleRemoveCustomMod = async (modPath, modName) => {
    setRemovingIndividual(prev => new Set([...prev, modPath]));
    try {
      const result = await window.electronAPI.removeSpecificMod(
        modPath, 
        state.settings.cslolToolsPath, 
        state.settings.leagueGamePath
      );
      if (result.success) {
        console.log(`Removed custom mod: ${modName}`);
        // Refresh applied mods list
        await loadAppliedCustomMods();
      } else {
        actions.showError(`Failed to remove ${modName}: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to remove custom mod:', error);
      actions.showError(`Failed to remove ${modName}: ${error.message}`);
    } finally {
      setRemovingIndividual(prev => {
        const newSet = new Set(prev);
        newSet.delete(modPath);
        return newSet;
      });
    }
  };

  // Load applied custom mods
  const loadAppliedCustomMods = useCallback(async () => {
    setLoadingAppliedMods(true);
    try {
      if (window.electronAPI && window.electronAPI.getAppliedMods) {
        const result = await window.electronAPI.getAppliedMods();
        if (result.success) {
          setAppliedCustomMods(result.appliedMods || []);
          console.log('Loaded applied custom mods:', result.appliedMods);
        } else {
          console.error('Failed to load applied mods:', result.error);
          setAppliedCustomMods([]);
        }
      }
    } catch (error) {
      console.error('Failed to load applied custom mods:', error);
      setAppliedCustomMods([]);
    } finally {
      setLoadingAppliedMods(false);
    }
  }, []);



  // Apply downloaded mod
  const handleApplyDownloadedMod = async (mod) => {
    setApplyingMods(prev => new Set([...prev, mod.path]));
    try {
      // Check if there's an official skin for the same champion and remove it
      const championName = mod.championName;
      if (championName && Object.keys(state.appliedSkins.active).length > 0) {
        const conflictingOfficialSkin = Object.entries(state.appliedSkins.active).find(([champ]) => 
          champ.toLowerCase() === championName.toLowerCase()
        );
        
        if (conflictingOfficialSkin) {
          console.log(`Removing conflicting official skin for ${championName}: ${conflictingOfficialSkin[1].skinName}`);
          await actions.removeSkin(championName);
          
          // Notify that official skins have changed
          window.dispatchEvent(new CustomEvent('officialSkinsChanged'));
        }
      }

      const result = await window.electronAPI.injectSkin(
        mod.championName || 'CustomMod', 
        mod.name, 
        mod.path
      );
      if (result.success) {
        console.log(`Applied mod: ${mod.name}`);
        await loadAppliedCustomMods(); // Refresh applied mods
      } else {
        actions.showError(`Failed to apply ${mod.name}: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to apply mod:', error);
      actions.showError(`Failed to apply ${mod.name}: ${error.message}`);
    } finally {
      setApplyingMods(prev => {
        const newSet = new Set(prev);
        newSet.delete(mod.path);
        return newSet;
      });
    }
  };

  // Remove downloaded mod
  const handleRemoveDownloadedMod = async (mod) => {
    setItemToDelete(mod);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    
    setShowDeleteModal(false);
    setRemovingIndividual(prev => new Set([...prev, itemToDelete.path]));
    try {
      const result = await window.electronAPI.deleteDownloadedMod(itemToDelete.path);
      if (result.success) {
        console.log(`Deleted mod: ${itemToDelete.name}`);
        // Refresh the downloaded mods list
        const loadAllData = async () => {
          try {
            if (window.electronAPI) {
              const [skinsResult, fontsResult] = await Promise.all([
                window.electronAPI.scanDownloadedMods('custom_skins'),
                window.electronAPI.scanDownloadedMods('fonts')
              ]);

              if (skinsResult.success) {
                setDownloadedSkins(skinsResult.mods.slice(0, 6));
              }
              if (fontsResult.success) {
                setDownloadedFonts(fontsResult.mods.slice(0, 6));
              }
            }
          } catch (error) {
            console.error('Failed to reload downloaded mods:', error);
          }
        };
        await loadAllData();
      } else {
        actions.showError(`Failed to delete ${itemToDelete.name}: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to delete mod:', error);
      actions.showError(`Failed to delete ${itemToDelete.name}: ${error.message}`);
    } finally {
      setRemovingIndividual(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemToDelete.path);
        return newSet;
      });
      setItemToDelete(null);
    }
  };

  // Check if a mod is currently applied
  const isModApplied = (modPath) => {
    return appliedCustomMods.some(applied => applied.path === modPath);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Load downloaded mods and applied custom mods
  useEffect(() => {
    const loadAllData = async () => {
      setLoadingDownloaded(true);
      try {
        if (window.electronAPI) {
          const [skinsResult, fontsResult, mapsResult] = await Promise.all([
            window.electronAPI.scanDownloadedMods('custom_skins'),
            window.electronAPI.scanDownloadedMods('fonts'),
            window.electronAPI.scanDownloadedMods('custom_maps')
          ]);

          if (skinsResult.success) {
            setDownloadedSkins(skinsResult.mods.slice(0, 6)); // Show only first 6
          }
          if (fontsResult.success) {
            setDownloadedFonts(fontsResult.mods.slice(0, 6)); // Show only first 6
          }
          if (mapsResult.success) {
            setDownloadedMaps(mapsResult.mods.slice(0, 6)); // Show only first 6
          }
        }
      } catch (error) {
        console.error('Failed to load downloaded mods:', error);
      } finally {
        setLoadingDownloaded(false);
      }
    };

    loadAllData();
    loadAppliedCustomMods(); // Load applied custom mods
  }, []);

  // Refresh applied custom mods when official applied skins change
  useEffect(() => {
    loadAppliedCustomMods();
  }, [state.appliedSkins.active, loadAppliedCustomMods]);

  // Listen for custom mod changes (when official skins remove conflicting custom mods)
  useEffect(() => {
    const handleCustomModsChanged = () => {
      console.log('Custom mods changed, refreshing list...');
      loadAppliedCustomMods();
    };

    const handleOfficialSkinsChanged = () => {
      console.log('Official skins changed, refreshing page...');
      // The state will automatically update through AppContext, no need to manually refresh
    };

    window.addEventListener('customModsChanged', handleCustomModsChanged);
    window.addEventListener('officialSkinsChanged', handleOfficialSkinsChanged);
    
    return () => {
      window.removeEventListener('customModsChanged', handleCustomModsChanged);
      window.removeEventListener('officialSkinsChanged', handleOfficialSkinsChanged);
    };
  }, [loadAppliedCustomMods]);

  const formatDuration = (appliedAt) => {
    const now = new Date();
    const applied = new Date(appliedAt);
    const diffInMinutes = Math.floor((now - applied) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  return (
    <div className="h-full overflow-auto scrollbar-thin bg-dark-900">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Applied Skins & Mods</h1>
            <p className="text-sm text-gray-400">
              {getTotalAppliedCount()} item{getTotalAppliedCount() !== 1 ? 's' : ''} currently active
              {Object.keys(state.appliedSkins.active).length > 0 && appliedCustomMods.length > 0 && (
                <span className="ml-2">
                  ({Object.keys(state.appliedSkins.active).length} official, {appliedCustomMods.length} custom)
                </span>
              )}
            </p>
          </div>
          
          {getTotalAppliedCount() > 0 && (
            <div className="flex justify-center">
              {state.loading ? (
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <button
                  onClick={handleRemoveAllSkins}
                  className="btn-primary flex items-center space-x-2"
                  disabled={removingAll}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <span>{removingAll ? 'Removing...' : 'Remove All Skins'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Status Summary Card */}
        <div className="glass-card p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <div className="status-indicator active"></div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">System Status</h3>
                <p className="text-sm text-gray-400">
                  {getTotalAppliedCount() > 0 
                    ? `${getTotalAppliedCount()} item${getTotalAppliedCount() !== 1 ? 's' : ''} active`
                    : 'No skins or mods currently applied'
                  }
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <div className="flex items-center space-x-2 mb-2">
                <span className="text-sm text-gray-400">CSLol Tools:</span>
                <div className={`status-indicator ${state.settings.cslolToolsPath ? 'active' : 'inactive'}`}></div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-400">Injection System:</span>
                <span className="text-sm text-green-400">Ready</span>
              </div>
            </div>
          </div>
        </div>

        {/* Downloaded Mods Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Downloaded Skins */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white flex items-center space-x-2">
                <svg className="w-4 h-4 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                <span>Downloaded Skins</span>
                <span className="text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">
                  {downloadedSkins.length}
                </span>
              </h3>
              <button
                onClick={() => window.location.hash = '/custom-skins?tab=downloaded'}
                className="text-xs text-gray-400 hover:text-white transition-colors"
              >
                View All
              </button>
            </div>
            {loadingDownloaded ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="loading-skeleton h-12 rounded-lg"></div>
                ))}
              </div>
            ) : downloadedSkins.length === 0 ? (
              <div className="text-center py-6">
                <svg className="w-8 h-8 text-gray-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <p className="text-sm text-gray-400">No downloaded skins</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                {downloadedSkins.map((mod, index) => {
                  const isApplied = isModApplied(mod.path);
                  const isRemoving = removingIndividual.has(mod.path);
                  const isApplying = applyingMods.has(mod.path);
                  const isProcessing = isRemoving || isApplying;
                  const hasAnyOperation = removingIndividual.size > 0 || applyingMods.size > 0 || removingAll;
                  
                  return (
                  <div key={index} className="flex items-center space-x-3 p-2 bg-black/60 rounded-lg border border-gold-500/20">
                    <div className="w-8 h-8 bg-black/80 rounded-lg flex items-center justify-center border border-gold-500/30">
                      <span className="text-xs font-bold text-gold-300">
                        {mod.championName ? mod.championName.charAt(0) : 'S'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{mod.name}</p>
                      <p className="text-xs text-gray-400 truncate">
                        {mod.championName || 'Custom Skin'}
                      </p>
                    </div>
                      <div className="flex gap-1">
                        {isApplied ? (
                          <button
                            onClick={() => handleRemoveCustomMod(mod.path, mod.name)}
                            disabled={isProcessing || hasAnyOperation}
                            className={`px-2 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded border border-red-500/30 transition-colors ${
                              (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                            }`}
                          >
                            {isRemoving ? 'Removing...' : 'Remove'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleApplyDownloadedMod(mod)}
                            disabled={isProcessing || hasAnyOperation}
                            className={`px-2 py-1 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded border border-green-500/30 transition-colors ${
                              (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                            }`}
                          >
                            {isApplying ? 'Applying...' : 'Apply'}
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveDownloadedMod(mod)}
                          disabled={isProcessing || hasAnyOperation}
                          className={`px-2 py-1 text-xs bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded border border-gray-500/30 transition-colors ${
                            (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                          }`}
                        >
                          Delete
                        </button>
                      </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Downloaded Fonts */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white flex items-center space-x-2">
                <svg className="w-4 h-4 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Downloaded Fonts</span>
                <span className="text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">
                  {downloadedFonts.length}
                </span>
              </h3>
              <button
                onClick={() => window.location.hash = '/custom-skins?tab=downloaded'}
                className="text-xs text-gray-400 hover:text-white transition-colors"
              >
                View All
              </button>
            </div>
            {loadingDownloaded ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="loading-skeleton h-12 rounded-lg"></div>
                ))}
              </div>
            ) : downloadedFonts.length === 0 ? (
              <div className="text-center py-6">
                <svg className="w-8 h-8 text-gray-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-sm text-gray-400">No downloaded fonts</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                {downloadedFonts.map((mod, index) => {
                  const isApplied = isModApplied(mod.path);
                  const isRemoving = removingIndividual.has(mod.path);
                  const isApplying = applyingMods.has(mod.path);
                  const isProcessing = isRemoving || isApplying;
                  const hasAnyOperation = removingIndividual.size > 0 || applyingMods.size > 0 || removingAll;
                  
                  return (
                  <div key={index} className="flex items-center space-x-3 p-2 bg-black/60 rounded-lg border border-gold-500/20">
                    <div className="w-8 h-8 bg-black/80 rounded-lg flex items-center justify-center border border-gold-500/30">
                      <span className="text-xs font-bold text-gold-300">F</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{mod.name}</p>
                      <p className="text-xs text-gray-400 truncate">UI Font</p>
                    </div>
                      <div className="flex gap-1">
                        {isApplied ? (
                          <button
                            onClick={() => handleRemoveCustomMod(mod.path, mod.name)}
                            disabled={isProcessing || hasAnyOperation}
                            className={`px-2 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded border border-red-500/30 transition-colors ${
                              (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                            }`}
                          >
                            {isRemoving ? 'Removing...' : 'Remove'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleApplyDownloadedMod(mod)}
                            disabled={isProcessing || hasAnyOperation}
                            className={`px-2 py-1 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded border border-green-500/30 transition-colors ${
                              (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                            }`}
                          >
                            {isApplying ? 'Applying...' : 'Apply'}
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveDownloadedMod(mod)}
                          disabled={isProcessing || hasAnyOperation}
                          className={`px-2 py-1 text-xs bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded border border-gray-500/30 transition-colors ${
                            (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                          }`}
                        >
                          Delete
                        </button>
                      </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Downloaded Maps */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white flex items-center space-x-2">
                <svg className="w-4 h-4 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span>Downloaded Maps</span>
                <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full">
                  {downloadedMaps.length}
                </span>
              </h3>
              <button
                onClick={() => window.location.hash = '/custom-skins?tab=downloaded'}
                className="text-xs text-gray-400 hover:text-white transition-colors"
              >
                View All
              </button>
            </div>
            {loadingDownloaded ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="loading-skeleton h-12 rounded-lg"></div>
                ))}
              </div>
            ) : downloadedMaps.length === 0 ? (
              <div className="text-center py-6">
                <svg className="w-8 h-8 text-gray-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <p className="text-sm text-gray-400">No downloaded maps</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin">
                {downloadedMaps.map((mod, index) => {
                  const isApplied = isModApplied(mod.path);
                  const isRemoving = removingIndividual.has(mod.path);
                  const isApplying = applyingMods.has(mod.path);
                  const isProcessing = isRemoving || isApplying;
                  const hasAnyOperation = removingIndividual.size > 0 || applyingMods.size > 0 || removingAll;
                  
                  return (
                  <div key={index} className="flex items-center space-x-3 p-2 bg-black/60 rounded-lg border border-gold-500/20">
                    <div className="w-8 h-8 bg-black/80 rounded-lg flex items-center justify-center border border-gold-500/30">
                      <span className="text-xs font-bold text-gold-300">M</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{mod.name}</p>
                      <p className="text-xs text-gray-400 truncate">Map Skin</p>
                    </div>
                      <div className="flex gap-1">
                        {isApplied ? (
                          <button
                            onClick={() => handleRemoveCustomMod(mod.path, mod.name)}
                            disabled={isProcessing || hasAnyOperation}
                            className={`px-2 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded border border-red-500/30 transition-colors ${
                              (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                            }`}
                          >
                            {isRemoving ? 'Removing...' : 'Remove'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleApplyDownloadedMod(mod)}
                            disabled={isProcessing || hasAnyOperation}
                            className={`px-2 py-1 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded border border-green-500/30 transition-colors ${
                              (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                            }`}
                          >
                            {isApplying ? 'Applying...' : 'Apply'}
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveDownloadedMod(mod)}
                          disabled={isProcessing || hasAnyOperation}
                          className={`px-2 py-1 text-xs bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 rounded border border-gray-500/30 transition-colors ${
                            (isProcessing || hasAnyOperation) ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90'
                          }`}
                        >
                          Delete
                        </button>
                      </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Applied Skins & Mods List */}
        {getTotalAppliedCount() === 0 ? (
          <div className="text-center py-16">
            <svg className="w-20 h-20 text-gray-600 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            
            <h3 className="text-2xl font-semibold text-gray-400 mb-4">No Applied Skins or Mods</h3>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">
              You haven't applied any skins or mods yet. Visit the Custom Skins section to inject your favorite mods or browse Official Skins.
            </p>
            
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => window.location.hash = '/custom-skins'}
                className="btn-primary flex items-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <span>Browse Custom Skins</span>
              </button>
              
              <button
                onClick={() => window.location.hash = '/skins'}
                className="btn-secondary flex items-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span>View Official Skins</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Official Skins */}
            {activeSkinsArray.map(([champion, skinData]) => {
              const championKey = getChampionKeyFromName(champion);
              return (
                <div key={`official-${champion}`} className="bg-black/80 backdrop-blur-sm rounded-lg border border-gold-500/30 p-4 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 rounded-lg border border-gold-500/30 overflow-hidden bg-black">
                          <img
                            src={getChampionIcon(championKey)}
                            alt={champion}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div className="w-full h-full bg-gradient-to-br from-gold-500/20 to-gold-600/30 flex items-center justify-center text-xs font-bold text-gold-400" style={{ display: 'none' }}>
                            {champion.charAt(0)}
                          </div>
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{champion}</h3>
                        <p className="text-gray-300 font-medium">{skinData.skinName}</p>
                        <p className="text-sm text-gray-400">
                          Applied {formatDistanceToNow(new Date(skinData.appliedAt))} ago
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="bg-gold-500/20 text-gold-300 px-3 py-1 rounded-full text-sm font-medium">
                          OFFICIAL SKIN
                        </span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handleRemoveIndividualSkin(champion)}
                      disabled={removingIndividual.has(champion)}
                      className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-red-200 border border-red-500/30 hover:border-red-500/50 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Remove this skin"
                    >
                      {removingIndividual.has(champion) ? (
                        <>
                          <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
                          Removing...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          Remove
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
            
            {/* Applied Custom Mods */}
            {loadingAppliedMods ? (
              <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                  <div key={`loading-${i}`} className="loading-skeleton h-24 rounded-lg"></div>
                ))}
              </div>
            ) : (
              appliedCustomMods.map((mod) => (
                <div key={`custom-${mod.path}`} className="bg-black/80 backdrop-blur-sm rounded-lg border border-gold-500/30 p-4 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-12 h-12 rounded-lg border overflow-hidden ${
                          mod.type === 'font' 
                            ? 'border-gold-500/30' 
                            : mod.type === 'map'
                            ? 'border-orange-500/30'
                            : 'border-gold-500/30'
                        }`}>
                          <img
                            src="./custom_skin.png"
                            alt={mod.type === 'font' ? 'Custom Font' : mod.type === 'map' ? 'Custom Map' : 'Custom Skin'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                          <div className={`w-full h-full flex items-center justify-center text-xs font-bold ${
                            mod.type === 'font' 
                              ? 'bg-gradient-to-br from-gold-500/20 to-gold-600/30 text-gold-400' 
                              : mod.type === 'map'
                              ? 'bg-gradient-to-br from-orange-500/20 to-amber-600/30 text-orange-400'
                              : 'bg-gradient-to-br from-gold-500/20 to-gold-600/30 text-gold-400'
                          }`} style={{ display: 'none' }}>
                            {mod.type === 'font' ? 'F' : mod.type === 'map' ? 'M' : 'S'}
                          </div>
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">{mod.name}</h3>
                          <p className="text-sm text-gray-400">Custom {mod.type === 'font' ? 'Font' : mod.type === 'map' ? 'Map' : 'Skin'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          mod.type === 'font' 
                            ? 'bg-gold-500/20 text-gold-300' 
                            : mod.type === 'map'
                            ? 'bg-orange-500/20 text-orange-300'
                            : 'bg-gold-500/20 text-gold-300'
                        }`}>
                          {mod.type === 'font' ? 'CUSTOM FONT' : mod.type === 'map' ? 'CUSTOM MAP' : 'CUSTOM SKIN'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => handleRemoveCustomMod(mod.path, mod.name)}
                        disabled={removingIndividual.has(mod.path)}
                        className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-red-200 border border-red-500/30 hover:border-red-500/50 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={`Remove this ${mod.type}`}
                      >
                        {removingIndividual.has(mod.path) ? (
                          <>
                            <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
                            Removing...
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Remove
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
            
            {getTotalAppliedCount() > 0 && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={handleRemoveAllSkins}
                  disabled={removingAll}
                  className="px-6 py-3 bg-red-600/20 hover:bg-red-600/30 text-red-300 hover:text-red-200 border border-red-600/30 hover:border-red-600/50 rounded-lg font-semibold transition-all duration-200 flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95"
                  title="Remove all applied skins and mods"
                >
                  {removingAll ? (
                    <>
                      <div className="w-5 h-5 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
                      Removing All Items...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Remove All Items
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Remove All Confirmation Modal */}
        <ConfirmModal
          isOpen={showRemoveAllModal}
          onClose={() => setShowRemoveAllModal(false)}
          onConfirm={confirmRemoveAll}
          title="Remove All Items"
          message={`Are you sure you want to remove all ${getTotalAppliedCount()} applied items? This will remove both official skins and custom mods.`}
          confirmText="Remove All"
          cancelText="Cancel"
        />

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setItemToDelete(null);
          }}
          onConfirm={confirmDelete}
          title="Delete Downloaded Item"
          message={`Are you sure you want to permanently delete "${itemToDelete?.name}"? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
        />
      </div>
    </div>
  );
};

export default AppliedSkins; 