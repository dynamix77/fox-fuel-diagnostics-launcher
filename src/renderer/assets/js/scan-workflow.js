/**
 * Fox Fuel Diagnostics - Scan Workflow JavaScript
 * Handles the 3-step scan workflow
 */

// ============================================================================
// State
// ============================================================================

const ScanState = {
  currentStep: 1,
  selectedVehicle: null,
  uploadedFile: null,
  analysisResult: null,
  checklistComplete: false
};

// ============================================================================
// Initialization
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initScanWorkflowPage();
});

function initScanWorkflowPage() {
  console.log('[ScanWorkflow] Initializing...');

  // Load vehicles
  loadVehicles();

  // Set up event listeners
  setupScanEventListeners();

  // Set up IPC listeners for file detection
  setupScanIPCListeners();

  console.log('[ScanWorkflow] Initialized');
}

// Make it globally accessible
window.initScanworkflowPage = initScanWorkflowPage;

// ============================================================================
// Event Listeners
// ============================================================================

function setupScanEventListeners() {
  // Vehicle selection
  const vehicleSelect = document.getElementById('vehicle-select');
  if (vehicleSelect) {
    vehicleSelect.addEventListener('change', onVehicleSelected);
  }

  // Checklist items
  document.querySelectorAll('.checklist-item').forEach(checkbox => {
    checkbox.addEventListener('change', checkChecklistComplete);
  });

  // Open JPRO button
  const btnOpenJpro = document.getElementById('btn-open-jpro');
  if (btnOpenJpro) {
    btnOpenJpro.addEventListener('click', openJpro);
  }

  // Next button (Step 1 → 2)
  const btnStep2 = document.getElementById('btn-step-2');
  if (btnStep2) {
    btnStep2.addEventListener('click', () => goToStep(2));
  }

  // Back button (Step 2 → 1)
  const btnBackStep1 = document.getElementById('btn-back-step-1');
  if (btnBackStep1) {
    btnBackStep1.addEventListener('click', () => goToStep(1));
  }

  // Manual upload button
  const btnManualUpload = document.getElementById('btn-manual-upload');
  if (btnManualUpload) {
    btnManualUpload.addEventListener('click', manualUpload);
  }

  // Step 3 buttons
  const btnViewFullReport = document.getElementById('btn-view-full-report');
  if (btnViewFullReport) {
    btnViewFullReport.addEventListener('click', () => {
      window.foxFuel.openDashboard(false);
    });
  }

  const btnViewDashboardResult = document.getElementById('btn-view-dashboard-result');
  if (btnViewDashboardResult) {
    btnViewDashboardResult.addEventListener('click', () => {
      window.foxFuel.openDashboard(false);
    });
  }

  const btnScanNext = document.getElementById('btn-scan-next');
  if (btnScanNext) {
    btnScanNext.addEventListener('click', () => {
      resetWorkflow();
      goToStep(1);
    });
  }
}

function setupScanIPCListeners() {
  // File detected
  window.foxFuel.onFileDetected((data) => {
    console.log('[ScanWorkflow] File detected:', data);
    if (ScanState.currentStep === 2) {
      ScanState.uploadedFile = data.fileName;
      showUploadProgress(data.fileName);
    }
  });

  // Upload progress
  window.foxFuel.onUploadProgress((data) => {
    console.log('[ScanWorkflow] Upload progress:', data);
    updateUploadProgress(data.progress);
  });

  // Upload complete
  window.foxFuel.onUploadComplete((data) => {
    console.log('[ScanWorkflow] Upload complete:', data);
    showUploadComplete();

    // Wait for analysis
    setTimeout(() => {
      // Fetch analysis results
      fetchAnalysisResults(data.result);
    }, 2000);
  });

  // Upload error
  window.foxFuel.onUploadError((data) => {
    console.log('[ScanWorkflow] Upload error:', data);
    showUploadError(data.error);
  });
}

// ============================================================================
// Vehicle Loading
// ============================================================================

async function loadVehicles() {
  const select = document.getElementById('vehicle-select');
  if (!select) return;

  try {
    const data = await window.foxFuel.getFleetData();
    const vehicles = data.vehicles || [];

    select.innerHTML = '<option value="">-- Select Vehicle --</option>';

    vehicles.forEach(vehicle => {
      const option = document.createElement('option');
      option.value = vehicle.vehicle_number || vehicle.id;
      option.textContent = `Vehicle ${vehicle.vehicle_number || vehicle.id}`;
      select.appendChild(option);
    });
  } catch (error) {
    console.error('[ScanWorkflow] Failed to load vehicles:', error);
    select.innerHTML = '<option value="">Failed to load vehicles</option>';
  }
}

function onVehicleSelected(event) {
  const vehicleNumber = event.target.value;
  const detailsContainer = document.getElementById('vehicle-details');

  if (!vehicleNumber) {
    ScanState.selectedVehicle = null;
    detailsContainer.classList.add('hidden');
    checkChecklistComplete();
    return;
  }

  ScanState.selectedVehicle = vehicleNumber;
  detailsContainer.classList.remove('hidden');

  // Load vehicle details (in a real app, fetch from API)
  updateElement('vehicle-health', '--');
  updateElement('vehicle-last-scan', '--');
  updateElement('vehicle-faults', 'Loading...');
  updateElement('vehicle-prediction', 'Loading...');

  // Simulate loading details
  setTimeout(() => {
    updateElement('vehicle-health', '65/100');
    updateElement('vehicle-last-scan', '7');
    updateElement('vehicle-faults', 'SPN 3251 - Low Rail Pressure');
    updateElement('vehicle-prediction', 'Fuel system service recommended within 14 days');
  }, 500);

  checkChecklistComplete();
}

// ============================================================================
// Checklist
// ============================================================================

function checkChecklistComplete() {
  const checkboxes = document.querySelectorAll('.checklist-item');
  const allChecked = Array.from(checkboxes).every(cb => cb.checked);
  const vehicleSelected = ScanState.selectedVehicle !== null;

  ScanState.checklistComplete = allChecked && vehicleSelected;

  const btnStep2 = document.getElementById('btn-step-2');
  if (btnStep2) {
    btnStep2.disabled = !ScanState.checklistComplete;
  }
}

// ============================================================================
// JPRO Integration
// ============================================================================

async function openJpro() {
  console.log('[ScanWorkflow] Opening JPRO...');

  const result = await window.foxFuel.openJpro();

  if (result.success) {
    window.foxFuel.showNotification('JPRO', 'JPRO is starting. Complete the scan and save as PDF.');

    // Auto-advance to step 2 after a delay
    setTimeout(() => {
      if (ScanState.checklistComplete) {
        goToStep(2);
      }
    }, 3000);
  } else {
    window.foxFuel.showNotification('JPRO Error', result.error || 'Failed to open JPRO', 'error');
  }
}

// ============================================================================
// Manual Upload
// ============================================================================

async function manualUpload() {
  const filePath = await window.foxFuel.openFileDialog();

  if (filePath) {
    const fileName = filePath.split('\\').pop();
    ScanState.uploadedFile = fileName;
    showUploadProgress(fileName);

    const result = await window.foxFuel.uploadScan(filePath);

    if (result.success) {
      showUploadComplete();
      setTimeout(() => {
        fetchAnalysisResults(result.result);
      }, 2000);
    } else {
      showUploadError(result.error);
    }
  }
}

// ============================================================================
// Step Navigation
// ============================================================================

function goToStep(step) {
  ScanState.currentStep = step;

  // Update step indicators
  for (let i = 1; i <= 3; i++) {
    const indicator = document.getElementById(`step-indicator-${i}`);
    const content = document.getElementById(`step-${i}`);

    if (indicator) {
      indicator.classList.remove('active', 'complete');
      if (i < step) {
        indicator.classList.add('complete');
      } else if (i === step) {
        indicator.classList.add('active');
      }
    }

    if (content) {
      content.classList.toggle('hidden', i !== step);
    }
  }

  // Update connectors
  for (let i = 1; i < 3; i++) {
    const connector = document.getElementById(`connector-${i}-${i + 1}`);
    if (connector) {
      connector.classList.toggle('complete', i < step);
    }
  }
}

// ============================================================================
// Upload Progress
// ============================================================================

function showUploadProgress(fileName) {
  document.getElementById('upload-waiting').classList.add('hidden');
  document.getElementById('upload-progress').classList.remove('hidden');
  document.getElementById('upload-complete').classList.add('hidden');

  document.getElementById('upload-file-name').textContent = `Uploading: ${fileName}`;
  updateUploadProgress(0);
}

function updateUploadProgress(progress) {
  const bar = document.getElementById('upload-progress-bar');
  const percent = document.getElementById('upload-percent');
  const statusMessage = document.getElementById('status-message');

  if (bar) bar.style.width = `${progress}%`;
  if (percent) percent.textContent = `${progress}%`;

  if (statusMessage) {
    if (progress < 50) {
      statusMessage.textContent = 'Sending to backend...';
    } else if (progress < 100) {
      statusMessage.textContent = 'Processing file...';
    } else {
      statusMessage.textContent = 'Upload complete!';
    }
  }
}

function showUploadComplete() {
  document.getElementById('upload-waiting').classList.add('hidden');
  document.getElementById('upload-progress').classList.add('hidden');
  document.getElementById('upload-complete').classList.remove('hidden');
}

function showUploadError(error) {
  document.getElementById('upload-waiting').classList.add('hidden');
  document.getElementById('upload-progress').classList.add('hidden');
  document.getElementById('upload-complete').classList.add('hidden');

  // Show error message
  const container = document.querySelector('#step-2 .card-body');
  if (container) {
    container.innerHTML = `
      <div class="text-center">
        <div style="font-size: 64px; margin-bottom: var(--spacing-lg);">❌</div>
        <h3 style="margin-bottom: var(--spacing-md); color: var(--status-error);">Upload Failed</h3>
        <p class="text-muted">${error}</p>
        <button class="btn btn-primary mt-lg" onclick="resetUploadUI()">Try Again</button>
      </div>
    `;
  }
}

function resetUploadUI() {
  document.getElementById('upload-waiting').classList.remove('hidden');
  document.getElementById('upload-progress').classList.add('hidden');
  document.getElementById('upload-complete').classList.add('hidden');
}

// ============================================================================
// Analysis Results
// ============================================================================

async function fetchAnalysisResults(uploadResult) {
  console.log('[ScanWorkflow] Fetching analysis results...');

  // Simulate analysis delay
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Mock analysis result (in real app, fetch from API)
  const result = {
    vehicleNumber: ScanState.selectedVehicle || '1108',
    healthScore: 23,
    severity: 'CRITICAL',
    diagnosis: 'The fuel system is showing signs of significant degradation. The low rail pressure fault (SPN 3251) indicates potential fuel pump wear or injector issues. Combined with the fuel temperature sensor fault, this suggests contaminated fuel or a failing high-pressure fuel pump.',
    faultCodes: [
      { code: 'SPN 3251', description: 'Low Rail Pressure', severity: 'CRITICAL' },
      { code: 'SPN 4094', description: 'Fuel Temperature Sensor', severity: 'WARNING' },
      { code: 'P0087', description: 'Fuel Rail Pressure Too Low', severity: 'CRITICAL' }
    ],
    daysUntilFailure: 14,
    repairCost: '$2,500 - $4,000',
    replacementRecommendation: 'Consider replacement if repair costs exceed $3,500. Vehicle age and condition suggest replacement may be more cost-effective.',
    recommendedAction: 'Schedule immediate service. Do not operate vehicle for long distances until fuel system is inspected.',
    actionItems: [
      'Schedule fuel system diagnostic',
      'Check fuel filter and replace if necessary',
      'Inspect high-pressure fuel pump',
      'Test fuel injectors',
      'Verify fuel quality (drain and refill if contaminated)'
    ]
  };

  ScanState.analysisResult = result;
  displayAnalysisResults(result);
  goToStep(3);
}

function displayAnalysisResults(result) {
  // Health score ring
  const score = result.healthScore;
  const ring = document.getElementById('result-health-ring');
  const scoreValue = document.getElementById('result-health-score');

  if (ring && scoreValue) {
    const circumference = 2 * Math.PI * 50;
    const offset = circumference - (score / 100) * circumference;
    ring.style.strokeDashoffset = offset;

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

  // Severity badge
  const severityBadge = document.getElementById('result-severity');
  if (severityBadge) {
    severityBadge.textContent = result.severity;
    severityBadge.className = `badge badge-${result.severity.toLowerCase() === 'critical' ? 'error' : result.severity.toLowerCase() === 'warning' ? 'warning' : 'success'}`;
  }

  // Diagnosis
  updateElement('result-diagnosis', result.diagnosis);

  // Fault codes
  const faultCodesBody = document.getElementById('result-fault-codes');
  if (faultCodesBody && result.faultCodes.length > 0) {
    faultCodesBody.innerHTML = result.faultCodes.map(fault => `
      <tr>
        <td><code>${fault.code}</code></td>
        <td>${fault.description}</td>
        <td><span class="badge badge-${fault.severity.toLowerCase() === 'critical' ? 'error' : 'warning'}">${fault.severity}</span></td>
      </tr>
    `).join('');
  }

  // Predictions
  updateElement('result-days-until', result.daysUntilFailure);
  updateElement('result-repair-cost', result.repairCost);
  updateElement('result-replacement', result.replacementRecommendation);
  updateElement('result-action', result.recommendedAction);

  // Action items
  const actionItemsList = document.getElementById('result-action-items');
  if (actionItemsList && result.actionItems.length > 0) {
    actionItemsList.innerHTML = result.actionItems.map(item => `
      <li>${item}</li>
    `).join('');
  }
}

// ============================================================================
// Reset Workflow
// ============================================================================

function resetWorkflow() {
  ScanState.currentStep = 1;
  ScanState.selectedVehicle = null;
  ScanState.uploadedFile = null;
  ScanState.analysisResult = null;
  ScanState.checklistComplete = false;

  // Reset vehicle select
  const vehicleSelect = document.getElementById('vehicle-select');
  if (vehicleSelect) {
    vehicleSelect.value = '';
  }

  // Hide vehicle details
  const vehicleDetails = document.getElementById('vehicle-details');
  if (vehicleDetails) {
    vehicleDetails.classList.add('hidden');
  }

  // Uncheck all checklist items
  document.querySelectorAll('.checklist-item').forEach(cb => {
    cb.checked = false;
  });

  // Disable next button
  const btnStep2 = document.getElementById('btn-step-2');
  if (btnStep2) {
    btnStep2.disabled = true;
  }

  // Reset upload UI
  resetUploadUI();
}

// ============================================================================
// Utilities
// ============================================================================

function updateElement(id, value) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = value;
  }
}

// Make reset available globally for error handling
window.resetUploadUI = resetUploadUI;
