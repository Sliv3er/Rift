import React, { useState, useEffect } from 'react';
import lockinImg from '../assets/lockin.png';
import removeImg from '../assets/remove.png';
import { useApp } from '../context/AppContext';

const ChromaViewer = ({ chromas, championName, skinName, onClose, onApplyChroma }) => {
  const { state, actions } = useApp();
  const [selectedChroma, setSelectedChroma] = useState(chromas[0] || null);
  const [imageErrors, setImageErrors] = useState(new Set());
  const [chromaFiles, setChromaFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [applyingChroma, setApplyingChroma] = useState(null);

  // Load chroma files when component mounts
  useEffect(() => {
    const loadChromaFiles = async () => {
      if (!state.settings.skinsFolder || !championName || !skinName) {
        setLoadingFiles(false);
        return;
      }

      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.findChromaFiles(
            state.settings.skinsFolder,
            championName,
            skinName
          );

          if (result.success) {
            setChromaFiles(result.chromaFiles);
          } else {
            console.error('Failed to load chroma files:', result.error);
          }
        }
      } catch (error) {
        console.error('Error loading chroma files:', error);
      } finally {
        setLoadingFiles(false);
      }
    };

    loadChromaFiles();
  }, [state.settings.skinsFolder, championName, skinName]);

  const handleImageError = (chromaId) => {
    setImageErrors(prev => new Set([...prev, chromaId]));
  };

  const handleImageLoad = (chromaId) => {
    setImageErrors(prev => {
      const newSet = new Set(prev);
      newSet.delete(chromaId);
      return newSet;
    });
  };

  const findChromaFile = (chroma) => {
    return chromaFiles.find(file => 
      file.chromaId === chroma.id || 
      file.name.toLowerCase().includes(chroma.name.toLowerCase()) ||
      file.name.includes(chroma.id)
    );
  };

  // Check if the current selected chroma is applied
  const isCurrentChromaApplied = (chroma) => {
    const appliedSkin = state.appliedSkins.active[championName];
    if (!appliedSkin) return false;
    
    // Check if the applied skin name matches this chroma
    const chromaDisplayName = `${chroma.name} (${skinName})`;
    return appliedSkin.skinName === chromaDisplayName;
  };

  // Check if any skin/chroma is applied for this champion
  const hasAppliedSkin = () => {
    return !!state.appliedSkins.active[championName];
  };

  const handleApplyChroma = async (chroma) => {
    const chromaFile = findChromaFile(chroma);
    if (!chromaFile) {
      actions.showError(`Chroma file not found for ${chroma.name}`);
      return;
    }

    if (!state.settings.cslolToolsPath) {
      actions.showError('Please configure CSLol Tools path in Settings first');
      return;
    }

    if (!state.settings.leagueGamePath) {
      actions.showError('Please configure League of Legends game path in Settings first');
      return;
    }

    setApplyingChroma(chroma.id);

    try {
      if (chromaFile && actions.injectSkin) {
      await actions.injectSkin(
        chromaFile.path, 
        `${chroma.name} (${skinName})`, 
        championName
      );
        
        actions.showNotification(
          `Applied chroma: ${chroma.name}`, 
          'success'
        );
      } else {
        throw new Error('Chroma file or inject function not found');
      }
    } catch (error) {
      actions.showError(`Failed to apply chroma: ${error.message}`);
    } finally {
      setApplyingChroma(null);
    }
  };

  const handleRemoveChroma = async () => {
    setApplyingChroma(selectedChroma.id);
    
    try {
      await actions.removeSkin(championName);
    } catch (error) {
      // The error will already be handled by the actions.removeSkin function with better messaging
      // No need to show additional error here as it would be redundant
    } finally {
      setApplyingChroma(null);
    }
  };

  const isChromaAvailable = (chroma) => {
    return findChromaFile(chroma) !== undefined;
  };

  if (!chromas || chromas.length === 0) {
    return null;
  }

  const currentChromaApplied = selectedChroma && isCurrentChromaApplied(selectedChroma);
  const otherSkinApplied = hasAppliedSkin() && !currentChromaApplied;

  return (
    <div className="fixed inset-0 bg-black/80 z-70 flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="relative w-96 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: `linear-gradient(135deg, 
            rgba(30, 50, 30, 0.95) 0%, 
            rgba(20, 35, 25, 0.95) 25%, 
            rgba(25, 40, 20, 0.95) 50%, 
            rgba(15, 30, 15, 0.95) 75%, 
            rgba(10, 25, 10, 0.95) 100%)`,
          backgroundImage: `
            radial-gradient(circle at 20% 20%, rgba(40, 60, 30, 0.3) 0%, transparent 50%),
            radial-gradient(circle at 80% 80%, rgba(50, 70, 40, 0.2) 0%, transparent 50%),
            radial-gradient(circle at 40% 60%, rgba(30, 50, 25, 0.4) 0%, transparent 30%)
          `,
          border: '2px solid rgba(160, 120, 80, 0.4)',
          boxShadow: `
            0 0 30px rgba(160, 120, 80, 0.3),
            inset 0 1px 0 rgba(200, 160, 120, 0.2)
          `
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-yellow-600/30">
          <div>
            <h3 className="text-gold-200 font-bold text-lg">{skinName}</h3>
            <p className="text-gold-400/70 text-sm">{chromas.length} Chromas Available</p>
            {hasAppliedSkin() && (
              <p className="text-green-400 text-xs mt-1">
                • {state.appliedSkins.active[championName].skinName} is applied
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-black/60 rounded-lg text-gray-300 hover:text-white hover:bg-black/80 transition-colors flex items-center justify-center"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Main Chroma Preview */}
        <div className="p-4">
          <div className="relative rounded-lg overflow-hidden border-2 border-yellow-600/40 mb-4">
            {selectedChroma && (
              <>
                {!imageErrors.has(selectedChroma.id) ? (
                  <img
                    src={selectedChroma.imageUrl}
                    alt={selectedChroma.name}
                    className="w-full h-40 object-cover"
                    onError={() => handleImageError(selectedChroma.id)}
                    onLoad={() => handleImageLoad(selectedChroma.id)}
                  />
                ) : (
                  <div className="w-full h-40 bg-gray-700 flex items-center justify-center">
                    <div className="text-center">
                      <svg className="w-8 h-8 text-gray-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="text-gray-400 text-xs">No preview</p>
                    </div>
                  </div>
                )}

                {/* Applied indicator overlay */}
                {currentChromaApplied && (
                  <div className="absolute top-4 right-4 flex items-center space-x-2 bg-green-500/90 text-white px-3 py-1.5 rounded-full text-sm font-medium shadow-lg">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Applied</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Selected Chroma Info */}
          {selectedChroma && (
            <div className="text-center mb-4">
              <h4 className="text-gold-200 font-semibold text-base mb-2">{selectedChroma.name}</h4>
              
              {/* Apply/Remove Image for Selected Chroma */}
              <div className="flex justify-center">
                {applyingChroma === selectedChroma.id ? (
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : currentChromaApplied ? (
                                     <img 
                     src={removeImg} 
                     alt=""
                    onClick={() => handleRemoveChroma()}
                    className="cursor-pointer transition-all duration-200 w-24 h-24 hover:scale-110 active:scale-95"
                  />
                ) : otherSkinApplied ? (
                  <div className="opacity-50">
                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728" />
                    </svg>
                  </div>
                ) : isChromaAvailable(selectedChroma) ? (
                                     <img 
                     src={lockinImg} 
                     alt=""
                    onClick={() => handleApplyChroma(selectedChroma)}
                    className="cursor-pointer transition-all duration-200 w-28 h-28 m-0 p-0 hover:scale-110 active:scale-95"
                  />
                ) : (
                  <div className="opacity-50">
                    <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Chroma Selector */}
          <div className="flex justify-center items-center">
            <div className="flex items-center space-x-3 px-4 py-2">
              {chromas.map((chroma, index) => {
                const isSelected = selectedChroma?.id === chroma.id;
                const isAvailable = isChromaAvailable(chroma);
                const isApplied = isCurrentChromaApplied(chroma);
                
                return (
                  <div
                    key={chroma.id}
                    onClick={() => setSelectedChroma(chroma)}
                    className={`relative cursor-pointer transition-all duration-200 ${
                      isSelected ? 'scale-110' : 'hover:scale-105'
                    }`}
                    title={`${chroma.name}${isAvailable ? ' (Available)' : ' (Missing)'}${isApplied ? ' - Applied' : ''}`}
                  >
                    {/* League-style outer golden ring for selected */}
                    {isSelected && (
                      <div 
                        className="absolute inset-0 w-7 h-7 rounded-full -m-1.5"
                        style={{
                          background: isApplied 
                            ? 'conic-gradient(from 0deg, #10B981 0%, #34D399 25%, #10B981 50%, #34D399 75%, #10B981 100%)'
                            : 'conic-gradient(from 0deg, #C89B3C 0%, #F0E6D2 25%, #C89B3C 50%, #F0E6D2 75%, #C89B3C 100%)',
                          padding: '2px'
                        }}
                      >
                        <div className="w-full h-full rounded-full bg-black"></div>
                      </div>
                    )}
                    
                    {/* Applied indicator ring for non-selected applied chromas */}
                    {!isSelected && isApplied && (
                      <div 
                        className="absolute inset-0 w-7 h-7 rounded-full -m-1.5"
                        style={{
                          background: 'conic-gradient(from 0deg, #10B981 0%, #34D399 50%, #10B981 100%)',
                          padding: '1px'
                        }}
                      >
                        <div className="w-full h-full rounded-full bg-black"></div>
                      </div>
                    )}
                    
                    {/* Inner chroma dot */}
                    <div 
                      className={`relative w-4 h-4 rounded-full border overflow-hidden z-10 ${
                        !isAvailable ? 'opacity-50' : ''
                      } ${
                        isApplied ? 'border-green-400/80' : 'border-gold-600/60'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, 
                          ${index === 0 ? '#8B4513, #D2691E' : 
                            index === 1 ? '#DC143C, #FF6347' : 
                            index === 2 ? '#4682B4, #87CEEB' : 
                            index === 3 ? '#32CD32, #90EE90' : 
                            index === 4 ? '#FFD700, #FFF8DC' : 
                            index === 5 ? '#9932CC, #DDA0DD' : 
                            index === 6 ? '#FF4500, #FFA500' : 
                            index === 7 ? '#FF1493, #FFB6C1' : 
                            '#6495ED, #B0C4DE'})`,
                        boxShadow: isSelected 
                          ? isApplied
                            ? '0 0 8px rgba(16, 185, 129, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
                            : '0 0 8px rgba(200, 155, 60, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.3)'
                          : 'inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                      }}
                    >
                      {/* Highlight effect */}
                      <div className="absolute top-0 left-0 w-2 h-2 bg-white/40 rounded-full"></div>
                      
                      {/* Applied checkmark for applied chromas */}
                      {isApplied && (
                        <div className="absolute inset-0 bg-green-500/30 flex items-center justify-center">
                          <svg className="w-2 h-2 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                      
                      {/* Availability indicator */}
                      {!isAvailable && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <svg className="w-2 h-2 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChromaViewer; 