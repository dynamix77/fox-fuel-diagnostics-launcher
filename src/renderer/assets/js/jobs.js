/**
 * Fox Fuel Diagnostics - Jobs Management JavaScript
 * Handles job scheduling and execution
 */

// ============================================================================
// State
// ============================================================================

const JobsState = {
  jobs: [],
  logs: [],
  runningJobs: new Set()
};

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initJobsPage();
});

function initJobsPage() {
  console.log('[Jobs] Initializing...');

  // Load jobs
  loadJobs();

  // Set up event listeners
  setupJobsEventListeners();

  // Load logs from localStorage
  loadJobLogs();

  console.log('[Jobs] Initialized');
}

window.initJobsPage = initJobsPage;

// ============================================================================
// Event Listeners
// ============================================================================

function setupJobsEventListeners() {
  // Run all jobs button
  const btnRunAll = document.getElementById('btn-run-all-jobs');
  if (btnRunAll) {
    btnRunAll.addEventListener('click', runAllJobs);
  }

  // Clear logs button
  const btnClearLogs = document.getElementById('btn-clear-job-logs');
  if (btnClearLogs) {
    btnClearLogs.addEventListener('click', clearJobLogs);
  }
}

// ============================================================================
// Job Loading
// ============================================================================

async function loadJobs() {
  const container = document.getElementById('jobs-list');
  if (!container) return;

  try {
    const jobs = await window.foxFuel.getJobs();
    JobsState.jobs = jobs;
    renderJobs(jobs);
  } catch (error) {
    console.error('[Jobs] Failed to load jobs:', error);
    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">❌</span>
        <span class="message">Failed to load jobs: ${error.message}</span>
      </div>
    `;
  }
}

function renderJobs(jobs) {
  const container = document.getElementById('jobs-list');
  if (!container) return;

  if (!jobs || jobs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">📋</span>
        <span class="message">No jobs configured</span>
      </div>
    `;
    return;
  }

  container.innerHTML = jobs.map(job => `
    <div class="job-row" id="job-${job.name}">
      <div class="job-info">
        <div class="job-name">${job.displayName || job.name}</div>
        <div class="job-schedule">
          Scheduled: ${job.schedule || 'Not scheduled'} |
          Last run: ${job.lastRun ? new Date(job.lastRun).toLocaleString() : 'Never'}
        </div>
      </div>
      <div class="job-actions">
        <label class="toggle-switch">
          <input type="checkbox" ${job.enabled ? 'checked' : ''} onchange="toggleJob('${job.name}', this.checked)">
          <span class="toggle-slider"></span>
        </label>
        <button class="btn btn-sm btn-primary" onclick="runJob('${job.name}')" id="btn-run-${job.name}">
          ▶ Run Now
        </button>
        <button class="btn btn-sm btn-secondary" onclick="viewJobLogs('${job.name}')">
          📜 Logs
        </button>
      </div>
    </div>
  `).join('');
}

// ============================================================================
// Job Operations
// ============================================================================

async function runJob(jobName) {
  console.log(`[Jobs] Running job: ${jobName}`);

  // Update UI
  const btn = document.getElementById(`btn-run-${jobName}`);
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner" style="width: 16px; height: 16px;"></div>';
  }

  JobsState.runningJobs.add(jobName);
  addJobLog(jobName, 'Started', 'info');

  try {
    const result = await window.foxFuel.runJob(jobName);

    if (result.success) {
      addJobLog(jobName, 'Completed successfully', 'success');
      window.foxFuel.showNotification('Job Complete', `${jobName} completed successfully`);
    } else {
      addJobLog(jobName, `Failed: ${result.error}`, 'error');
      window.foxFuel.showNotification('Job Failed', result.error || 'Unknown error', 'error');
    }
  } catch (error) {
    addJobLog(jobName, `Error: ${error.message}`, 'error');
    window.foxFuel.showNotification('Job Failed', error.message, 'error');
  } finally {
    JobsState.runningJobs.delete(jobName);

    // Reset button
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '▶ Run Now';
    }
  }
}

async function runAllJobs() {
  console.log('[Jobs] Running all jobs...');

  const btn = document.getElementById('btn-run-all-jobs');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = 'Running...';
  }

  addJobLog('ALL', 'Running all jobs...', 'info');

  for (const job of JobsState.jobs) {
    if (job.enabled) {
      await runJob(job.name);
      // Small delay between jobs
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  addJobLog('ALL', 'All jobs completed', 'success');
  window.foxFuel.showNotification('Jobs Complete', 'All scheduled jobs have been executed');

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '▶ Run All Jobs Now';
  }
}

async function toggleJob(jobName, enabled) {
  console.log(`[Jobs] Toggling job ${jobName}: ${enabled}`);

  // In a real app, this would call the backend to enable/disable the job
  const job = JobsState.jobs.find(j => j.name === jobName);
  if (job) {
    job.enabled = enabled;
  }

  addJobLog(jobName, enabled ? 'Enabled' : 'Disabled', 'info');
}

function viewJobLogs(jobName) {
  console.log(`[Jobs] Viewing logs for: ${jobName}`);

  // Filter logs for this job
  const filteredLogs = JobsState.logs.filter(log => log.job === jobName);

  // Scroll to logs section
  const logsContainer = document.getElementById('job-logs');
  if (logsContainer) {
    logsContainer.scrollIntoView({ behavior: 'smooth' });
  }
}

// ============================================================================
// Logs Management
// ============================================================================

function addJobLog(job, message, level = 'info') {
  const logEntry = {
    timestamp: new Date().toISOString(),
    job,
    message,
    level
  };

  JobsState.logs.unshift(logEntry);

  // Keep only last 100 logs
  if (JobsState.logs.length > 100) {
    JobsState.logs.pop();
  }

  // Save to localStorage
  saveJobLogs();

  // Update UI
  renderJobLogs();
}

function loadJobLogs() {
  try {
    const saved = localStorage.getItem('foxfuel-job-logs');
    if (saved) {
      JobsState.logs = JSON.parse(saved);
      renderJobLogs();
    }
  } catch (error) {
    console.error('[Jobs] Failed to load logs:', error);
  }
}

function saveJobLogs() {
  try {
    localStorage.setItem('foxfuel-job-logs', JSON.stringify(JobsState.logs));
  } catch (error) {
    console.error('[Jobs] Failed to save logs:', error);
  }
}

function clearJobLogs() {
  JobsState.logs = [];
  saveJobLogs();
  renderJobLogs();
}

function renderJobLogs() {
  const container = document.getElementById('job-logs');
  if (!container) return;

  if (JobsState.logs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="icon">📋</span>
        <span class="message">No job executions yet</span>
      </div>
    `;
    return;
  }

  container.innerHTML = JobsState.logs.map(log => `
    <div class="log-entry">
      <span class="log-timestamp">${formatTimestamp(log.timestamp)}</span>
      <span class="log-level ${log.level}">${getLevelIcon(log.level)}</span>
      <span class="log-message"><strong>[${log.job}]</strong> ${log.message}</span>
    </div>
  `).join('');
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

function getLevelIcon(level) {
  switch (level) {
    case 'success': return '✅';
    case 'error': return '❌';
    case 'warning': return '⚠️';
    default: return 'ℹ️';
  }
}

// Make functions globally accessible
window.runJob = runJob;
window.toggleJob = toggleJob;
window.viewJobLogs = viewJobLogs;
