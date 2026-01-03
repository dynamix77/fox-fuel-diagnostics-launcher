/**
 * Fox Fuel Diagnostics - System Tray
 * Windows system tray integration
 */

const { Tray, Menu, nativeImage, app } = require('electron');
const path = require('path');

class SystemTray {
  constructor(mainWindow, options = {}) {
    this.mainWindow = mainWindow;
    this.tray = null;

    // Callbacks
    this.onShowWindow = options.onShowWindow || (() => {});
    this.onOpenDashboard = options.onOpenDashboard || (() => {});
    this.onScanVehicle = options.onScanVehicle || (() => {});
    this.onExit = options.onExit || (() => {});

    // Fleet status for tooltip
    this.fleetHealth = 0;
    this.criticalCount = 0;

    // Initialize tray
    this.initialize();
  }

  /**
   * Initialize the system tray
   */
  initialize() {
    try {
      // Get icon path
      const iconPath = path.join(__dirname, '..', '..', 'public', 'icon.ico');

      // Create tray icon (use default if icon not found)
      let icon;
      try {
        icon = nativeImage.createFromPath(iconPath);
        if (icon.isEmpty()) {
          // Create a simple yellow square as fallback
          icon = this.createFallbackIcon();
        }
      } catch (e) {
        icon = this.createFallbackIcon();
      }

      this.tray = new Tray(icon);

      // Set tooltip
      this.updateTooltip('Fox Fuel Diagnostics - Initializing...');

      // Create context menu
      this.updateContextMenu();

      // Handle click events
      this.tray.on('click', () => {
        this.toggleWindow();
      });

      this.tray.on('double-click', () => {
        this.showWindow();
      });

      console.log('[SystemTray] Initialized');
    } catch (error) {
      console.error('[SystemTray] Failed to initialize:', error);
    }
  }

  /**
   * Create fallback icon
   */
  createFallbackIcon() {
    // Create a simple 16x16 yellow icon
    const size = 16;
    const canvas = nativeImage.createEmpty();

    // Return empty image - Electron will use default
    return canvas;
  }

  /**
   * Update the context menu
   */
  updateContextMenu() {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open Dashboard',
        click: () => this.onOpenDashboard()
      },
      {
        label: 'Scan Vehicle',
        click: () => this.onScanVehicle()
      },
      {
        label: `View Alerts${this.criticalCount > 0 ? ` (${this.criticalCount} CRITICAL)` : ''}`,
        click: () => {
          this.showWindow();
          this.mainWindow.webContents.send('navigate', 'home');
        }
      },
      {
        label: 'System Status',
        click: () => {
          this.showWindow();
          this.mainWindow.webContents.send('navigate', 'home');
        }
      },
      { type: 'separator' },
      {
        label: 'Show Window',
        click: () => this.showWindow()
      },
      {
        label: 'Exit',
        click: () => this.onExit()
      }
    ]);

    if (this.tray) {
      this.tray.setContextMenu(contextMenu);
    }
  }

  /**
   * Update tooltip
   */
  updateTooltip(text) {
    if (this.tray) {
      this.tray.setToolTip(text);
    }
  }

  /**
   * Update fleet status
   */
  updateFleetStatus(health, criticalCount) {
    this.fleetHealth = health;
    this.criticalCount = criticalCount;

    // Update tooltip
    let tooltip = `Fox Fuel | Health ${health}/100`;
    if (criticalCount > 0) {
      tooltip += ` | ${criticalCount} Critical Issue${criticalCount > 1 ? 's' : ''}`;
    }
    this.updateTooltip(tooltip);

    // Update context menu to show critical count
    this.updateContextMenu();
  }

  /**
   * Show the main window
   */
  showWindow() {
    if (this.mainWindow) {
      if (this.mainWindow.isMinimized()) {
        this.mainWindow.restore();
      }
      this.mainWindow.show();
      this.mainWindow.focus();
    }
    this.onShowWindow();
  }

  /**
   * Hide the main window
   */
  hideWindow() {
    if (this.mainWindow) {
      this.mainWindow.hide();
    }
  }

  /**
   * Toggle window visibility
   */
  toggleWindow() {
    if (this.mainWindow) {
      if (this.mainWindow.isVisible()) {
        this.hideWindow();
      } else {
        this.showWindow();
      }
    }
  }

  /**
   * Show balloon notification (Windows only)
   */
  showBalloon(title, content) {
    if (this.tray && process.platform === 'win32') {
      this.tray.displayBalloon({
        title: title,
        content: content,
        iconType: 'info'
      });
    }
  }

  /**
   * Destroy the tray
   */
  destroy() {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
      console.log('[SystemTray] Destroyed');
    }
  }
}

module.exports = SystemTray;
