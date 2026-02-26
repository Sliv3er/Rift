import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Remove web vitals and reporting in production builds for smaller size
let reportWebVitals;
if (process.env.NODE_ENV !== 'production') {
  reportWebVitals = (onPerfEntry) => {
    if (onPerfEntry && onPerfEntry instanceof Function) {
      import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
        getCLS(onPerfEntry);
        getFID(onPerfEntry);
        getFCP(onPerfEntry);
        getLCP(onPerfEntry);
        getTTFB(onPerfEntry);
      });
    }
  };
} else {
  reportWebVitals = () => {}; // No-op in production
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Only report web vitals in development
if (process.env.NODE_ENV !== 'production') {
  reportWebVitals();
}

// Add global error handler for production
window.addEventListener('unhandledrejection', event => {
  console.error('Unhandled promise rejection:', event.reason);
  event.preventDefault();
});

window.addEventListener('error', event => {
  console.error('Global error:', event.error);
});

// Development hot module replacement
if (module.hot) {
  module.hot.accept();
} 