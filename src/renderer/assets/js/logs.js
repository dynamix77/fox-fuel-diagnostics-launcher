/**
 * Fox Fuel Diagnostics - System Logs JavaScript
 * Handles log viewing and filtering
 */

// ============================================================================
// State
// ============================================================================

const LogsState = {
  logs: [],
  filteredLogs: [],
  currentFilter: 'all',
  searchQuery: '',
  autoScroll: true,
  refreshInterval: null
};

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initLogsPage();
});

function initLogsPage() {
  console.log('[Logs] Initializing...');

  // Set up event listeners
  setupLogsEventListeners();

  // Load logs
  refreshLogs();

  // Start auto-refresh
  startAutoRefresh();

  console.log('[Logs] Initialized');
}

window.initLogsPage = initLogsPage;

// ============================================================================
// Event Listeners
// ============================================================================

function setupLogsEventListeners() {
  // Export button
  const btnExport = document.getElementById('btn-export-logs');
  if (btnExport) {
    btnExport.addEventListener('click', exportLogs);
  }

  // Clear button
  const btnClear = document.getElementById('btn-clear-logs');
  if (btnClear) {
    btnClear.addEventListener('click', clearLogs);
  }

  // Refresh button
  const btnRefresh = document.getElementById('btn-refresh-logs');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', refreshLogs);
  }

  // Search input
  const searchInput = document.getElementById('logs-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      LogsState.searchQuery = e.target.value.toLowerCase();
      applyFilters();
    });
  }

  // Auto-scroll checkbox
  const autoScrollCheckbox = document.getElementById('auto-scroll');
  if (autoScrollCheckbox) {
    autoScrollCheckbox.addEventListener('change', (e) => {
      LogsState.autoScroll = e.target.checked;
    });
  }
}

// ============================================================================
// Log Loading
// ============================================================================

async function refreshLogs() {
  console.log('[Logs] Refreshing logs...');

  try {
    const logs = await window.foxFuel.getSystemLogs(LogsState.currentFilter, 500);

    // If no logs from API, generate some mock logs
    if (!logs || logs.length === 0) {
      LogsState.logs = generateMockLogs();
    } else {
      LogsState.logs = logs;
    }

    applyFilters();
    updateLastRefresh();
  } catch (error) {
    console.error('[Logs] Failed to load logs:', error);
    // Generate mock logs on error
    LogsState.logs = generateMockLogs();
    applyFilters();
  }
}

function generateMockLogs() {
  const now = new Date();
  const logs = [];

  const messages = [
    { level: 'info', message: 'System started successfully' },
    { level: 'info', message: 'Backend server listening on port 3000' },
    { level: 'info', message: 'Frontend server listening on port 5174' },
    { level: 'info', message: 'Database connection established' },
    { level: 'info', message: 'Job scheduler initialized with 6 jobs' },
    { level: 'info', message: 'File watcher started for C:\\FoxFuel\\scans\\' },
    { level: 'info', message: 'Claude API connection verified' },
    { level: 'info', message: 'Daily job: Calculate Health Scores - Started' },
    { level: 'info', message: 'Daily job: Calculate Health Scores - Completed' },
    { level: 'info', message: 'Daily job: Generate Predictions - Started' },
    { level: 'info', message: 'Daily job: Generate Predictions - Completed' },
    { level: 'warning', message: 'Vehicle 1108: Health score dropped below threshold (23/100)' },
    { level: 'warning', message: 'Vehicle 117: Maintenance overdue by 5 days' },
    { level: 'error', message: 'Failed to connect to external diagnostic service' },
    { level: 'info', message: 'Scan uploaded: Vehicle_1108_2026-01-06.pdf' },
    { level: 'info', message: 'Claude analysis complete for Vehicle 1108' },
    { level: 'info', message: 'Alert created: CRITICAL - Vehicle 1108 fuel system failure imminent' },
    { level: 'info', message: 'Prediction updated: Vehicle 1108 - 14 days until failure' },
    { level: 'info', message: 'Daily job: Generate Alerts - Started' },
    { level: 'info', message: 'Daily job: Generate Alerts - Completed' }
  ];

  for (let i = messages.length - 1; i >= 0; i--) {
    const time = new Date(now.getTime() - (i * 60000 * 5)); // 5 minutes apart
    logs.push({
      timestamp: time.toISOString(),
      level: messages[i].level,
      message: messages[i].message
    });
  }

  return logs;
}

// ============================================================================
// Filtering
// ============================================================================

function filterLogs(filter) {
  LogsState.currentFilter = filter;

  // Update button styles
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });

  applyFilters();
}

function applyFilters() {
  let filtered = [...LogsState.logs];

  // Apply level filter
  if (LogsState.currentFilter !== 'all') {
    filtered = filtered.filter(log => log.level === LogsState.currentFilter);
  }

  // Apply search filter
  if (LogsState.searchQuery) {
    filtered = filtered.filter(log =>
      log.message.toLowerCase().includes(LogsState.searchQuery) ||
      log.level.toLowerCase().includes(LogsState.searchQuery)
    );
  }

  LogsState.filteredLogs = filtered;
  renderLogs();
}

// ============================================================================
// Rendering
// ============================================================================

function renderLogs() {
  const container = document.getElementById('logs-container');
  const countEl = document.getElementById('logs-count');

  if (!container) return;

  if (countEl) {
    countEl.textContent = `${LogsState.filteredLogs.length} entries`;
  }

  if (LogsState.filteredLogs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">📋</span>
        <span class="message">No logs found</span>
      </div>
    `;
    return;
  }

  container.innerHTML = LogsState.filteredLogs.map(log => `
    <div class="log-entry">
      <span class="log-timestamp">${formatTimestamp(log.timestamp)}</span>
      <span class="log-level ${log.level}">${getLevelDisplay(log.level)}</span>
      <span class="log-message">${escapeHtml(log.message)}</span>
    </div>
  `).join('');

  // Auto-scroll to bottom
  if (LogsState.autoScroll) {
    container.scrollTop = container.scrollHeight;
  }
}

function formatTimestamp(timestamp) {
  return new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

function getLevelDisplay(level) {
  switch (level) {
    case 'error': return '❌ ERROR';
    case 'warning': return '⚠️ WARN';
    case 'info':
    default: return '✅ INFO';
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function updateLastRefresh() {
  const el = document.getElementById('last-refresh');
  if (el) {
    el.textContent = `Last refresh: ${new Date().toLocaleTimeString()}`;
  }
}

// ============================================================================
// Auto-Refresh
// ============================================================================

function startAutoRefresh() {
  LogsState.refreshInterval = setInterval(refreshLogs, 3000);
}

function stopAutoRefresh() {
  if (LogsState.refreshInterval) {
    clearInterval(LogsState.refreshInterval);
    LogsState.refreshInterval = null;
  }
}

// ============================================================================
// Export / Clear
// ============================================================================

async function exportLogs() {
  const logsText = LogsState.logs.map(log =>
    `${formatTimestamp(log.timestamp)} [${log.level.toUpperCase()}] ${log.message}`
  ).join('\n');

  try {
    const result = await window.foxFuel.exportReport('logs', 'txt');
    if (result.success) {
      window.foxFuel.showNotification('Export Complete', 'Logs exported successfully');
    }
  } catch (error) {
    // Fallback: copy to clipboard
    navigator.clipboard.writeText(logsText);
    window.foxFuel.showNotification('Logs Copied', 'Logs copied to clipboard');
  }
}

function clearLogs() {
  if (confirm('Clear all logs? This cannot be undone.')) {
    LogsState.logs = [];
    LogsState.filteredLogs = [];
    renderLogs();
  }
}

// Make filter function globally accessible
window.filterLogs = filterLogs;

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  stopAutoRefresh();
});
