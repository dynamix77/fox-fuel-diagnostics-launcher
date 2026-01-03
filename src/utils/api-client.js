/**
 * Fox Fuel Diagnostics - API Client
 * Handles all communication with the backend API
 */

const axios = require('axios');

class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('[ApiClient] Request failed:', error.message);
        throw error;
      }
    );
  }

  /**
   * GET request
   */
  async get(endpoint) {
    try {
      const response = await this.client.get(endpoint);
      return response.data;
    } catch (error) {
      console.error(`[ApiClient] GET ${endpoint} failed:`, error.message);
      throw error;
    }
  }

  /**
   * POST request
   */
  async post(endpoint, data = {}) {
    try {
      const response = await this.client.post(endpoint, data);
      return response.data;
    } catch (error) {
      console.error(`[ApiClient] POST ${endpoint} failed:`, error.message);
      throw error;
    }
  }

  /**
   * PUT request
   */
  async put(endpoint, data = {}) {
    try {
      const response = await this.client.put(endpoint, data);
      return response.data;
    } catch (error) {
      console.error(`[ApiClient] PUT ${endpoint} failed:`, error.message);
      throw error;
    }
  }

  /**
   * DELETE request
   */
  async delete(endpoint) {
    try {
      const response = await this.client.delete(endpoint);
      return response.data;
    } catch (error) {
      console.error(`[ApiClient] DELETE ${endpoint} failed:`, error.message);
      throw error;
    }
  }

  /**
   * Upload file
   */
  async uploadFile(endpoint, filePath, onProgress = null) {
    const fs = require('fs');
    const path = require('path');
    const FormData = require('form-data');

    try {
      const form = new FormData();
      const fileStream = fs.createReadStream(filePath);
      const fileName = path.basename(filePath);

      form.append('file', fileStream, fileName);

      const config = {
        headers: {
          ...form.getHeaders()
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      };

      if (onProgress) {
        config.onUploadProgress = (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        };
      }

      const response = await this.client.post(endpoint, form, config);
      return response.data;
    } catch (error) {
      console.error(`[ApiClient] Upload to ${endpoint} failed:`, error.message);
      throw error;
    }
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      const response = await this.get('/api/v1/health');
      return {
        healthy: true,
        ...response
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message
      };
    }
  }

  /**
   * Get vehicles
   */
  async getVehicles() {
    return this.get('/api/v1/vehicles');
  }

  /**
   * Get alerts
   */
  async getAlerts(options = {}) {
    const params = new URLSearchParams();
    if (options.severity) params.append('severity', options.severity);
    if (options.limit) params.append('limit', options.limit);
    if (options.status) params.append('status', options.status);

    const query = params.toString();
    return this.get(`/api/v1/alerts${query ? '?' + query : ''}`);
  }

  /**
   * Get predictions
   */
  async getPredictions() {
    return this.get('/api/v1/predictions');
  }

  /**
   * Get health scores
   */
  async getHealthScores() {
    return this.get('/api/v1/health-scores');
  }

  /**
   * Get maintenance schedule
   */
  async getMaintenanceSchedule(days = 30) {
    return this.get(`/api/v1/maintenance?days=${days}`);
  }

  /**
   * Upload scan
   */
  async uploadScan(filePath, vehicleNumber, onProgress = null) {
    return this.uploadFile('/api/v1/scans/upload', filePath, onProgress);
  }

  /**
   * Get jobs
   */
  async getJobs() {
    return this.get('/api/v1/jobs');
  }

  /**
   * Run job
   */
  async runJob(jobName) {
    return this.post(`/api/v1/jobs/${jobName}/run`);
  }

  /**
   * Get logs
   */
  async getLogs(filter = 'all', limit = 100) {
    return this.get(`/api/v1/logs?filter=${filter}&limit=${limit}`);
  }

  /**
   * Export report
   */
  async exportReport(type, format) {
    return this.get(`/api/v1/reports/${type}/export?format=${format}`);
  }
}

module.exports = ApiClient;
