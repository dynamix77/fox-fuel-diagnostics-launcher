/**
 * Fox Fuel Diagnostics Launcher - Preload Script
 * Secure IPC bridge between renderer and main process
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to renderer process
contextBridge.exposeInMainWorld('foxFuel', {
  // System Status
  getSystemStatus: () => ipcRenderer.invoke('get-system-status'),

  // Fleet Data
  getFleetData: () => ipcRenderer.invoke('get-fleet-data'),
  getRecentScans: () => ipcRenderer.invoke('get-recent-scans'),

  // Scan Operations
  uploadScan: (filePath) => ipcRenderer.invoke('upload-scan', { filePath }),
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),

  // JPRO Integration
  openJpro: () => ipcRenderer.invoke('open-jpro'),

  // Dashboard
  openDashboard: (embedded = false) => ipcRenderer.invoke('open-dashboard', { embedded }),

  // Jobs
  getJobs: () => ipcRenderer.invoke('get-jobs'),
  runJob: (jobName) => ipcRenderer.invoke('run-job', { jobName }),

  // Logs
  getSystemLogs: (filter = 'all', limit = 100) => ipcRenderer.invoke('get-system-logs', { filter, limit }),

  // Navigation
  navigate: (page) => ipcRenderer.invoke('navigate', { page }),

  // Window Controls
  minimizeToTray: () => ipcRenderer.invoke('minimize-to-tray'),

  // Notifications
  showNotification: (title, body, type = 'info') => ipcRenderer.invoke('show-notification', { title, body, type }),

  // Configuration
  getConfig: () => ipcRenderer.invoke('get-config'),

  // Reports
  exportReport: (type, format, options = {}) => ipcRenderer.invoke('export-report', { type, format, options }),

  // Server Management
  restartServers: () => ipcRenderer.invoke('restart-servers'),

  // Event Listeners
  onNavigate: (callback) => {
    ipcRenderer.on('navigate', (event, page) => callback(page));
  },

  onFileDetected: (callback) => {
    ipcRenderer.on('file-detected', (event, data) => callback(data));
  },

  onUploadProgress: (callback) => {
    ipcRenderer.on('upload-progress', (event, data) => callback(data));
  },

  onUploadComplete: (callback) => {
    ipcRenderer.on('upload-complete', (event, data) => callback(data));
  },

  onUploadError: (callback) => {
    ipcRenderer.on('upload-error', (event, data) => callback(data));
  },

  // Remove event listeners
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  }
});

// Log that preload script has loaded
console.log('[Preload] Fox Fuel API bridge initialized');
