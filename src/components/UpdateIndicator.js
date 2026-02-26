import React, { useEffect, useState } from 'react';

const UpdateIndicator = () => {
  const [updateState, setUpdateState] = useState({
    available: false,
    downloading: false,
    downloaded: false,
    progress: 0,
    version: null
  });
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    if (!window.electronAPI) return;

    // Listen for update events
    const handleUpdateAvailable = (data) => {
      setUpdateState(prev => ({ 
        ...prev, 
        available: true, 
        version: data.version 
      }));
    };

    const handleDownloadProgress = (data) => {
      setUpdateState(prev => ({ 
        ...prev, 
        downloading: true, 
        progress: data.percent 
      }));
    };

    const handleUpdateDownloaded = (data) => {
      setUpdateState(prev => ({ 
        ...prev, 
        downloading: false, 
        downloaded: true, 
        version: data.version 
      }));
    };

    const handleUpdateError = () => {
      setUpdateState(prev => ({ 
        ...prev, 
        downloading: false 
      }));
    };

    // Register event listeners
    window.electronAPI.onUpdateAvailable(handleUpdateAvailable);
    window.electronAPI.onUpdateDownloadProgress(handleDownloadProgress);
    window.electronAPI.onUpdateDownloaded(handleUpdateDownloaded);
    window.electronAPI.onUpdateError(handleUpdateError);

    return () => {
      // Cleanup listeners
      if (window.electronAPI.removeAllListeners) {
        window.electronAPI.removeAllListeners('update-available');
        window.electronAPI.removeAllListeners('update-download-progress');
        window.electronAPI.removeAllListeners('update-downloaded');
        window.electronAPI.removeAllListeners('update-error');
      }
    };
  }, []);

  const handleCheckForUpdates = async () => {
    try {
      await window.electronAPI.checkForUpdates();
    } catch (error) {
      console.error('Failed to check for updates:', error);
    }
  };

  // Don't render if no update status to show
  if (!updateState.available && !updateState.downloading && !updateState.downloaded) {
    return (
      <div className="relative">
        <button
          onClick={handleCheckForUpdates}
          className="w-8 h-8 flex items-center justify-center rounded transition-all duration-200"
          title="Check for Updates"
          style={{
            color: '#9ca3af',
            WebkitAppRegion: 'no-drag'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'linear-gradient(135deg, rgba(200, 155, 60, 0.15) 0%, rgba(240, 230, 210, 0.1) 100%)';
            e.target.style.color = '#f0e6d2';
            e.target.style.boxShadow = '0 2px 6px rgba(200, 155, 60, 0.1)';
            setShowTooltip(true);
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'transparent';
            e.target.style.color = '#9ca3af';
            e.target.style.boxShadow = 'none';
            setShowTooltip(false);
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
        
        {showTooltip && (
          <div className="absolute top-full mt-2 right-0 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-50">
            Check for Updates
          </div>
        )}
      </div>
    );
  }

  const getIndicatorContent = () => {
    if (updateState.downloading) {
      return {
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        ),
        color: '#3b82f6',
        bgColor: 'rgba(59, 130, 246, 0.2)',
        tooltip: `Downloading update... ${updateState.progress}%`,
        animate: true
      };
    }

    if (updateState.downloaded) {
      return {
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        ),
        color: '#8b5cf6',
        bgColor: 'rgba(139, 92, 246, 0.2)',
        tooltip: `Update v${updateState.version} ready to install`,
        animate: true,
        pulse: true
      };
    }

    if (updateState.available) {
      return {
        icon: (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
          </svg>
        ),
        color: '#c89b3c',
        bgColor: 'rgba(200, 155, 60, 0.2)',
        tooltip: `Update v${updateState.version} available`,
        animate: false,
        pulse: true
      };
    }

    return null;
  };

  const content = getIndicatorContent();
  if (!content) return null;

  return (
    <div className="relative">
      <div
        className={`
          w-8 h-8 flex items-center justify-center rounded transition-all duration-200
          ${content.animate ? 'animate-pulse' : ''}
          ${content.pulse ? 'animate-pulse' : ''}
        `}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        style={{
          color: content.color,
          backgroundColor: content.bgColor,
          WebkitAppRegion: 'no-drag',
          boxShadow: `0 0 12px ${content.color}40`
        }}
      >
        {content.icon}
        
        {/* Update badge */}
        <div 
          className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
          style={{
            background: `linear-gradient(135deg, ${content.color} 0%, ${content.color}80 100%)`,
            boxShadow: `0 0 6px ${content.color}60`
          }}
        >
          {updateState.downloading && (
            <div 
              className="absolute inset-0 rounded-full border-2"
              style={{
                borderColor: `${content.color}40`,
                borderTopColor: content.color,
                animation: 'spin 1s linear infinite'
              }}
            />
          )}
        </div>
      </div>
      
      {/* Progress ring for downloads */}
      {updateState.downloading && (
        <div className="absolute inset-0 w-8 h-8">
          <svg className="w-8 h-8 transform -rotate-90" viewBox="0 0 32 32">
            <circle
              cx="16"
              cy="16"
              r="14"
              stroke="rgba(59, 130, 246, 0.2)"
              strokeWidth="2"
              fill="none"
            />
            <circle
              cx="16"
              cy="16"
              r="14"
              stroke="#3b82f6"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 14}`}
              strokeDashoffset={`${2 * Math.PI * 14 * (1 - updateState.progress / 100)}`}
              style={{ transition: 'stroke-dashoffset 0.3s ease' }}
            />
          </svg>
        </div>
      )}
      
      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute top-full mt-2 right-0 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-50">
          {content.tooltip}
        </div>
      )}
      
      <style jsx>{`
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
      `}</style>
    </div>
  );
};

export default UpdateIndicator; 