import React from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';

const PathSetupModal = ({ isOpen, onClose, errors = [] }) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleGoToSettings = () => {
    navigate('/settings');
    onClose();
  };

  const modalContent = (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(8px)'
      }}
    >
      <div 
        className="bg-black rounded-xl border border-red-500/30 p-6 max-w-lg w-full mx-4 transform transition-all duration-300 scale-100"
        style={{
          background: 'linear-gradient(135deg, rgba(10, 10, 10, 0.95) 0%, rgba(0, 0, 0, 0.98) 100%)',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(239, 68, 68, 0.3)',
          animation: 'modalEnter 0.2s ease-out'
        }}
      >
        {/* Header */}
        <div className="flex items-center mb-6">
          <div 
            className="w-12 h-12 rounded-lg flex items-center justify-center mr-4"
            style={{
              background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(185, 28, 28, 0.3) 100%)',
              border: '1px solid rgba(239, 68, 68, 0.4)'
            }}
          >
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-white">Setup Required</h3>
        </div>

        {/* Content */}
        <div className="mb-6">
          <p className="text-gray-300 mb-4 leading-relaxed">
            RiftChanger requires proper configuration before you can start using it. The following issues were detected:
          </p>
          
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-4">
            <ul className="space-y-2">
              {errors.map((error, index) => (
                <li key={index} className="flex items-start text-red-300 text-sm">
                  <span className="text-red-400 mr-2 flex-shrink-0">•</span>
                  <span>{error}</span>
                </li>
              ))}
            </ul>
          </div>

                  <div className="bg-gold-500/10 border border-gold-500/20 rounded-lg p-4">
            <div className="flex items-start">
            <svg className="w-5 h-5 text-gold-400 mr-2 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-gold-300 text-sm">
                Don't worry! If you don't have the required tools, you can download them automatically from the Settings page.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={handleGoToSettings}
            className="px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 flex items-center"
            style={{
              background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.8) 0%, rgba(180, 135, 40, 0.9) 100%)',
              color: '#ffffff',
              border: '1px solid rgba(200, 155, 60, 0.6)',
              boxShadow: '0 4px 12px rgba(200, 155, 60, 0.3)'
            }}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Go to Settings
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes modalEnter {
          from {
            opacity: 0;
            transform: scale(0.9) translateY(-10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default PathSetupModal; 