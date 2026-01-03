/**
 * Fox Fuel Diagnostics - Process Manager
 * Manages backend and frontend server processes
 */

const { spawn } = require('child_process');
const net = require('net');
const path = require('path');

class ProcessManager {
  constructor(fleetSystemPath) {
    this.fleetSystemPath = fleetSystemPath;
    this.backendProcess = null;
    this.frontendProcess = null;
    this.logs = {
      backend: [],
      frontend: []
    };
    this.maxLogLines = 1000;
  }

  /**
   * Check if a port is in use
   */
  isPortInUse(port) {
    return new Promise((resolve) => {
      const server = net.createServer();

      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          resolve(true);
        } else {
          resolve(false);
        }
      });

      server.once('listening', () => {
        server.close();
        resolve(false);
      });

      server.listen(port);
    });
  }

  /**
   * Wait for a port to become available
   */
  async waitForPort(port, timeout = 30000) {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const inUse = await this.isPortInUse(port);
      if (inUse) {
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return false;
  }

  /**
   * Start the backend server
   */
  async startBackend() {
    console.log('[ProcessManager] Starting backend server...');

    // Check if already running
    const running = await this.isPortInUse(3000);
    if (running) {
      console.log('[ProcessManager] Backend already running on port 3000');
      return true;
    }

    return new Promise((resolve, reject) => {
      try {
        // Use npm.cmd on Windows
        const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

        this.backendProcess = spawn(npm, ['start'], {
          cwd: this.fleetSystemPath,
          shell: true,
          windowsHide: true,
          env: { ...process.env }
        });

        // Capture stdout
        this.backendProcess.stdout.on('data', (data) => {
          const message = data.toString().trim();
          this.addLog('backend', message);
          console.log(`[Backend] ${message}`);

          // Check for server ready
          if (message.includes('listening') || message.includes('started') || message.includes(':3000')) {
            resolve(true);
          }
        });

        // Capture stderr
        this.backendProcess.stderr.on('data', (data) => {
          const message = data.toString().trim();
          this.addLog('backend', `[ERROR] ${message}`);
          console.error(`[Backend] ${message}`);
        });

        // Handle exit
        this.backendProcess.on('exit', (code) => {
          console.log(`[ProcessManager] Backend exited with code ${code}`);
          this.backendProcess = null;
        });

        // Handle error
        this.backendProcess.on('error', (error) => {
          console.error('[ProcessManager] Backend process error:', error);
          reject(error);
        });

        // Set timeout for startup
        setTimeout(() => {
          this.isPortInUse(3000).then(running => {
            if (running) {
              resolve(true);
            }
          });
        }, 10000);

      } catch (error) {
        console.error('[ProcessManager] Failed to start backend:', error);
        reject(error);
      }
    });
  }

  /**
   * Start the frontend server
   */
  async startFrontend() {
    console.log('[ProcessManager] Starting frontend server...');

    // Check if already running
    const running = await this.isPortInUse(5174);
    if (running) {
      console.log('[ProcessManager] Frontend already running on port 5174');
      return true;
    }

    return new Promise((resolve, reject) => {
      try {
        const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

        this.frontendProcess = spawn(npm, ['run', 'start:frontend'], {
          cwd: this.fleetSystemPath,
          shell: true,
          windowsHide: true,
          env: { ...process.env }
        });

        // Capture stdout
        this.frontendProcess.stdout.on('data', (data) => {
          const message = data.toString().trim();
          this.addLog('frontend', message);
          console.log(`[Frontend] ${message}`);

          // Check for server ready
          if (message.includes('Local:') || message.includes(':5174') || message.includes('ready')) {
            resolve(true);
          }
        });

        // Capture stderr
        this.frontendProcess.stderr.on('data', (data) => {
          const message = data.toString().trim();
          this.addLog('frontend', `[ERROR] ${message}`);
          console.error(`[Frontend] ${message}`);
        });

        // Handle exit
        this.frontendProcess.on('exit', (code) => {
          console.log(`[ProcessManager] Frontend exited with code ${code}`);
          this.frontendProcess = null;
        });

        // Handle error
        this.frontendProcess.on('error', (error) => {
          console.error('[ProcessManager] Frontend process error:', error);
          reject(error);
        });

        // Set timeout for startup
        setTimeout(() => {
          this.isPortInUse(5174).then(running => {
            if (running) {
              resolve(true);
            }
          });
        }, 15000);

      } catch (error) {
        console.error('[ProcessManager] Failed to start frontend:', error);
        reject(error);
      }
    });
  }

  /**
   * Stop the backend server
   */
  async stopBackend() {
    console.log('[ProcessManager] Stopping backend server...');

    if (this.backendProcess) {
      return new Promise((resolve) => {
        this.backendProcess.on('exit', () => {
          this.backendProcess = null;
          resolve(true);
        });

        // Send SIGTERM (graceful shutdown)
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', this.backendProcess.pid, '/f', '/t']);
        } else {
          this.backendProcess.kill('SIGTERM');
        }

        // Force kill after timeout
        setTimeout(() => {
          if (this.backendProcess) {
            this.backendProcess.kill('SIGKILL');
          }
          resolve(true);
        }, 5000);
      });
    }

    return true;
  }

  /**
   * Stop the frontend server
   */
  async stopFrontend() {
    console.log('[ProcessManager] Stopping frontend server...');

    if (this.frontendProcess) {
      return new Promise((resolve) => {
        this.frontendProcess.on('exit', () => {
          this.frontendProcess = null;
          resolve(true);
        });

        // Send SIGTERM (graceful shutdown)
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', this.frontendProcess.pid, '/f', '/t']);
        } else {
          this.frontendProcess.kill('SIGTERM');
        }

        // Force kill after timeout
        setTimeout(() => {
          if (this.frontendProcess) {
            this.frontendProcess.kill('SIGKILL');
          }
          resolve(true);
        }, 5000);
      });
    }

    return true;
  }

  /**
   * Stop all servers
   */
  async stopAll() {
    console.log('[ProcessManager] Stopping all servers...');
    await Promise.all([
      this.stopBackend(),
      this.stopFrontend()
    ]);
    console.log('[ProcessManager] All servers stopped');
  }

  /**
   * Restart backend
   */
  async restartBackend() {
    await this.stopBackend();
    await new Promise(resolve => setTimeout(resolve, 2000));
    return this.startBackend();
  }

  /**
   * Restart frontend
   */
  async restartFrontend() {
    await this.stopFrontend();
    await new Promise(resolve => setTimeout(resolve, 2000));
    return this.startFrontend();
  }

  /**
   * Restart all servers
   */
  async restartAll() {
    await this.stopAll();
    await new Promise(resolve => setTimeout(resolve, 2000));
    await this.startBackend();
    await this.startFrontend();
  }

  /**
   * Add log entry
   */
  addLog(type, message) {
    const entry = {
      timestamp: new Date().toISOString(),
      message
    };

    this.logs[type].push(entry);

    // Trim logs if needed
    if (this.logs[type].length > this.maxLogLines) {
      this.logs[type] = this.logs[type].slice(-this.maxLogLines);
    }
  }

  /**
   * Get logs
   */
  getLogs(type = 'all', limit = 100) {
    if (type === 'all') {
      const combined = [
        ...this.logs.backend.map(l => ({ ...l, source: 'backend' })),
        ...this.logs.frontend.map(l => ({ ...l, source: 'frontend' }))
      ];
      combined.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      return combined.slice(-limit);
    }

    return (this.logs[type] || []).slice(-limit);
  }

  /**
   * Get server status
   */
  async getStatus() {
    const [backendRunning, frontendRunning] = await Promise.all([
      this.isPortInUse(3000),
      this.isPortInUse(5174)
    ]);

    return {
      backend: {
        running: backendRunning,
        port: 3000,
        pid: this.backendProcess?.pid || null
      },
      frontend: {
        running: frontendRunning,
        port: 5174,
        pid: this.frontendProcess?.pid || null
      }
    };
  }
}

module.exports = ProcessManager;
