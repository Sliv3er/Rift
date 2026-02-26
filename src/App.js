import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { LicenseProvider } from './context/LicenseContext';
import LicenseGate from './components/LicenseGate';
import TitleBar from './components/TitleBar';
import TopBar from './components/TopBar';
import TrialCountdown from './components/TrialCountdown';
import Home from './pages/Home';
import Skins from './pages/Skins';
import CustomSkins from './pages/CustomSkins';
import AppliedSkins from './pages/AppliedSkins';
import Settings from './pages/Settings';
import Notification from './components/Notification';
import GlobalDownloadProgress from './components/GlobalDownloadProgress';
import UpdateNotification from './components/UpdateNotification';

function App() {
  return (
    <LicenseProvider>
      <LicenseGate>
        <AppProvider>
          <Router>
            <div className="h-screen flex flex-col bg-black">
          {/* Custom Title Bar */}
          <TitleBar />
              
              {/* Trial Countdown - shown at top when active */}
              <TrialCountdown />
          
              {/* Top Navigation */}
          <TopBar />
          
              {/* Main Content */}
              <div className="flex-1 overflow-hidden">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/skins" element={<Skins />} />
              <Route path="/custom-skins" element={<CustomSkins />} />
              <Route path="/applied-skins" element={<AppliedSkins />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
              </div>
          
              {/* Notification System */}
          <Notification />
          
          {/* Global Download Progress */}
          <GlobalDownloadProgress />
          
          {/* Update Notification System */}
          <UpdateNotification />
        </div>
      </Router>
    </AppProvider>
      </LicenseGate>
    </LicenseProvider>
  );
}

export default App; 