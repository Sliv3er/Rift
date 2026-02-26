import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import RuneforgeBrowser from './RuneforgeBrowser';

const CustomSkinsModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [currentView, setCurrentView] = useState(null); // 'skins', 'fonts', or null

  if (!isOpen) return null;

  const handleOptionSelect = (option) => {
    setCurrentView(option);
  };

  const handleBack = () => {
    setCurrentView(null);
  };

  const handleDownloadComplete = () => {
    // Enhanced notification will be handled in the notification system
    console.log('Download completed, notification will be shown');
  };

  const handleGoToDownloadedSkins = () => {
    onClose();
    setCurrentView(null);
    navigate('/custom-skins');
  };

  const modalContent = (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'linear-gradient(135deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.7) 100%)',
        backdropFilter: 'blur(8px)'
      }}
      onClick={currentView ? undefined : onClose}
    >
      <div 
        className={`bg-gray-800/90 backdrop-blur-xl border border-gray-700/30 rounded-xl shadow-xl ${
          currentView ? 'w-full h-full max-w-7xl max-h-[90vh]' : ''
        }`}
        style={{
          background: 'linear-gradient(135deg, rgba(26,26,26,0.6) 0%, rgba(10,10,10,0.8) 100%)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
          width: currentView ? undefined : '500px',
          maxWidth: currentView ? undefined : 'calc(100vw - 32px)',
          animation: 'modalSlideIn 0.3s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Browser View */}
        {currentView && (
          <div className="h-full flex flex-col">
            {/* Header with back button */}
            <div className="flex items-center justify-between p-4 border-b border-gray-700/30">
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleBack}
                  className="p-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <h2 className="text-xl font-bold text-white">
                  {currentView === 'skins' ? 'Custom Skins Browser' : 
                   currentView === 'fonts' ? 'Custom Fonts Browser' : 
                   currentView === 'maps' ? 'Custom Maps Browser' : 'Browser'}
                </h2>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleGoToDownloadedSkins}
                  className="px-4 py-2 bg-gold-600 hover:bg-gold-700 text-black rounded-lg transition-colors text-sm"
                >
                  View Downloaded
                </button>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-white transition-colors p-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            {/* Browser Container */}
            <div className="flex-1 overflow-hidden">
              <RuneforgeBrowser 
                type={currentView} 
                onDownloadComplete={handleDownloadComplete}
              />
            </div>
          </div>
        )}

        {/* Selection View */}
        {!currentView && (
          <>
            {/* Header */}
            <div className="flex items-center justify-between mb-6 p-6 pb-0">
              <h2 className="text-xl font-bold text-white">Custom Content</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Options */}
            <div className="space-y-4 px-6 pb-6">
              {/* Custom Skins Option */}
              <button
                onClick={() => handleOptionSelect('skins')}
                className="w-full glass-card-hover p-4 text-left group"
              >
                <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 bg-gold-500/20 rounded-lg flex items-center justify-center group-hover:bg-gold-500/30 transition-colors">
              <svg className="w-6 h-6 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">
                      Browse Custom Skins
                    </h3>
                    <p className="text-sm text-gray-400">
                      Download champion skins from runeforge.dev
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gold-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>

              {/* Custom Fonts Option */}
              <button
                onClick={() => handleOptionSelect('fonts')}
                className="w-full glass-card-hover p-4 text-left group"
              >
                <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 bg-gold-500/20 rounded-lg flex items-center justify-center group-hover:bg-gold-500/30 transition-colors">
              <svg className="w-6 h-6 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-white group-hover:text-gold-400 transition-colors">
                      Browse Custom Fonts
                    </h3>
                    <p className="text-sm text-gray-400">
                      Download UI fonts from runeforge.dev
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gold-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>

              {/* Custom Maps Option */}
              <button
                onClick={() => handleOptionSelect('maps')}
                className="w-full glass-card-hover p-4 text-left group"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center group-hover:bg-orange-500/30 transition-colors">
                    <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-white group-hover:text-orange-400 transition-colors">
                      Browse Custom Maps
                    </h3>
                    <p className="text-sm text-gray-400">
                      Download map/terrain skins from runeforge.dev
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-orange-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
              
              {/* View Downloaded Option */}
              <button
                onClick={handleGoToDownloadedSkins}
                className="w-full glass-card-hover p-4 text-left group"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center group-hover:bg-green-500/30 transition-colors">
                    <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-white group-hover:text-green-400 transition-colors">
                      View Downloaded Content
                    </h3>
                    <p className="text-sm text-gray-400">
                      Manage your downloaded skins and fonts
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-green-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
            </div>

            <div className="px-6 pb-6 text-center">
              <p className="text-xs text-gray-400">
                Downloads are automatically saved to portable folders next to the app
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );

  // Render using portal to root level
  return createPortal(modalContent, document.body);
};

export default CustomSkinsModal; 