/**
 * Fox Fuel Diagnostics Launcher - Main Process
 * Electron entry point for the desktop application
 */

const { app, BrowserWindow, ipcMain, shell, dialog, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Handle Squirrel events for Windows installer
try {
  if (require('electron-squirrel-startup')) {
    app.quit();
  }
} catch (e) {
  // electron-squirrel-startup not available, continue
}

// Global references
let mainWindow = null;
let processManager = null;
let fileWatcher = null;
let systemTray = null;
let notifications = null;
let apiClient = null;

// Configuration
const config = {
  backendUrl: process.env.BACKEND_URL || 'http://localhost:3000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5174',
  fleetSystemPath: process.env.FLEET_SYSTEM_PATH || 'C:\\FoxFuel\\fleet-operations-system_ai',
  scansFolder: process.env.SCANS_FOLDER || 'C:\\FoxFuel\\scans',
  backupsFolder: process.env.BACKUPS_FOLDER || 'C:\\FoxFuel\\backups',
  jproPath: process.env.JPRO_PATH || 'C:\\Program Files\\JPRO\\JPRO.exe',
  autoIngestEnabled: process.env.AUTO_INGEST_ENABLED !== 'false',
  startMinimized: process.env.START_MINIMIZED === 'true',
  minimizeToTray: process.env.MINIMIZE_TO_TRAY !== 'false'
};

function createWindow() {
  nativeTheme.themeSource = 'dark';

  let iconPath = path.join(__dirname, '..', 'public', 'icon.ico');
  if (!fs.existsSync(iconPath)) {
    iconPath = path.join(__dirname, '..', 'public', 'icon.png');
    if (!fs.existsSync(iconPath)) {
      iconPath = undefined;
    }
  }

  const windowOptions = {
    width: 1200,
    height: 900,
    minWidth: 900,
    minHeight: 700,
    title: 'Fox Fuel Diagnostics',
    backgroundColor: '#1a1a1a',
    autoHideMenuBar: true,
    show: !config.startMinimized,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webviewTag: true
    }
  };

  if (iconPath) {
    windowOptions.icon = iconPath;
  }

  mainWindow = new BrowserWindow(windowOptions);
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'pages', 'home.html'));

  mainWindow.on('close', (event) => {
    if (config.minimizeToTray && !app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('minimize', () => {
    if (config.minimizeToTray) {
      mainWindow.hide();
    }
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  return mainWindow;
}

async function initializeServices() {
  console.log('[Main] Initializing services...');

  const ProcessManager = require('./utils/process-manager');
  const FileWatcher = require('./utils/file-watcher');
  const SystemTray = require('./utils/system-tray');
  const Notifications = require('./utils/notifications');
  const ApiClient = require('./utils/api-client');

  ensureFoldersExist();

  apiClient = new ApiClient(config.backendUrl);
  notifications = new Notifications();
  processManager = new ProcessManager(config.fleetSystemPath);

  systemTray = new SystemTray(mainWindow, {
    onShowWindow: () => { mainWindow.show(); mainWindow.focus(); },
    onOpenDashboard: () => { shell.openExternal(config.frontendUrl + '/owner'); },
    onScanVehicle: () => { mainWindow.show(); mainWindow.webContents.send('navigate', 'scan-workflow'); },
    onExit: () => { app.isQuitting = true; gracefulShutdown(); }
  });

  fileWatcher = new FileWatcher(config.scansFolder, config.backupsFolder, {
    onFileDetected: (filePath, fileName) => {
      console.log('[FileWatcher] New file detected:', fileName);
      mainWindow.webContents.send('file-detected', { filePath, fileName });
    },
    onUploadProgress: (fileName, progress) => {
      mainWindow.webContents.send('upload-progress', { fileName, progress });
    },
    onUploadComplete: async (fileName, result) => {
      console.log('[FileWatcher] Upload complete:', fileName);
      mainWindow.webContents.send('upload-complete', { fileName, result });
      if (notifications) notifications.show('Scan Uploaded', fileName + ' uploaded successfully');
    },
    onUploadError: (fileName, error) => {
      console.error('[FileWatcher] Upload error:', fileName, error);
      mainWindow.webContents.send('upload-error', { fileName, error: error.message });
      if (notifications) notifications.show('Upload Failed', 'Failed to upload ' + fileName, 'error');
    },
    apiClient
  });

  await startServers();

  if (config.autoIngestEnabled) {
    fileWatcher.start();
  }

  console.log('[Main] All services initialized');
}

function ensureFoldersExist() {
  [config.scansFolder, config.backupsFolder].forEach(folder => {
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
      console.log('[Main] Created folder:', folder);
    }
  });
}

async function startServers() {
  console.log('[Main] Starting servers...');
  try {
    const backendRunning = await processManager.isPortInUse(3000);
    if (!backendRunning) {
      await processManager.startBackend();
      console.log('[Main] Backend server started');
    } else {
      console.log('[Main] Backend server already running');
    }

    const frontendRunning = await processManager.isPortInUse(5174);
    if (!frontendRunning) {
      await processManager.startFrontend();
      console.log('[Main] Frontend server started');
    } else {
      console.log('[Main] Frontend server already running');
    }
  } catch (error) {
    console.error('[Main] Error starting servers:', error);
  }
}

async function gracefulShutdown() {
  console.log('[Main] Graceful shutdown initiated...');
  if (fileWatcher) fileWatcher.stop();

  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    buttons: ['Yes', 'No'],
    defaultId: 0,
    title: 'Close Fox Fuel Diagnostics',
    message: 'Close backend services?',
    detail: 'This will stop the backend and frontend servers.'
  });

  if (result.response === 0 && processManager) {
    await processManager.stopAll();
  }
  if (systemTray) systemTray.destroy();
  app.quit();
}

async function getRecentScans() {
  try {
    const files = fs.readdirSync(config.scansFolder)
      .filter(f => f.toLowerCase().endsWith('.pdf'))
      .map(f => {
        const stats = fs.statSync(path.join(config.scansFolder, f));
        const vehicleMatch = f.match(/(?:vehicle[_-]?)?(\d+)/i);
        return { fileName: f, vehicle: vehicleMatch ? vehicleMatch[1] : 'Unknown', date: stats.mtime, size: stats.size, status: 'pending' };
      })
      .sort((a, b) => b.date - a.date);
    return files;
  } catch (error) {
    return [];
  }
}

function setupIpcHandlers() {
  ipcMain.handle('get-system-status', async () => {
    const status = { backend: false, frontend: false, database: false, scheduler: false, claudeApi: false };
    try {
      if (processManager) {
        status.backend = await processManager.isPortInUse(3000);
        status.frontend = await processManager.isPortInUse(5174);
        if (status.backend && apiClient) {
          try {
            const health = await apiClient.get('/api/v1/health');
            status.database = health && health.database && health.database.connected;
            status.scheduler = true;
            status.claudeApi = true;
          } catch (e) { status.database = false; }
        }
      }
    } catch (error) { console.error('[IPC] Error:', error); }
    return status;
  });

  ipcMain.handle('get-fleet-data', async () => {
    const emptyData = { fleetHealthScore: 0, criticalIssues: 0, vehiclesAtRisk: 0, maintenanceDue: 0, activePredictions: 0, lastScanCompleted: null, vehicles: [], alerts: [], recentScans: [] };
    try {
      if (!apiClient) return emptyData;
      const [vehicles, alerts, predictions, healthScores] = await Promise.all([
        apiClient.get('/api/v1/vehicles').catch(() => []),
        apiClient.get('/api/v1/alerts').catch(() => []),
        apiClient.get('/api/v1/predictions').catch(() => []),
        apiClient.get('/api/v1/health-scores').catch(() => [])
      ]);
      const avgHealth = healthScores.length > 0 ? Math.round(healthScores.reduce((sum, h) => sum + (h.overall_score || 0), 0) / healthScores.length) : 0;
      const recentScans = await getRecentScans();
      return {
        fleetHealthScore: avgHealth,
        criticalIssues: alerts.filter(a => a.severity === 'CRITICAL').length,
        vehiclesAtRisk: alerts.filter(a => a.severity === 'WARNING').length,
        maintenanceDue: predictions.filter(p => p.days_until_failure <= 30).length,
        activePredictions: predictions.length,
        lastScanCompleted: recentScans[0] ? recentScans[0].date : null,
        vehicles: vehicles || [],
        alerts: (alerts || []).slice(0, 5),
        recentScans: recentScans.slice(0, 5)
      };
    } catch (error) {
      return emptyData;
    }
  });

  ipcMain.handle('get-recent-scans', async () => await getRecentScans());

  ipcMain.handle('upload-scan', async (event, data) => {
    try {
      if (!fileWatcher) return { success: false, error: 'Not ready' };
      const result = await fileWatcher.uploadFile(data.filePath);
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('open-jpro', async () => {
    const paths = [config.jproPath, 'C:\\Program Files\\JPRO\\JPRO.exe', 'C:\\Program Files (x86)\\JPRO\\JPRO.exe'];
    for (const p of paths) {
      if (fs.existsSync(p)) {
        require('child_process').exec('"' + p + '"');
        return { success: true };
      }
    }
    return { success: false, error: 'JPRO not found' };
  });

  ipcMain.handle('open-dashboard', async (event, data) => {
    if (data && data.embedded) mainWindow.webContents.send('navigate', 'dashboard');
    else shell.openExternal(config.frontendUrl + '/owner');
    return { success: true };
  });

  ipcMain.handle('run-job', async (event, data) => {
    try {
      if (!apiClient) return { success: false, error: 'Not ready' };
      const result = await apiClient.post('/api/v1/jobs/' + data.jobName + '/run');
      return { success: true, result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('get-jobs', async () => {
    try {
      if (apiClient) {
        const jobs = await apiClient.get('/api/v1/jobs');
        if (jobs) return jobs;
      }
    } catch (e) {}
    return [
      { name: 'health-scores', displayName: 'Calculate Health Scores', schedule: '6:00 AM', enabled: true },
      { name: 'predictions', displayName: 'Generate Predictions', schedule: '6:30 AM', enabled: true },
      { name: 'maintenance-scheduler', displayName: 'Schedule Maintenance', schedule: '7:00 AM', enabled: true },
      { name: 'replacement-analysis', displayName: 'Replacement Analysis', schedule: '7:30 AM', enabled: true },
      { name: 'alerts-generator', displayName: 'Generate Alerts', schedule: '8:00 AM', enabled: true },
      { name: 'daily-report', displayName: 'Daily Report', schedule: '8:30 AM', enabled: true }
    ];
  });

  ipcMain.handle('get-system-logs', async (event, data) => {
    try {
      if (apiClient) {
        const filter = data && data.filter ? data.filter : 'all';
        const limit = data && data.limit ? data.limit : 100;
        const logs = await apiClient.get('/api/v1/logs?filter=' + filter + '&limit=' + limit);
        return logs || [];
      }
    } catch (e) {}
    return [];
  });

  ipcMain.handle('minimize-to-tray', async () => { mainWindow.hide(); return { success: true }; });

  ipcMain.handle('show-notification', async (event, data) => {
    if (notifications) notifications.show(data.title, data.body, data.type || 'info');
    return { success: true };
  });

  ipcMain.handle('open-file-dialog', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
      defaultPath: config.scansFolder
    });
    return result.canceled ? null : result.filePaths[0];
  });

  ipcMain.handle('get-config', async () => ({
    scansFolder: config.scansFolder,
    backupsFolder: config.backupsFolder,
    frontendUrl: config.frontendUrl,
    backendUrl: config.backendUrl,
    autoIngestEnabled: config.autoIngestEnabled
  }));

  ipcMain.handle('export-report', async (event, data) => {
    try {
      if (!apiClient) return { success: false, error: 'Not ready' };
      const reportData = await apiClient.get('/api/v1/reports/' + data.type + '/export?format=' + data.format);
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Export ' + data.type + ' Report',
        defaultPath: path.join(config.backupsFolder, data.type + '-report-' + Date.now() + '.' + data.format),
        filters: [{ name: data.format.toUpperCase(), extensions: [data.format] }]
      });
      if (!result.canceled && result.filePath) {
        fs.writeFileSync(result.filePath, typeof reportData === 'string' ? reportData : JSON.stringify(reportData, null, 2));
        return { success: true, filePath: result.filePath };
      }
      return { success: false, error: 'Cancelled' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('navigate', async (event, data) => {
    mainWindow.webContents.send('navigate', data.page);
    return { success: true };
  });

  ipcMain.handle('restart-servers', async () => {
    try {
      if (!processManager) return { success: false, error: 'Not ready' };
      await processManager.stopAll();
      await new Promise(r => setTimeout(r, 2000));
      await startServers();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

// App lifecycle
app.whenReady().then(async () => {
  setupIpcHandlers();
  createWindow();
  await initializeServices();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !app.isQuitting) gracefulShutdown();
});

app.on('before-quit', () => { app.isQuitting = true; });
process.on('uncaughtException', (error) => { console.error('[Main] Uncaught exception:', error); });
process.on('unhandledRejection', (reason) => { console.error('[Main] Unhandled rejection:', reason); });
