import React, { createContext, useContext, useReducer, useEffect } from 'react';
import licenseService from '../services/licenseService';

// Initial state - License disabled, always valid
const initialState = {
  isLoading: false,
  isValid: true,
  hasLicense: true,
  needsActivation: false,
  isTrial: false,
  isExpired: false,
  daysLeft: null,
  expiresAt: 'Never',
  activatedAt: new Date().toISOString(),
  licenseType: 'UNLIMITED',
  maxHwids: 999,
  hwid: 'LICENSE-DISABLED',
  error: null,
  lastChecked: new Date().toISOString(),
  licenseData: { valid: true, licenseDisabled: true }
};

// Actions
const LICENSE_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_LICENSE_STATUS: 'SET_LICENSE_STATUS',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  UPDATE_TRIAL_DAYS: 'UPDATE_TRIAL_DAYS',
  CLEAR_LICENSE: 'CLEAR_LICENSE',
  SET_HWID: 'SET_HWID'
};

// Reducer
const licenseReducer = (state, action) => {
  switch (action.type) {
    case LICENSE_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
        error: action.payload ? null : state.error
      };

    case LICENSE_ACTIONS.SET_LICENSE_STATUS:
      return {
        ...state,
        ...action.payload,
        isLoading: false,
        error: null,
        lastChecked: new Date().toISOString()
      };

    case LICENSE_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        isLoading: false
      };

    case LICENSE_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null
      };

    case LICENSE_ACTIONS.UPDATE_TRIAL_DAYS:
      return {
        ...state,
        daysLeft: action.payload
      };

    case LICENSE_ACTIONS.CLEAR_LICENSE:
      return {
        ...initialState,
        isLoading: false,
        hwid: state.hwid
      };

    case LICENSE_ACTIONS.SET_HWID:
      return {
        ...state,
        hwid: action.payload
      };

    default:
      return state;
  }
};

// Create context
const LicenseContext = createContext();

// Provider component
export const LicenseProvider = ({ children }) => {
  const [state, dispatch] = useReducer(licenseReducer, initialState);

  // Load license status on mount
  useEffect(() => {
    loadLicenseStatus();
  }, []);

  // Auto-refresh trial days every minute for active trials
  useEffect(() => {
    if (state.isTrial && state.isValid && state.expiresAt) {
      const interval = setInterval(() => {
        const daysLeft = licenseService.calculateDaysLeft(state.expiresAt);
        dispatch({
          type: LICENSE_ACTIONS.UPDATE_TRIAL_DAYS,
          payload: daysLeft
        });

        // If trial expired, re-check license
        if (daysLeft <= 0) {
          checkLicenseStatus();
        }
      }, 60000); // Check every minute

      return () => clearInterval(interval);
    }
  }, [state.isTrial, state.isValid, state.expiresAt]);

  const loadLicenseStatus = async () => {
    // License check disabled - always return valid status
    dispatch({
      type: LICENSE_ACTIONS.SET_LICENSE_STATUS,
      payload: {
        isValid: true,
        hasLicense: true,
        needsActivation: false,
        isTrial: false,
        isExpired: false,
        daysLeft: null,
        expiresAt: 'Never',
        activatedAt: new Date().toISOString(),
        licenseType: 'UNLIMITED',
        maxHwids: 999,
        hwid: 'LICENSE-DISABLED'
      }
    });
  };

  const checkLicenseStatus = async () => {
    try {
      const licenseInfo = await licenseService.checkLicenseStatus();
      
      dispatch({
        type: LICENSE_ACTIONS.SET_LICENSE_STATUS,
        payload: licenseInfo
      });

      return licenseInfo;
    } catch (error) {
      console.error('Failed to check license status:', error);
      dispatch({
        type: LICENSE_ACTIONS.SET_ERROR,
        payload: error.message
      });
      throw error;
    }
  };

  const generateTrial = async () => {
    try {
      dispatch({ type: LICENSE_ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: LICENSE_ACTIONS.CLEAR_ERROR });

      const result = await licenseService.generateTrial();
      
      if (result.success && result.licenseKey) {
        // Auto-activate the trial
        await activateLicense(result.licenseKey);
        return result;
      } else {
        throw new Error(result.error || 'Failed to generate trial');
      }
    } catch (error) {
      console.error('Failed to generate trial:', error);
      dispatch({
        type: LICENSE_ACTIONS.SET_ERROR,
        payload: error.message
      });
      throw error;
    }
  };

  const activateLicense = async (licenseKey) => {
    try {
      dispatch({ type: LICENSE_ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: LICENSE_ACTIONS.CLEAR_ERROR });

      const result = await licenseService.activateLicense(licenseKey);
      
      if (result.success) {
        // Reload license status after activation
        await loadLicenseStatus();
        return result;
      } else {
        throw new Error(result.error || 'Failed to activate license');
      }
    } catch (error) {
      console.error('Failed to activate license:', error);
      dispatch({
        type: LICENSE_ACTIONS.SET_ERROR,
        payload: error.message
      });
      throw error;
    }
  };

  const validateLicense = async () => {
    try {
      const result = await licenseService.validateLicense();
      
      if (result.success && result.valid) {
        await loadLicenseStatus();
        return result;
      } else {
        throw new Error('License validation failed');
      }
    } catch (error) {
      console.error('Failed to validate license:', error);
      dispatch({
        type: LICENSE_ACTIONS.SET_ERROR,
        payload: error.message
      });
      throw error;
    }
  };

  const clearLicense = async () => {
    try {
      await licenseService.clearLicenseData();
      dispatch({ type: LICENSE_ACTIONS.CLEAR_LICENSE });
    } catch (error) {
      console.error('Failed to clear license:', error);
      dispatch({
        type: LICENSE_ACTIONS.SET_ERROR,
        payload: error.message
      });
    }
  };

  const clearError = () => {
    dispatch({ type: LICENSE_ACTIONS.CLEAR_ERROR });
  };

  const refreshLicense = async () => {
    await loadLicenseStatus();
  };

  // Context value
  const value = {
    // State
    ...state,
    
    // Actions
    checkLicenseStatus,
    generateTrial,
    activateLicense,
    validateLicense,
    clearLicense,
    clearError,
    refreshLicense,
    loadLicenseStatus
  };

  return (
    <LicenseContext.Provider value={value}>
      {children}
    </LicenseContext.Provider>
  );
};

// Hook to use license context
export const useLicense = () => {
  const context = useContext(LicenseContext);
  if (!context) {
    throw new Error('useLicense must be used within a LicenseProvider');
  }
  return context;
};

export default LicenseContext; 