import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import PathSetupModal from '../components/PathSetupModal';
import logoImg from '../assets/logo.png';

const Home = () => {
  const navigate = useNavigate();
  const { state, actions } = useApp();
  const [stats, setStats] = useState({
    totalCustomSkins: 0,
    appliedSkins: 0,
    lastScanTime: null
  });
  const [showPathSetupModal, setShowPathSetupModal] = useState(false);
  const [pathSetupErrors, setPathSetupErrors] = useState([]);

  useEffect(() => {
    const loadStats = async () => {
      try {
        let totalDownloadedSkins = 0;
        let currentlyAppliedCount = 0;
        
        // Get downloaded .fantome files count
        if (window.electronAPI) {
          const [skinsResult, fontsResult, mapsResult] = await Promise.all([
            window.electronAPI.scanDownloadedMods('custom_skins'),
            window.electronAPI.scanDownloadedMods('fonts'),
            window.electronAPI.scanDownloadedMods('custom_maps')
          ]);

          if (skinsResult.success) {
            totalDownloadedSkins += skinsResult.mods.length;
          }
          if (fontsResult.success) {
            totalDownloadedSkins += fontsResult.mods.length;
          }
          if (mapsResult.success) {
            totalDownloadedSkins += mapsResult.mods.length;
          }

          // Get currently applied mods count
          const appliedResult = await window.electronAPI.getAppliedMods();
          if (appliedResult.success) {
            currentlyAppliedCount = appliedResult.appliedMods.length;
          }
        }
        
        setStats({
          totalCustomSkins: totalDownloadedSkins,
          appliedSkins: currentlyAppliedCount,
          lastScanTime: state.settings.lastScanTime || null
        });

        // If we don't have champion data but have a skins folder, scan it
        if (Object.keys(state.customSkins).length === 0 && state.settings.skinsFolder) {
          await actions.scanSkinsFolder(state.settings.skinsFolder);
        }
      } catch (error) {
        // Silent error handling
      }
    };

    loadStats();
  }, [state.settings, state.customSkins, actions]);

  const handleQuickScan = async () => {
    if (state.settings.skinsFolder) {
      await actions.scanSkinsFolder(state.settings.skinsFolder);
    } else {
      actions.showError('Please set the skins folder path in Settings first');
    }
  };



  const [systemStatus, setSystemStatus] = useState({
    isActive: false,
    message: 'Checking...',
    color: '#C89B3C'
  });

  const isConfigured = state.settings.cslolToolsPath && state.settings.skinsFolder;

  useEffect(() => {
    const checkSystemStatus = async () => {
      if (!state.settings.cslolToolsPath || !state.settings.leagueGamePath || !state.settings.skinsFolder) {
        const missingPaths = [];
        if (!state.settings.cslolToolsPath) missingPaths.push('CSLol Tools path is not configured');
        if (!state.settings.leagueGamePath) missingPaths.push('League of Legends path is not configured');
        if (!state.settings.skinsFolder) missingPaths.push('Skins folder path is not configured');
        
        setSystemStatus({
          isActive: false,
          message: 'Missing required paths',
          color: '#ef4444'
        });
        
        setPathSetupErrors(missingPaths);
        setShowPathSetupModal(true);
        return;
      }

      // Test paths if all are provided
      if (window.electronAPI) {
        try {
          const [cslolTest, leagueTest, skinsTest] = await Promise.all([
            window.electronAPI.scanSkinsFolder(state.settings.cslolToolsPath),
            window.electronAPI.testLeaguePath(state.settings.leagueGamePath),
            window.electronAPI.scanSkinsFolder(state.settings.skinsFolder)
          ]);

          const allValid = cslolTest.success && leagueTest.success && skinsTest.success;
          
          if (!allValid) {
            const pathErrors = [];
            if (!cslolTest.success) pathErrors.push('CSLol Tools path is invalid - mod-tools.exe not found');
            if (!leagueTest.success) pathErrors.push('League of Legends path is invalid - League of Legends.exe not found');
            if (!skinsTest.success) pathErrors.push('Skins folder path is invalid or empty');
            
            setPathSetupErrors(pathErrors);
            setShowPathSetupModal(true);
          } else {
            // All paths are valid, hide modal if it was open
            setShowPathSetupModal(false);
            setPathSetupErrors([]);
          }
          
          setSystemStatus({
            isActive: allValid,
            message: allValid ? 'Ready to inject' : 'Invalid paths detected',
            color: allValid ? '#10b981' : '#ef4444'
          });
        } catch (error) {
          console.error('System check failed:', error);
          setPathSetupErrors(['System check failed - please verify all paths in settings']);
          setShowPathSetupModal(true);
          setSystemStatus({
            isActive: false,
            message: 'System check failed',
            color: '#ef4444'
          });
        }
      } else {
        setPathSetupErrors(['Electron API not available - application may not be running correctly']);
        setShowPathSetupModal(true);
        setSystemStatus({
          isActive: false,
          message: 'System unavailable',
          color: '#ef4444'
        });
      }
    };

    checkSystemStatus();
  }, [state.settings.cslolToolsPath, state.settings.leagueGamePath, state.settings.skinsFolder]);

  const handleSystemStatusClick = () => {
    if (!systemStatus.isActive) {
      navigate('/settings');
    }
  };

  return (
    <div className="h-full overflow-auto text-white relative">
      <div className="p-8 relative z-10">
        {/* Welcome Header */}
        <div className="mb-8 text-center">
          <div className="w-28 h-28 mx-auto mb-6 flex items-center justify-center">
            <img 
              src={logoImg} 
              alt="RiftChanger"
              className="w-full h-full object-contain"
              style={{
                filter: 'brightness(1.2) contrast(1.1) drop-shadow(0 4px 12px rgba(200, 155, 60, 0.4))',
              }}
            />
          </div>
          <h1 
            className="text-4xl font-bold mb-3"
            style={{
              background: 'linear-gradient(135deg, #f0e6d2 0%, #c89b3c 50%, #f0e6d2 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 2px 8px rgba(200, 155, 60, 0.3)',
              fontWeight: '700'
            }}
          >
            Welcome to RiftChanger
          </h1>
          <p 
            className="text-lg"
            style={{ color: '#d1d5db' }}
          >
            Your League of Legends skin management center
          </p>
        </div>

        {/* Configuration Status */}
        {!isConfigured && (
          <div 
            className="mb-8 p-6 rounded-xl backdrop-blur-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.1) 0%, rgba(240, 230, 210, 0.05) 100%)',
              border: '1px solid rgba(200, 155, 60, 0.3)',
              boxShadow: '0 4px 15px rgba(200, 155, 60, 0.1)'
            }}
          >
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <svg 
                  className="w-6 h-6" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  style={{ color: '#c89b3c' }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="flex-1">
                <h3 
                  className="text-lg font-semibold mb-2"
                  style={{ color: '#f0e6d2' }}
                >
                  Setup Required
                </h3>
                <p 
                  className="mb-4"
                  style={{ color: '#d1d5db' }}
                >
                  Configure your paths to get started with RiftChanger.
                </p>
                <button
                  onClick={() => navigate('/settings')}
                  className="px-4 py-2 rounded-lg font-medium transition-all duration-200"
                  style={{
                    background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.3) 0%, rgba(240, 230, 210, 0.2) 100%)',
                    color: '#f0e6d2',
                    border: '1px solid rgba(200, 155, 60, 0.5)',
                    boxShadow: '0 2px 8px rgba(200, 155, 60, 0.2)'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.background = 'linear-gradient(135deg, rgba(200, 155, 60, 0.4) 0%, rgba(240, 230, 210, 0.3) 100%)';
                    e.target.style.boxShadow = '0 4px 12px rgba(200, 155, 60, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'linear-gradient(135deg, rgba(200, 155, 60, 0.3) 0%, rgba(240, 230, 210, 0.2) 100%)';
                    e.target.style.boxShadow = '0 2px 8px rgba(200, 155, 60, 0.2)';
                  }}
                >
                  Open Settings
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div 
            className="p-6 rounded-xl backdrop-blur-xl transition-all duration-300 hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.8) 0%, rgba(10, 10, 10, 0.9) 100%)',
              border: '1px solid rgba(200, 155, 60, 0.3)',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)'
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.5)';
              e.target.style.boxShadow = '0 8px 25px rgba(200, 155, 60, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.3)';
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.2) 0%, rgba(240, 230, 210, 0.1) 100%)',
                  border: '1px solid rgba(200, 155, 60, 0.3)'
                }}
              >
                <svg 
                  className="w-6 h-6" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  style={{ color: '#c89b3c' }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <span 
                className="text-2xl font-bold"
                style={{ color: '#f0e6d2' }}
              >
                {stats.totalCustomSkins}
              </span>
            </div>
            <h3 
              className="text-sm font-medium mb-1"
              style={{ color: '#d1d5db' }}
            >
              Custom Skins
            </h3>
            <p 
              className="text-xs"
              style={{ color: '#C89B3C' }}
            >
              Available for injection
            </p>
          </div>

          <div 
            className="p-6 rounded-xl backdrop-blur-xl transition-all duration-300 hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.8) 0%, rgba(10, 10, 10, 0.9) 100%)',
              border: '1px solid rgba(200, 155, 60, 0.3)',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)'
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.5)';
              e.target.style.boxShadow = '0 8px 25px rgba(200, 155, 60, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.3)';
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.1) 100%)',
                  border: '1px solid rgba(16, 185, 129, 0.3)'
                }}
              >
                <svg 
                  className="w-6 h-6" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  style={{ color: '#10b981' }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span 
                className="text-2xl font-bold"
                style={{ color: '#f0e6d2' }}
              >
                {stats.appliedSkins}
              </span>
            </div>
            <h3 
              className="text-sm font-medium mb-1"
              style={{ color: '#d1d5db' }}
            >
              Applied Skins
            </h3>
            <p 
              className="text-xs"
              style={{ color: '#C89B3C' }}
            >
              Currently active
            </p>
          </div>

          <div 
            className="p-6 rounded-xl backdrop-blur-xl transition-all duration-300 hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.8) 0%, rgba(10, 10, 10, 0.9) 100%)',
              border: '1px solid rgba(200, 155, 60, 0.3)',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)'
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.5)';
              e.target.style.boxShadow = '0 8px 25px rgba(200, 155, 60, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.3)';
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.2) 0%, rgba(240, 230, 210, 0.1) 100%)',
                  border: '1px solid rgba(200, 155, 60, 0.3)'
                }}
              >
                <svg 
                  className="w-6 h-6" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  style={{ color: '#C89B3C' }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <span 
                className="text-2xl font-bold"
                style={{ color: '#f0e6d2' }}
              >
                {Object.keys(state.customSkins).length}
              </span>
            </div>
            <h3 
              className="text-sm font-medium mb-1"
              style={{ color: '#d1d5db' }}
            >
              Champions
            </h3>
            <p 
              className="text-xs"
              style={{ color: '#C89B3C' }}
            >
              With custom skins
            </p>
          </div>

          <div 
            className="p-6 rounded-xl backdrop-blur-xl transition-all duration-300 hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.8) 0%, rgba(10, 10, 10, 0.9) 100%)',
              border: '1px solid rgba(200, 155, 60, 0.3)',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)'
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.5)';
              e.target.style.boxShadow = '0 8px 25px rgba(200, 155, 60, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = 'rgba(200, 155, 60, 0.3)';
              e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.2)';
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div 
                className="w-12 h-12 rounded-lg flex items-center justify-center cursor-pointer"
                style={{
                  background: systemStatus.isActive 
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.1) 100%)'
                    : 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(185, 28, 28, 0.1) 100%)',
                  border: `1px solid ${systemStatus.color}33`
                }}
                onClick={handleSystemStatusClick}
              >
                <svg 
                  className="w-6 h-6" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  style={{ color: systemStatus.color }}
                >
                  {systemStatus.isActive ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
                  )}
                </svg>
              </div>
              <div className="text-right">
                <div 
                  className="w-3 h-3 rounded-full mb-1"
                  style={{
                    backgroundColor: systemStatus.color,
                    boxShadow: `0 0 8px ${systemStatus.color}66`,
                    animation: systemStatus.isActive ? 'pulse 2s infinite' : 'none'
                  }}
                ></div>
                <span 
                  className="text-xs"
                  style={{ color: '#C89B3C' }}
                >
                  Status
                </span>
              </div>
            </div>
            <h3 
              className="text-sm font-medium mb-1"
              style={{ color: '#d1d5db' }}
            >
              System
            </h3>
            <p 
              className="text-xs cursor-pointer"
              style={{ color: systemStatus.color }}
              onClick={handleSystemStatusClick}
            >
              {systemStatus.message}
            </p>
          </div>
        </div>

        {/* Removed SystemErrorModal */}
      </div>
      
      {/* Path Setup Modal */}
      <PathSetupModal
        isOpen={showPathSetupModal}
        onClose={() => setShowPathSetupModal(false)}
        errors={pathSetupErrors}
      />
    </div>
  );
};

export default Home; 