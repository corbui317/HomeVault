/**
 * Local Filesystem Storage Provider
 * Stores files in ./uploads directory
 */

const fs = require('fs').promises;
const path = require('path');
const { createReadStream } = require('fs');
const { BaseStorageProvider } = require('./StorageService');

class LocalStorageProvider extends BaseStorageProvider {
  constructor() {
    super();
    this.uploadsDir = process.env.UPLOADS_DIR || './uploads';
  }

  /**
   * Ensure uploads directory exists
   */
  async ensureDirectory() {
    try {
      await fs.mkdir(this.uploadsDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create uploads directory:', error);
    }
  }

  /**
   * Upload a file to local filesystem
   */
  async upload(buffer, filename, mimetype) {
    try {
      const filepath = path.join(this.uploadsDir, filename);
      
      // Create directory if it doesn't exist
      await this.ensureDirectory();
      
      // Write file to disk
      await fs.writeFile(filepath, buffer);
      
      console.log(`File uploaded locally: ${filename}`);
      
      // Return relative path (will be served by express.static)
      return `/uploads/${filename}`;
    } catch (error) {
      console.error('Local upload error:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Get URL to access a locally stored file
   */
  async getFileUrl(filename) {
    // For local storage, return the path that express.static serves
    return `/uploads/${filename}`;
  }

  /**
   * Delete a file from local filesystem
   */
  async delete(filename) {
    try {
      const filepath = path.join(this.uploadsDir, filename);
      
      // Check if file exists before deleting
      try {
        await fs.access(filepath);
      } catch {
        console.warn(`File not found for deletion: ${filename}`);
        return false;
      }
      
      await fs.unlink(filepath);
      console.log(`File deleted locally: ${filename}`);
      return true;
    } catch (error) {
      console.error('Local delete error:', error);
      return false;
    }
  }

  /**
   * Check if a file exists
   */
  async exists(filename) {
    try {
      const filepath = path.join(this.uploadsDir, filename);
      await fs.access(filepath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get a readable stream for a file
   */
  async getStream(filename) {
    try {
      const filepath = path.join(this.uploadsDir, filename);
      
      // Check if file exists
      await fs.access(filepath);
      
      return createReadStream(filepath);
    } catch (error) {
      throw new Error(`Failed to get file stream: ${error.message}`);
    }
  }
}

module.exports = LocalStorageProvider;
