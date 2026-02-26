import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useApp } from '../context/AppContext';

// Import image assets
import topImg from '../assets/top.png';
import jungleImg from '../assets/jungle.png';
import midImg from '../assets/mid.png';
import adcImg from '../assets/adc.png';
import supportImg from '../assets/support.png';
import lockinImg from '../assets/lockin.png';
import removeImg from '../assets/remove.png';
import chromaImg from '../assets/chroma.png';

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
  const [skinPageIndex, setSkinPageIndex] = useState(0);
  const [showSkinPreview, setShowSkinPreview] = useState(false);
  const [previewSkin, setPreviewSkin] = useState(null);
  const [chromaImages, setChromaImages] = useState({});
  const [applySkinLoading, setApplySkinLoading] = useState(false);
  const [applyChromaLoading, setApplyChromaLoading] = useState(null); // Track which chroma is loading
  const [chromaImagesLoading, setChromaImagesLoading] = useState({}); // Track which chroma images are loading
  const chromaSelectorRef = useRef(null);

  const roles = [
    { key: 'ALL', name: 'All', image: null },
    { key: 'TOP', name: 'Top', image: topImg },
    { key: 'JUNGLE', name: 'Jungle', image: jungleImg },
    { key: 'MID', name: 'Mid', image: midImg },
    { key: 'ADC', name: 'ADC', image: adcImg },
    { key: 'SUPPORT', name: 'Support', image: supportImg }
  ];

  // Map champion names to their primary Summoner's Rift roles
  const championRoleMap = {
    // TOP LANE
    'Aatrox': 'TOP', 'Akali': 'TOP', 'Camille': 'TOP', 'Cho\'Gath': 'TOP', 'Darius': 'TOP', 
    'Dr. Mundo': 'TOP', 'Fiora': 'TOP', 'Gangplank': 'TOP', 'Garen': 'TOP', 'Gnar': 'TOP',
    'Gragas': 'TOP', 'Gwen': 'TOP', 'Illaoi': 'TOP', 'Irelia': 'TOP', 'Jax': 'TOP',
    'Jayce': 'TOP', 'K\'Sante': 'TOP', 'Kayle': 'TOP', 'Kennen': 'TOP', 'Kled': 'TOP',
    'Malphite': 'TOP', 'Mordekaiser': 'TOP', 'Nasus': 'TOP', 'Olaf': 'TOP', 'Ornn': 'TOP',
    'Pantheon': 'TOP', 'Poppy': 'TOP', 'Quinn': 'TOP', 'Renekton': 'TOP', 'Riven': 'TOP',
    'Rumble': 'TOP', 'Sett': 'TOP', 'Shen': 'TOP', 'Singed': 'TOP', 'Sion': 'TOP',
    'Tahm Kench': 'TOP', 'Teemo': 'TOP', 'Trundle': 'TOP', 'Tryndamere': 'TOP', 'Urgot': 'TOP',
    'Vladimir': 'TOP', 'Volibear': 'TOP', 'Warwick': 'TOP', 'Wukong': 'TOP', 'Yorick': 'TOP',

    // JUNGLE
    'Ammu': 'JUNGLE', 'Bel\'Veth': 'JUNGLE', 'Brand': 'JUNGLE', 'Briar': 'JUNGLE', 'Diana': 'JUNGLE',
    'Ekko': 'JUNGLE', 'Elise': 'JUNGLE', 'Evelynn': 'JUNGLE', 'Fiddlesticks': 'JUNGLE', 'Graves': 'JUNGLE',
    'Hecarim': 'JUNGLE', 'Ivern': 'JUNGLE', 'Jarvan IV': 'JUNGLE', 'Karthus': 'JUNGLE', 'Kayn': 'JUNGLE',
    'Kha\'Zix': 'JUNGLE', 'Kindred': 'JUNGLE', 'Lillia': 'JUNGLE', 'Master Yi': 'JUNGLE', 'Nidalee': 'JUNGLE',
    'Nocturne': 'JUNGLE', 'Nunu & Willump': 'JUNGLE', 'Rammus': 'JUNGLE', 'Rek\'Sai': 'JUNGLE', 'Rengar': 'JUNGLE',
    'Sejuani': 'JUNGLE', 'Shaco': 'JUNGLE', 'Shyvana': 'JUNGLE', 'Skarner': 'JUNGLE', 'Taliyah': 'JUNGLE',
    'Udyr': 'JUNGLE', 'Vi': 'JUNGLE', 'Viego': 'JUNGLE', 'Volibear': 'JUNGLE', 'Warwick': 'JUNGLE',
    'Xin Zhao': 'JUNGLE', 'Zac': 'JUNGLE',

    // MID LANE  
    'Ahri': 'MID', 'Akali': 'MID', 'Akshan': 'MID', 'Anivia': 'MID', 'Annie': 'MID',
    'Aurelion Sol': 'MID', 'Azir': 'MID', 'Cassiopeia': 'MID', 'Corki': 'MID', 'Fizz': 'MID',
    'Galio': 'MID', 'Heimerdinger': 'MID', 'Irelia': 'MID', 'Kassadin': 'MID', 'Katarina': 'MID',
    'LeBlanc': 'MID', 'Lissandra': 'MID', 'Lux': 'MID', 'Malzahar': 'MID', 'Neeko': 'MID',
    'Orianna': 'MID', 'Qiyana': 'MID', 'Ryze': 'MID', 'Sylas': 'MID', 'Syndra': 'MID',
    'Talon': 'MID', 'Twisted Fate': 'MID', 'Veigar': 'MID', 'Vel\'Koz': 'MID', 'Viktor': 'MID',
    'Xerath': 'MID', 'Yasuo': 'MID', 'Yone': 'MID', 'Zed': 'MID', 'Ziggs': 'MID', 'Zoe': 'MID',

    // ADC (Bot Lane)
    'Aphelios': 'ADC', 'Ashe': 'ADC', 'Caitlyn': 'ADC', 'Draven': 'ADC', 'Ezreal': 'ADC',
    'Jhin': 'ADC', 'Jinx': 'ADC', 'Kai\'Sa': 'ADC', 'Kalista': 'ADC', 'Kog\'Maw': 'ADC',
    'Lucian': 'ADC', 'Miss Fortune': 'ADC', 'Nilah': 'ADC', 'Samira': 'ADC', 'Sivir': 'ADC',
    'Tristana': 'ADC', 'Twitch': 'ADC', 'Varus': 'ADC', 'Vayne': 'ADC', 'Xayah': 'ADC',
    'Zeri': 'ADC',

    // SUPPORT
    'Alistar': 'SUPPORT', 'Bard': 'SUPPORT', 'Blitzcrank': 'SUPPORT', 'Braum': 'SUPPORT', 'Janna': 'SUPPORT',
    'Karma': 'SUPPORT', 'Leona': 'SUPPORT', 'Lulu': 'SUPPORT', 'Morgana': 'SUPPORT', 'Nami': 'SUPPORT',
    'Nautilus': 'SUPPORT', 'Pyke': 'SUPPORT', 'Rakan': 'SUPPORT', 'Rell': 'SUPPORT', 'Renata Glasc': 'SUPPORT',
    'Senna': 'SUPPORT', 'Seraphine': 'SUPPORT', 'Sona': 'SUPPORT', 'Soraka': 'SUPPORT', 'Swain': 'SUPPORT',
    'Thresh': 'SUPPORT', 'Yuumi': 'SUPPORT', 'Zilean': 'SUPPORT', 'Zyra': 'SUPPORT'
  };

  const getChampionRole = (championName, championTags) => {
    // First check our explicit mapping
    if (championRoleMap[championName]) {
      return championRoleMap[championName];
    }
    
    // Fallback to tag-based detection for any champions not in our map
    if (championTags.includes('Marksman')) return 'ADC';
    if (championTags.includes('Support')) return 'SUPPORT';
    if (championTags.includes('Assassin')) return 'MID';
    if (championTags.includes('Mage')) return 'MID';
    if (championTags.includes('Tank')) return 'TOP';
    if (championTags.includes('Fighter')) return 'TOP';
    
    // Default fallback
    return 'MID';
  };

  useEffect(() => {
    fetchChampionData();
  }, []);

  // Separate useEffect for scanning that depends on settings being loaded
  useEffect(() => {
    if (state.settings.skinsFolder) {
      console.log('🎯 Skins.js: Settings loaded, scanning chromas with path:', state.settings.skinsFolder);
      actions.scanChromas(state.settings.skinsFolder);
      if (Object.keys(state.customSkins).length === 0) {
        actions.scanSkinsFolder(state.settings.skinsFolder);
      }
    } else {
      console.log('⏳ Skins.js: Waiting for settings to load...');
    }
  }, [state.settings.skinsFolder]);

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

  // Preload chroma images when viewing chromas
  useEffect(() => {
    if (viewingChromas && selectedChampion) {
      const loadChromaImages = async () => {
        // Set all chromas as loading initially
        const loadingState = {};
        viewingChromas.chromas.forEach(chroma => {
          loadingState[chroma.id] = true;
        });
        setChromaImagesLoading(loadingState);
        
        for (const chroma of viewingChromas.chromas) {
          try {
            // Use the imageUrl that's already parsed from the README
            const imageUrl = chroma.imageUrl || getSkinSplash(selectedChampion.id, selectedSkin.num);
            
            // Test if image exists
            const img = new Image();
            img.onload = () => {
              setChromaImages(prev => ({
                ...prev,
                [chroma.id]: imageUrl
              }));
              setChromaImagesLoading(prev => ({
                ...prev,
                [chroma.id]: false
              }));
            };
            img.onerror = () => {
              // Fallback to splash art if chroma image doesn't exist
              const fallbackUrl = getSkinSplash(selectedChampion.id, selectedSkin.num);
              setChromaImages(prev => ({
                ...prev,
                [chroma.id]: fallbackUrl
              }));
              setChromaImagesLoading(prev => ({
                ...prev,
                [chroma.id]: false
              }));
            };
            img.src = imageUrl;
            
          } catch (error) {
            console.log('Error loading chroma image:', error);
            setChromaImagesLoading(prev => ({
              ...prev,
              [chroma.id]: false
            }));
          }
        }
      };
      
      loadChromaImages();
    }
  }, [viewingChromas, selectedChampion, selectedSkin]);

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

  const filteredChampions = Object.values(champions)
    .filter(champion => {
    const matchesSearch = champion.name.toLowerCase().includes(searchTerm.toLowerCase());
      const championRole = getChampionRole(champion.name, champion.tags);
      const matchesRole = selectedRole === 'ALL' || championRole === selectedRole;
    return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      // Sort by role order, then alphabetically within each role
      const roleOrder = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
      const roleA = getChampionRole(a.name, a.tags);
      const roleB = getChampionRole(b.name, b.tags);
      
      const roleIndexA = roleOrder.indexOf(roleA);
      const roleIndexB = roleOrder.indexOf(roleB);
      
      if (roleIndexA !== roleIndexB) {
        return roleIndexA - roleIndexB;
      }
      
      return a.name.localeCompare(b.name);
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

  const getChromaImageUrl = async (championName, skinName, chromaName) => {
    try {
      const response = await fetch(`${state.settings.skinsFolder.replace(/\\/g, '/')}/lol-skins-main/skins/${championName}/chromas/${skinName}/README.md`);
      const text = await response.text();
      const lines = text.split('\n');
      
      for (const line of lines) {
        if (line.includes(chromaName) && line.includes('![')) {
          const match = line.match(/!\[(\d+)\]\((https:\/\/[^)]+)\)/);
          if (match) {
            return match[2]; // Return the URL
          }
        }
      }
      
      // Fallback - try to construct URL from chroma ID pattern
      const chromaIdMatch = text.match(/!\[(\d+)\]/);
      if (chromaIdMatch) {
        const baseId = chromaIdMatch[1].substring(0, 3);
        return `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-chroma-images/${baseId}/${chromaIdMatch[1]}.png`;
      }
    } catch (error) {
      console.log('Could not fetch chroma image:', error);
    }
    
    // Ultimate fallback - use a placeholder
    return null;
  };

  // Helper function to normalize names for matching
  const normalizeName = (name) => {
    if (!name) return '';
    return name
      .toLowerCase()
      .replace(/['"]/g, '') // Remove quotes
      .replace(/[\\\/]/g, '') // Remove slashes
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
  };

  // Helper function to find matching chroma file
  const findChromaFile = async (championName, skinName, chroma) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.findChromaFiles(
          state.settings.skinsFolder,
          championName,
          skinName
        );

        if (result.success && result.chromaFiles.length > 0) {
          // Try to find matching file by chroma ID first
          let matchingFile = result.chromaFiles.find(file => 
            file.chromaId === chroma.id || file.chromaId === chroma.imageId
          );

          // If not found by ID, try matching by normalized name
          if (!matchingFile) {
            const normalizedChromaName = normalizeName(chroma.name);
            matchingFile = result.chromaFiles.find(file => {
              const normalizedFileName = normalizeName(file.name);
              return normalizedFileName.includes(normalizedChromaName) || 
                     normalizedChromaName.includes(normalizedFileName);
            });
          }

          // If still not found, try a more lenient match
          if (!matchingFile && result.chromaFiles.length > 0) {
            // For single file in directory, assume it's the right one
            if (result.chromaFiles.length === 1) {
              matchingFile = result.chromaFiles[0];
            } else {
              // Try matching any part of the chroma name
              const chromaWords = normalizeName(chroma.name).split(' ');
              matchingFile = result.chromaFiles.find(file => {
                const fileName = normalizeName(file.name);
                return chromaWords.some(word => fileName.includes(word));
              });
            }
          }

          return matchingFile ? matchingFile.path : null;
        }
      }
    } catch (error) {
      console.error('Error finding chroma file:', error);
    }
    return null;
  };

  // Helper function to find matching skin file
  const findSkinFile = async (championName, skinName) => {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.findSkinFiles(
          state.settings.skinsFolder,
        championName
        );

        if (result.success && result.skinFiles.length > 0) {
          const normalizedSkinName = normalizeName(skinName);
          
          // Try exact match first
          let matchingFile = result.skinFiles.find(file => 
            normalizeName(file.name) === normalizedSkinName
          );

          // If not found, try partial match
          if (!matchingFile) {
            matchingFile = result.skinFiles.find(file => {
              const normalizedFileName = normalizeName(file.name);
              return normalizedFileName.includes(normalizedSkinName) || 
                     normalizedSkinName.includes(normalizedFileName);
            });
          }

          return matchingFile ? matchingFile.path : null;
        }
      }
    } catch (error) {
      console.error('Error finding skin file:', error);
    }
    return null;
  };

  // Helper function to handle chroma image errors
  const handleImageError = (chromaId) => {
    setChromaImages(prev => {
      const newImages = { ...prev };
      delete newImages[chromaId];
      return newImages;
    });
  };

  // Helper function to handle chroma image load success
  const handleImageLoad = (chromaId) => {
    // Image loaded successfully, no action needed
  };

  // Helper function to get chroma color based on index
  const getChromaColor = (index) => {
    const colors = [
      'linear-gradient(135deg, #FF6B35, #F7931E)', // Orange
      'linear-gradient(135deg, #FF1744, #F06292)', // Pink
      'linear-gradient(135deg, #C89B3C, #F0E6D2)', // Gold
      'linear-gradient(135deg, #4CAF50, #81C784)', // Green
      'linear-gradient(135deg, #FFD700, #FFF176)', // Yellow
      'linear-gradient(135deg, #9C27B0, #BA68C8)', // Purple
      'linear-gradient(135deg, #FF5722, #FF8A65)', // Deep Orange
      'linear-gradient(135deg, #E91E63, #F48FB1)', // Deep Pink
      'linear-gradient(135deg, #8B4513, #CD853F)', // Bronze
    ];
    return colors[index % colors.length];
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
                                className={`absolute ${i % 6 === 0 ? 'w-1 h-6 bg-gold-400' : 'w-0.5 h-3 bg-gold-400/60'}`}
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
      <div className="h-full bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gold-500 text-lg">Loading Champions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <button 
            onClick={fetchChampionData}
            className="px-6 py-2 bg-gold-600 hover:bg-gold-700 text-black rounded"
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
    <>
      <style>
        {`
          .electron-scroll::-webkit-scrollbar {
            width: 12px;
            background: transparent;
          }
          .electron-scroll::-webkit-scrollbar-track {
            background: rgba(30, 35, 40, 0.9);
            border-radius: 9px;
            border: 2px solid #463714;
            margin: 4px;
          }
          .electron-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(180deg, #f0e6d2 0%, #c89b3c 30%, #d4a574 70%, #f0e6d2 100%);
            border-radius: 9px;
            border: 2px solid #463714;
            box-shadow: 
              0 2px 6px rgba(200, 155, 60, 0.4),
              inset 0 1px 1px rgba(255, 255, 255, 0.2);
            min-height: 40px;
          }
          .electron-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(180deg, #f5ebdc 0%, #d4a574 30%, #b8914a 70%, #f5ebdc 100%);
            box-shadow: 
              0 3px 8px rgba(200, 155, 60, 0.6),
              inset 0 1px 2px rgba(255, 255, 255, 0.3);
          }
          .electron-scroll::-webkit-scrollbar-thumb:active {
            background: linear-gradient(180deg, #e6d5bd 0%, #b8914a 30%, #9d7c3f 70%, #e6d5bd 100%);
            box-shadow: 
              0 1px 4px rgba(200, 155, 60, 0.5),
              inset 0 1px 1px rgba(0, 0, 0, 0.1);
          }
          .electron-scroll::-webkit-scrollbar-corner {
            background: rgba(30, 35, 40, 0.9);
            border: 2px solid #463714;
          }
        `}
      </style>
      <div 
        className="w-full text-white flex flex-col relative" 
        style={{ 
          height: 'calc(100vh - 2rem - 3rem)',
          background: 'linear-gradient(135deg, #0a0e13 0%, #1e2328 50%, #0a0e13 100%)'
        }}
      >
        {/* God-King Darius Background */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url(https://cdna.artstation.com/p/assets/images/images/018/338/344/large/alex-flores-godkingdarius-alexflores.jpg?1559077746)',
            opacity: 0.25,
            filter: 'blur(0.5px)'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/60" />
        {/* Clean top accent line */}
        <div 
          className="absolute top-0 left-0 right-0 h-1"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, #c89b3c 20%, #f0e6d2 50%, #c89b3c 80%, transparent 100%)',
            boxShadow: '0 0 10px rgba(200, 155, 60, 0.4)'
          }}
        />

        {/* Header Section */}
        <div className="relative z-10 flex-shrink-0 py-4">
          {/* Title */}
          <div className="text-center mb-4">
            <h1 
              className="text-3xl font-bold tracking-wide"
              style={{
                background: 'linear-gradient(135deg, #f0e6d2 0%, #c89b3c 50%, #f0e6d2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                textShadow: '0 2px 8px rgba(200, 155, 60, 0.3)',
                fontWeight: '600',
                letterSpacing: '1px'
              }}
            >
              PICK YOUR CHAMPION
            </h1>
          </div>

          {/* Controls */}
          <div className="px-6">
            <div className="flex items-center justify-between max-w-5xl mx-auto">
              {/* Left: Role Images */}
            <div className="flex items-center space-x-2">
              {roles.map((role) => (
                <button
                  key={role.key}
                  onClick={() => setSelectedRole(role.key)}
                    className={`relative w-10 h-10 flex items-center justify-center transition-transform duration-150 ease-out rounded-lg ${
                    selectedRole === role.key
                        ? 'scale-105'
                        : 'hover:scale-102 active:scale-95'
                    }`}
                    style={{
                      background: selectedRole === role.key 
                        ? '#c89b3c'
                        : 'rgba(30, 35, 40, 0.9)',
                      border: selectedRole === role.key ? '1px solid #f0e6d2' : '1px solid rgba(70, 55, 20, 0.6)',
                      boxShadow: selectedRole === role.key 
                        ? '0 2px 8px rgba(200, 155, 60, 0.4)' 
                        : '0 1px 4px rgba(0, 0, 0, 0.2)',
                      willChange: 'transform'
                    }}
                  >
                    {role.image ? (
                      <img 
                        src={role.image} 
                        alt={role.name}
                        className="w-6 h-6 object-contain"
                        style={{ 
                          filter: selectedRole === role.key 
                            ? 'brightness(1.2) contrast(1.1)' 
                            : 'brightness(0.85) contrast(0.9)' 
                        }}
                      />
                    ) : (
                      <span 
                        className="text-xs font-bold"
                        style={{ 
                          color: selectedRole === role.key ? '#0a0e13' : '#f0e6d2'
                        }}
                      >
                        ALL
                      </span>
                    )}
                </button>
              ))}
            </div>

              {/* Right: Search */}
              <div className="flex items-center">
                {/* Search */}
              <div className="relative">
            <input
              type="text"
                    placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
                    className="px-3 py-2 pr-8 text-xs rounded-lg focus:outline-none transition-shadow duration-150 ease-out w-40"
                    style={{
                      background: 'rgba(15, 20, 25, 0.95)',
                      border: '1px solid rgba(200, 155, 60, 0.3)',
                      color: '#f0e6d2',
                      boxShadow: '0 1px 4px rgba(0, 0, 0, 0.2)'
                    }}
                  />
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    <svg className="w-3 h-3 text-yellow-500 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>

        {/* Champion Grid */}
        <div 
          className="electron-scroll"
          style={{ 
            position: 'absolute',
            top: '180px',
            left: '20px',
            right: '20px',
            bottom: '20px',
            overflowY: 'scroll',
            padding: '20px',
            zIndex: 20
          }}
        >
          <div className="grid grid-cols-8 gap-3 max-w-5xl mx-auto pb-8">
            {/* Champion Icons */}
            {filteredChampions.map((champion) => (
              <div key={champion.id} className="relative flex flex-col items-center group">
                <div
                  onClick={() => handleChampionSelect(champion)}
                  className="relative w-16 h-16 cursor-pointer rounded-lg overflow-hidden transform transition-all duration-300 ease-out hover:scale-110 hover:-translate-y-1 active:scale-95 active:translate-y-0"
                  style={{
                    border: '1px solid rgba(200, 155, 60, 0.4)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
                    background: 'rgba(30, 35, 40, 0.95)',
                    willChange: 'transform',
                    animation: 'none'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(200, 155, 60, 0.4), 0 0 0 2px rgba(200, 155, 60, 0.6)';
                    e.currentTarget.style.borderColor = 'rgba(200, 155, 60, 0.8)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.4)';
                    e.currentTarget.style.borderColor = 'rgba(200, 155, 60, 0.4)';
                  }}
                  onMouseDown={(e) => {
                    e.currentTarget.style.transform = 'scale(0.95)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(200, 155, 60, 0.6)';
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.style.transform = 'scale(1.1) translateY(-4px)';
                    setTimeout(() => {
                      if (e.currentTarget) {
                        e.currentTarget.style.transform = '';
                      }
                    }, 150);
                  }}
                >
                  <img
                    src={getChampionIcon(champion.id)}
                    alt={champion.name}
                    className="w-full h-full object-cover transition-all duration-300"
                    style={{ willChange: 'auto' }}
                  />
                  
                  {/* Enhanced hover effect with ripple */}
                  <div 
                    className="absolute inset-0 opacity-0 group-hover:opacity-30 transition-all duration-300 ease-out pointer-events-none"
                    style={{
                      background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.6) 0%, rgba(240, 230, 210, 0.4) 100%)',
                    }}
                  />
                  
                  {/* Click ripple effect */}
                  <div 
                    className="absolute inset-0 opacity-0 pointer-events-none transition-all duration-500"
                    style={{
                      background: 'radial-gradient(circle, rgba(200, 155, 60, 0.8) 0%, transparent 70%)',
                      animation: 'none'
                    }}
                  />
                </div>
                <p 
                  className="text-xs text-center mt-2 font-medium w-full truncate text-gray-200 transition-colors duration-300 group-hover:text-gold-300"
                >
                  {champion.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
    );
  }

     // League Champion Detail Screen
   return (
             <div className="absolute inset-0 bg-black text-white">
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
             <div className="relative w-96 h-96 mx-auto mb-2">
               {/* Outer Golden Ring */}
               <div className="absolute inset-0 rounded-full" style={{
                 background: 'conic-gradient(from 0deg, #fbbf24, #f59e0b, #fbbf24, #f59e0b, #fbbf24)',
                 padding: '4px'
               }}>
                 {/* Inner Circle */}
                 <div className="w-full h-full rounded-full overflow-hidden bg-black">
                   <img
                     src={getSkinSplash(selectedChampion.id, selectedSkin.num)}
                     alt={selectedSkin.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  </div>
                
               {/* Decorative Elements */}
                               <div className="absolute inset-2 rounded-full border border-gold-400/40"></div>
               
                               {/* Tick Marks */}
                <div className="absolute inset-0">
                  {tickMarks()}
                </div>
                

                </div>

             {/* Skin Name */}
             <h1 className="text-5xl font-bold text-white mb-4 drop-shadow-lg">
               {selectedSkin.isChroma 
                 ? selectedSkin.chromaName 
                 : selectedSkin.name === 'default' 
                   ? selectedChampion.name 
                   : selectedSkin.name}
             </h1>



                           {/* Progress Dots */}
              <div className="flex justify-center space-x-2 mb-1">
                {selectedChampion.skins.map((skin, index) => (
                  <div
                    key={skin.id}
                    onClick={() => handleSkinSelect(skin)}
                    className={`w-3 h-3 rounded-full transition-all cursor-pointer hover:scale-110 ${
                                              selectedSkin.id === skin.id ? 'bg-gold-400 scale-125' : 'bg-gray-500 hover:bg-gray-400'
                    }`}
                  ></div>
                ))}
              </div>
            </div>
         </div>

         {/* Floating Action Button - Positioned below main champion image */}
         <div className="absolute z-20" style={{ 
           left: '50%', 
           transform: 'translateX(-50%)', 
           bottom: '80px'
         }}>
          {/* Apply Button - Only show when no skin is applied and selected skin is not Classic */}
          {!state.appliedSkins.active[selectedChampion.name] && selectedSkin.name !== 'default' && (
             applySkinLoading ? (
               <div className="relative w-40 h-40 flex items-center justify-center">
                 <div className="w-8 h-8 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
               </div>
             ) : (
               <img 
                 src={lockinImg} 
                 alt=""
                 className="cursor-pointer transition-all duration-200 w-40 h-40 hover:scale-110 active:scale-95"
                 onClick={async () => {
                   // Set loading immediately for instant feedback
                   setApplySkinLoading(true);
                   
                   try {
                     if (selectedSkin.isChroma) {
                       // If it's a chroma, find the actual chroma file
                       const selectedChromaFile = await findChromaFile(
                         selectedChampion.name, 
                         selectedSkin.name.split(' - ')[0], 
                         { 
                           id: selectedSkin.chromaId, 
                           name: selectedSkin.chromaName, 
                           imageId: selectedSkin.imageId 
                         }
                       );
                       
                       if (!selectedChromaFile) {
                         setApplySkinLoading(false);
                         throw new Error('Chroma file not found. Please check if the chroma files are properly installed.');
                       }
                       
                       console.log('Applying chroma:', {
                         champion: selectedChampion.name,
                         chromaPath: selectedChromaFile,
                         skinName: `${selectedSkin.chromaName} (${selectedSkin.name.split(' - ')[0]})`
                       });
                       
                       // Apply chroma with original parameter order
                       await actions.injectSkin(
                         selectedChromaFile,
                         `${selectedSkin.chromaName} (${selectedSkin.name.split(' - ')[0]})`,
                         selectedChampion.name
                       );
                       
                     } else {
                       // Regular skin - find the actual skin file
                       const skinFile = await findSkinFile(selectedChampion.name, selectedSkin.name);
                       
                       if (!skinFile) {
                         setApplySkinLoading(false);
                         throw new Error('Skin file not found. Please check if the skin files are properly installed.');
                       }
                       
                       console.log('Applying skin:', {
                         champion: selectedChampion.name,
                         skinPath: skinFile,
                         skinName: selectedSkin.name,
                         skinsFolder: state.settings.skinsFolder
                       });
                       
                       // Apply skin with original parameter order
                       await actions.injectSkin(
                         skinFile,
                         selectedSkin.name,
                         selectedChampion.name
                       );
                     }
                     
                     // Clear loading and show success
                     setApplySkinLoading(false);
                     console.log(`✅ Applied ${selectedSkin.isChroma ? selectedSkin.chromaName : selectedSkin.name}`);
                   } catch (error) {
                     setApplySkinLoading(false);
                     console.error('Application failed:', error);
                     actions.showError(`Failed to apply: ${error.message}`);
                   }
                 }}
               />
             )
           )}
           
           {/* Remove Button - Only show when a skin is applied */}
           {state.appliedSkins.active[selectedChampion.name] && !applySkinLoading && (
             <img 
               src={removeImg} 
               alt=""
               onClick={async () => {
                 try {
                   await actions.removeSkin(selectedChampion.name);
                   console.log(`✅ Removed skin for ${selectedChampion.name}`);
                 } catch (error) {
                   actions.showError(`Failed to remove: ${error.message}`);
                 }
               }}
               className="cursor-pointer transition-all duration-200 w-40 h-40 hover:scale-110 active:scale-95"
             />
           )}
         </div>

                   {/* Bottom Skin Selection Panel - ABSOLUTELY POSITIONED */}
          <div className="absolute bottom-0 left-0 right-0 z-30" style={{ height: '140px' }}>
            {/* Skin Thumbnails */}
            <div className="flex items-center justify-center py-4 px-8 space-x-6 h-full">
              {/* Left Arrow */}
              <button
                onClick={() => setSkinPageIndex(Math.max(0, skinPageIndex - 1))}
                className={`w-10 h-10 flex items-center justify-center rounded-full border-2 transition-all ${
                  skinPageIndex > 0 
                    ? 'border-gold-400 text-gold-400 hover:bg-gold-400/20' 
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
                  
                  // Check if this specific skin is currently applied
                  const appliedSkin = state.appliedSkins.active[selectedChampion.name];
                  const isApplied = appliedSkin && appliedSkin.skinName === skinName;
                  const hasAppliedSkin = !!appliedSkin; // Champion has any skin applied
                  const isOtherSkinApplied = hasAppliedSkin && !isApplied; // Different skin is applied
                  

                    
                    return (
                    <div key={skin.id} className="relative">
                      <div
                        onClick={() => handleSkinSelect(skin)}
                        className={`relative w-24 h-28 cursor-pointer transition-all duration-300 ${
                          isOtherSkinApplied 
                            ? 'opacity-60' 
                            : ''
                        } ${
                          isSelected 
                            ? 'transform scale-110' 
                            : 'hover:scale-105'
                        }`}
                        title={
                          isApplied 
                            ? 'Currently Applied' 
                            : isOtherSkinApplied 
                              ? `View ${skinName} (Remove current skin to apply)` 
                              : `Select ${skinName}`
                        }
                      >
                        {/* Clean Applied Skin Indicator */}
                        {isApplied && (
                          <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/20 via-transparent to-transparent rounded">
                            <div className="absolute top-1 right-1 w-3 h-3 bg-emerald-400 rounded-full shadow-lg shadow-emerald-400/50"></div>
                          </div>
                        )}

                        {/* Border styling */}
                        <div className={`absolute inset-0 rounded ${
                          isApplied
                            ? 'bg-gradient-to-br from-emerald-400 to-emerald-500 p-1 shadow-lg shadow-emerald-500/30' // Clean emerald border for applied
                            : isSelected 
                              ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 p-1' // Yellow border for selected
                              : isOtherSkinApplied
                                ? 'bg-gray-600 p-1' // Dimmed border when other skin is applied
                                : 'bg-gray-700 p-1' // Normal border
                        }`}>
                          <div className="w-full h-full rounded overflow-hidden">
                            <img
                              src={getSkinSplash(selectedChampion.id, skin.num)}
                              alt={skinName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>

                        {/* Chroma Button - Only show for selected skin and when no other skin is applied */}
                        {chromas && chromas.length > 0 && skinName !== 'Classic' && !hasAppliedSkin && isSelected && (
                          <img
                            src={chromaImg}
                            alt="View chromas"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingChromas({
                                skinName: skinName,
                                chromas: chromas,
                                skinId: skin.id
                              });
                              setExpandedSkinId(skin.id);
                            }}
                            className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-12 h-12 cursor-pointer transition-all hover:scale-110"
                            title="View chromas"
                          />
                        )}

                        {/* Disabled chroma button when any skin is already applied - Only show for selected skin */}
                        {chromas && chromas.length > 0 && skinName !== 'Classic' && hasAppliedSkin && isSelected && (
                          <img
                            src={chromaImg}
                            alt="Chromas available"
                            className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-12 h-12 opacity-50 cursor-not-allowed"
                            title="Remove current skin to access chromas"
                          />
                            )}
                      </div>

                        {/* League-Style Chroma Selector - Positioned Above Skin Cards */}
                        {expandedSkinId === skin.id && viewingChromas && (
                          <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 z-50">
                            <div 
                              ref={chromaSelectorRef}
                              className="bg-black/40 backdrop-blur-sm border border-gray-500/50 rounded-lg p-3"
                              style={{ width: 'fit-content', minWidth: '240px' }}
                            >
                              {/* Close Button Only */}
                              <div className="flex justify-end mb-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedSkinId(null);
                                    setViewingChromas(null);
                                  }}
                                  className="w-6 h-6 text-white hover:text-red-400 transition-colors bg-black/60 rounded-full"
                                >
                                  ✕
                                </button>
                          </div>

                              {/* Chroma Grid - Bigger Images, Semi-Transparent Background */}
                              <div className="flex flex-wrap gap-4 justify-center">
                                {chromas.map((chroma, index) => {
                                  const isApplied = state.appliedSkins.active[selectedChampion.name]?.skinName?.includes(chroma.name);
                                  
                                  return (
                                    <div key={chroma.id} className="relative group">
                            <button
                                        onClick={async (e) => {
                                e.stopPropagation();
                                          
                                          // Set loading immediately for instant feedback
                                          setApplyChromaLoading(chroma.id);
                                          
                                          try {
                                if (isApplied) {
                                              // For removal, clear loading after minimum display time
                                              setTimeout(() => {
                                                setApplyChromaLoading(null);
                                                setExpandedSkinId(null);
                                                setViewingChromas(null);
                                              }, 600); // Minimum 600ms to see loading
                                              
                                              // Remove in background
                                              actions.removeSkin(selectedChampion.name).then(() => {
                                                console.log(`✅ Removed ${chroma.name}`);
                                              }).catch((error) => {
                                                actions.showError(`Failed to remove chroma: ${error.message}`);
                                              });
                                              
                                } else {
                                              // Find the actual chroma file using improved matching
                                              const chromaFile = await findChromaFile(selectedChampion.name, skinName, chroma);
                                              
                                              if (!chromaFile) {
                                                setTimeout(() => setApplyChromaLoading(null), 300); // Quick clear for errors
                                                throw new Error(`Chroma file not found for ${chroma.name}. Please check if the chroma files are properly installed.`);
                                              }
                                              
                                              // Apply the chroma with original working parameter order
                                              await actions.injectSkin(
                                                chromaFile,
                                                `${chroma.name} (${skinName})`,
                                                selectedChampion.name
                                              );
                                              
                                              console.log(`✅ Applied ${chroma.name}`);
                                              setApplyChromaLoading(null);
                                              setExpandedSkinId(null);
                                              setViewingChromas(null);
                                            }
                                            
                                          } catch (error) {
                                            setTimeout(() => setApplyChromaLoading(null), 300);
                                            actions.showError(`Failed to ${isApplied ? 'remove' : 'apply'} chroma: ${error.message}`);
                                          }
                                        }}
                                        disabled={applyChromaLoading !== null} // Disable all buttons when any chroma is loading
                                        className={`w-20 h-20 rounded border-2 transition-all duration-200 hover:scale-110 relative overflow-hidden ${
                                isApplied
                                            ? 'border-gold-400 ring-2 ring-gold-400/50' 
                                            : 'border-gray-400 hover:border-gray-300'
                                        } ${
                                          applyChromaLoading !== null && applyChromaLoading !== chroma.id ? 'opacity-50' : ''
                                        }`}
                                        title={chroma.name}
                                      >
                                        {/* Loading overlay for this specific chroma */}
                                        {applyChromaLoading === chroma.id && (
                                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                                            <div className="w-4 h-4 border-2 border-gold-400 border-t-transparent rounded-full animate-spin"></div>
                                          </div>
                                        )}

                                        {/* Chroma Image or Loading Spinner */}
                                        {chromaImagesLoading[chroma.id] ? (
                                          <div className="w-full h-full flex items-center justify-center bg-gray-800/80">
                                            <div className="w-4 h-4 border-2 border-gold-400 border-t-transparent rounded-full animate-spin"></div>
                                          </div>
                                        ) : chromaImages[chroma.id] ? (
                                          <img
                                            src={chromaImages[chroma.id]}
                                            alt={chroma.name}
                                            className="w-full h-full object-cover"
                                            onError={() => handleImageError(chroma.id)}
                                            onLoad={() => handleImageLoad(chroma.id)}
                                          />
                                        ) : (
                                          <div 
                                            className="w-full h-full flex items-center justify-center"
                                            style={{
                                              background: getChromaColor(index)
                                            }}
                                          >
                                            <span className="text-xs text-white font-bold text-center px-1 break-words leading-tight">
                                              {chroma.name.split(' ').slice(-1)[0]}
                                            </span>
                                          </div>
                                        )}

                                        {/* Applied indicator */}
                                        {isApplied && (
                                          <div className="absolute top-1 right-1 w-4 h-4 bg-gold-400 rounded-full flex items-center justify-center">
                                            <svg className="w-2 h-2 text-black" fill="currentColor" viewBox="0 0 20 20">
                                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                          </div>
                                )}
                            </button>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </div>
                                        );
                                      })}
                                  </div>

              {/* Right Arrow */}
              <button
                onClick={() => setSkinPageIndex(Math.min(Math.ceil(selectedChampion.skins.length / 5) - 1, skinPageIndex + 1))}
                className={`w-10 h-10 flex items-center justify-center rounded-full border-2 transition-all ${
                  skinPageIndex < Math.ceil(selectedChampion.skins.length / 5) - 1 
                    ? 'border-gold-400 text-gold-400 hover:bg-gold-400/20' 
                    : 'border-gray-600 text-gray-600 cursor-not-allowed'
                }`}
                disabled={skinPageIndex >= Math.ceil(selectedChampion.skins.length / 5) - 1}
              >
                <span className="text-xl">›</span>
                                </button>
                              </div>
                          </div>



        {/* Skin Preview Modal */}
        {showSkinPreview && previewSkin && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-gray-800 border border-yellow-600 rounded-lg p-6 max-w-sm w-full mx-4">
              <img
                src={getSkinSplash(selectedChampion.id, previewSkin.num)}
                alt={previewSkin.name}
                className="w-full h-48 object-cover rounded mb-4"
              />
              <h3 className="text-xl font-bold text-gold-400 text-center mb-4">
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
                  className="flex-1 px-4 py-3 bg-gradient-to-b from-black via-dark-800 to-black hover:from-dark-800 hover:via-dark-700 hover:to-black text-white font-bold rounded border-2 border-gold-500 shadow-lg transform transition-all duration-150 hover:scale-105 hover:shadow-gold-500/50 active:scale-95"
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