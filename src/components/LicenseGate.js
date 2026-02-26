import React from 'react';

const LicenseGate = ({ children }) => {
  // License check disabled - always allow access to the app
    return children;
};

export default LicenseGate; 