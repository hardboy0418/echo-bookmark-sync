const path = require('path');
const fs = require('fs-extra');

const DEFAULT_CONFIG = {
  chromePath: '',
  atlasPath: '',
  syncDirection: 'bidirectional'
};

const VALID_DIRECTIONS = new Set([
  'bidirectional',
  'chrome-to-atlas',
  'atlas-to-chrome'
]);

class ConfigStore {
  constructor(userDataPath) {
    this.configPath = path.join(userDataPath, 'config.json');
  }

  async load() {
    try {
      const config = await fs.readJson(this.configPath);
      return this.normalize(config);
    } catch (error) {
      return { ...DEFAULT_CONFIG };
    }
  }

  async save(config) {
    const normalizedConfig = this.normalize(config);
    await fs.ensureDir(path.dirname(this.configPath));
    await fs.writeJson(this.configPath, normalizedConfig, { spaces: 2 });
    return normalizedConfig;
  }

  normalize(config = {}) {
    const syncDirection = VALID_DIRECTIONS.has(config.syncDirection)
      ? config.syncDirection
      : DEFAULT_CONFIG.syncDirection;

    return {
      chromePath: typeof config.chromePath === 'string' ? config.chromePath : '',
      atlasPath: typeof config.atlasPath === 'string' ? config.atlasPath : '',
      syncDirection
    };
  }
}

module.exports = ConfigStore;
