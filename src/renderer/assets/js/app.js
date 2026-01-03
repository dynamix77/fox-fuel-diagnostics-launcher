/**
 * Fox Fuel Diagnostics - Main App JavaScript
 * Handles the home page functionality and navigation
 */

// ============================================================================
// App State
// ============================================================================

const AppState = {
  systemStatus: {
    backend: false,
    frontend: false,
    database: false,
    scheduler: false,
    claudeApi: false
  },
  fleetData: {
    fleetHealthScore: 0,
    criticalIssues: 0,
    vehiclesAtRisk: 0,
    maintenanceDue: 0,
    activePredictions: 0,
    lastScanCompleted: null,
    vehicles: [],
    alerts: [],
    recentScans: []
  },
  pendingFiles: [],
  config: null,
  intervals: {},
  currentPage: 'home'
};

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
  console.log('[App] Initializing...');

  // Get config
  try {
    AppState.config = await window.foxFuel.getConfig();
    document.getElementById('ingest-folder').textContent = AppState.config.scansFolder;
  } catch (error) {
    console.error('[App] Failed to get config:', error);
  }

  // Set up event listeners
  setupEventListeners();

  // Set up IPC listeners
  setupIPCListeners();

  // Start data updates
  startDataUpdates();

  // Update time display
  updateTime();
  setInterval(updateTime, 1000);

  console.log('[App] Initialized');
});

// ============================================================================
// Event Listeners
// ============================================================================

function setupEventListeners() {
  // Header buttons
  document.getElementById('btn-minimize').addEventListener('click', () => {
    window.foxFuel.minimizeToTray();
  });

  document.getElementById('btn-restart').addEventListener('click', async () => {
    if (confirm('Restart backend and frontend servers?')) {
      updateFooterStatus('Restarting servers...');
      await window.foxFuel.restartServers();
      updateFooterStatus('Servers restarted');
    }
  });

  // Quick action buttons
  document.getElementById('btn-scan-vehicle').addEventListener('click', () => {
    navigateTo('scan-workflow');
  });

  document.getElementById('btn-view-dashboard').addEventListener('click', () => {
    window.foxFuel.openDashboard(false); // Open in external browser
  });

  document.getElementById('btn-upload-scan').addEventListener('click', async () => {
    const filePath = await window.foxFuel.openFileDialog();
    if (filePath) {
      const result = await window.foxFuel.uploadScan(filePath);
      if (result.success) {
        window.foxFuel.showNotification('Upload Started', `Uploading ${filePath.split('\\').pop()}`);
      } else {
        window.foxFuel.showNotification('Upload Failed', result.error, 'error');
      }
    }
  });

  document.getElementById('btn-view-reports').addEventListener('click', () => {
    navigateTo('reports');
  });

  document.getElementById('btn-manage-jobs').addEventListener('click', () => {
    navigateTo('jobs');
  });

  document.getElementById('btn-system-logs').addEventListener('click', () => {
    navigateTo('logs');
  });

  // Alert buttons
  document.getElementById('btn-clear-alerts').addEventListener('click', () => {
    // TODO: Implement clear alerts
    console.log('[App] Clear alerts clicked');
  });

  document.getElementById('btn-export-alerts').addEventListener('click', async () => {
    await window.foxFuel.exportReport('alerts', 'csv');
  });
}

// ============================================================================
// IPC Listeners
// ============================================================================

function setupIPCListeners() {
  // Navigation from main process
  window.foxFuel.onNavigate((page) => {
    navigateTo(page);
  });

  // File detected
  window.foxFuel.onFileDetected((data) => {
    console.log('[App] File detected:', data);
    addPendingFile(data.fileName, 'pending');
  });

  // Upload progress
  window.foxFuel.onUploadProgress((data) => {
    console.log('[App] Upload progress:', data);
    updatePendingFile(data.fileName, 'processing', data.progress);
  });

  // Upload complete
  window.foxFuel.onUploadComplete((data) => {
    console.log('[App] Upload complete:', data);
    updatePendingFile(data.fileName, 'complete', 100);

    // Refresh data
    setTimeout(() => {
      refreshFleetData();
      removePendingFile(data.fileName);
    }, 2000);
  });

  // Upload error
  window.foxFuel.onUploadError((data) => {
    console.log('[App] Upload error:', data);
    updatePendingFile(data.fileName, 'error', 0, data.error);
  });
}

// ============================================================================
// Data Updates
// ============================================================================

function startDataUpdates() {
  // Initial load
  refreshSystemStatus();
  refreshFleetData();

  // Set up intervals
  AppState.intervals.systemStatus = setInterval(refreshSystemStatus, 5000);
  AppState.intervals.fleetData = setInterval(refreshFleetData, 10000);
}

async function refreshSystemStatus() {
  try {
    const status = await window.foxFuel.getSystemStatus();
    AppState.systemStatus = status;
    updateSystemStatusUI(status);
  } catch (error) {
    console.error('[App] Failed to get system status:', error);
  }
}

async function refreshFleetData() {
  try {
    const data = await window.foxFuel.getFleetData();
    AppState.fleetData = data;
    updateFleetDataUI(data);
  } catch (error) {
    console.error('[App] Failed to get fleet data:', error);
  }
}

// ============================================================================
// UI Updates
// ============================================================================

function updateSystemStatusUI(status) {
  updateStatusIndicator('backend', status.backend);
  updateStatusIndicator('frontend', status.frontend);
  updateStatusIndicator('database', status.database);
  updateStatusIndicator('scheduler', status.scheduler);
  updateStatusIndicator('claude', status.claudeApi);

  // Update footer status
  const allRunning = status.backend && status.frontend && status.database;
  updateFooterStatus(allRunning ? 'All systems operational' : 'Some services unavailable');
}

function updateStatusIndicator(name, isRunning) {
  const dot = document.getElementById(`status-${name}`);
  const text = document.getElementById(`status-${name}-text`);

  if (dot && text) {
    dot.className = `status-dot ${isRunning ? 'running' : 'stopped'}`;
    text.className = `status-text ${isRunning ? 'running' : 'stopped'}`;
    text.textContent = isRunning ? 'RUNNING' : 'STOPPED';
  }
}

function updateFleetDataUI(data) {
  // Health score ring
  const score = data.fleetHealthScore || 0;
  const ring = document.getElementById('health-ring');
  const scoreValue = document.getElementById('health-score-value');

  if (ring && scoreValue) {
    const circumference = 2 * Math.PI * 50; // radius = 50
    const offset = circumference - (score / 100) * circumference;
    ring.style.strokeDashoffset = offset;

    // Color based on score
    let color;
    if (score >= 70) {
      color = 'var(--status-success)';
    } else if (score >= 40) {
      color = 'var(--status-warning)';
    } else {
      color = 'var(--status-error)';
    }
    ring.style.stroke = color;
    scoreValue.textContent = score;
    scoreValue.style.color = color;
  }

  // Metrics
  updateElement('metric-critical', data.criticalIssues);
  updateElement('metric-at-risk', data.vehiclesAtRisk);
  updateElement('metric-maintenance', data.maintenanceDue);
  updateElement('metric-predictions', data.activePredictions);

  // Last scan time
  if (data.lastScanCompleted) {
    const date = new Date(data.lastScanCompleted);
    updateElement('last-scan-time', formatDateTime(date));
  } else {
    updateElement('last-scan-time', 'No recent scans');
  }

  // Alerts
  updateAlertsUI(data.alerts);

  // Recent scans
  updateScansUI(data.recentScans);
}

function updateAlertsUI(alerts) {
  const container = document.getElementById('alerts-list');
  if (!container) return;

  if (!alerts || alerts.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">✅</span>
        <span class="message">No active alerts. Fleet is healthy!</span>
      </div>
    `;
    return;
  }

  container.innerHTML = alerts.map(alert => `
    <div class="alert-item ${(alert.severity || 'info').toLowerCase()}">
      <span class="alert-severity ${(alert.severity || 'info').toLowerCase()}">${alert.severity || 'INFO'}</span>
      <div class="alert-content">
        <div class="alert-title">Vehicle ${alert.vehicle_number || 'Unknown'}</div>
        <div class="alert-message">${alert.message || alert.description || 'No description'}</div>
      </div>
      <span class="alert-time">${formatRelativeTime(alert.created_at)}</span>
    </div>
  `).join('');
}

function updateScansUI(scans) {
  const tbody = document.getElementById('scans-tbody');
  if (!tbody) return;

  if (!scans || scans.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted">No recent scans</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = scans.map(scan => `
    <tr>
      <td><strong>Vehicle ${scan.vehicle || 'Unknown'}</strong></td>
      <td>${formatDateTime(new Date(scan.date))}</td>
      <td>
        <span class="badge ${getHealthBadgeClass(scan.healthScore)}">
          ${scan.healthScore !== undefined ? scan.healthScore + '/100' : 'Pending'}
        </span>
      </td>
      <td>
        <span class="status-indicator">
          <span class="status-dot ${scan.status === 'complete' ? 'success' : scan.status === 'pending' ? 'pending' : 'error'}"></span>
          <span class="status-text">${scan.status || 'pending'}</span>
        </span>
      </td>
    </tr>
  `).join('');
}

// ============================================================================
// Pending Files Management
// ============================================================================

function addPendingFile(fileName, status, progress = 0) {
  const existing = AppState.pendingFiles.find(f => f.fileName === fileName);
  if (!existing) {
    AppState.pendingFiles.push({ fileName, status, progress });
  }
  updatePendingFilesUI();
  updateIngestCount();
}

function updatePendingFile(fileName, status, progress = 0, error = null) {
  const file = AppState.pendingFiles.find(f => f.fileName === fileName);
  if (file) {
    file.status = status;
    file.progress = progress;
    file.error = error;
  }
  updatePendingFilesUI();
}

function removePendingFile(fileName) {
  AppState.pendingFiles = AppState.pendingFiles.filter(f => f.fileName !== fileName);
  updatePendingFilesUI();
  updateIngestCount();
}

function updatePendingFilesUI() {
  const container = document.getElementById('pending-files');
  if (!container) return;

  if (AppState.pendingFiles.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">📭</span>
        <span class="message">No pending files. Drop a PDF in the scans folder to auto-upload.</span>
      </div>
    `;
    return;
  }

  container.innerHTML = AppState.pendingFiles.map(file => `
    <div class="file-item">
      <span class="file-name">${file.fileName}</span>
      <span class="file-status ${file.status}">${file.status.toUpperCase()}</span>
      ${file.status === 'processing' ? `
        <div class="file-progress">
          <div class="progress-bar">
            <div class="fill info" style="width: ${file.progress}%"></div>
          </div>
        </div>
        <span class="text-muted">${file.progress}%</span>
      ` : ''}
      ${file.error ? `<span class="text-error">${file.error}</span>` : ''}
    </div>
  `).join('');
}

function updateIngestCount() {
  const count = document.getElementById('ingest-count');
  if (count) {
    count.textContent = `${AppState.pendingFiles.length} files`;
  }
}

// ============================================================================
// Navigation
// ============================================================================

async function navigateTo(page) {
  console.log(`[App] Navigating to: ${page}`);
  AppState.currentPage = page;

  const mainContent = document.getElementById('main-content');
  const pageContainer = document.getElementById('page-container');

  if (page === 'home') {
    mainContent.classList.remove('hidden');
    pageContainer.classList.add('hidden');
    pageContainer.innerHTML = '';
    return;
  }

  // Load page content
  try {
    const response = await fetch(`${page}.html`);
    if (!response.ok) throw new Error(`Failed to load ${page}.html`);

    const html = await response.text();

    // Extract body content
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const bodyContent = doc.body.innerHTML;

    // Hide main content, show page
    mainContent.classList.add('hidden');
    pageContainer.classList.remove('hidden');
    pageContainer.innerHTML = bodyContent;

    // Load page-specific script
    const script = document.createElement('script');
    script.src = `../assets/js/${page.replace('-', '-')}.js`;
    script.onload = () => {
      console.log(`[App] Loaded script: ${script.src}`);
      // Initialize page if init function exists
      if (window[`init${capitalize(page.replace('-', ''))}Page`]) {
        window[`init${capitalize(page.replace('-', ''))}Page`]();
      }
    };
    script.onerror = () => {
      console.log(`[App] No script found for page: ${page}`);
    };
    document.body.appendChild(script);

  } catch (error) {
    console.error(`[App] Failed to navigate to ${page}:`, error);
    pageContainer.innerHTML = `
      <div class="card">
        <div class="card-body">
          <div class="empty-state">
            <span class="icon">❌</span>
            <span class="message">Failed to load page: ${error.message}</span>
            <button class="btn btn-primary mt-md" onclick="navigateTo('home')">Back to Home</button>
          </div>
        </div>
      </div>
    `;
    mainContent.classList.add('hidden');
    pageContainer.classList.remove('hidden');
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

function updateElement(id, value) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = value;
  }
}

function updateFooterStatus(message) {
  const el = document.getElementById('footer-status');
  if (el) {
    el.textContent = message;
  }
}

function updateTime() {
  const el = document.getElementById('current-time');
  if (el) {
    const now = new Date();
    el.textContent = formatDateTime(now);
  }
}

function formatDateTime(date) {
  if (!date || isNaN(date.getTime())) return '--';

  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function formatRelativeTime(dateString) {
  if (!dateString) return '';

  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function getHealthBadgeClass(score) {
  if (score === undefined) return 'badge-info';
  if (score >= 70) return 'badge-success';
  if (score >= 40) return 'badge-warning';
  return 'badge-error';
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Make navigateTo available globally
window.navigateTo = navigateTo;
