// Runeforge API service using IPC to bypass CORS restrictions
export class RuneforgeApiService {
  // Fetch champion skins via Electron main process
  static async fetchChampionSkins(page = 1, limit = 20, searchTerm = '') {
    try {
      if (window.electronAPI && window.electronAPI.runeforgeFetchChampionSkins) {
        const result = await window.electronAPI.runeforgeFetchChampionSkins(page, limit, searchTerm);
        return result;
      }

      // Fallback error if electron API is not available
      return {
        success: false,
        error: 'Electron API not available',
        mods: [],
        totalPages: 1
      };

    } catch (error) {
      console.error('Failed to fetch champion skins:', error);
      return {
        success: false,
        error: error.message || 'Failed to fetch skins from Runeforge',
        mods: [],
        totalPages: 1
      };
    }
  }

  // Fetch fonts via Electron main process
  static async fetchFonts(page = 1, limit = 20, searchTerm = '') {
    try {
      if (window.electronAPI && window.electronAPI.runeforgeFetchFonts) {
        const result = await window.electronAPI.runeforgeFetchFonts(page, limit, searchTerm);
        return result;
      }

      // Fallback error if electron API is not available
      return {
        success: false,
        error: 'Electron API not available',
        mods: [],
        totalPages: 1
      };

    } catch (error) {
      console.error('Failed to fetch fonts:', error);
      return {
        success: false,
        error: error.message || 'Failed to fetch fonts from Runeforge',
        mods: [],
        totalPages: 1
      };
    }
  }

  // Download a mod from Runeforge
  static async downloadMod(mod, folderType = 'custom_skins') {
    try {
      if (!mod.downloadUrl) {
        return {
          success: false,
          error: 'No download URL available for this mod'
        };
      }

      // Extract champion name for proper folder organization
      const championName = mod.championName || this.extractChampionName(mod.name);
      const filename = this.generateFilename(mod);

      // Use electron API to handle the actual file download
      if (window.electronAPI) {
        const result = await window.electronAPI.downloadRuneforgeMod({
          id: mod.id,
          name: mod.name,
          downloadUrl: mod.downloadUrl,
          folderType: folderType,
          championName: championName,
          filename: filename
        });

        return result;
      }

      return {
        success: false,
        error: 'Electron API not available'
      };

    } catch (error) {
      console.error('Failed to download mod:', error);
      return {
        success: false,
        error: error.message || 'Failed to download mod'
      };
    }
  }

  // Extract champion name from mod title/name
  static extractChampionName(title) {
    if (!title) return 'Unknown';
    
    // Common patterns for champion skin titles
    const patterns = [
      /^([A-Za-z']+)\s+[-–—]\s+/, // "Ahri - Skin Name"
      /^([A-Za-z']+)\s+\|/, // "Ahri | Skin Name"
      /^([A-Za-z']+)\s+:/, // "Ahri: Skin Name"
      /^([A-Za-z']+)\s+\(/, // "Ahri (Skin Name)"
      /^([A-Za-z']+)\s+Skin/, // "Ahri Skin"
      /^([A-Za-z']+)\s+[A-Z]/ // "Ahri SkinName"
    ];

    for (const pattern of patterns) {
      const match = title.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    // If no pattern matches, try to get the first word
    const firstWord = title.split(' ')[0];
    if (firstWord && firstWord.length > 2) {
      return firstWord;
    }

    return 'Unknown';
  }

  // Generate appropriate filename for downloaded mod
  static generateFilename(mod) {
    const safeName = mod.name.replace(/[^a-zA-Z0-9\s\-_.]/g, '');
    return `${safeName}.fantome`;
  }
}

export default RuneforgeApiService; 