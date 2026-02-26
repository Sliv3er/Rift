import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useApp } from '../context/AppContext';

const Skins = () => {
  const { state, actions } = useApp();
  const [champions, setChampions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChampion, setSelectedChampion] = useState(null);
  const [selectedSkin, setSelectedSkin] = useState(null);
  const [currentVersion, setCurrentVersion] = useState('14.14.1');
  const [viewingChromas, setViewingChromas] = useState(null);
  const [expandedSkinId, setExpandedSkinId] = useState(null);
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [sortBy, setSortBy] = useState('FAVORITE');
  const [skinPageIndex, setSkinPageIndex] = useState(0);
  const [showSkinPreview, setShowSkinPreview] = useState(false);
  const [previewSkin, setPreviewSkin] = useState(null);
  const chromaSelectorRef = useRef(null);

  const roles = [
    { key: 'ALL', name: 'All', icon: '⚔️' },
    { key: 'ASSASSIN', name: 'Assassin', icon: '🗡️' },
    { key: 'FIGHTER', name: 'Fighter', icon: '⚔️' },
    { key: 'MAGE', name: 'Mage', icon: '🔮' },
    { key: 'MARKSMAN', name: 'Marksman', icon: '🏹' },
    { key: 'SUPPORT', name: 'Support', icon: '🛡️' },
    { key: 'TANK', name: 'Tank', icon: '🛡️' }
  ];

  useEffect(() => {
    fetchChampionData();
    if (state.settings.skinsFolder) {
      actions.scanChromas(state.settings.skinsFolder);
      if (Object.keys(state.customSkins).length === 0) {
        actions.scanSkinsFolder(state.settings.skinsFolder);
      }
    }
  }, []);

  // Click outside to close chroma modal
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (expandedSkinId && chromaSelectorRef.current && !chromaSelectorRef.current.contains(event.target)) {
        setExpandedSkinId(null);
        setViewingChromas(null);
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === 'Escape' && expandedSkinId) {
        setExpandedSkinId(null);
        setViewingChromas(null);
      }
    };

    if (expandedSkinId) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscapeKey);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscapeKey);
      };
    }
  }, [expandedSkinId]);

  const fetchChampionData = async () => {
    try {
      setLoading(true);
      const versionResponse = await axios.get('https://ddragon.leagueoflegends.com/api/versions.json');
      const latestVersion = versionResponse.data[0];
      setCurrentVersion(latestVersion);

      const response = await axios.get(
        `https://ddragon.leagueoflegends.com/cdn/${latestVersion}/data/en_US/champion.json`
      );
      setChampions(response.data.data);
    } catch (err) {
      setError('Failed to fetch champion data');
      console.error('Error fetching champions:', err);
    } finally {
      setLoading(false);
    }
  };

  const getChampionIcon = (championKey) => {
    return `https://ddragon.leagueoflegends.com/cdn/${currentVersion}/img/champion/${championKey}.png`;
  };

  const getSkinSplash = (championKey, skinNum) => {
    return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${championKey}_${skinNum}.jpg`;
  };

  const getChampionDetail = async (championId) => {
    try {
      const response = await axios.get(
        `https://ddragon.leagueoflegends.com/cdn/${currentVersion}/data/en_US/champion/${championId}.json`
      );
      return response.data.data[championId];
    } catch (err) {
      console.error('Failed to fetch champion details:', err);
      return null;
    }
  };

  const filteredChampions = Object.values(champions).filter(champion => {
    const matchesSearch = champion.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === 'ALL' || 
      champion.tags.some(tag => tag.toUpperCase() === selectedRole);
    return matchesSearch && matchesRole;
  });

  const handleChampionSelect = async (champion) => {
    const championDetail = await getChampionDetail(champion.id);
    if (championDetail) {
      setSelectedChampion(championDetail);
      setSelectedSkin(championDetail.skins[0]);
      setSkinPageIndex(0);
    }
  };

  const handleSkinSelect = (skin) => {
    setSelectedSkin(skin);
    setViewingChromas(null);
    setExpandedSkinId(null);
  };

  const getSkinChromas = (championName, skinName) => {
    if (!state.chromas[championName]) return null;
    return state.chromas[championName][skinName] || null;
  };

  const handleViewChromas = (championName, skinName, skinId) => {
    const chromas = getSkinChromas(championName, skinName);
    if (chromas && chromas.length > 0) {
      if (expandedSkinId === skinId) {
        setExpandedSkinId(null);
        setViewingChromas(null);
      } else {
        setExpandedSkinId(skinId);
        setViewingChromas({
          chromas,
          skinName,
          championName
        });
      }
    }
  };

  const handleSkinPreview = (skin) => {
    setPreviewSkin(skin);
    setShowSkinPreview(true);
  };

  // Memoize tick marks for performance
  const tickMarks = useCallback(() => {
    return [...Array(72)].map((_, i) => (
      <div
        key={i}
        className={`absolute ${i % 6 === 0 ? 'w-1 h-6 bg-yellow-400' : 'w-0.5 h-3 bg-yellow-400/60'}`}
        style={{
          top: '-12px',
          left: '50%',
          transformOrigin: '50% 204px',
          transform: `translateX(-50%) rotate(${i * 5}deg)`
        }}
      ></div>
    ));
  }, []);

  if (loading) {
    return (
      <div className="h-full bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-yellow-500 text-lg">Loading Champions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <button 
            onClick={fetchChampionData}
            className="px-6 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // League Champion Select Screen
  if (!selectedChampion) {
    return (
      <div className="w-full bg-gray-900 text-white flex flex-col" style={{ height: 'calc(100vh - 2rem - 3rem)' }}>
        {/* Top Toolbar - Exact League Style */}
        <div className="bg-gray-800 border-b border-gray-700 px-6 py-3 flex-shrink-0">
          <div className="flex items-center justify-between">
            {/* Left: Role Icons */}
            <div className="flex items-center space-x-2">
              {roles.map((role) => (
                <button
                  key={role.key}
                  onClick={() => setSelectedRole(role.key)}
                  className={`w-10 h-10 flex items-center justify-center border-2 transition-all ${
                    selectedRole === role.key
                      ? 'border-yellow-500 bg-yellow-500/20 text-yellow-400'
                      : 'border-gray-600 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  <span className="text-sm">{role.icon}</span>
                </button>
              ))}
            </div>

            {/* Center: Search */}
            <div className="flex-1 max-w-md mx-8">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:border-yellow-500 focus:outline-none"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  🔍
                </div>
              </div>
            </div>

            {/* Right: Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 bg-gray-700 border border-yellow-600 rounded text-yellow-400 focus:outline-none appearance-none pr-8"
              >
                <option value="FAVORITE">Sort By Favorite</option>
                <option value="NAME">Sort By Name</option>
                <option value="MASTERY">Sort By Mastery</option>
              </select>
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-yellow-400 pointer-events-none">
                ▼
              </div>
            </div>
          </div>
        </div>

        {/* Champion Grid */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="grid grid-cols-6 gap-3 max-w-5xl mx-auto">
            {/* Random Champion Slot */}
            <div className="relative">
              <div className="w-16 h-16 bg-gray-700 border-2 border-gray-600 rounded flex items-center justify-center cursor-pointer hover:border-gray-500 transition-colors">
                <span className="text-2xl text-gray-400">?</span>
              </div>
              <p className="text-xs text-gray-400 text-center mt-1">Random</p>
            </div>

            {/* Champion Icons */}
            {filteredChampions.map((champion) => (
              <div key={champion.id} className="relative">
                <div
                  onClick={() => handleChampionSelect(champion)}
                  className="relative w-16 h-16 cursor-pointer group"
                >
                  <img
                    src={getChampionIcon(champion.id)}
                    alt={champion.name}
                    className="w-full h-full object-cover border-2 border-gray-600 group-hover:border-yellow-500 transition-colors"
                  />
                  {/* Mastery Badge */}
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center">
                    <span className="text-xs text-black font-bold">6</span>
                  </div>
                </div>
                <p className="text-xs text-gray-300 text-center mt-1 truncate">{champion.name}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

     // League Champion Detail Screen
   return (
     <div className="absolute inset-0 bg-gray-900 text-white">
       {/* Full Background Splash */}
       <div className="absolute inset-0">
         <img
           src={getSkinSplash(selectedChampion.id, selectedSkin.num)}
           alt=""
           className="w-full h-full object-cover"
         />
         <div className="absolute inset-0 bg-black/60"></div>
         <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80"></div>
       </div>

       {/* Back Button */}
       <div className="absolute top-6 left-6 z-20">
         <button
           onClick={() => setSelectedChampion(null)}
           className="flex items-center space-x-2 px-4 py-2 bg-black/50 hover:bg-black/70 text-white rounded border border-yellow-600/50 hover:border-yellow-500 transition-all"
         >
           <span className="text-xl">‹</span>
           <span>Back</span>
         </button>
       </div>

       {/* Main Content */}
       <div className="relative z-10 h-full flex items-center justify-center pb-40">
         {/* Center Champion Display */}
         <div className="text-center">
                          {/* Large Circular Portrait */}
             <div className="relative w-96 h-96 mx-auto mb-8">
               {/* Outer Golden Ring */}
               <div className="absolute inset-0 rounded-full" style={{
                 background: 'conic-gradient(from 0deg, #fbbf24, #f59e0b, #fbbf24, #f59e0b, #fbbf24)',
                 padding: '4px'
               }}>
                 {/* Inner Circle */}
                 <div className="w-full h-full rounded-full overflow-hidden bg-gray-900">
                   <img
                     src={getSkinSplash(selectedChampion.id, selectedSkin.num)}
                     alt={selectedSkin.name}
                     className="w-full h-full object-cover"
                   />
                 </div>
               </div>
               
               {/* Decorative Elements */}
               <div className="absolute inset-2 rounded-full border border-yellow-400/40"></div>
               
                               {/* Tick Marks */}
                <div className="absolute inset-0">
                  {tickMarks()}
                </div>
             </div>

             {/* Skin Name */}
             <h1 className="text-5xl font-bold text-white mb-2 drop-shadow-lg">
               {selectedSkin.name === 'default' ? selectedChampion.name : selectedSkin.name}
             </h1>

                           {/* Progress Dots */}
              <div className="flex justify-center space-x-2 mb-12">
                {selectedChampion.skins.map((skin, index) => (
                  <div
                    key={skin.id}
                    onClick={() => handleSkinSelect(skin)}
                    className={`w-3 h-3 rounded-full transition-all cursor-pointer hover:scale-110 ${
                      selectedSkin.id === skin.id ? 'bg-yellow-400 scale-125' : 'bg-gray-500 hover:bg-gray-400'
                    }`}
                  ></div>
                ))}
              </div>
           </div>
         </div>

                   {/* Bottom Skin Selection Panel - ABSOLUTELY POSITIONED */}
          <div className="absolute bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-sm border-t-2 border-yellow-600/30 z-30" style={{ height: '140px' }}>
            {/* Skin Thumbnails */}
            <div className="flex items-center justify-center py-4 px-8 space-x-6 h-full">
              {/* Left Arrow */}
              <button
                onClick={() => setSkinPageIndex(Math.max(0, skinPageIndex - 1))}
                className={`w-10 h-10 flex items-center justify-center rounded-full border-2 transition-all ${
                  skinPageIndex > 0 
                    ? 'border-yellow-400 text-yellow-400 hover:bg-yellow-400/20' 
                    : 'border-gray-600 text-gray-600 cursor-not-allowed'
                }`}
                disabled={skinPageIndex === 0}
              >
                <span className="text-xl">‹</span>
              </button>

              {/* Skin Grid */}
              <div className="flex space-x-4">
                {selectedChampion.skins.slice(skinPageIndex * 5, (skinPageIndex + 1) * 5).map((skin) => {
                  const isSelected = selectedSkin.id === skin.id;
                  const skinName = skin.name === 'default' ? 'Classic' : skin.name;
                  const chromas = getSkinChromas(selectedChampion.name, skinName);
                  const showChromas = expandedSkinId === skin.id && chromas && chromas.length > 0;
                  
                  return (
                    <div key={skin.id} className="relative">
                      <div
                        onClick={() => handleSkinSelect(skin)}
                        className={`relative w-24 h-28 cursor-pointer transition-all duration-300 ${
                          isSelected 
                            ? 'transform scale-110' 
                            : 'hover:scale-105'
                        }`}
                      >
                        {/* Golden Border for Selected */}
                        <div className={`absolute inset-0 rounded ${
                          isSelected 
                            ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 p-1' 
                            : 'bg-gray-700 p-1'
                        }`}>
                          <div className="w-full h-full rounded overflow-hidden">
                            <img
                              src={getSkinSplash(selectedChampion.id, skin.num)}
                              alt={skinName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>

                        {/* Chroma Indicator - Bottom Center */}
                        {chromas && chromas.length > 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewChromas(selectedChampion.name, skinName, skin.id);
                            }}
                            className={`absolute bottom-1 left-1/2 transform -translate-x-1/2 w-6 h-6 transition-all hover:scale-110 ${
                              showChromas ? 'scale-110' : ''
                            }`}
                          >
                            {/* League-style chroma diamond indicator */}
                            <div className="relative w-full h-full">
                              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 rounded-sm rotate-45 border border-cyan-300 shadow-lg shadow-cyan-500/50"></div>
                              <div className="absolute inset-1 bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-sm rotate-45"></div>
                              <div className="absolute inset-2 bg-gradient-to-br from-green-400 via-emerald-500 to-teal-500 rounded-sm rotate-45"></div>
                            </div>
                          </button>
                        )}
                      </div>


                    </div>
                  );
                })}
              </div>

              {/* Right Arrow */}
              <button
                onClick={() => setSkinPageIndex(Math.min(Math.ceil(selectedChampion.skins.length / 5) - 1, skinPageIndex + 1))}
                className={`w-10 h-10 flex items-center justify-center rounded-full border-2 transition-all ${
                  skinPageIndex < Math.ceil(selectedChampion.skins.length / 5) - 1 
                    ? 'border-yellow-400 text-yellow-400 hover:bg-yellow-400/20' 
                    : 'border-gray-600 text-gray-600 cursor-not-allowed'
                }`}
                disabled={skinPageIndex >= Math.ceil(selectedChampion.skins.length / 5) - 1}
              >
                <span className="text-xl">›</span>
              </button>
            </div>
          </div>
        </div>

       {/* Compact League-Style Chroma Modal */}

       {viewingChromas && expandedSkinId && (
        {viewingChromas && expandedSkinId && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-[200]">
            <div 
              ref={chromaSelectorRef}
              className="relative bg-gray-900/95 backdrop-blur-xl border-2 border-yellow-500/60 rounded-lg p-4 max-w-sm mx-4"
            >
              {/* Close Button */}
              <button
                onClick={() => {
                  setExpandedSkinId(null);
                  setViewingChromas(null);
                }}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center text-sm font-bold transition-colors border border-red-400"
              >
                ✕
              </button>

              {/* Title */}
              <h3 className="text-lg font-bold text-yellow-400 text-center mb-4 border-b border-yellow-500/30 pb-2">
                {viewingChromas.skinName} Chromas
              </h3>

              {/* Chroma Grid */}
              <div className="grid grid-cols-4 gap-3">
                {viewingChromas.chromas.map((chroma, index) => {
                  const isApplied = state.appliedSkins.active[selectedChampion.name]?.skinName?.includes(chroma.name);
                  
                  return (
                    <div key={chroma.id} className="relative group">
                      <button
                        onClick={async () => {
                          try {
                            await actions.injectSkin(
                              chroma.path || `${state.settings.skinsFolder}/${selectedChampion.name}/chromas/${viewingChromas.skinName}/${chroma.name}`,
                              `${chroma.name} (${viewingChromas.skinName})`,
                              selectedChampion.name
                            );
                            actions.showNotification(`Applied ${chroma.name}!`, 'success');
                            setExpandedSkinId(null);
                            setViewingChromas(null);
                          } catch (error) {
                            actions.showError(`Failed to apply chroma: ${error.message}`);
                          }
                        }}
                        className={`relative w-16 h-16 rounded-lg border-2 transition-all duration-200 hover:scale-105 hover:shadow-lg ${
                          isApplied 
                            ? 'border-green-400 shadow-lg shadow-green-400/50 scale-105' 
                            : 'border-gray-600 hover:border-yellow-400'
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
                              '#40E0D0, #AFEEEE'})`
                        }}
                        title={chroma.name}
                      >
                        {/* Applied Checkmark */}
                        {isApplied && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                            <svg className="w-8 h-8 text-green-400 drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                        
                        {/* Chroma number indicator */}
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-gray-800 border border-yellow-500 rounded-full flex items-center justify-center text-xs font-bold text-yellow-400">
                          {index + 1}
                        </div>
                      </button>

                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                        <div className="bg-gray-900 text-white text-xs rounded px-2 py-1 whitespace-nowrap border border-yellow-500/50 shadow-lg">
                          {chroma.name}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Instructions */}
              <div className="mt-4 text-center text-xs text-gray-400 border-t border-gray-700 pt-2">
                Click a chroma to apply it
              </div>
            </div>
          </div>
        )}

        {/* Skin Preview Modal */}
        {showSkinPreview && previewSkin && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-gray-800 border border-yellow-600 rounded-lg p-6 max-w-sm w-full mx-4">
              <img
                src={getSkinSplash(selectedChampion.id, previewSkin.num)}
                alt={previewSkin.name}
                className="w-full h-48 object-cover rounded mb-4"
              />
              <h3 className="text-xl font-bold text-yellow-400 text-center mb-4">
                {previewSkin.name === 'default' ? 'Classic' : previewSkin.name}
              </h3>
              <div className="flex space-x-4">
                <button
                  onClick={() => {
                    handleSkinSelect(previewSkin);
                    setShowSkinPreview(false);
                  }}
                  className="flex-1 px-4 py-3 bg-gradient-to-b from-yellow-500 via-yellow-600 to-yellow-700 hover:from-yellow-400 hover:via-yellow-500 hover:to-yellow-600 text-white font-bold rounded border-2 border-yellow-400 shadow-lg transform transition-all duration-150 hover:scale-105 hover:shadow-yellow-500/50 active:scale-95"
                >
                  Select Skin
                </button>
                <button
                  onClick={() => setShowSkinPreview(false)}
                  className="flex-1 px-4 py-3 bg-gradient-to-b from-gray-600 via-gray-700 to-gray-800 hover:from-gray-500 hover:via-gray-600 hover:to-gray-700 text-white font-bold rounded border-2 border-gray-500 shadow-lg transform transition-all duration-150 hover:scale-105 hover:shadow-gray-500/50 active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
   );
};

export default Skins; 
