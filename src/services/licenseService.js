class LicenseService {
  constructor() {
    this.baseUrl = 'http://138.68.104.218:8080';
    this.adminKey = 'admin-sliv3r-2024';
    this.licenseStorageKey = 'riftchanger_license';
    this.hwidStorageKey = 'riftchanger_hwid';
  }

  // Generate unique Hardware ID using Electron preload
  async generateHWID() {
    try {
      // Use Electron preload API if available
      if (window.electronAPI && window.electronAPI.generateHWID) {
        return window.electronAPI.generateHWID();
      }
      
      // Fallback for renderer process
      const deviceInfo = [
        navigator.userAgent,
        navigator.language,
        navigator.hardwareConcurrency || 'unknown',
        window.screen.width,
        window.screen.height,
        window.screen.colorDepth,
        new Date().getTimezoneOffset(),
        navigator.platform,
        'renderer'
      ].join('|');

      return await this.hashString(deviceInfo);
    } catch (error) {
      console.error('Error generating HWID:', error);
      // Ultimate fallback
      const fallback = `FALLBACK-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
      return await this.hashString(fallback);
    }
  }

  // Simple hash function for renderer process
  async hashString(str) {
    try {
      // Try to use Web Crypto API if available
      if (window.crypto && window.crypto.subtle) {
        const encoder = new TextEncoder();
        const data = encoder.encode(str);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return `HWID-${hashHex.substring(0, 32).toUpperCase()}`;
      } else {
        // Fallback to simple hash
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
          const char = str.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash; // Convert to 32-bit integer
        }
        return `HWID-${Math.abs(hash).toString(16).padStart(8, '0').toUpperCase()}`;
      }
    } catch (error) {
      console.error('Error hashing string:', error);
      // Ultimate fallback
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      return `HWID-${Math.abs(hash).toString(16).padStart(8, '0').toUpperCase()}`;
    }
  }

  // Get or create HWID
  async getHWID() {
    try {
      let storedHwid = await this.getStoredHWID();
      if (!storedHwid) {
        storedHwid = await this.generateHWID();
        await this.storeHWID(storedHwid);
      }
      return storedHwid;
    } catch (error) {
      console.error('Error getting HWID:', error);
      return await this.generateHWID();
    }
  }

  // Store HWID locally
  async storeHWID(hwid) {
    try {
      if (window.electronAPI && window.electronAPI.store) {
        await window.electronAPI.store.set(this.hwidStorageKey, hwid);
      } else {
        localStorage.setItem(this.hwidStorageKey, hwid);
      }
    } catch (error) {
      console.error('Error storing HWID:', error);
    }
  }

  // Get stored HWID
  async getStoredHWID() {
    try {
      if (window.electronAPI && window.electronAPI.store) {
        return await window.electronAPI.store.get(this.hwidStorageKey);
      } else {
        return localStorage.getItem(this.hwidStorageKey);
      }
    } catch (error) {
      console.error('Error retrieving stored HWID:', error);
      return null;
    }
  }

  // Store license data locally
  async storeLicenseData(licenseData) {
    try {
      if (window.electronAPI && window.electronAPI.store) {
        await window.electronAPI.store.set(this.licenseStorageKey, licenseData);
      } else {
        localStorage.setItem(this.licenseStorageKey, JSON.stringify(licenseData));
      }
    } catch (error) {
      console.error('Error storing license data:', error);
    }
  }

  // Get stored license data
  async getStoredLicenseData() {
    try {
      let data;
      if (window.electronAPI && window.electronAPI.store) {
        data = await window.electronAPI.store.get(this.licenseStorageKey);
      } else {
        data = localStorage.getItem(this.licenseStorageKey);
        if (data) data = JSON.parse(data);
      }
      return data;
    } catch (error) {
      console.error('Error retrieving stored license data:', error);
      return null;
    }
  }

  // Clear license data
  async clearLicenseData() {
    try {
      if (window.electronAPI && window.electronAPI.store) {
        await window.electronAPI.store.delete(this.licenseStorageKey);
      } else {
        localStorage.removeItem(this.licenseStorageKey);
      }
    } catch (error) {
      console.error('Error clearing license data:', error);
    }
  }

  // Generate trial license
  async generateTrial() {
    try {
      const hwid = await this.getHWID();
      
      const response = await fetch(`${this.baseUrl}/api/generate-trial`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ hwid })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('Error generating trial:', error);
      throw new Error(error.message || 'Failed to generate trial license');
    }
  }

  // Activate license
  async activateLicense(licenseKey) {
    try {
      const hwid = await this.getHWID();
      
      const response = await fetch(`${this.baseUrl}/api/activate-license`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          licenseKey: licenseKey.trim(),
          hwid 
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      // Store license data locally
      const licenseData = {
        licenseKey: licenseKey.trim(),
        hwid,
        activatedAt: new Date().toISOString(),
        ...data
      };

      await this.storeLicenseData(licenseData);
      return data;
    } catch (error) {
      console.error('Error activating license:', error);
      throw new Error(error.message || 'Failed to activate license');
    }
  }

  // Validate license
  async validateLicense(licenseKey = null, hwid = null) {
    try {
      let actualLicenseKey = licenseKey;
      let actualHwid = hwid;

      // Use stored data if not provided
      if (!actualLicenseKey || !actualHwid) {
        const storedData = await this.getStoredLicenseData();
        if (storedData) {
          actualLicenseKey = actualLicenseKey || storedData.licenseKey;
          actualHwid = actualHwid || storedData.hwid;
        }
      }

      if (!actualHwid) {
        actualHwid = await this.getHWID();
      }

      if (!actualLicenseKey) {
        throw new Error('No license key available for validation');
      }

      const response = await fetch(`${this.baseUrl}/api/validate-license`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          licenseKey: actualLicenseKey,
          hwid: actualHwid
        })
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error codes
        if (data.errorCode === 'TRIAL_EXPIRED' || data.errorCode === 'LICENSE_EXPIRED') {
          await this.clearLicenseData();
        }
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('Error validating license:', error);
      throw new Error(error.message || 'Failed to validate license');
    }
  }

  // Check license status (returns detailed status)
  async checkLicenseStatus() {
    try {
      const storedData = await this.getStoredLicenseData();
      
      if (!storedData) {
        return {
          isValid: false,
          hasLicense: false,
          needsActivation: true,
          reason: 'No license found'
        };
      }

      const validation = await this.validateLicense();
      
      if (validation.success && validation.valid) {
        return {
          isValid: true,
          hasLicense: true,
          needsActivation: false,
          isTrial: validation.isTrial,
          expiresAt: validation.expiresAt,
          activatedAt: validation.activatedAt,
          licenseType: validation.licenseType,
          maxHwids: validation.maxHwids,
          daysLeft: this.calculateDaysLeft(validation.expiresAt),
          licenseData: validation
        };
      } else {
        return {
          isValid: false,
          hasLicense: true,
          needsActivation: true,
          reason: 'License validation failed'
        };
      }
    } catch (error) {
      console.error('Error checking license status:', error);
      
      // Parse error to determine status
      if (error.message.includes('TRIAL_EXPIRED') || error.message.includes('LICENSE_EXPIRED')) {
        return {
          isValid: false,
          hasLicense: true,
          needsActivation: true,
          isExpired: true,
          reason: error.message
        };
      }

      return {
        isValid: false,
        hasLicense: false,
        needsActivation: true,
        reason: error.message || 'License check failed'
      };
    }
  }

  // Calculate days left for trial
  calculateDaysLeft(expiresAt) {
    if (!expiresAt || expiresAt === 'Never') return null;
    
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffTime = expiry - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
  }

  // Get license info for display
  async getLicenseInfo() {
    try {
      const status = await this.checkLicenseStatus();
      return {
        ...status,
        hwid: await this.getHWID()
      };
    } catch (error) {
      console.error('Error getting license info:', error);
      return {
        isValid: false,
        hasLicense: false,
        needsActivation: true,
        reason: error.message,
        hwid: await this.getHWID()
      };
    }
  }
}

// Create singleton instance
const licenseService = new LicenseService();

export default licenseService; 