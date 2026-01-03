/**
 * Fox Fuel Diagnostics - File Watcher
 * Monitors scan folder for new JPRO PDF exports and auto-uploads them
 */

const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');

class FileWatcher {
  constructor(scansFolder, backupsFolder, options = {}) {
    this.scansFolder = scansFolder;
    this.backupsFolder = backupsFolder;
    this.watcher = null;
    this.processingFiles = new Set();
    this.pendingFiles = [];

    // Callbacks
    this.onFileDetected = options.onFileDetected || (() => {});
    this.onUploadProgress = options.onUploadProgress || (() => {});
    this.onUploadComplete = options.onUploadComplete || (() => {});
    this.onUploadError = options.onUploadError || (() => {});

    // API client
    this.apiClient = options.apiClient;

    // Settings
    this.autoUploadDelay = options.autoUploadDelay || 2000; // Wait for file to finish writing
  }

  /**
   * Start watching the scans folder
   */
  start() {
    console.log(`[FileWatcher] Starting to watch: ${this.scansFolder}`);

    // Ensure folders exist
    this.ensureFoldersExist();

    // Initialize watcher
    this.watcher = chokidar.watch(this.scansFolder, {
      ignored: /(^|[\/\\])\../, // Ignore hidden files
      persistent: true,
      ignoreInitial: true, // Don't trigger for existing files
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100
      }
    });

    // Handle new files
    this.watcher.on('add', (filePath) => this.handleNewFile(filePath));

    // Handle errors
    this.watcher.on('error', (error) => {
      console.error('[FileWatcher] Error:', error);
    });

    // Handle ready
    this.watcher.on('ready', () => {
      console.log('[FileWatcher] Ready and watching for new files');
    });
  }

  /**
   * Stop watching
   */
  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
      console.log('[FileWatcher] Stopped watching');
    }
  }

  /**
   * Ensure required folders exist
   */
  ensureFoldersExist() {
    for (const folder of [this.scansFolder, this.backupsFolder]) {
      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
        console.log(`[FileWatcher] Created folder: ${folder}`);
      }
    }
  }

  /**
   * Handle new file detected
   */
  async handleNewFile(filePath) {
    const fileName = path.basename(filePath);
    const ext = path.extname(filePath).toLowerCase();

    // Only process PDF files
    if (ext !== '.pdf') {
      console.log(`[FileWatcher] Ignoring non-PDF file: ${fileName}`);
      return;
    }

    // Skip if already processing
    if (this.processingFiles.has(filePath)) {
      return;
    }

    console.log(`[FileWatcher] New PDF detected: ${fileName}`);

    // Mark as processing
    this.processingFiles.add(filePath);
    this.pendingFiles.push({
      filePath,
      fileName,
      status: 'pending',
      progress: 0
    });

    // Notify listeners
    this.onFileDetected(filePath, fileName);

    // Auto-upload after delay
    setTimeout(() => this.uploadFile(filePath), this.autoUploadDelay);
  }

  /**
   * Upload a file to the backend
   */
  async uploadFile(filePath) {
    const fileName = path.basename(filePath);

    // Check if file still exists
    if (!fs.existsSync(filePath)) {
      console.error(`[FileWatcher] File not found: ${filePath}`);
      this.processingFiles.delete(filePath);
      this.onUploadError(fileName, new Error('File not found'));
      return;
    }

    // Parse vehicle number from filename
    const vehicleInfo = this.parseFileName(fileName);

    console.log(`[FileWatcher] Uploading: ${fileName} (Vehicle: ${vehicleInfo.vehicleNumber})`);

    try {
      // Update status
      this.updatePendingFile(filePath, { status: 'uploading', progress: 0 });

      // Upload to backend
      const result = await this.apiClient.uploadFile(
        '/api/v1/scans/upload',
        filePath,
        (progress) => {
          this.updatePendingFile(filePath, { progress });
          this.onUploadProgress(fileName, progress);
        }
      );

      // Upload complete
      this.updatePendingFile(filePath, { status: 'complete', progress: 100 });
      console.log(`[FileWatcher] Upload complete: ${fileName}`);

      // Move to backups folder
      await this.moveToBackups(filePath);

      // Notify listeners
      this.onUploadComplete(fileName, result);

    } catch (error) {
      console.error(`[FileWatcher] Upload failed: ${fileName}`, error);
      this.updatePendingFile(filePath, { status: 'error', error: error.message });
      this.onUploadError(fileName, error);
    } finally {
      this.processingFiles.delete(filePath);
    }
  }

  /**
   * Parse vehicle number from filename
   * Supports formats: Vehicle_1108_2026-01-06.pdf, 1108_scan.pdf, etc.
   */
  parseFileName(fileName) {
    // Try various patterns
    const patterns = [
      /vehicle[_-]?(\d+)/i,           // Vehicle_1108, Vehicle-1108, Vehicle1108
      /^(\d+)[_-]/,                    // 1108_...
      /[_-](\d+)[_-]?\d{4}/,           // ..._1108_2026 or _1108-2026
      /(\d{3,4})/                      // Any 3-4 digit number
    ];

    for (const pattern of patterns) {
      const match = fileName.match(pattern);
      if (match) {
        return {
          vehicleNumber: match[1],
          scanDate: this.extractDate(fileName) || new Date().toISOString().split('T')[0]
        };
      }
    }

    return {
      vehicleNumber: 'Unknown',
      scanDate: new Date().toISOString().split('T')[0]
    };
  }

  /**
   * Extract date from filename
   */
  extractDate(fileName) {
    // Try YYYY-MM-DD or YYYY_MM_DD
    const dateMatch = fileName.match(/(\d{4})[_-](\d{2})[_-](\d{2})/);
    if (dateMatch) {
      return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
    }

    // Try MM-DD-YYYY or MM_DD_YYYY
    const usDateMatch = fileName.match(/(\d{2})[_-](\d{2})[_-](\d{4})/);
    if (usDateMatch) {
      return `${usDateMatch[3]}-${usDateMatch[1]}-${usDateMatch[2]}`;
    }

    return null;
  }

  /**
   * Move file to backups folder
   */
  async moveToBackups(filePath) {
    const fileName = path.basename(filePath);
    const backupPath = path.join(this.backupsFolder, fileName);

    try {
      // If file exists in backups, add timestamp
      let finalPath = backupPath;
      if (fs.existsSync(backupPath)) {
        const timestamp = Date.now();
        const ext = path.extname(fileName);
        const baseName = path.basename(fileName, ext);
        finalPath = path.join(this.backupsFolder, `${baseName}_${timestamp}${ext}`);
      }

      // Move file
      fs.renameSync(filePath, finalPath);
      console.log(`[FileWatcher] Moved to backups: ${finalPath}`);
    } catch (error) {
      console.error(`[FileWatcher] Failed to move to backups:`, error);
      // Don't throw - upload was successful
    }
  }

  /**
   * Update pending file status
   */
  updatePendingFile(filePath, updates) {
    const index = this.pendingFiles.findIndex(f => f.filePath === filePath);
    if (index !== -1) {
      this.pendingFiles[index] = { ...this.pendingFiles[index], ...updates };
    }
  }

  /**
   * Get pending files
   */
  getPendingFiles() {
    return [...this.pendingFiles];
  }

  /**
   * Get processing files count
   */
  getProcessingCount() {
    return this.processingFiles.size;
  }

  /**
   * Check if watching
   */
  isWatching() {
    return this.watcher !== null;
  }
}

module.exports = FileWatcher;
