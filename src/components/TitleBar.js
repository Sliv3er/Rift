import React from 'react';
import logoImg from '../assets/logo.png';
import UpdateIndicator from './UpdateIndicator';

const TitleBar = () => {
  const handleMinimize = () => {
    if (window.electronAPI) {
      window.electronAPI.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI) {
      window.electronAPI.maximizeWindow();
    }
  };

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.closeWindow();
    }
  };

  return (
    <div 
      className="h-8 flex items-center justify-between px-4 select-none backdrop-blur-sm"
      style={{ 
        WebkitAppRegion: 'drag',
        background: 'linear-gradient(135deg, rgba(0, 0, 0, 0.9) 0%, rgba(26, 26, 26, 0.8) 100%)',
        borderBottom: '1px solid rgba(200, 155, 60, 0.2)',
        boxShadow: '0 1px 4px rgba(0, 0, 0, 0.2)'
      }}
    >
      {/* App Title */}
      <div className="flex items-center space-x-3">
        <div 
          className="w-10 h-10 flex items-center justify-center overflow-hidden"
        >
          <img 
            src={logoImg} 
            alt="RiftChanger"
            className="w-full h-full object-cover"
            style={{
              filter: 'brightness(1.2) contrast(1.1)',
            }}
          />
        </div>
        <span 
          className="text-sm font-semibold"
          style={{
            background: 'linear-gradient(135deg, #f0e6d2 0%, #c89b3c 50%, #f0e6d2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '0 1px 3px rgba(200, 155, 60, 0.4)'
          }}
        >
          RiftChanger
        </span>
      </div>

      {/* Window Controls */}
      <div className="flex items-center space-x-1" style={{ WebkitAppRegion: 'no-drag' }}>
        {/* Update Indicator */}
        <UpdateIndicator />
        
        <button
          onClick={handleMinimize}
          className="w-8 h-8 flex items-center justify-center rounded transition-all duration-200"
          title="Minimize"
          style={{
            color: '#d1d5db'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'linear-gradient(135deg, rgba(200, 155, 60, 0.15) 0%, rgba(240, 230, 210, 0.1) 100%)';
            e.target.style.color = '#f0e6d2';
            e.target.style.boxShadow = '0 2px 6px rgba(200, 155, 60, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'transparent';
            e.target.style.color = '#d1d5db';
            e.target.style.boxShadow = 'none';
          }}
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
        </button>
        
        <button
          onClick={handleMaximize}
          className="w-8 h-8 flex items-center justify-center rounded transition-all duration-200"
          title="Maximize"
          style={{
            color: '#d1d5db'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'linear-gradient(135deg, rgba(200, 155, 60, 0.15) 0%, rgba(240, 230, 210, 0.1) 100%)';
            e.target.style.color = '#f0e6d2';
            e.target.style.boxShadow = '0 2px 6px rgba(200, 155, 60, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'transparent';
            e.target.style.color = '#d1d5db';
            e.target.style.boxShadow = 'none';
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
        
        <button
          onClick={handleClose}
          className="w-8 h-8 flex items-center justify-center rounded transition-all duration-200"
          title="Close"
          style={{
            color: '#d1d5db'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'linear-gradient(135deg, rgba(220, 38, 38, 0.8) 0%, rgba(185, 28, 28, 0.9) 100%)';
            e.target.style.color = '#ffffff';
            e.target.style.boxShadow = '0 2px 8px rgba(220, 38, 38, 0.3)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'transparent';
            e.target.style.color = '#d1d5db';
            e.target.style.boxShadow = 'none';
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default TitleBar; 