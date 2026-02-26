import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import appIcon from '../assets/logo.png';
import CustomSkinsModal from './CustomSkinsModal';

const TopBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isCustomSkinsModalOpen, setIsCustomSkinsModalOpen] = useState(false);

  const menuItems = [
    {
      id: 'home',
      name: 'Home',
      path: '/',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      )
    },
    {
      id: 'skins',
      name: 'Official Skins',
      path: '/skins',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      )
    },
    {
      id: 'custom-skins',
      name: 'Custom Skins',
      path: '/custom-skins',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      )
    },
    {
      id: 'applied-skins',
      name: 'Applied Skins',
      path: '/applied-skins',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      id: 'settings',
      name: 'Settings',
      path: '/settings',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    }
  ];

  const handleNavigation = (path, itemId) => {
    if (itemId === 'custom-skins') {
      setIsCustomSkinsModalOpen(true);
    } else {
    navigate(path);
    }
  };

  return (
    <div 
      className="h-12 backdrop-blur-xl flex items-center justify-between px-4 relative"
      style={{
        background: 'linear-gradient(135deg, rgba(26, 26, 26, 0.8) 0%, rgba(10, 10, 10, 0.9) 100%)',
        borderBottom: '1px solid rgba(200, 155, 60, 0.3)',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.5)'
      }}
    >
      {/* Empty space for balance */}
      <div></div>

      {/* Navigation Menu */}
      <nav className="flex-1 flex justify-center">
        <ul className="flex space-x-2">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            
            return (
              <li key={item.id}>
                <button
                  onClick={() => handleNavigation(item.path, item.id)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md transition-all duration-200 font-medium text-xs"
                  style={isActive ? {
                    background: 'linear-gradient(135deg, rgba(200, 155, 60, 0.3) 0%, rgba(240, 230, 210, 0.2) 100%)',
                    color: '#f0e6d2',
                    border: '1px solid rgba(200, 155, 60, 0.5)',
                    boxShadow: '0 2px 8px rgba(200, 155, 60, 0.2)',
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)'
                  } : {
                    color: '#d1d5db',
                    background: 'transparent'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.target.style.background = 'linear-gradient(135deg, rgba(200, 155, 60, 0.15) 0%, rgba(240, 230, 210, 0.1) 100%)';
                      e.target.style.color = '#f0e6d2';
                      e.target.style.boxShadow = '0 2px 6px rgba(200, 155, 60, 0.1)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.target.style.background = 'transparent';
                      e.target.style.color = '#d1d5db';
                      e.target.style.boxShadow = 'none';
                    }
                  }}
                >
                  <span className="flex-shrink-0">
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Status Section */}
      <div className="flex items-center space-x-2">
        <div 
          className="flex items-center space-x-1.5 px-2 py-1 rounded-md"
          style={{
            background: 'linear-gradient(135deg, rgba(30, 35, 40, 0.6) 0%, rgba(17, 24, 39, 0.8) 100%)',
            border: '1px solid rgba(200, 155, 60, 0.3)',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)'
          }}
        >
          <div 
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{
              backgroundColor: '#10b981',
              boxShadow: '0 0 6px rgba(16, 185, 129, 0.6)'
            }}
          ></div>
          <span 
            className="text-xs"
            style={{ color: '#f0e6d2' }}
          >
            Ready
          </span>
        </div>

      </div>
      
      {/* Custom Skins Modal */}
      <CustomSkinsModal
        isOpen={isCustomSkinsModalOpen}
        onClose={() => setIsCustomSkinsModalOpen(false)}
      />
    </div>
  );
};

export default TopBar; 