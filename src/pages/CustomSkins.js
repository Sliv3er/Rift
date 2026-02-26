import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import RuneforgeBrowser from '../components/RuneforgeBrowser';
import ConfirmModal from '../components/ConfirmModal';
import UploadCategoryModal from '../components/UploadCategoryModal';

const CustomSkins = () => {
  const { state, actions } = useApp();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState(() => {
    return searchParams.get('tab') || 'downloaded';
  });
  const [activeCategory, setActiveCategory] = useState('all'); // 'all', 'skins', 'fonts', 'maps'
  
  // Downloaded mods states
  const [downloadedSkins, setDownloadedSkins] = useState([]);
  const [downloadedFonts, setDownloadedFonts] = useState([]);
  const [downloadedMaps, setDownloadedMaps] = useState([]);
  
  // Upload states
  const [isUploading, setIsUploading] = useState(false);
  
  // Applied mods tracking
  const [appliedMods, setAppliedMods] = useState(new Set());
  const [operationInProgress, setOperationInProgress] = useState(null);
  const [loadingMods, setLoadingMods] = useState(new Set());

  // Modal state
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    mod: null
  });

  // Upload category modal
  const [uploadModal, setUploadModal] = useState({
    isOpen: false,
    file: null,
    fileName: ''
  });

  // Download progress tracking
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ fileName: '', progress: 0 });

  useEffect(() => {
    loadDownloadedMods();
    loadAppliedMods();
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams, activeTab]);

  useEffect(() => {
    if (activeTab === 'downloaded') {
      loadDownloadedMods();
      loadAppliedMods();
    }
  }, [activeTab]);

  // Listen for download events from browser
  useEffect(() => {
    const handleDownloadStart = (e) => {
        setIsDownloading(true);
      setDownloadProgress({ fileName: e.detail.fileName || 'Unknown', progress: 0 });
    };

    const handleDownloadProgress = (e) => {
      setDownloadProgress(prev => ({ ...prev, progress: e.detail.progress || 0 }));
    };

         const handleDownloadComplete = (e) => {
        setIsDownloading(false);
        setDownloadProgress({ fileName: '', progress: 0 });
      
       // Always refresh downloaded mods after a download, regardless of active tab
      console.log('🔄 Download event completed, refreshing mod lists...');
      
      // Use the same retry mechanism as the other handleDownloadComplete
      const refreshWithRetry = async (attempt = 1, maxAttempts = 3) => {
        try {
          console.log(`📋 Refreshing downloaded mods (attempt ${attempt}/${maxAttempts})`);
          
          await loadDownloadedMods();
          await loadAppliedMods();
          
          console.log('✅ Mod list refresh completed from download event');
        } catch (error) {
          console.error('❌ Error refreshing mods from download event:', error);
          if (attempt < maxAttempts) {
            setTimeout(() => refreshWithRetry(attempt + 1, maxAttempts), 2000);
          }
        }
      };
      
      setTimeout(() => refreshWithRetry(), 1500);
       
       // Show success message
       if (e.detail?.fileName) {
         actions.showNotification(`Successfully downloaded ${e.detail.fileName}`, 'success');
      }
    };

    const handleDownloadError = (e) => {
        setIsDownloading(false);
        setDownloadProgress({ fileName: '', progress: 0 });
      actions.showError(e.detail.error || 'Download failed');
    };

    window.addEventListener('download-start', handleDownloadStart);
    window.addEventListener('download-progress', handleDownloadProgress);
    window.addEventListener('download-complete', handleDownloadComplete);
    window.addEventListener('download-error', handleDownloadError);

    // Additional event listeners for Runeforge downloads
    const handleRuneforgeDownload = () => {
      setTimeout(() => {
        loadDownloadedMods();
        loadAppliedMods();
      }, 2000);
    };

    // Listen for Electron download events too
    if (window.electronAPI?.onDownloadCompleted) {
      window.electronAPI.onDownloadCompleted((data) => {
        console.log('📥 Electron download completed:', data);
        setIsDownloading(false);
        setDownloadProgress({ fileName: '', progress: 0 });
        
        // Auto-refresh downloaded mods and applied mods
      setTimeout(() => {
        loadDownloadedMods();
        loadAppliedMods();
        }, 1000);
        
        if (data?.fileName) {
          actions.showNotification(`Successfully downloaded ${data.fileName}`, 'success');
    }
      });
    }
    if (window.electronAPI?.onFontDownloaded) {
      window.electronAPI.onFontDownloaded(handleRuneforgeDownload);
    }
    if (window.electronAPI?.onCustomSkinDownloaded) {
      window.electronAPI.onCustomSkinDownloaded(handleRuneforgeDownload);
    }

    return () => {
      window.removeEventListener('download-start', handleDownloadStart);
      window.removeEventListener('download-progress', handleDownloadProgress);
      window.removeEventListener('download-complete', handleDownloadComplete);
      window.removeEventListener('download-error', handleDownloadError);
    };
  }, [activeTab, actions]);

  const loadAppliedMods = useCallback(async () => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.getAppliedMods();
        if (result.success) {
          const appliedPaths = new Set(result.appliedMods.map(mod => mod.path));
          setAppliedMods(appliedPaths);
        }
      }
    } catch (error) {
      console.error('Failed to load applied mods:', error);
      }
  }, []);

  const loadDownloadedMods = async () => {
    setLoadingMods(new Set());
    try {
      if (window.electronAPI) {
        console.log('📂 Scanning downloaded mods directories...');
        
        const [skinsResult, fontsResult, mapsResult] = await Promise.all([
          window.electronAPI.scanDownloadedMods('custom_skins'),
          window.electronAPI.scanDownloadedMods('fonts'),
          window.electronAPI.scanDownloadedMods('custom_maps')
        ]);

        console.log('📊 Scan results:', {
          skins: skinsResult.success ? skinsResult.mods.length : 'failed',
          fonts: fontsResult.success ? fontsResult.mods.length : 'failed', 
          maps: mapsResult.success ? mapsResult.mods.length : 'failed'
        });

        if (skinsResult.success) {
          setDownloadedSkins(skinsResult.mods);
          console.log(`✅ Found ${skinsResult.mods.length} skins`);
        } else {
          setDownloadedSkins([]);
          console.warn('❌ Failed to scan skins directory');
        }

        if (fontsResult.success) {
          setDownloadedFonts(fontsResult.mods);
          console.log(`✅ Found ${fontsResult.mods.length} fonts`);
        } else {
          setDownloadedFonts([]);
          console.warn('❌ Failed to scan fonts directory');
        }

        if (mapsResult.success) {
          setDownloadedMaps(mapsResult.mods);
          console.log(`✅ Found ${mapsResult.mods.length} maps`);
        } else {
          setDownloadedMaps([]);
          console.warn('❌ Failed to scan maps directory');
        }
        
        const totalMods = (skinsResult.success ? skinsResult.mods.length : 0) + 
                         (fontsResult.success ? fontsResult.mods.length : 0) + 
                         (mapsResult.success ? mapsResult.mods.length : 0);
        console.log(`📋 Total mods loaded: ${totalMods}`);
      }
    } catch (error) {
      console.error('Failed to load downloaded mods:', error);
    }
  };

  const handleApplyMod = async (mod) => {
    if (!state.settings.cslolToolsPath) {
      actions.showError('Please configure CSLol Tools path in Settings first');
      return;
    }

    setLoadingMods(prev => new Set([...prev, mod.path]));
    setOperationInProgress(`Applying ${mod.name}...`);

    try {
      // Apply the mod
      const folderType = mod.type === 'font' ? 'fonts' : mod.type === 'map' ? 'custom_maps' : 'skins';
        const result = await window.electronAPI.injectSkin(
        mod.championName || 'CustomMod',
          mod.name,
          mod.path
        );

        if (result.success) {
          setAppliedMods(prev => new Set([...prev, mod.path]));
        actions.showNotification(`Successfully applied ${mod.name}`, 'success');
        await loadAppliedMods();
      } else {
        actions.showError(`Failed to apply ${mod.name}: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to apply mod:', error);
      actions.showError(`Failed to apply ${mod.name}: ${error.message}`);
    } finally {
      setLoadingMods(prev => {
        const newSet = new Set(prev);
        newSet.delete(mod.path);
        return newSet;
      });
      setOperationInProgress(null);
    }
  };

  const handleRemoveMod = async (mod) => {
    setLoadingMods(prev => new Set([...prev, mod.path]));
    setOperationInProgress(`Removing ${mod.name}...`);

    try {
      const result = await window.electronAPI.removeSpecificMod(
        mod.path,
        state.settings.cslolToolsPath,
        state.settings.leagueGamePath
      );
        
        if (result.success) {
          setAppliedMods(prev => {
            const newSet = new Set(prev);
            newSet.delete(mod.path);
            return newSet;
          });
        actions.showNotification(`Successfully removed ${mod.name}`, 'success');
        await loadAppliedMods();
      } else {
        actions.showError(`Failed to remove ${mod.name}: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to remove mod:', error);
      actions.showError(`Failed to remove ${mod.name}: ${error.message}`);
    } finally {
      setLoadingMods(prev => {
        const newSet = new Set(prev);
        newSet.delete(mod.path);
        return newSet;
      });
      setOperationInProgress(null);
    }
  };

  const handleDeleteClick = (mod) => {
    setDeleteModal({ isOpen: true, mod });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.mod) return;

    try {
      const result = await window.electronAPI.deleteDownloadedMod(deleteModal.mod.path);
      if (result.success) {
        actions.showNotification(`Successfully deleted ${deleteModal.mod.name}`, 'success');
        await loadDownloadedMods();
        await loadAppliedMods();
      } else {
        actions.showError(`Failed to delete ${deleteModal.mod.name}: ${result.error}`);
      }
    } catch (error) {
      console.error('Failed to delete mod:', error);
      actions.showError(`Failed to delete ${deleteModal.mod.name}: ${error.message}`);
    }
    
    setDeleteModal({ isOpen: false, mod: null });
  };

  const handleDeleteCancel = () => {
    setDeleteModal({ isOpen: false, mod: null });
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.fantome')) {
      actions.showError('Only .fantome files are supported');
      return;
    }

    // Show categorization modal
    setUploadModal({
      isOpen: true,
      file: file,
      fileName: file.name
    });

    // Clear the input so user can select the same file again if needed
    event.target.value = '';
  };

  const handleCategorySelect = async (category) => {
    if (!uploadModal.file) return;

    setIsUploading(true);

    try {
      if (window.electronAPI && window.electronAPI.saveUploadedMod) {
        const arrayBuffer = await uploadModal.file.arrayBuffer();
        let folderType = 'custom_skins';
        
        if (category === 'font') {
          folderType = 'fonts';
        } else if (category === 'map') {
          folderType = 'custom_maps';
        } else if (category === 'skin') {
          folderType = 'custom_skins';
        }

        const result = await window.electronAPI.saveUploadedMod(arrayBuffer, uploadModal.file.name, folderType);
        
        if (result.success) {
          actions.showNotification(`Successfully uploaded ${uploadModal.file.name} as ${category}`, 'success');
          await loadDownloadedMods();
        } else {
          actions.showError(result.error || 'Failed to upload file');
        }
      } else {
        actions.showError('Upload functionality not available - please restart the application');
      }
    } catch (error) {
      actions.showError(`Failed to upload file: ${error.message}`);
    } finally {
      setIsUploading(false);
      setUploadModal({ isOpen: false, file: null, fileName: '' });
    }
  };

  const isModApplied = (modPath) => appliedMods.has(modPath);
  const isModLoading = (modPath) => loadingMods.has(modPath);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Combine all mods for unified view
  const allMods = [
    ...downloadedSkins,
    ...downloadedFonts, 
    ...downloadedMaps
  ];

  // Filter mods based on search and category, then sort by download date (newest first)
  const filteredMods = allMods
    .filter(mod => {
    const matchesSearch = mod.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (mod.championName && mod.championName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (activeCategory === 'all') return matchesSearch;
    if (activeCategory === 'skins') return matchesSearch && mod.type === 'skin';
    if (activeCategory === 'fonts') return matchesSearch && mod.type === 'font';
    if (activeCategory === 'maps') return matchesSearch && mod.type === 'map';
    
    return matchesSearch;
    })
    .sort((a, b) => {
      // Sort by download date (newest first)
      const dateA = new Date(a.downloadedAt);
      const dateB = new Date(b.downloadedAt);
      return dateB - dateA;
  });

  const getTypeIcon = (type) => {
    switch (type) {
      case 'font': return '🔤';
      case 'map': return '🗺️';
      default: return '🎨';
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'font': return 'text-gold-400 bg-gold-500/20';
      case 'map': return 'text-orange-400 bg-orange-500/20';
              default: return 'text-gold-300 bg-black/60 border border-gold-500/20';
    }
  };

  const handleDownloadComplete = () => {
    // Refresh the downloaded mods list with retry mechanism
    console.log('🔄 Download completed, refreshing mod lists...');
    
    const refreshWithRetry = async (attempt = 1, maxAttempts = 3) => {
      try {
        console.log(`📋 Refreshing downloaded mods (attempt ${attempt}/${maxAttempts})`);
        
        // Get count before refresh
        const totalBefore = downloadedSkins.length + downloadedFonts.length + downloadedMaps.length;
        
        await loadDownloadedMods();
        await loadAppliedMods();
        
        // Get count after refresh  
        const totalAfter = downloadedSkins.length + downloadedFonts.length + downloadedMaps.length;
        
        console.log(`📊 Mod counts - Before: ${totalBefore}, After: ${totalAfter}`);
        
        // If no new mods appeared and we have retries left, try again
        if (totalAfter === totalBefore && attempt < maxAttempts) {
          console.log(`⏳ No new mods detected, retrying in 2 seconds...`);
          setTimeout(() => refreshWithRetry(attempt + 1, maxAttempts), 2000);
        } else {
          console.log('✅ Mod list refresh completed');
        }
      } catch (error) {
        console.error('❌ Error refreshing mods:', error);
        if (attempt < maxAttempts) {
          setTimeout(() => refreshWithRetry(attempt + 1, maxAttempts), 2000);
        }
      }
    };
    
    // Start first refresh with longer initial delay
    setTimeout(() => refreshWithRetry(), 1500);
  };

  return (
    <>
      <div className="h-full flex flex-col bg-gradient-to-br from-black via-dark-800 to-black">
        {/* Header */}
        <div className="flex-shrink-0 p-4 border-b border-gold-500/30">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">Custom Content</h1>
              <p className="text-sm text-gold-400 mt-1">Manage your downloaded mods and browse new content</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex-shrink-0 px-4 pt-4">
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setActiveTab('downloaded');
                // Refresh downloaded mods when switching to downloaded tab
                setTimeout(() => {
                  loadDownloadedMods();
                  loadAppliedMods();
                }, 100);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'downloaded' 
                  ? 'bg-gold-600 text-black' 
                  : 'bg-dark-800 text-gold-300 hover:bg-dark-700'
              }`}
            >
              Downloaded ({allMods.length})
            </button>
            <button
              onClick={() => setActiveTab('browse')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'browse' 
                  ? 'bg-gold-600 text-black' 
                  : 'bg-dark-800 text-gold-300 hover:bg-dark-700'
              }`}
            >
              Browse Store
            </button>
            </div>
          </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'browse' ? (
            <div className="h-full">
              <RuneforgeBrowser 
                type="skins"
                onDownloadComplete={handleDownloadComplete}
              />
            </div>
          ) : (
            <div className="h-full overflow-y-auto">
              <div className="p-4">
                {/* Controls */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    {/* Search */}
          <div className="relative">
                      <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
                        placeholder="Search mods..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 bg-black/80 border border-gold-500/30 rounded-lg text-white placeholder-gold-300 focus:border-gold-500 focus:outline-none text-sm w-64"
            />
          </div>

                    {/* Category Filter */}
                    <div className="flex space-x-1">
                      {[
                        { key: 'all', name: 'All', count: allMods.length },
                        { key: 'skins', name: 'Skins', count: downloadedSkins.length },
                        { key: 'fonts', name: 'Fonts', count: downloadedFonts.length },
                        { key: 'maps', name: 'Maps', count: downloadedMaps.length }
                      ].map((category) => (
                        <button
                          key={category.key}
                          onClick={() => setActiveCategory(category.key)}
                          className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                            activeCategory === category.key
                              ? 'bg-gold-600 text-black'
                              : 'bg-black/60 text-gold-300 hover:bg-black/80 border border-gold-500/30'
                          }`}
                        >
                          {category.name} ({category.count})
                        </button>
                      ))}
                    </div>
                  </div>

                                     {/* Upload Button */}
                   <div className="flex items-center space-x-3">
                     {/* Applied Status */}
                     {appliedMods.size > 0 && (
                       <div className="text-sm text-green-400">
                         {appliedMods.size} mod{appliedMods.size !== 1 ? 's' : ''} applied
                       </div>
                     )}
                     
                     {/* Refresh Button */}
                     <button
                       onClick={() => {
                         loadDownloadedMods();
                         loadAppliedMods();
                       }}
                       className="px-3 py-2 rounded-lg text-sm font-medium bg-black/60 hover:bg-black/80 text-gold-300 transition-colors border border-gold-500/30"
                       title="Refresh downloaded mods"
                     >
                       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                     </button>

                     {/* Upload */}
                     <label className="relative">
              <input
                type="file"
                className="hidden"
                accept=".fantome"
                onChange={handleFileUpload}
                disabled={isUploading}
              />
                       <button
                         className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2 ${
                           isUploading
                             ? 'bg-black/40 text-gold-500/50 cursor-not-allowed border border-gold-500/20'
                             : 'bg-gold-600 hover:bg-gold-700 text-black'
                         }`}
                         disabled={isUploading}
                         onClick={() => !isUploading && document.querySelector('input[type="file"]').click()}
                       >
                         {isUploading ? (
                           <>
                             <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                             <span>Uploading...</span>
                           </>
                         ) : (
                           <>
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                             </svg>
                             <span>Upload .fantome</span>
                           </>
                         )}
                       </button>
            </label>
          </div>
                </div>

                {/* Mods List */}
                {filteredMods.length === 0 ? (
                  <div className="glass-card p-8 text-center">
                <svg className="w-12 h-12 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                    <p className="text-gray-400 text-lg mb-2">No mods found</p>
                <p className="text-gray-500 text-sm">
                      {searchTerm ? 'Try adjusting your search or filters' : 'Download mods from the browse store to see them here'}
                </p>
              </div>
            ) : (
                  <div className="glass-card">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-700/30">
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase tracking-wide">Mod</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase tracking-wide">Type</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase tracking-wide">Size</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase tracking-wide">Downloaded</th>
                            <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase tracking-wide">Status</th>
                            <th className="text-right py-3 px-4 text-xs font-medium text-gray-400 uppercase tracking-wide">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700/30">
                          {filteredMods.map((mod) => {
                        const isApplied = isModApplied(mod.path);
                        const isLoading = isModLoading(mod.path);
                        const hasAnyOperation = loadingMods.size > 0;
                        
                        return (
                              <tr key={mod.path} className="hover:bg-black/40 transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center space-x-3">
                                    <div className="flex-shrink-0 w-8 h-8 bg-black/80 rounded-lg flex items-center justify-center border border-gold-500/30">
                                      <span className="text-sm text-gold-300">{getTypeIcon(mod.type)}</span>
                                    </div>
                              <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-white truncate">{mod.name}</p>
                                {mod.championName && mod.championName !== 'Unknown' && mod.championName !== 'CustomSkins' && (
                                        <p className="text-xs text-gray-400 truncate">{mod.championName}</p>
                                )}
                              </div>
                            </div>
                                </td>
                                <td className="py-3 px-4">
                                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getTypeColor(mod.type)}`}>
                                    {mod.type === 'skin' ? 'Skin' : mod.type === 'font' ? 'Font' : 'Map'}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <span className="text-sm text-gray-300">{formatFileSize(mod.size)}</span>
                                </td>
                                <td className="py-3 px-4">
                                  <span className="text-sm text-gray-300">{formatDate(mod.downloadedAt)}</span>
                                </td>
                                <td className="py-3 px-4">
                                    {isApplied ? (
                                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-500/20 text-green-400">
                                      Applied
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-500/20 text-gray-400">
                                      Not Applied
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center justify-end space-x-2">
                              {isLoading ? (
                                      <div className="flex items-center space-x-2">
                                                    <div className="w-4 h-4 border-2 border-gold-400 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm text-gold-400">
                                    {isApplied ? 'Removing...' : 'Applying...'}
                                  </span>
                                </div>
                              ) : (
                                <>
                                  <button
                                    onClick={() => isApplied ? handleRemoveMod(mod) : handleApplyMod(mod)}
                                    disabled={!state.settings.cslolToolsPath || hasAnyOperation}
                                          className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                                      !state.settings.cslolToolsPath || hasAnyOperation
                                              ? 'bg-black/40 text-gold-500/50 cursor-not-allowed opacity-50 border border-gold-500/20'
                                        : isApplied
                                                ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30 hover:opacity-90'
                                                : 'bg-green-500/20 text-green-300 hover:bg-green-500/30 border border-green-500/30 hover:opacity-90'
                                          }`}
                                          title={!state.settings.cslolToolsPath ? 'Configure CSLol Tools path in Settings first' : hasAnyOperation ? 'Another operation is in progress' : (isApplied ? 'Remove mod' : 'Apply mod')}
                                  >
                                          {isApplied ? 'Remove' : 'Apply'}
                                  </button>
                                  <button
                                    onClick={() => handleDeleteClick(mod)}
                                    disabled={hasAnyOperation}
                                          className={`px-3 py-1.5 rounded text-xs font-medium bg-gray-500/20 text-gray-300 border border-gray-500/30 transition-colors ${
                                            hasAnyOperation ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-500/30 hover:opacity-90'
                                          }`}
                                          title={hasAnyOperation ? 'Another operation is in progress' : 'Delete file'}
                                  >
                                          Delete
                                  </button>
                                </>
                              )}
                            </div>
                                </td>
                              </tr>
                        );
                      })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Operation Status */}
        {operationInProgress && (
          <div className="fixed bottom-4 right-4 bg-gold-600 text-black px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm">{operationInProgress}</span>
          </div>
        )}

        {/* Download Progress */}
        {isDownloading && (
          <div className="fixed bottom-4 right-4 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg">
            <div className="flex items-center space-x-2 mb-1">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm font-medium">Downloading...</span>
            </div>
            <div className="text-xs text-green-100 truncate max-w-48">{downloadProgress.fileName}</div>
            {downloadProgress.progress > 0 && (
              <div className="w-48 bg-green-700 rounded-full h-1 mt-1">
                <div 
                  className="bg-white h-1 rounded-full transition-all duration-300" 
                  style={{ width: `${downloadProgress.progress}%` }}
                ></div>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Mod"
        message={deleteModal.mod ? `Are you sure you want to delete "${deleteModal.mod.name}"? This action cannot be undone.` : ''}
        confirmText="Delete"
        cancelText="Cancel"
      />

      {/* Upload Category Modal */}
      <UploadCategoryModal
        isOpen={uploadModal.isOpen}
        onClose={() => setUploadModal({ isOpen: false, file: null, fileName: '' })}
        fileName={uploadModal.fileName}
        onCategorySelect={handleCategorySelect}
      />
    </>
  );
};

export default CustomSkins; 