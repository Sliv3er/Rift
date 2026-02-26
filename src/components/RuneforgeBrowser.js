import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

const RuneforgeBrowser = ({ type = 'skins', onDownloadComplete }) => {
  const { actions } = useApp();
  const webviewRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState('');
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [blockedCount, setBlockedCount] = useState(0);

  // Enhanced download progress tracking
  const [downloadNotifications, setDownloadNotifications] = useState(new Map());

  // Ad blocking lists
  const adBlockList = [
    'doubleclick.net',
    'googleadservices.com',
    'googlesyndication.com',
    'googletagmanager.com',
    'googletagservices.com',
    'google-analytics.com',
    'facebook.com/tr',
    'facebook.net',
    'connect.facebook.net',
    'ads.yahoo.com',
    'adsystem.com',
    'amazon-adsystem.com',
    'adsafeprotected.com',
    'outbrain.com',
    'taboola.com',
    'criteo.com',
    'bing.com/tt/',
    'scorecardresearch.com',
    'quantserve.com',
    'addthis.com',
    'sharethrough.com',
    'mediavoice.com',
    'a3cloud.net',
    'min.html',
    'ads/',
    '/ads/',
    'advertisement',
    'banner',
    'popup',
    'popunder',
    'interstitial'
  ];

  const isAdUrl = (url) => {
    const urlLower = url.toLowerCase();
    return adBlockList.some(pattern => urlLower.includes(pattern.toLowerCase()));
  };

  const initialUrls = {
    skins: 'https://runeforge.dev/mods?categories%5B0%5D=champion_skin',
    fonts: 'https://runeforge.dev/mods?categories%5B0%5D=font',
    maps: 'https://runeforge.dev/mods?categories%5B0%5D=map_skin'
  };

  const initialUrl = initialUrls[type] || initialUrls.skins;



  useEffect(() => {
    // Set download context when component mounts
    if (window.electronAPI) {
      const context = type === 'fonts' ? 'font' : type === 'maps' ? 'map' : 'custom-skin';
      window.electronAPI.setDownloadContext(context);
    }

    // Set up enhanced download event listeners
    const setupDownloadListeners = () => {
      if (!window.electronAPI) return;

      // Download started listener
      window.electronAPI.onDownloadStarted((data) => {
        console.log('Download started:', data);
        const notification = {
          id: data.fileName,
          fileName: data.fileName,
          itemName: data.itemName,
          type: data.type,
          status: 'starting',
          progress: 0,
          totalBytes: data.totalBytes
        };
        
        setDownloadNotifications(prev => new Map(prev.set(data.fileName, notification)));
        console.log(`🎯 Starting download: ${data.itemName}`);
      });

      // Download progress listener
      window.electronAPI.onDownloadProgress((data) => {
        console.log('Download progress:', data);
        setDownloadNotifications(prev => {
          const existing = prev.get(data.fileName);
          if (existing) {
            const updated = {
              ...existing,
              progress: data.progress,
              status: data.status,
              receivedBytes: data.receivedBytes,
              totalBytes: data.totalBytes
            };
            return new Map(prev.set(data.fileName, updated));
          }
          return prev;
        });
      });

      // Download completed listener
      window.electronAPI.onDownloadCompleted((data) => {
        console.log(`Download completed: ${data.type} - ${data.fileName}`);
        setDownloadNotifications(prev => {
          const existing = prev.get(data.fileName);
          if (existing) {
            const updated = {
              ...existing,
              status: 'completed',
              progress: 100
            };
            return new Map(prev.set(data.fileName, updated));
          }
          return prev;
        });
        
        // Remove the completed notification after 8 seconds (longer so user can see it)
        setTimeout(() => {
          setDownloadNotifications(prev => {
            const updated = new Map(prev);
            updated.delete(data.fileName);
            return updated;
          });
        }, 8000);
        
        // Callback for UI refresh
        if (onDownloadComplete) {
          setTimeout(() => onDownloadComplete(), 1000);
        }
      });

      // Download failed listener
      window.electronAPI.onDownloadFailed((data) => {
        console.error('Download failed:', data);
        setDownloadNotifications(prev => {
          const existing = prev.get(data.fileName);
          if (existing) {
            const updated = {
              ...existing,
              status: 'failed',
              error: data.error
            };
            return new Map(prev.set(data.fileName, updated));
          } else {
            // If no existing notification, create a new failed one
            const failedNotification = {
              id: data.fileName,
              fileName: data.fileName,
              itemName: data.itemName,
              type: data.type,
              status: 'failed',
              progress: 0,
              error: data.error
            };
            return new Map(prev.set(data.fileName, failedNotification));
          }
        });
        
        // Remove failed notification after 10 seconds (longer for errors so user can read)
        setTimeout(() => {
          setDownloadNotifications(prev => {
            const updated = new Map(prev);
            updated.delete(data.fileName);
            return updated;
          });
        }, 10000);
      });

      // Font-specific download notification
      if (type === 'fonts') {
        window.electronAPI.onFontDownloaded((data) => {
          console.log('Font downloaded:', data);
          if (onDownloadComplete) {
            onDownloadComplete();
          }
        });
      }

      // Custom skin-specific download notification
      if (type === 'skins') {
        window.electronAPI.onCustomSkinDownloaded((data) => {
          console.log('Custom skin downloaded:', data);
          if (onDownloadComplete) {
            onDownloadComplete();
          }
        });
      }
    };

    setupDownloadListeners();

    // Cleanup function
    return () => {
      if (window.electronAPI) {
        window.electronAPI.clearDownloadContext();
      }
    };
  }, [type, onDownloadComplete, actions]);

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview) return;

    const handleLoadStart = () => {
      setIsLoading(true);
    };

    const handleLoadStop = () => {
      setIsLoading(false);
      setCurrentUrl(webview.getURL());
      setCanGoBack(webview.canGoBack());
      setCanGoForward(webview.canGoForward());
    };

    const handleTitleUpdated = (e) => {
      setCurrentUrl(e.url);
    };

    // Handle webview navigation - intercept download URLs and block ads
    const handleWillNavigate = (e) => {
      console.log('🧭 Will navigate to:', e.url);
      
      // Block ad URLs
      if (isAdUrl(e.url)) {
        console.log('🚫 Blocked ad URL:', e.url);
        setBlockedCount(prev => prev + 1);
        e.preventDefault();
        return;
      }

      // Prevent unnecessary refreshes to same URL
      if (e.url === currentUrl && !e.url.includes('download')) {
        console.log('🔄 Preventing unnecessary refresh to same URL:', e.url);
        e.preventDefault();
        return;
      }
      
      if (e.url.includes('.fantome') || 
          e.url.includes('download') || 
          e.url.includes('/file/') ||
          e.url.includes('attachment')) {
        
        console.log('🎯 Download URL detected, letting browser handle:', e.url);
        // Let the browser handle the download normally through will-download event
        // This prevents duplicate downloads from both direct API and browser handler
      }
    };

    // Handle download events from Electron's download manager
    const handleDownloadEvent = (e) => {
      console.log('📥 Webview download event:', e);
    };

    // Handle messages from webview
    const handleMessage = (event) => {
      try {
        console.log('📨 Received message from webview:', event.data);
        if (event.data && event.data.type === 'DOWNLOAD_REQUEST') {
          const downloadData = event.data.data;
          console.log('🎯 Download request intercepted - handled by Electron will-download event:', downloadData);
          // Download handling is now done entirely through Electron's will-download event
        }
      } catch (error) {
        console.warn('Error handling webview message:', error);
      }
    };

    // Add message listener for webview communication
    window.addEventListener('message', handleMessage);

    // Download handling is now done through browser's will-download event
    // This function is no longer needed but kept for potential future use

    const handleDomReady = () => {
      console.log('🎯 DOM Ready - Setting up enhanced interception and adblock...');
      
      // Inject CSS for better UI and ad blocking
      try {
        console.log('🎨 Injecting CSS and adblock styles...');
        webview.insertCSS(`
          /* Ad blocking styles */
          iframe[src*="doubleclick"],
          iframe[src*="googleadservices"],
          iframe[src*="googlesyndication"],
          iframe[src*="a3cloud.net"],
          div[id*="ad-"],
          div[class*="ad-"],
          div[class*="advertisement"],
          div[id*="advertisement"],
          .advertisement,
          .ads,
          .banner,
          .popup,
          .interstitial,
          [src*="a3cloud.net"],
          [src*="min.html"],
          [href*="ads/"],
          [href*="/ads/"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            width: 0 !important;
            height: 0 !important;
            position: absolute !important;
            left: -9999px !important;
          }

          /* Enhanced download buttons */
          .download-btn, .btn-download, a[href*="download"], button:contains("Download") {
            background: linear-gradient(135deg, #C89B3C, #b8862b) !important;
            color: white !important;
            border: none !important;
            padding: 8px 16px !important;
            border-radius: 8px !important;
            text-decoration: none !important;
            display: inline-flex !important;
            align-items: center !important;
            font-weight: 600 !important;
            font-size: 14px !important;
            transition: all 0.2s ease !important;
            box-shadow: 0 2px 8px rgba(200, 155, 60, 0.3) !important;
            cursor: pointer !important;
          }
          
          .download-btn:hover, .btn-download:hover {
            background: linear-gradient(135deg, #f0d958, #C89B3C) !important;
            transform: translateY(-2px) !important;
            box-shadow: 0 4px 16px rgba(200, 155, 60, 0.4) !important;
          }
        `);
        console.log('✅ CSS injected successfully');
      } catch (e) {
        console.warn('⚠️ Failed to inject CSS:', e);
      }

      // Enhanced script injection - adblock + download override
      try {
        console.log('📜 Injecting enhanced script with adblock...');
        webview.executeJavaScript(`
          console.log('🔥 Enhanced script with adblock loaded');
          
          // Adblock functionality
          const adPatterns = [
            'doubleclick',
            'googleadservices',
            'googlesyndication',
            'a3cloud.net',
            'min.html',
            'ads/',
            '/ads/',
            'advertisement',
            'banner'
          ];
          
          // Block ad network requests
          const originalFetch = window.fetch;
          window.fetch = function(...args) {
            const url = args[0];
            if (typeof url === 'string' && adPatterns.some(pattern => url.includes(pattern))) {
              console.log('🚫 Blocked ad request:', url);
              return Promise.reject(new Error('Blocked by adblock'));
            }
            return originalFetch.apply(this, args);
          };
          
          // Block XMLHttpRequest ads
          const originalXMLOpen = XMLHttpRequest.prototype.open;
          XMLHttpRequest.prototype.open = function(method, url, ...rest) {
            if (typeof url === 'string' && adPatterns.some(pattern => url.includes(pattern))) {
              console.log('🚫 Blocked XHR ad request:', url);
              return;
            }
            return originalXMLOpen.call(this, method, url, ...rest);
          };
          
          // Remove ad elements from DOM
          function removeAdElements() {
            const adSelectors = [
              'iframe[src*="doubleclick"]',
              'iframe[src*="googleadservices"]',
              'iframe[src*="a3cloud.net"]',
              'div[id*="ad-"]',
              'div[class*="ad-"]',
              'div[class*="advertisement"]',
              '.advertisement',
              '.ads',
              '.banner',
              '[src*="a3cloud.net"]',
              '[src*="min.html"]'
            ];
            
            adSelectors.forEach(selector => {
              document.querySelectorAll(selector).forEach(el => {
                console.log('🗑️ Removing ad element:', el);
                el.remove();
              });
            });
          }
          
          // Run ad removal on load and periodically
          removeAdElements();
          const adRemovalInterval = setInterval(removeAdElements, 2000);
          
          // Prevent page reload loops
          let lastPageLoad = Date.now();
          const originalReload = window.location.reload;
          window.location.reload = function() {
            const now = Date.now();
            if (now - lastPageLoad < 5000) {
              console.log('🚫 Prevented rapid page reload');
              return;
            }
            lastPageLoad = now;
            return originalReload.call(this);
          };
          
          // Removed automatic EXPLORE MODS button clicking for better user control
          
          // Override all download links directly
          function overrideDownloadLinks() {
            const downloadLinks = document.querySelectorAll('a[href*="download"], .download-btn, .btn-download, button');
            console.log('🔗 Found', downloadLinks.length, 'potential download elements');
            
            downloadLinks.forEach((link, index) => {
              console.log('🔍 Checking element', index, ':', link.href || link.onclick, link.textContent);
              
              if (link.href && (link.href.includes('download') || link.href.includes('.fantome') || link.href.includes('/file/'))) {
                console.log('📥 Overriding download link:', link.href);
                
                link.addEventListener('click', function(e) {
                  console.log('🎯 Download link clicked!', link.href);
                  e.preventDefault();
                  e.stopPropagation();
                  
                  // Force navigation to trigger will-navigate
                  window.location.href = link.href;
                }, true);
              } else if (link.textContent && link.textContent.toLowerCase().includes('download')) {
                console.log('📥 Overriding download button:', link.textContent);
                
                link.addEventListener('click', function(e) {
                  console.log('🎯 Download button clicked!', link.textContent);
                  
                  // Look for actual download URL
                  const downloadUrl = link.href || link.getAttribute('data-url') || link.getAttribute('data-download');
                  if (downloadUrl) {
                    e.preventDefault();
                    e.stopPropagation();
                    window.location.href = downloadUrl;
                  }
                }, true);
              }
            });
          }
          
          // Run immediately and on page changes
          overrideDownloadLinks();
          
          // Re-run when page content changes
          const observer = new MutationObserver(overrideDownloadLinks);
          observer.observe(document.body, { childList: true, subtree: true });
          
          console.log('✅ Simple download override complete');
        `).catch((err) => {
          console.warn('⚠️ Script injection failed:', err);
        });
        console.log('✅ Simple script injected successfully');
      } catch (e) {
        console.warn('⚠️ Failed to inject script:', e);
      }
    };

    webview.addEventListener('dom-ready', handleDomReady);
    webview.addEventListener('did-start-loading', handleLoadStart);
    webview.addEventListener('did-stop-loading', handleLoadStop);
    webview.addEventListener('page-title-updated', handleTitleUpdated);
    webview.addEventListener('will-navigate', handleWillNavigate);
    webview.addEventListener('did-navigate', (e) => {
      console.log('🧭 Did navigate to:', e.url);
    });

    // Cleanup function
    return () => {
      console.log('🧹 Cleaning up webview event listeners');
      webview.removeEventListener('dom-ready', handleDomReady);
      webview.removeEventListener('did-start-loading', handleLoadStart);
      webview.removeEventListener('did-stop-loading', handleLoadStop);
      webview.removeEventListener('page-title-updated', handleTitleUpdated);
      webview.removeEventListener('will-navigate', handleWillNavigate);
      window.removeEventListener('message', handleMessage);
    };
  }, [type, onDownloadComplete, actions]);

  const handleNavigate = (url) => {
    const webview = webviewRef.current;
    if (webview) {
      webview.loadURL(url);
    }
  };

  const handleBack = () => {
    const webview = webviewRef.current;
    if (webview && webview.canGoBack()) {
      webview.goBack();
    }
  };

  const handleForward = () => {
    const webview = webviewRef.current;
    if (webview && webview.canGoForward()) {
      webview.goForward();
    }
  };

  const handleReload = () => {
    const webview = webviewRef.current;
    if (webview) {
      webview.reload();
    }
  };

  const handleHome = () => {
    handleNavigate(initialUrl);
  };

  return (
    <div className="flex flex-col h-full bg-black relative">
      {/* Download Progress Notifications */}
      {Array.from(downloadNotifications.values()).map((notification) => (
        <div
          key={notification.id}
          className={`fixed top-20 right-6 text-white p-4 rounded-xl shadow-2xl z-50 max-w-sm border backdrop-blur-sm transition-all duration-300 ${
            notification.status === 'completed' 
              ? 'bg-gradient-to-br from-green-600 to-green-700 border-green-400/30' 
              : notification.status === 'failed'
              ? 'bg-gradient-to-br from-red-600 to-red-700 border-red-400/30'
              : 'bg-gradient-to-br from-gold-600 to-gold-700 border-gold-400/30'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm">
              {notification.status === 'starting' ? '⬇️ Starting...' : 
               notification.status === 'downloading' ? '📥 Downloading...' :
               notification.status === 'paused' ? '⏸️ Paused' :
               notification.status === 'completed' ? '✅ Downloaded!' :
               notification.status === 'failed' ? '❌ Failed' :
               '⚠️ Processing...'}
            </span>
            <div className="flex items-center space-x-2">
              {notification.status !== 'completed' && notification.status !== 'failed' && (
                <span className="text-xs opacity-80">{notification.progress}%</span>
              )}
              {/* Close button for completed/failed notifications */}
              {(notification.status === 'completed' || notification.status === 'failed') && (
                <button
                  onClick={() => {
                    setDownloadNotifications(prev => {
                      const updated = new Map(prev);
                      updated.delete(notification.fileName);
                      return updated;
                    });
                  }}
                  className="text-white/70 hover:text-white text-lg leading-none p-1"
                  title="Close notification"
                >
                  ×
                </button>
              )}
            </div>
          </div>
          <div className="text-sm opacity-90 mb-3 truncate">{notification.itemName}</div>
          
          {/* Progress bar - only show for active downloads */}
          {notification.status !== 'completed' && notification.status !== 'failed' && (
            <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${notification.progress}%` }}
              />
            </div>
          )}
          
          {/* Success message */}
          {notification.status === 'completed' && (
            <div className="text-xs opacity-90">
              ✅ Download complete! Saved to {notification.type === 'font' ? 'fonts' : notification.type === 'map' ? 'maps' : 'custom skins'} folder
            </div>
          )}
          
          {/* Error message */}
          {notification.status === 'failed' && notification.error && (
            <div className="text-xs opacity-90">
              {notification.error}
            </div>
          )}
          
          {/* File size info for active downloads */}
          {notification.receivedBytes && notification.totalBytes && notification.status !== 'completed' && notification.status !== 'failed' && (
            <div className="text-xs opacity-70 mt-2 text-center">
              {(notification.receivedBytes / 1024 / 1024).toFixed(1)} MB / {(notification.totalBytes / 1024 / 1024).toFixed(1)} MB
            </div>
          )}
        </div>
      ))}

      {/* Browser Controls - HIDDEN for cleaner experience */}
      <div className="hidden">
        <div className="flex items-center justify-between p-2 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => webviewRef.current?.goBack()}
              disabled={!canGoBack}
              className="p-2 rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white"
            >
              ←
            </button>
            <button
              onClick={() => webviewRef.current?.goForward()}
              disabled={!canGoForward}
              className="p-2 rounded bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white"
            >
              →
            </button>
            <button
              onClick={() => webviewRef.current?.reload()}
              className="p-2 rounded bg-gray-700 hover:bg-gray-600 text-white"
            >
              ↻
            </button>
            
            {/* AdBlock indicator */}
            <div className="flex items-center space-x-2 px-2 py-1 bg-red-900/20 border border-red-500/30 rounded text-xs">
              <svg className="w-3 h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              <span className="text-red-400 font-medium">
                🛡️ {blockedCount}
              </span>
            </div>
          </div>
          
          <div className="flex-1 mx-4">
            <input
              type="text"
              value={currentUrl}
              readOnly
              className="w-full px-3 py-1 bg-gray-700 text-gray-300 text-sm rounded border-none outline-none"
            />
          </div>
          
          {isLoading && (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gold-500"></div>
              <span className="text-gray-400 text-sm">Loading...</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Webview - Enhanced with AdBlock */}
      <webview
        ref={webviewRef}
        src={initialUrl}
        className="flex-1 w-full"
        allowpopups="false"
        disablewebsecurity="false"
        nodeintegration="false"
        webpreferences="contextIsolation=true,javascript=true"
        useragent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      />
      
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-black flex items-center justify-center z-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading RuneForge...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RuneforgeBrowser; 