import React, { useEffect, useState } from 'react';

const UpdateNotification = () => {
  const [updateState, setUpdateState] = useState({
    checking: false,
    available: false,
    downloading: false,
    downloaded: false,
    error: null,
    progress: 0,
    version: null,
    releaseNotes: null
  });
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (!window.electronAPI) return;

    // Listen for update events
    const handleUpdateChecking = () => {
      setUpdateState(prev => ({ ...prev, checking: true, error: null }));
      setIsVisible(true);
    };

    const handleUpdateAvailable = (data) => {
      setUpdateState(prev => ({ 
        ...prev, 
        checking: false, 
        available: true, 
        version: data.version,
        releaseNotes: data.releaseNotes 
      }));
      setIsVisible(true);
    };

    const handleUpdateNotAvailable = () => {
      setUpdateState(prev => ({ ...prev, checking: false }));
      // Auto-hide if no update available (unless manually checked)
      setTimeout(() => setIsVisible(false), 2000);
    };

    const handleUpdateError = (data) => {
      setUpdateState(prev => ({ 
        ...prev, 
        checking: false, 
        error: data.message 
      }));
      setIsVisible(true);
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

    // Register event listeners
    window.electronAPI.onUpdateChecking(handleUpdateChecking);
    window.electronAPI.onUpdateAvailable(handleUpdateAvailable);
    window.electronAPI.onUpdateNotAvailable(handleUpdateNotAvailable);
    window.electronAPI.onUpdateError(handleUpdateError);
    window.electronAPI.onUpdateDownloadProgress(handleDownloadProgress);
    window.electronAPI.onUpdateDownloaded(handleUpdateDownloaded);

    return () => {
      // Cleanup listeners
      if (window.electronAPI.removeAllListeners) {
        window.electronAPI.removeAllListeners('update-checking');
        window.electronAPI.removeAllListeners('update-available');
        window.electronAPI.removeAllListeners('update-not-available');
        window.electronAPI.removeAllListeners('update-error');
        window.electronAPI.removeAllListeners('update-download-progress');
        window.electronAPI.removeAllListeners('update-downloaded');
      }
    };
  }, []);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      setIsExiting(false);
    }, 300);
  };

  const handleDownloadUpdate = async () => {
    try {
      await window.electronAPI.downloadUpdate();
    } catch (error) {
      console.error('Failed to download update:', error);
    }
  };

  const handleInstallUpdate = async () => {
    try {
      await window.electronAPI.installUpdate();
    } catch (error) {
      console.error('Failed to install update:', error);
    }
  };

  const handleCheckForUpdates = async () => {
    try {
      await window.electronAPI.checkForUpdates();
    } catch (error) {
      console.error('Failed to check for updates:', error);
    }
  };

  if (!isVisible) return null;

  const getNotificationContent = () => {
    if (updateState.checking) {
      return {
        icon: (
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
        ),
        title: '🔍 Checking for Updates',
        message: 'Searching for the latest version of RiftChanger...',
        type: 'info',
        actions: []
      };
    }

    if (updateState.error) {
      return {
        icon: (
          <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        ),
        title: '❌ Update Error',
        message: `Failed to check for updates: ${updateState.error}`,
        type: 'error',
        actions: [
          {
            label: 'Retry',
            onClick: handleCheckForUpdates,
            style: 'primary'
          }
        ]
      };
    }

    if (updateState.downloading) {
      return {
        icon: (
          <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </div>
        ),
        title: '📥 Downloading Update',
        message: `Downloading RiftChanger v${updateState.version}... ${updateState.progress}%`,
        type: 'info',
        actions: [],
        progress: updateState.progress
      };
    }

    if (updateState.downloaded) {
      return {
        icon: (
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </div>
        ),
        title: '🚀 Update Ready',
        message: `RiftChanger v${updateState.version} has been downloaded and is ready to install. The application will restart.`,
        type: 'success',
        actions: [
          {
            label: 'Install Now',
            onClick: handleInstallUpdate,
            style: 'primary'
          },
          {
            label: 'Later',
            onClick: handleClose,
            style: 'secondary'
          }
        ]
      };
    }

    if (updateState.available) {
      return {
        icon: (
          <div className="w-8 h-8 bg-gradient-to-br from-gold-500 to-gold-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
            </svg>
          </div>
        ),
        title: '✨ Update Available',
        message: `RiftChanger v${updateState.version} is available with new features and improvements!`,
        type: 'info',
        actions: [
          {
            label: 'Download',
            onClick: handleDownloadUpdate,
            style: 'primary'
          },
          {
            label: 'Skip',
            onClick: handleClose,
            style: 'secondary'
          }
        ]
      };
    }

    return null;
  };

  const content = getNotificationContent();
  if (!content) return null;

  const getBackgroundGradient = (type) => {
    switch (type) {
      case 'success':
        return 'from-green-500/10 to-emerald-500/5';
      case 'error':
        return 'from-red-500/10 to-rose-500/5';
      case 'info':
        return 'from-blue-500/10 to-blue-400/5';
      default:
        return 'from-gold-500/10 to-gold-500/5';
    }
  };

  const getBorderColor = (type) => {
    switch (type) {
      case 'success':
        return 'border-green-500/30';
      case 'error':
        return 'border-red-500/30';
      case 'info':
        return 'border-blue-500/30';
      default:
        return 'border-gold-500/30';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md">
      <div 
        className={`
          bg-gradient-to-br ${getBackgroundGradient(content.type)}
          backdrop-blur-xl border ${getBorderColor(content.type)}
          rounded-2xl shadow-2xl p-6 transform transition-all duration-500 ease-out
          ${isExiting ? 'translate-x-full opacity-0 scale-95' : 'translate-x-0 opacity-100 scale-100'}
        `}
        style={{
          background: `linear-gradient(135deg, 
            ${content.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 
              content.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 
              content.type === 'info' ? 'rgba(59, 130, 246, 0.1)' :
              'rgba(200, 155, 60, 0.1)'} 0%, rgba(17, 24, 39, 0.95) 100%)`,
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          animation: isExiting ? 'slideOutRight 0.3s ease-in' : 'slideInRight 0.5s ease-out'
        }}
      >
        <div className="flex items-start gap-4">
          {content.icon}
          
          <div className="flex-1 min-w-0">
            <div className="text-white font-semibold text-lg mb-2">
              {content.title}
            </div>
            <p className="text-gray-300 text-sm leading-relaxed mb-4">{content.message}</p>
            
            {/* Progress bar for downloads */}
            {content.progress !== undefined && (
              <div className="mb-4">
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${content.progress}%` }}
                  ></div>
                </div>
              </div>
            )}
            
            {/* Action Buttons */}
            {content.actions.length > 0 && (
              <div className="flex gap-3">
                {content.actions.map((action, index) => (
                  <button
                    key={index}
                    onClick={action.onClick}
                    className={`
                      px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 flex-1
                      ${action.style === 'primary' 
                        ? 'bg-gradient-to-r from-gold-500 to-gold-600 text-black hover:from-gold-400 hover:to-gold-500 shadow-lg hover:shadow-gold-500/20' 
                        : 'bg-gray-700 text-gray-200 hover:bg-gray-600 border border-gray-600'
                      }
                    `}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Close button */}
          {!updateState.downloading && (
            <button
              onClick={handleClose}
              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-700 transition-colors duration-200 flex-shrink-0"
            >
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
      
      <style jsx>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
            scale: 0.95;
          }
          to {
            transform: translateX(0);
            opacity: 1;
            scale: 1;
          }
        }
        
        @keyframes slideOutRight {
          from {
            transform: translateX(0);
            opacity: 1;
            scale: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
            scale: 0.95;
          }
        }
      `}</style>
    </div>
  );
};

export default UpdateNotification; 