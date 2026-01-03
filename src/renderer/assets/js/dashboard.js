/**
 * Fox Fuel Diagnostics - Embedded Dashboard JavaScript
 * Handles the embedded dashboard webview
 */

// ============================================================================
// State
// ============================================================================

const DashboardState = {
  webview: null,
  loaded: false
};

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initDashboardPage();
});

async function initDashboardPage() {
  console.log('[Dashboard] Initializing...');

  // Set up event listeners
  setupDashboardEventListeners();

  // Get config and load dashboard
  try {
    const config = await window.foxFuel.getConfig();
    loadDashboard(config.frontendUrl);
  } catch (error) {
    console.error('[Dashboard] Failed to get config:', error);
    loadDashboard('http://localhost:5174');
  }

  console.log('[Dashboard] Initialized');
}

window.initDashboardPage = initDashboardPage;

// ============================================================================
// Event Listeners
// ============================================================================

function setupDashboardEventListeners() {
  // Refresh button
  const btnRefresh = document.getElementById('btn-refresh-dashboard');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', refreshDashboard);
  }

  // Open in browser button
  const btnOpenExternal = document.getElementById('btn-open-external');
  if (btnOpenExternal) {
    btnOpenExternal.addEventListener('click', openInBrowser);
  }
}

// ============================================================================
// Dashboard Loading
// ============================================================================

function loadDashboard(url) {
  const container = document.getElementById('dashboard-container');
  if (!container) return;

  // Create webview or iframe
  // Note: webview is Electron-specific and more secure
  // For compatibility, we'll use an iframe

  const dashboardUrl = `${url}/owner`;

  container.innerHTML = `
    <iframe
      id="dashboard-frame"
      src="${dashboardUrl}"
      style="width: 100%; height: 100%; border: none; background: var(--bg-primary);"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
      onload="onDashboardLoad()"
      onerror="onDashboardError()"
    ></iframe>
  `;

  DashboardState.webview = document.getElementById('dashboard-frame');
}

function onDashboardLoad() {
  console.log('[Dashboard] Loaded');
  DashboardState.loaded = true;
}

function onDashboardError() {
  console.error('[Dashboard] Failed to load');

  const container = document.getElementById('dashboard-container');
  if (container) {
    container.innerHTML = `
      <div class="empty-state" style="height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
        <span class="icon" style="font-size: 64px;">❌</span>
        <h3 style="margin: var(--spacing-lg) 0;">Failed to Load Dashboard</h3>
        <p class="text-muted" style="margin-bottom: var(--spacing-lg);">
          The frontend server might not be running. Please check system status.
        </p>
        <div class="flex gap-md">
          <button class="btn btn-secondary" onclick="navigateTo('home')">
            Back to Home
          </button>
          <button class="btn btn-primary" onclick="initDashboardPage()">
            Try Again
          </button>
        </div>
      </div>
    `;
  }
}

// ============================================================================
// Dashboard Operations
// ============================================================================

function refreshDashboard() {
  console.log('[Dashboard] Refreshing...');

  if (DashboardState.webview && DashboardState.webview.src) {
    // Reload iframe
    DashboardState.webview.src = DashboardState.webview.src;
  } else {
    // Reinitialize
    initDashboardPage();
  }
}

async function openInBrowser() {
  console.log('[Dashboard] Opening in browser...');

  try {
    await window.foxFuel.openDashboard(false);
  } catch (error) {
    console.error('[Dashboard] Failed to open in browser:', error);
  }
}

// Make functions globally accessible
window.onDashboardLoad = onDashboardLoad;
window.onDashboardError = onDashboardError;
