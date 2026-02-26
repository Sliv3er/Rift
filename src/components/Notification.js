import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

const Notification = () => {
  const { state, actions } = useApp();
  const { notification } = state;
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (notification) {
      setIsVisible(true);
      setIsExiting(false);
      
      if (!notification.persistent) {
        const timer = setTimeout(() => {
          handleClose();
        }, 5000);

        return () => clearTimeout(timer);
      }
    } else {
      setIsVisible(false);
    }
  }, [notification, actions]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      actions.clearNotification();
      setIsExiting(false);
    }, 300);
  };

  if (!notification || !isVisible) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return (
          <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        );
      case 'error':
        return (
          <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
        );
      case 'warning':
        return (
          <div className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
        );
      case 'info':
        return (
          <div className="w-8 h-8 bg-gradient-to-br from-gold-500 to-gold-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 bg-gradient-to-br from-gold-500 to-gold-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
    }
  };

  const getBackgroundGradient = (type) => {
    switch (type) {
      case 'success':
        return 'from-green-500/10 to-emerald-500/5';
      case 'error':
        return 'from-red-500/10 to-rose-500/5';
      case 'warning':
        return 'from-yellow-500/10 to-orange-500/5';
      case 'info':
        return 'from-gold-500/10 to-gold-400/5';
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
      case 'warning':
        return 'border-gold-500/30';
      case 'info':
        return 'border-gold-500/30';
      default:
        return 'border-gray-500/30';
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md">
      <div 
        className={`
          bg-gradient-to-br ${getBackgroundGradient(notification.type)}
          backdrop-blur-xl border ${getBorderColor(notification.type)}
          rounded-2xl shadow-2xl p-6 transform transition-all duration-500 ease-out
          ${isExiting ? 'translate-x-full opacity-0 scale-95' : 'translate-x-0 opacity-100 scale-100'}
        `}
        style={{
          background: `linear-gradient(135deg, 
            ${notification.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 
              notification.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 
              notification.type === 'warning' ? 'rgba(245, 158, 11, 0.1)' : 
              notification.type === 'info' ? 'rgba(59, 130, 246, 0.1)' :
              'rgba(107, 114, 128, 0.1)'} 0%, rgba(17, 24, 39, 0.95) 100%)`,
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          animation: isExiting ? 'slideOutRight 0.3s ease-in' : 'slideInRight 0.5s ease-out'
        }}
      >
        <div className="flex items-start gap-4">
          {getIcon(notification.type)}
          
          <div className="flex-1 min-w-0">
            <div className="text-white font-semibold text-lg mb-2">
              {notification.type === 'success' && '✨ Success!'}
              {notification.type === 'error' && '❌ Error'}
              {notification.type === 'warning' && '⚠️ Warning'}
              {notification.type === 'info' && '💡 Info'}
              {!['success', 'error', 'warning', 'info'].includes(notification.type) && 'Notification'}
            </div>
            <p className="text-gray-300 text-sm leading-relaxed mb-4">{notification.message}</p>
            
            {/* Enhanced Action Buttons */}
            {notification.actions && (
              <div className="flex gap-3">
                {notification.actions.map((action, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      action.action();
                      if (action.type !== 'secondary') {
                        handleClose();
                      }
                    }}
                    className={`
                      px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 transform hover:scale-105 active:scale-95
                      ${action.type === 'primary' 
                        ? 'bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 text-black shadow-lg hover:shadow-xl' 
                        : 'bg-gray-700/50 hover:bg-gray-600/60 text-gray-300 hover:text-white border border-gray-600/50 hover:border-gray-500'
                      }
                    `}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Close Button */}
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg transition-colors hover:bg-white/10 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Progress indicator for persistent notifications */}
        {!notification.persistent && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 rounded-b-2xl overflow-hidden">
            <div 
              className={`h-full bg-gradient-to-r ${
                notification.type === 'success' ? 'from-green-400 to-green-500' :
                notification.type === 'error' ? 'from-red-400 to-red-500' :
                notification.type === 'warning' ? 'from-yellow-400 to-orange-500' :
                'from-gold-400 to-gold-500'
              } transition-all duration-5000 ease-linear`}
              style={{ 
                width: '0%',
                animation: 'progressBar 5s linear forwards'
              }}
            />
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%) scale(0.95);
            opacity: 0;
          }
          to {
            transform: translateX(0) scale(1);
            opacity: 1;
          }
        }
        
        @keyframes slideOutRight {
          from {
            transform: translateX(0) scale(1);
            opacity: 1;
          }
          to {
            transform: translateX(100%) scale(0.95);
            opacity: 0;
          }
        }
        
        @keyframes progressBar {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};

export default Notification; 