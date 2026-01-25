/**
 * Storage Service Factory
 * Creates appropriate storage provider based on configuration
 */

class StorageService {
  static createProvider() {
    const storageType = (process.env.STORAGE_TYPE || 'local').toLowerCase();

    switch (storageType) {
      case 'local':
        return new (require('./LocalStorageProvider'))();
      case 's3':
        return new (require('./S3StorageProvider'))();
      case 's3-compatible':
        return new (require('./S3CompatibleProvider'))();
      default:
        throw new Error(`Unsupported storage type: ${storageType}`);
    }
  }
}

/**
 * Base Storage Provider Interface
 * All storage providers must implement these methods
 */
class BaseStorageProvider {
  /**
   * Upload a file to storage
   * @param {Buffer} buffer - File buffer
   * @param {string} filename - Unique filename for storage
   * @param {string} mimetype - MIME type (e.g., 'image/jpeg')
   * @returns {Promise<string>} - URL or path to access the file
   */
  async upload(buffer, filename, mimetype) {
    throw new Error('upload() must be implemented by subclass');
  }

  /**
   * Get the URL to access a file
   * @param {string} filename - Filename to get URL for
   * @returns {Promise<string>} - URL to access the file
   */
  async getFileUrl(filename) {
    throw new Error('getFileUrl() must be implemented by subclass');
  }

  /**
   * Delete a file from storage
   * @param {string} filename - Filename to delete
   * @returns {Promise<boolean>} - True if deleted successfully
   */
  async delete(filename) {
    throw new Error('delete() must be implemented by subclass');
  }

  /**
   * Check if a file exists in storage
   * @param {string} filename - Filename to check
   * @returns {Promise<boolean>} - True if file exists
   */
  async exists(filename) {
    throw new Error('exists() must be implemented by subclass');
  }

  /**
   * Get a readable stream for a file
   * @param {string} filename - Filename to stream
   * @returns {Promise<Stream>} - Readable stream
   */
  async getStream(filename) {
    throw new Error('getStream() must be implemented by subclass');
  }
}

module.exports = {
  StorageService,
  BaseStorageProvider,
};
