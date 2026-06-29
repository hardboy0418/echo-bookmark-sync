const { app, BrowserWindow, ipcMain, dialog, Menu, Tray, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs-extra');
const chokidar = require('chokidar');
const BookmarkManager = require('./bookmark-manager');
const ConfigStore = require('./config-store');


class BookmarkSyncApp {
  constructor() {
    this.mainWindow = null;
    this.tray = null;
    this.isQuitting = false;
    this.syncStatus = 'stopped';
    this.lastConfig = null;
    this.configStore = null;
    this.bookmarkManager = new BookmarkManager();
    this.watchers = [];
  }

  createWindow() {
    if (this.mainWindow) {
      return this.mainWindow;
    }

    this.mainWindow = new BrowserWindow({
      width: 800,
      height: 600,
      show: process.argv.includes('--dev'),
      skipTaskbar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      },
      icon: path.join(__dirname, '../assets/icon.png'),
      titleBarStyle: 'default'
    });

    this.mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

    this.mainWindow.on('close', (event) => {
      if (!this.isQuitting) {
        event.preventDefault();
        this.mainWindow.hide();
      }
    });

    if (process.argv.includes('--dev')) {
      this.mainWindow.webContents.openDevTools();
    }

    return this.mainWindow;
  }

  createTray() {
    if (this.tray) {
      return;
    }

    const iconPath = path.join(__dirname, '../assets/tray-iconTemplate.png');
    const image = nativeImage.createFromPath(iconPath).resize({ width: 22, height: 22 });
    if (process.platform === 'darwin') {
      image.setTemplateImage(true);
    }

    this.tray = new Tray(image);
    this.tray.setToolTip('Echo 书签同步');
    this.tray.on('click', () => {
      this.showSettingsWindow();
    });
    this.updateTrayMenu();
  }

  updateTrayMenu() {
    if (!this.tray) {
      return;
    }

    const statusLabels = {
      running: '状态：同步运行中',
      stopped: '状态：已停止',
      setup: '状态：需要配置',
      error: '状态：同步出错'
    };

    const menu = Menu.buildFromTemplate([
      { label: statusLabels[this.syncStatus] || statusLabels.stopped, enabled: false },
      { type: 'separator' },
      { label: '打开设置', click: () => this.showSettingsWindow() },
      {
        label: '启动同步',
        enabled: this.syncStatus !== 'running',
        click: () => this.startBackgroundSync({ openSettingsOnSetup: true })
      },
      { label: '停止同步', enabled: this.syncStatus === 'running', click: () => this.stopSyncFromMenu() },
      { label: '手动同步一次', click: () => this.runManualSyncFromMenu() },
      { type: 'separator' },
      { label: '退出', click: () => this.quit() }
    ]);

    this.tray.setContextMenu(menu);
  }

  setupApplicationMenu() {
    const menu = Menu.buildFromTemplate([
      {
        label: 'Echo 书签同步',
        submenu: [
          { label: '关于 Echo 书签同步', role: 'about' },
          { type: 'separator' },
          { label: '打开设置', click: () => this.showSettingsWindow() },
          { type: 'separator' },
          { label: '隐藏 Echo 书签同步', role: 'hide' },
          { label: '隐藏其他应用', role: 'hideOthers' },
          { label: '显示全部', role: 'unhide' },
          { type: 'separator' },
          { label: '退出 Echo 书签同步', click: () => this.quit() }
        ]
      },
      {
        label: '编辑',
        submenu: [
          { label: '撤销', role: 'undo' },
          { label: '重做', role: 'redo' },
          { type: 'separator' },
          { label: '剪切', role: 'cut' },
          { label: '复制', role: 'copy' },
          { label: '粘贴', role: 'paste' },
          { label: '全选', role: 'selectAll' }
        ]
      },
      {
        label: '窗口',
        submenu: [
          { label: '最小化', role: 'minimize' },
          { label: '关闭窗口', click: () => this.mainWindow?.hide() }
        ]
      }
    ]);

    Menu.setApplicationMenu(menu);
  }

  showSettingsWindow() {
    const window = this.createWindow();
    if (window.isMinimized()) {
      window.restore();
    }
    window.show();
    window.focus();
  }

  setSyncStatus(status) {
    this.syncStatus = status;
    this.updateTrayMenu();
  }

  sendSyncUpdate(data) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('sync-update', data);
    }
  }

  hasCompleteConfig(config) {
    return Boolean(config && config.chromePath && config.atlasPath);
  }

  async getStartupConfig() {
    let config = await this.configStore.load();

    if (!this.hasCompleteConfig(config)) {
      const detectedPaths = await this.bookmarkManager.detectBrowserPaths();
      config = {
        ...config,
        chromePath: config.chromePath || detectedPaths.chrome || '',
        atlasPath: config.atlasPath || detectedPaths.atlas || ''
      };
    }

    if (this.hasCompleteConfig(config)) {
      config = await this.configStore.save(config);
    }

    this.lastConfig = config;
    return config;
  }

  setupIPC() {
    ipcMain.handle('get-config', async () => {
      return await this.configStore.load();
    });

    ipcMain.handle('save-config', async (event, config) => {
      this.lastConfig = await this.configStore.save(config);
      return this.lastConfig;
    });

    // 获取浏览器路径
    ipcMain.handle('get-browser-paths', async () => {
      return await this.bookmarkManager.detectBrowserPaths();
    });

    // 开始同步
    ipcMain.handle('start-sync', async (event, config) => {
      try {
        this.lastConfig = await this.configStore.save(config);
        await this.startWatching(config);
        this.setSyncStatus('running');
        return { success: true, message: '同步已启动' };
      } catch (error) {
        this.setSyncStatus('error');
        return { success: false, message: error.message };
      }
    });

    // 停止同步
    ipcMain.handle('stop-sync', async () => {
      this.stopWatching();
      this.setSyncStatus('stopped');
      return { success: true, message: '同步已停止' };
    });

    // 手动同步
    ipcMain.handle('manual-sync', async (event, config) => {
      try {
        const result = await this.bookmarkManager.syncBookmarks(config);
        return { success: true, result };
      } catch (error) {
        return { success: false, message: error.message };
      }
    });

    // 选择自定义路径
    ipcMain.handle('select-path', async () => {
      const result = await dialog.showOpenDialog(this.mainWindow, {
        properties: ['openFile'],
        filters: [
          { name: '书签文件', extensions: ['json'] },
          { name: '所有文件', extensions: ['*'] }
        ]
      });
      return result.filePaths[0] || null;
    });

    // 获取 Atlas 路径建议
    ipcMain.handle('get-atlas-suggestions', async () => {
      return this.bookmarkManager.getAtlasPathSuggestions();
    });

    // 分析书签状态
    ipcMain.handle('analyze-bookmarks', async (event, config) => {
      try {
        const chromeBookmarks = await this.bookmarkManager.readBookmarks(config.chromePath);
        const atlasBookmarks = await this.bookmarkManager.readBookmarks(config.atlasPath);
        const comparison = this.bookmarkManager.compareBookmarks(chromeBookmarks, atlasBookmarks);
        
        return { success: true, data: comparison };
      } catch (error) {
        return { success: false, message: error.message };
      }
    });


  }

  async startWatching(config) {
    this.stopWatching();
    this.lastConfig = this.configStore.normalize(config);

    const pathsToWatch = [
      { path: config.chromePath, browser: 'Chrome' },
      { path: config.atlasPath, browser: 'Atlas' }
    ].filter(item => item.path);

    if (pathsToWatch.length < 2) {
      this.setSyncStatus('setup');
      throw new Error('请先配置 Chrome 和 ChatGPT Atlas 书签路径');
    }
    
    for (const { path: filePath, browser } of pathsToWatch) {
      if (await fs.pathExists(filePath)) {
        const watcher = chokidar.watch(filePath, {
          persistent: true,
          ignoreInitial: true,
          usePolling: true,  // 使用轮询模式，更可靠
          interval: 2000,    // 每2秒检查一次
          binaryInterval: 2000
        });

        watcher.on('change', async () => {
          console.log(`📁 检测到 ${browser} 文件变化: ${filePath}`);
          
          try {
            // 等待一下确保文件写入完成
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 读取变更后的书签以获取最新内容
            const updatedBookmarks = await this.bookmarkManager.readBookmarks(filePath);
            console.log(`📊 ${browser} 书签数量: ${this.bookmarkManager.analyzeBookmarks(updatedBookmarks).totalBookmarks}`);
            
            const result = await this.bookmarkManager.syncBookmarks({
              ...config,
              triggerBrowser: browser
            });
            console.log(`🔄 同步结果: Chrome更新=${result.chromeUpdated}, Atlas更新=${result.atlasUpdated}, 总数=${result.syncedItems.totalSynced}`);
            
            this.sendSyncUpdate({
              type: 'success',
              message: '书签已同步',
              timestamp: new Date().toISOString(),
              result,
              triggerBrowser: browser,
              triggerPath: filePath
            });
          } catch (error) {
            console.error(`❌ ${browser} 同步失败:`, error.message);
            this.setSyncStatus('error');
            this.sendSyncUpdate({
              type: 'error',
              message: error.message,
              timestamp: new Date().toISOString(),
              triggerBrowser: browser
            });
          }
        });

        watcher.on('error', (error) => {
          console.error(`❌ ${browser} 文件监控错误:`, error.message);
        });

        watcher.on('ready', () => {
          console.log(`✅ ${browser} 文件监控已启动: ${filePath}`);
        });

        this.watchers.push(watcher);
      }
    }

    if (this.watchers.length === 0) {
      this.setSyncStatus('setup');
      throw new Error('未找到可监控的书签文件，请检查路径');
    }

    this.setSyncStatus('running');
  }

  stopWatching() {
    this.watchers.forEach(watcher => watcher.close());
    this.watchers = [];
  }

  async startBackgroundSync(options = {}) {
    try {
      const config = await this.getStartupConfig();
      if (!this.hasCompleteConfig(config)) {
        this.setSyncStatus('setup');
        if (options.openSettingsOnSetup) {
          this.showSettingsWindow();
        }
        return;
      }

      await this.startWatching(config);
      this.sendSyncUpdate({
        type: 'success',
        message: '同步已启动',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('启动后台同步失败:', error.message);
      this.setSyncStatus('error');
      this.sendSyncUpdate({
        type: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
        triggerBrowser: 'Echo 书签同步'
      });
    }
  }

  stopSyncFromMenu() {
    this.stopWatching();
    this.setSyncStatus('stopped');
    this.sendSyncUpdate({
      type: 'success',
      message: '同步已停止',
      timestamp: new Date().toISOString()
    });
  }

  async runManualSyncFromMenu() {
    try {
      const config = await this.getStartupConfig();
      if (!this.hasCompleteConfig(config)) {
        this.setSyncStatus('setup');
        this.showSettingsWindow();
        return;
      }

      const result = await this.bookmarkManager.syncBookmarks(config);
      this.sendSyncUpdate({
        type: 'manual-success',
        message: '手动同步完成',
        timestamp: new Date().toISOString(),
        result
      });
    } catch (error) {
      console.error('手动同步失败:', error.message);
      this.setSyncStatus('error');
      this.sendSyncUpdate({
        type: 'error',
        message: error.message,
        timestamp: new Date().toISOString(),
        triggerBrowser: 'Echo 书签同步'
      });
    }
  }

  quit() {
    this.isQuitting = true;
    this.stopWatching();
    app.quit();
  }

  init() {
    app.whenReady().then(() => {
      if (process.platform === 'darwin' && !process.argv.includes('--dev') && app.dock) {
        app.dock.hide();
      }

      this.configStore = new ConfigStore(app.getPath('userData'));
      this.setupIPC();
      this.createWindow();
      this.setupApplicationMenu();
      this.createTray();
      this.startBackgroundSync();

      app.on('activate', () => {
        this.showSettingsWindow();
      });
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    app.on('before-quit', () => {
      this.isQuitting = true;
      this.stopWatching();
    });
  }
}

const bookmarkApp = new BookmarkSyncApp();
bookmarkApp.init();
