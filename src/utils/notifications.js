/**
 * Fox Fuel Diagnostics - Notifications
 * Windows toast notifications
 */

const { Notification, nativeImage } = require('electron');
const path = require('path');

class Notifications {
  constructor() {
    this.enabled = true;
    this.iconPath = path.join(__dirname, '..', '..', 'public', 'icon.ico');
  }

  /**
   * Check if notifications are supported
   */
  isSupported() {
    return Notification.isSupported();
  }

  /**
   * Enable notifications
   */
  enable() {
    this.enabled = true;
  }

  /**
   * Disable notifications
   */
  disable() {
    this.enabled = false;
  }

  /**
   * Show a notification
   * @param {string} title - Notification title
   * @param {string} body - Notification body
   * @param {string} type - Type: 'info', 'success', 'warning', 'error'
   * @param {Object} options - Additional options
   */
  show(title, body, type = 'info', options = {}) {
    if (!this.enabled || !this.isSupported()) {
      console.log(`[Notifications] ${type.toUpperCase()}: ${title} - ${body}`);
      return null;
    }

    try {
      // Get icon based on type
      let icon;
      try {
        icon = nativeImage.createFromPath(this.iconPath);
      } catch (e) {
        icon = null;
      }

      const notification = new Notification({
        title: `Fox Fuel Diagnostics - ${title}`,
        body: body,
        icon: icon,
        silent: options.silent || false,
        urgency: this.getUrgency(type),
        timeoutType: options.persistent ? 'never' : 'default',
        ...options
      });

      // Handle click
      if (options.onClick) {
        notification.on('click', options.onClick);
      }

      // Handle close
      if (options.onClose) {
        notification.on('close', options.onClose);
      }

      // Show the notification
      notification.show();

      console.log(`[Notifications] Shown: ${title}`);
      return notification;
    } catch (error) {
      console.error('[Notifications] Failed to show notification:', error);
      return null;
    }
  }

  /**
   * Get urgency level based on type
   */
  getUrgency(type) {
    switch (type) {
      case 'critical':
      case 'error':
        return 'critical';
      case 'warning':
        return 'normal';
      case 'success':
      case 'info':
      default:
        return 'low';
    }
  }

  /**
   * Show scan uploaded notification
   */
  showScanUploaded(vehicleNumber, healthScore) {
    const severity = healthScore < 30 ? 'CRITICAL' : healthScore < 60 ? 'WARNING' : 'GOOD';
    const type = severity === 'CRITICAL' ? 'error' : severity === 'WARNING' ? 'warning' : 'success';

    return this.show(
      'Scan Uploaded',
      `Vehicle ${vehicleNumber} - Health ${healthScore}/100 - ${severity}`,
      type
    );
  }

  /**
   * Show analysis complete notification
   */
  showAnalysisComplete(vehicleNumber, summary) {
    return this.show(
      'Analysis Complete',
      `Vehicle ${vehicleNumber}: ${summary}`,
      'info'
    );
  }

  /**
   * Show alert created notification
   */
  showAlertCreated(severity, vehicleNumber, message) {
    const type = severity === 'CRITICAL' ? 'error' : severity === 'WARNING' ? 'warning' : 'info';

    return this.show(
      `${severity} Alert`,
      `Vehicle ${vehicleNumber}: ${message}`,
      type
    );
  }

  /**
   * Show job complete notification
   */
  showJobComplete(jobName, success = true) {
    return this.show(
      success ? 'Job Complete' : 'Job Failed',
      `${jobName} ${success ? 'completed successfully' : 'failed'}`,
      success ? 'success' : 'error'
    );
  }

  /**
   * Show system status notification
   */
  showSystemStatus(status, message) {
    const type = status === 'error' ? 'error' : status === 'warning' ? 'warning' : 'info';

    return this.show(
      'System Status',
      message,
      type
    );
  }

  /**
   * Show file detected notification
   */
  showFileDetected(fileName) {
    return this.show(
      'New Scan Detected',
      `${fileName} - Processing...`,
      'info'
    );
  }

  /**
   * Show upload progress notification
   */
  showUploadProgress(fileName, progress) {
    return this.show(
      'Uploading Scan',
      `${fileName}: ${progress}%`,
      'info',
      { silent: true }
    );
  }

  /**
   * Show upload error notification
   */
  showUploadError(fileName, error) {
    return this.show(
      'Upload Failed',
      `${fileName}: ${error}`,
      'error'
    );
  }
}

module.exports = Notifications;
