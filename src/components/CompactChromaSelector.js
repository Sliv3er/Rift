import React, { useState, useEffect, useRef } from 'react';
import lockinImg from '../assets/lockin.png';
import { useApp } from '../context/AppContext';

const CompactChromaSelector = ({ chromas, championName, skinName, onClose, position }) => {
  const { state, actions } = useApp();
  const [selectedChroma, setSelectedChroma] = useState(chromas[0] || null);
  const [chromaFiles, setChromaFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [applyingChroma, setApplyingChroma] = useState(null);
  const [previewImage, setPreviewImage] = useState(null); // Changed to null initially
  const [imageLoading, setImageLoading] = useState(false);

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

  // Update preview image when selected chroma changes
  useEffect(() => {
    if (selectedChroma) {
      // Use the actual chroma image URL from Community Dragon if available
      if (selectedChroma.imageUrl) {
        setImageLoading(true);
        setPreviewImage(selectedChroma.imageUrl);
      } else {
        // Fallback to base skin image
        setPreviewImage(null); // Changed to null
      }
    } else {
      // No chroma selected, show base skin
      setPreviewImage(null); // Changed to null
    }
  }, [selectedChroma]);

  const findChromaFile = (chroma) => {
    return chromaFiles.find(file => 
      file.chromaId === chroma.id || 
      file.name.toLowerCase().includes(chroma.name.toLowerCase()) ||
      file.name.includes(chroma.id)
    );
  };

  const isCurrentChromaApplied = (chroma) => {
    const appliedSkin = state.appliedSkins.active[championName];
    if (!appliedSkin) return false;
    const chromaDisplayName = `${chroma.name} (${skinName})`;
    return appliedSkin.skinName === chromaDisplayName;
  };

  const hasAppliedSkin = () => {
    return !!state.appliedSkins.active[championName];
  };

  const handleApplyChroma = async (chroma) => {
    const chromaFile = findChromaFile(chroma);
    if (!chromaFile) {
      actions.showError(`Chroma file not found for ${chroma.name}`);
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

  const isChromaAvailable = (chroma) => {
    return findChromaFile(chroma) !== undefined;
  };

  if (!chromas || chromas.length === 0) {
    return null;
  }

  return (
            <div className="bg-black/95 backdrop-blur-md border border-gold-500/30 rounded-lg p-3 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <div className="w-1 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-xs font-medium text-gold-200">{skinName}</span>
          <span className="text-xs text-gray-400">
            {chromas.length} variants
          </span>
        </div>
        <button
          onClick={onClose}
          className="w-5 h-5 bg-gray-800/60 rounded text-gray-400 hover:text-white hover:bg-gray-700/60 transition-colors flex items-center justify-center"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Chroma Preview Image - League Style */}
      <div className="mb-3">
                  <div className="relative w-full h-32 bg-black/60 rounded border border-gold-500/20 overflow-hidden">
          {/* Loading overlay */}
          {imageLoading && (
            <div className="absolute inset-0 bg-gray-800/80 flex items-center justify-center z-10">
              <div className="loading-spinner w-5 h-5 border-gold-500"></div>
            </div>
          )}
          
          {previewImage ? (
            <img 
              src={previewImage} 
              alt={selectedChroma ? `${selectedChroma.name} Preview` : `${skinName} Preview`}
              className="w-full h-full object-contain bg-black/40"
              onLoad={() => setImageLoading(false)}
              onError={(e) => {
                setImageLoading(false);
                e.target.src = '/fallback-skin.svg';
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 002 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          
          {/* Golden frame overlay */}
          <div className="absolute inset-0 border-2 border-gold-500/30 rounded pointer-events-none"></div>
          
          {/* Selected chroma name overlay */}
          {selectedChroma && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-1">
              <p className="text-xs font-medium text-gold-200 text-center">{selectedChroma.name}</p>
            </div>
          )}
        </div>
      </div>

      {/* Chroma Selection - League Style */}
      <div className="flex items-center space-x-2 mb-2">
        <span className="text-xs text-gray-400 whitespace-nowrap">Choose:</span>
        <div className="flex items-center space-x-1.5">
          {chromas.slice(0, 9).map((chroma, index) => {
            const isSelected = selectedChroma?.id === chroma.id;
            const isAvailable = isChromaAvailable(chroma);
            const isApplied = isCurrentChromaApplied(chroma);
            
            return (
              <div
                key={chroma.id}
                onClick={() => isAvailable && setSelectedChroma(chroma)}
                onMouseEnter={() => isAvailable && setSelectedChroma(chroma)}
                className={`relative cursor-pointer transition-all duration-200 ${
                  isSelected ? 'scale-110' : 'hover:scale-105'
                } ${!isAvailable ? 'opacity-40 cursor-not-allowed' : ''}`}
                title={`${chroma.name}${isAvailable ? '' : ' (Missing)'}${isApplied ? ' - Applied' : ''}`}
              >
                {/* League-style border for selected */}
                {isSelected && (
                  <div 
                    className="absolute -inset-1 rounded-full"
                    style={{
                      background: isApplied 
                        ? 'linear-gradient(45deg, #10B981, #34D399, #10B981)'
                        : 'linear-gradient(45deg, #F59E0B, #FCD34D, #F59E0B)',
                      padding: '1px'
                    }}
                  >
                  <div className="w-full h-full rounded-full bg-black"></div>
                  </div>
                )}
                
                {/* Applied indicator ring */}
                {!isSelected && isApplied && (
                  <div 
                    className="absolute -inset-0.5 rounded-full"
                    style={{
                      background: 'linear-gradient(45deg, #10B981, #34D399)',
                      padding: '1px'
                    }}
                  >
                    <div className="w-full h-full rounded-full bg-black"></div>
                  </div>
                )}
                
                {/* Chroma dot */}
                <div 
                  className="w-4 h-4 rounded-full border border-gold-600/50 relative overflow-hidden"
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
                        index === 8 ? '#40E0D0, #AFEEEE' :
                        '#6495ED, #B0C4DE'})`,
                    boxShadow: isSelected 
                      ? '0 0 8px rgba(245, 158, 11, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                      : 'inset 0 1px 0 rgba(255, 255, 255, 0.15)'
                  }}
                >
                  {/* Shine effect */}
                  <div 
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, transparent 50%)'
                    }}
                  />
                  
                  {/* Applied checkmark */}
                  {isApplied && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <svg className="w-2 h-2 text-white drop-shadow-sm" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          
          {chromas.length > 9 && (
            <div className="text-xs text-gray-500 ml-1">
              +{chromas.length - 9}
            </div>
          )}
        </div>
      </div>

      {/* Selected Chroma Info & Action */}
      {selectedChroma && (
        <div className="bg-gray-800/40 rounded p-2">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gold-200 truncate">{selectedChroma.name}</p>
              <p className="text-xs text-gray-400">
                {isCurrentChromaApplied(selectedChroma) ? 'Applied' : 
                 hasAppliedSkin() ? 'Other skin active' : 
                 isChromaAvailable(selectedChroma) ? 'Ready' : 'Missing file'}
              </p>
            </div>
            
            {isChromaAvailable(selectedChroma) && (
              <div className="flex items-center space-x-1">
                {applyingChroma === selectedChroma.id ? (
                  <div className="relative w-20 h-20 flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : (
                                     <img 
                     src={lockinImg} 
                     alt=""
                    onClick={() => handleApplyChroma(selectedChroma)}
                    className="cursor-pointer transition-all duration-200 w-20 h-20 m-0 p-0 hover:scale-110 active:scale-95"
                    style={{ pointerEvents: (applyingChroma === selectedChroma.id || state.loading) ? 'none' : 'auto' }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompactChromaSelector; 