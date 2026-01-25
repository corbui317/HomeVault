/**
 * AWS S3 Storage Provider
 * Stores files in AWS S3 bucket
 */

const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { BaseStorageProvider } = require('./StorageService');
const fs = require('fs');
const path = require('path');

/**
 * Read AWS credentials from Docker secrets file
 * Expected format:
 *   AWS_ACCESS_KEY_ID=...
 *   AWS_SECRET_ACCESS_KEY=...
 */
const readAwsCredentialsFromSecret = () => {
  const secretPath = '/run/secrets/aws_credentials';
  try {
    if (fs.existsSync(secretPath)) {
      const content = fs.readFileSync(secretPath, 'utf8');
      const credentials = {};
      content.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value) {
          credentials[key.trim()] = value.trim();
        }
      });
      if (credentials.AWS_ACCESS_KEY_ID && credentials.AWS_SECRET_ACCESS_KEY) {
        return credentials;
      }
    }
  } catch (err) {
    console.warn('Could not read AWS credentials from secret:', err.message);
  }
  return null;
};

class S3StorageProvider extends BaseStorageProvider {
  constructor() {
    super();

    // Validate required environment variables
    const requiredEnvVars = ['S3_BUCKET_NAME', 'AWS_REGION'];
    const missing = requiredEnvVars.filter(v => !process.env[v]);
    if (missing.length > 0) {
      throw new Error(`Missing S3 configuration: ${missing.join(', ')}`);
    }

    this.bucketName = process.env.S3_BUCKET_NAME;
    this.region = process.env.AWS_REGION;

    // Get credentials from Docker secret or environment variables
    const secretCredentials = readAwsCredentialsFromSecret();
    const accessKeyId = secretCredentials?.AWS_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = secretCredentials?.AWS_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;

    if (!accessKeyId || !secretAccessKey) {
      throw new Error('AWS credentials not configured. Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY or mount Docker secret at /run/secrets/aws_credentials');
    }

    // Initialize S3 client
    this.s3Client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    console.log(`S3 storage initialized for bucket: ${this.bucketName} in ${this.region}`);
  }

  async upload(buffer, filename, mimetype) {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
        Body: buffer,
        ContentType: mimetype,
      });

      await this.s3Client.send(command);
      console.log(`File uploaded to S3: ${filename}`);
      
      return filename;
    } catch (error) {
      console.error('S3 upload error:', error);
      throw new Error(`Failed to upload file to S3: ${error.message}`);
    }
  }

  async getFileUrl(filename) {
    try {
      // Verify file exists
      await this.s3Client.send(new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
      }));

      // Generate presigned GET URL for downloading
      const presignedUrl = await getSignedUrl(
        this.s3Client,
        new GetObjectCommand({
          Bucket: this.bucketName,
          Key: filename,
        }),
        { expiresIn: 3600 }
      );

      return presignedUrl;
    } catch (error) {
      console.error('S3 getFileUrl error:', error);
      throw new Error(`Failed to get S3 file URL: ${error.message}`);
    }
  }

  async delete(filename) {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
      });

      await this.s3Client.send(command);
      console.log(`File deleted from S3: ${filename}`);
      return true;
    } catch (error) {
      console.error('S3 delete error:', error);
      return false;
    }
  }

  async exists(filename) {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
      });

      await this.s3Client.send(command);
      return true;
    } catch (error) {
      if (error.name === 'NotFound') {
        return false;
      }
      console.error('S3 exists check error:', error);
      return false;
    }
  }

  async getStream(filename) {
    throw new Error('Direct streaming not supported for S3. Use getFileUrl() instead.');
  }

  /**
   * Clean up S3 client resources
   * Should be called on application shutdown to prevent memory leaks
   */
  destroy() {
    if (this.s3Client) {
      this.s3Client.destroy();
      this.s3Client = null;
      console.log('S3 storage provider destroyed');
    }
  }
}

module.exports = S3StorageProvider;