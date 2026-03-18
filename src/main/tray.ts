import { app, Tray, Menu, nativeImage, BrowserWindow } from 'electron';
import * as path from 'path';

interface MCPTrayStatus {
  running: boolean;
  configuredPort: number;
  actualPort: number;
  portInUse: boolean;
}

export class TrayManager {
  private tray: Tray | null = null;
  private mainWindow: BrowserWindow | null = null;
  private mcpStatus: MCPTrayStatus = {
    running: false,
    configuredPort: 3000,
    actualPort: 3000,
    portInUse: false,
  };

  constructor(mainWindow: BrowserWindow | null) {
    this.mainWindow = mainWindow;
  }

  setMainWindow(mainWindow: BrowserWindow | null): void {
    this.mainWindow = mainWindow;
  }

  createTray(): void {
    if (this.tray) {
      return;
    }

    const iconPath = path.join(app.getAppPath(), 'assets', 'tray-icon.png');
    const fallbackIconPath = path.join(app.getAppPath(), 'assets', 'app-icon.png');
    const icon = nativeImage.createFromPath(iconPath);
    const fallbackIcon = nativeImage.createFromPath(fallbackIconPath);
    const sourceIcon = icon.isEmpty() ? fallbackIcon : icon;
    const trayIcon = sourceIcon.isEmpty() ? nativeImage.createEmpty() : sourceIcon.resize({ width: 16, height: 16 });

    this.tray = new Tray(trayIcon);
    this.tray.setToolTip(this.getToolTip());
    this.updateContextMenu();

    this.tray.on('click', () => {
      this.showWindow();
    });

    this.tray.on('double-click', () => {
      this.showWindow();
    });
  }

  setMCPStatus(status: MCPTrayStatus): void {
    this.mcpStatus = status;
    if (!this.tray) {
      return;
    }

    this.tray.setToolTip(this.getToolTip());
    this.updateContextMenu();
  }

  updateContextMenu(): void {
    if (!this.tray) return;

    const mcpLabel = this.mcpStatus.running
      ? `MCP: Running on ${this.mcpStatus.actualPort}${this.mcpStatus.portInUse ? ` (configured ${this.mcpStatus.configuredPort})` : ''}`
      : 'MCP: Stopped';

    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open Settings',
        click: () => this.showWindow(),
      },
      {
        label: mcpLabel,
        enabled: false,
      },
      {
        type: 'separator',
      },
      {
        label: 'Quit',
        click: () => {
          app.quit();
        },
      },
    ]);

    this.tray.setContextMenu(contextMenu);
  }

  showWindow(): void {
    if (!this.mainWindow) {
      return;
    }

    if (this.mainWindow.isMinimized()) {
      this.mainWindow.restore();
    }

    this.mainWindow.show();
    this.mainWindow.focus();
  }

  destroy(): void {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }

  private getToolTip(): string {
    if (!this.mcpStatus.running) {
      return 'FasterSearch - MCP stopped';
    }

    return `FasterSearch - MCP ${this.mcpStatus.actualPort}`;
  }
}
