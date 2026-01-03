/**
 * Fox Fuel Diagnostics - Reports JavaScript
 * Handles report generation and export
 */

// ============================================================================
// State
// ============================================================================

const ReportsState = {
  recentExports: []
};

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initReportsPage();
});

function initReportsPage() {
  console.log('[Reports] Initializing...');

  // Load vehicles for history dropdown
  loadVehiclesForHistory();

  // Load recent exports from localStorage
  loadRecentExports();

  console.log('[Reports] Initialized');
}

window.initReportsPage = initReportsPage;

// ============================================================================
// Vehicle Loading
// ============================================================================

async function loadVehiclesForHistory() {
  const select = document.getElementById('vehicle-history-select');
  if (!select) return;

  try {
    const data = await window.foxFuel.getFleetData();
    const vehicles = data.vehicles || [];

    // Keep the "All Vehicles" option
    vehicles.forEach(vehicle => {
      const option = document.createElement('option');
      option.value = vehicle.vehicle_number || vehicle.id;
      option.textContent = `Vehicle ${vehicle.vehicle_number || vehicle.id}`;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('[Reports] Failed to load vehicles:', error);
  }
}

// ============================================================================
// Export Functions
// ============================================================================

async function exportReport(type, format) {
  console.log(`[Reports] Exporting ${type} report as ${format}`);

  showExportStatus(`Generating ${type} report...`);

  try {
    const result = await window.foxFuel.exportReport(type, format);

    if (result.success) {
      hideExportStatus();
      addRecentExport(type, format, 'Success', result.filePath);
      window.foxFuel.showNotification('Export Complete', `${type} report saved successfully`);
    } else {
      hideExportStatus();
      addRecentExport(type, format, 'Failed', null);
      window.foxFuel.showNotification('Export Failed', result.error || 'Unknown error', 'error');
    }
  } catch (error) {
    hideExportStatus();
    addRecentExport(type, format, 'Failed', null);
    window.foxFuel.showNotification('Export Failed', error.message, 'error');
  }
}

async function exportMaintenanceSchedule(format) {
  const days = document.getElementById('maintenance-days').value;
  console.log(`[Reports] Exporting maintenance schedule (${days} days) as ${format}`);

  showExportStatus(`Generating maintenance schedule...`);

  try {
    const result = await window.foxFuel.exportReport(`maintenance?days=${days}`, format);

    if (result.success) {
      hideExportStatus();
      addRecentExport('Maintenance Schedule', format, 'Success', result.filePath);
      window.foxFuel.showNotification('Export Complete', 'Maintenance schedule saved successfully');
    } else {
      hideExportStatus();
      addRecentExport('Maintenance Schedule', format, 'Failed', null);
      window.foxFuel.showNotification('Export Failed', result.error || 'Unknown error', 'error');
    }
  } catch (error) {
    hideExportStatus();
    addRecentExport('Maintenance Schedule', format, 'Failed', null);
    window.foxFuel.showNotification('Export Failed', error.message, 'error');
  }
}

async function exportVehicleHistory(format) {
  const vehicle = document.getElementById('vehicle-history-select').value;
  const label = vehicle === 'all' ? 'All Vehicles History' : `Vehicle ${vehicle} History`;

  console.log(`[Reports] Exporting ${label} as ${format}`);

  showExportStatus(`Generating vehicle history...`);

  try {
    const result = await window.foxFuel.exportReport(`vehicle-history?vehicle=${vehicle}`, format);

    if (result.success) {
      hideExportStatus();
      addRecentExport(label, format, 'Success', result.filePath);
      window.foxFuel.showNotification('Export Complete', 'Vehicle history saved successfully');
    } else {
      hideExportStatus();
      addRecentExport(label, format, 'Failed', null);
      window.foxFuel.showNotification('Export Failed', result.error || 'Unknown error', 'error');
    }
  } catch (error) {
    hideExportStatus();
    addRecentExport(label, format, 'Failed', null);
    window.foxFuel.showNotification('Export Failed', error.message, 'error');
  }
}

// ============================================================================
// UI Functions
// ============================================================================

function showExportStatus(message) {
  const status = document.getElementById('export-status');
  const text = document.getElementById('export-status-text');

  if (status && text) {
    text.textContent = message;
    status.style.display = 'block';
  }
}

function hideExportStatus() {
  const status = document.getElementById('export-status');
  if (status) {
    status.style.display = 'none';
  }
}

function addRecentExport(report, format, status, filePath) {
  const exportItem = {
    report,
    format: format.toUpperCase(),
    date: new Date().toLocaleString(),
    status,
    filePath
  };

  ReportsState.recentExports.unshift(exportItem);

  // Keep only last 10 exports
  if (ReportsState.recentExports.length > 10) {
    ReportsState.recentExports.pop();
  }

  // Save to localStorage
  saveRecentExports();

  // Update UI
  updateRecentExportsUI();
}

function loadRecentExports() {
  try {
    const saved = localStorage.getItem('foxfuel-recent-exports');
    if (saved) {
      ReportsState.recentExports = JSON.parse(saved);
      updateRecentExportsUI();
    }
  } catch (error) {
    console.error('[Reports] Failed to load recent exports:', error);
  }
}

function saveRecentExports() {
  try {
    localStorage.setItem('foxfuel-recent-exports', JSON.stringify(ReportsState.recentExports));
  } catch (error) {
    console.error('[Reports] Failed to save recent exports:', error);
  }
}

function updateRecentExportsUI() {
  const tbody = document.getElementById('recent-exports');
  if (!tbody) return;

  if (ReportsState.recentExports.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted">No recent exports</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = ReportsState.recentExports.map(item => `
    <tr>
      <td>${item.report}</td>
      <td><span class="badge badge-info">${item.format}</span></td>
      <td>${item.date}</td>
      <td>
        <span class="badge ${item.status === 'Success' ? 'badge-success' : 'badge-error'}">
          ${item.status}
        </span>
      </td>
    </tr>
  `).join('');
}

// Make functions globally accessible
window.exportReport = exportReport;
window.exportMaintenanceSchedule = exportMaintenanceSchedule;
window.exportVehicleHistory = exportVehicleHistory;
