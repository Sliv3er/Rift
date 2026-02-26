import React from 'react';

const UploadCategoryModal = ({ isOpen, onClose, fileName, onCategorySelect }) => {
  if (!isOpen) return null;

  const handleCategorySelect = (category) => {
    onCategorySelect(category);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="glass-card p-8 max-w-md w-full mx-4 border border-gold-500/30">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-gold-500 to-gold-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-black" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Categorize Your Upload</h2>
          <p className="text-gray-300 text-sm mb-2">
            Please select the category for your .fantome file:
          </p>
          <p className="text-gold-400 font-medium text-sm truncate">
            {fileName}
          </p>
        </div>

        <div className="space-y-3 mb-6">
          {/* Skin Option */}
          <button
            onClick={() => handleCategorySelect('skin')}
            className="w-full p-4 bg-black/60 hover:bg-black/80 border border-gold-500/30 hover:border-gold-500/50 rounded-lg transition-all duration-200 group"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-gold-500/20 to-gold-600/30 rounded-lg flex items-center justify-center group-hover:from-gold-500/30 group-hover:to-gold-600/40 transition-all duration-200">
                <svg className="w-5 h-5 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="text-left">
                <h3 className="text-white font-semibold">Champion Skin</h3>
                <p className="text-gray-400 text-sm">Character appearance modifications</p>
              </div>
              <div className="ml-auto">
                <svg className="w-5 h-5 text-gold-400 group-hover:text-gold-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </button>

          {/* Map Option */}
          <button
            onClick={() => handleCategorySelect('map')}
            className="w-full p-4 bg-black/60 hover:bg-black/80 border border-gold-500/30 hover:border-gold-500/50 rounded-lg transition-all duration-200 group"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-gold-500/20 to-gold-600/30 rounded-lg flex items-center justify-center group-hover:from-gold-500/30 group-hover:to-gold-600/40 transition-all duration-200">
                <svg className="w-5 h-5 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <div className="text-left">
                <h3 className="text-white font-semibold">Map Skin</h3>
                <p className="text-gray-400 text-sm">Rift and terrain modifications</p>
              </div>
              <div className="ml-auto">
                <svg className="w-5 h-5 text-gold-400 group-hover:text-gold-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </button>

          {/* Font Option */}
          <button
            onClick={() => handleCategorySelect('font')}
            className="w-full p-4 bg-black/60 hover:bg-black/80 border border-gold-500/30 hover:border-gold-500/50 rounded-lg transition-all duration-200 group"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-gold-500/20 to-gold-600/30 rounded-lg flex items-center justify-center group-hover:from-gold-500/30 group-hover:to-gold-600/40 transition-all duration-200">
                <svg className="w-5 h-5 text-gold-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </div>
              <div className="text-left">
                <h3 className="text-white font-semibold">Font</h3>
                <p className="text-gray-400 text-sm">UI text and typography changes</p>
              </div>
              <div className="ml-auto">
                <svg className="w-5 h-5 text-gold-400 group-hover:text-gold-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </button>
        </div>

        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-400 hover:text-white transition-colors duration-200"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadCategoryModal; 