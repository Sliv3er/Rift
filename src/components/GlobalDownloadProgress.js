import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';

const GlobalDownloadProgress = () => {
  const { state, actions } = useApp();
  const { downloadProgress } = state;
  const { downloads, isVisible } = downloadProgress;

  // Set up global download event listeners
  useEffect(() => {
    if (!window.electronAPI) return;

    // Download started listener
    const handleDownloadStarted = (data) => {
      console.log('🌍 Global download started:', data);
      actions.addDownload({
        fileName: data.fileName,
        itemName: data.itemName,
        type: data.type,
        status: 'starting',
        progress: 0,
        totalBytes: data.totalBytes,
        receivedBytes: 0
      });
    };

    // Download progress listener
    const handleDownloadProgress = (data) => {
      console.log('🌍 Global download progress:', data);
      actions.updateDownload({
        fileName: data.fileName,
        progress: data.progress,
        status: data.status,
        receivedBytes: data.receivedBytes,
        totalBytes: data.totalBytes
      });
    };

    // Download completed listener
    const handleDownloadCompleted = (data) => {
      console.log('🌍 Global download completed:', data);
      // Remove from downloads after a delay
      setTimeout(() => {
        actions.removeDownload(data.fileName);
      }, 3000);
    };

    // Download failed listener
    const handleDownloadFailed = (data) => {
      console.log('🌍 Global download failed:', data);
      actions.updateDownload({
        fileName: data.fileName,
        status: 'failed',
        error: data.error
      });
      
      // Remove failed download after longer delay
      setTimeout(() => {
        actions.removeDownload(data.fileName);
      }, 10000);
    };

    // Set up listeners
    const cleanupStarted = window.electronAPI.onDownloadStarted(handleDownloadStarted);
    const cleanupProgress = window.electronAPI.onDownloadProgress(handleDownloadProgress);
    const cleanupCompleted = window.electronAPI.onDownloadCompleted(handleDownloadCompleted);
    const cleanupFailed = window.electronAPI.onDownloadFailed(handleDownloadFailed);

    return () => {
      if (cleanupStarted) cleanupStarted();
      if (cleanupProgress) cleanupProgress();
      if (cleanupCompleted) cleanupCompleted();
      if (cleanupFailed) cleanupFailed();
    };
  }, [actions]);

  const activeDownloads = Array.from(downloads.values());
  const hasActiveDownloads = activeDownloads.length > 0;

  if (!hasActiveDownloads && !isVisible) return null;

  const getTypeIcon = (type) => {
    switch (type) {
      case 'font': return '🔤';
      case 'map': return '🗺️';
      case 'custom skin': return '🎨';
      default: return '📦';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'text-green-400';
      case 'failed': return 'text-red-400';
              case 'paused': return 'text-gold-400';
              default: return 'text-gold-400';
    }
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <>
      {/* Download Progress Panel */}
      <div className={`fixed bottom-4 right-4 z-50 transition-all duration-300 ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
      }`}>
        <div className="glass-card p-4 w-80 max-h-96 overflow-y-auto">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-white flex items-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Downloads ({activeDownloads.length})
            </h3>
            <button
              onClick={() => actions.setDownloadVisibility(false)}
              className="text-gray-400 hover:text-white p-1 rounded"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-2">
            {activeDownloads.map((download) => (
              <div key={download.fileName} className="bg-black/20 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center min-w-0 flex-1">
                    <span className="mr-2">{getTypeIcon(download.type)}</span>
                    <span className="text-sm text-white truncate" title={download.itemName}>
                      {download.itemName || download.fileName}
                    </span>
                  </div>
                  <span className={`text-xs ${getStatusColor(download.status)} ml-2`}>
                    {download.status}
                  </span>
                </div>

                {download.status !== 'failed' && (
                  <div className="mb-2">
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-gold-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${download.progress || 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>{download.progress || 0}%</span>
                      <span>{formatBytes(download.receivedBytes)} / {formatBytes(download.totalBytes)}</span>
                    </div>
                  </div>
                )}

                {download.status === 'failed' && download.error && (
                  <div className="text-xs text-red-400 mt-1">
                    Error: {download.error}
                  </div>
                )}
              </div>
            ))}
          </div>

          {activeDownloads.length === 0 && (
            <div className="text-center text-gray-400 py-4">
              <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <p className="text-sm">No active downloads</p>
            </div>
          )}
        </div>
      </div>

      {/* Toggle Button (when panel is hidden but there are downloads) */}
      {!isVisible && hasActiveDownloads && (
        <button
          onClick={() => actions.setDownloadVisibility(true)}
          className="fixed bottom-4 right-4 z-50 glass-card p-3 rounded-full hover:bg-white/10 transition-all duration-200"
          title="Show download progress"
        >
          <div className="relative">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            {/* Badge showing number of active downloads */}
            <div className="absolute -top-2 -right-2 bg-gold-500 text-black text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center">
              {activeDownloads.length}
            </div>
          </div>
        </button>
      )}
    </>
  );
};

export default GlobalDownloadProgress;

