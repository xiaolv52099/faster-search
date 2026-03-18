import { app, BrowserWindow, ipcMain, dialog, Menu } from 'electron';
import * as path from 'path';
import { ConfigManager } from './config-manager';
import { SearchService } from './search-service';
import { AutoLaunchManager } from './auto-launch';
import { TrayManager } from './tray';
import { MCPServer } from '@mcp/server';
import { IPC_CHANNELS } from '@shared/constants';

const isHeadlessMcpMode = process.argv.includes('--mcp-server');

if (isHeadlessMcpMode) {
  app.disableHardwareAcceleration();
  app.commandLine.appendSwitch('disable-gpu');
  app.commandLine.appendSwitch('disable-software-rasterizer');

  const userDataPath = app.getPath('userData');
  app.setPath('sessionData', path.join(userDataPath, 'mcp-session'));
}

// Only the GUI app should use the single-instance lock. The headless MCP
// process must be allowed to run alongside the desktop app.
if (!isHeadlessMcpMode) {
  const gotTheLock = app.requestSingleInstanceLock();

  if (!gotTheLock) {
    app.quit();
  } else {
    app.on('second-instance', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      } else {
        createWindow();
      }
    });
  }
}

let mainWindow: BrowserWindow | null = null;
let configManager: ConfigManager;
let searchService: SearchService;
let autoLaunchManager: AutoLaunchManager;
let trayManager: TrayManager | null = null;
let mcpServer: MCPServer | null = null;
let isQuitting = false;

function getAssetPath(...segments: string[]) {
  return path.join(app.getAppPath(), ...segments);
}

function createWindow() {
  if (mainWindow) {
    return mainWindow;
  }

  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: path.join(__dirname, 'preload.js'),
    },
    title: 'FasterSearch',
    show: false,
    icon: getAssetPath('assets', 'app-icon.png'),
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('minimize', (event: Electron.Event) => {
    const systemConfig = configManager.getSystemConfig();
    if (systemConfig.minimizeToTray && !isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('close', (event: Electron.Event) => {
    const systemConfig = configManager.getSystemConfig();
    if (systemConfig.closeToTray && !isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    trayManager?.setMainWindow(null);
  });

  trayManager?.setMainWindow(mainWindow);

  return mainWindow;
}

function setupIPC() {
  ipcMain.handle(IPC_CHANNELS.GET_CONFIG, () => {
    return configManager.getConfig();
  });

  ipcMain.handle(IPC_CHANNELS.SET_CONFIG, async (_, config) => {
    const oldMcpConfig = configManager.getMCPConfig();
    configManager.setConfig(config);
    searchService.updateConfig();

    if (mcpServer) {
      const mcpConfig = configManager.getMCPConfig();
      mcpServer.updateAllowedWorkspaces(mcpConfig.allowedWorkspaces);

      if (oldMcpConfig.port !== mcpConfig.port && mcpServer.getStatus().running) {
        console.log('Port changed, restarting MCP server...');
        await mcpServer.stop();
        updateTrayMCPStatus(mcpServer.getStatus());
        mcpServer.updatePort(mcpConfig.port);
        await mcpServer.start();

        const status = mcpServer.getStatus();
        configManager.setMCPConfig({ actualPort: status.actualPort });
        updateTrayMCPStatus(status);
      }
    }

    return configManager.getConfig();
  });

  ipcMain.handle(IPC_CHANNELS.RESET_CONFIG, () => {
    configManager.resetConfig();
    searchService.updateConfig();
    return configManager.getConfig();
  });

  ipcMain.handle(IPC_CHANNELS.SEARCH_CONTENT, async (_, options) => {
    return await searchService.searchContent(options);
  });

  ipcMain.handle(IPC_CHANNELS.SEARCH_FILES, async (_, options) => {
    return await searchService.searchFiles(options);
  });

  ipcMain.handle(IPC_CHANNELS.CONCURRENT_SEARCH, async (_, queries) => {
    return await searchService.concurrentSearch(queries);
  });

  ipcMain.handle(IPC_CHANNELS.TOGGLE_AUTO_LAUNCH, async () => {
    const enabled = await autoLaunchManager.toggle();
    configManager.setSystemConfig({ autoLaunch: enabled });
    return enabled;
  });

  ipcMain.handle(IPC_CHANNELS.GET_AUTO_LAUNCH_STATUS, async () => {
    return await autoLaunchManager.isEnabled();
  });

  ipcMain.handle(IPC_CHANNELS.START_MCP_SERVER, async () => {
    const mcpConfig = configManager.getMCPConfig();
    if (!mcpServer) {
      mcpServer = new MCPServer(searchService, mcpConfig.allowedWorkspaces, mcpConfig.port);
    }
    await mcpServer.start();

    const status = mcpServer.getStatus();
    configManager.setMCPConfig({ actualPort: status.actualPort });
    updateTrayMCPStatus(status);

    return status;
  });

  ipcMain.handle(IPC_CHANNELS.STOP_MCP_SERVER, async () => {
    if (mcpServer) {
      await mcpServer.stop();
      updateTrayMCPStatus(mcpServer.getStatus());
    }
    return mcpServer?.getStatus() ?? getConfiguredDefaultMCPStatus();
  });

  ipcMain.handle(IPC_CHANNELS.GET_MCP_STATUS, () => {
    return mcpServer?.getStatus() ?? getConfiguredDefaultMCPStatus();
  });

  ipcMain.handle(IPC_CHANNELS.GET_MCP_INTEGRATION_CONFIG, () => {
    return getMCPIntegrationConfig();
  });

  ipcMain.handle(IPC_CHANNELS.MINIMIZE_TO_TRAY, () => {
    mainWindow?.hide();
  });

  ipcMain.handle(IPC_CHANNELS.SHOW_WINDOW, () => {
    trayManager?.showWindow();
  });

  ipcMain.handle(IPC_CHANNELS.QUIT_APP, () => {
    quitApplication();
  });

  ipcMain.handle(IPC_CHANNELS.SELECT_FOLDER, async () => {
    if (!mainWindow) return { canceled: true, filePaths: [] };

    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: 'Select folder',
    });

    return result;
  });
}

function initializeServices() {
  configManager = new ConfigManager();
  searchService = new SearchService(configManager);
  autoLaunchManager = new AutoLaunchManager(app.getPath('exe'));
}

async function startConfiguredMCPServer() {
  const mcpConfig = configManager.getMCPConfig();
  if (!mcpConfig.enabled) {
    updateTrayMCPStatus(getDefaultMCPStatus(mcpConfig.port));
    return;
  }

  if (!mcpServer) {
    mcpServer = new MCPServer(searchService, mcpConfig.allowedWorkspaces, mcpConfig.port);
  }

  await mcpServer.start();
  const status = mcpServer.getStatus();
  configManager.setMCPConfig({ actualPort: status.actualPort });
  updateTrayMCPStatus(status);
}

function updateTrayMCPStatus(status: { running: boolean; configuredPort: number; actualPort: number; portInUse: boolean }) {
  trayManager?.setMCPStatus(status);
}

function getDefaultMCPStatus(configuredPort: number = 3000) {
  return {
    running: false,
    configuredPort,
    actualPort: configuredPort,
    portInUse: false,
  };
}

function getConfiguredDefaultMCPStatus() {
  return getDefaultMCPStatus(configManager.getMCPConfig().port);
}

function getMCPIntegrationConfig() {
  if (app.isPackaged) {
    const installDir = path.dirname(process.execPath);
    return {
      command: 'node',
      args: [path.join(installDir, 'cli.mjs')],
      cwd: installDir,
    };
  }

  return {
    command: 'node',
    args: [path.join(app.getAppPath(), 'dist', 'mcp', 'cli.mjs')],
    cwd: app.getAppPath(),
  };
}

function quitApplication() {
  isQuitting = true;
  trayManager?.destroy();
  app.quit();
}

async function startGuiApp() {
  await app.whenReady();
  Menu.setApplicationMenu(null);
  initializeServices();
  setupIPC();

  trayManager = new TrayManager(null);
  trayManager.createTray();
  updateTrayMCPStatus(getDefaultMCPStatus(configManager.getMCPConfig().port));

  createWindow();
  await startConfiguredMCPServer().catch(console.error);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
    trayManager?.showWindow();
  });
}

async function startHeadlessMCPServer() {
  await app.whenReady();
  initializeServices();

  const mcpConfig = configManager.getMCPConfig();
  mcpServer = new MCPServer(searchService, mcpConfig.allowedWorkspaces, mcpConfig.port);
  await mcpServer.start();

  const status = mcpServer.getStatus();
  configManager.setMCPConfig({ actualPort: status.actualPort });
}

app.on('window-all-closed', () => {
  if (!isHeadlessMcpMode && process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  if (mcpServer) {
    mcpServer.stop().catch(console.error);
  }
});

if (isHeadlessMcpMode) {
  startHeadlessMCPServer().catch((error) => {
    console.error(error);
    app.exit(1);
  });
} else {
  startGuiApp().catch((error) => {
    console.error(error);
    app.exit(1);
  });
}
