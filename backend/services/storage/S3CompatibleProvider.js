/**
 * S3-Compatible Storage Provider
 * Supports MinIO, DigitalOcean Spaces, Backblaze B2, Wasabi, etc.
 */

const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { BaseStorageProvider } = require('./StorageService');
const fs = require('fs');

/**
 * Read S3-compatible credentials from Docker secrets file
 * Expected format:
 *   S3_ACCESS_KEY=...
 *   S3_SECRET_KEY=...
 */
const readS3CredentialsFromSecret = () => {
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
      // Support both AWS-style and S3-compatible-style keys
      const accessKey = credentials.S3_ACCESS_KEY || credentials.AWS_ACCESS_KEY_ID;
      const secretKey = credentials.S3_SECRET_KEY || credentials.AWS_SECRET_ACCESS_KEY;
      if (accessKey && secretKey) {
        return { accessKey, secretKey };
      }
    }
  } catch (err) {
    console.warn('Could not read S3 credentials from secret:', err.message);
  }
  return null;
};

class S3CompatibleProvider extends BaseStorageProvider {
  constructor() {
    super();

    // Validate required environment variables
    const requiredEnvVars = ['S3_ENDPOINT', 'S3_BUCKET_NAME'];
    const missing = requiredEnvVars.filter(v => !process.env[v]);
    if (missing.length > 0) {
      throw new Error(`Missing S3-compatible configuration: ${missing.join(', ')}`);
    }

    this.endpoint = process.env.S3_ENDPOINT;
    this.bucketName = process.env.S3_BUCKET_NAME;
    this.region = process.env.S3_REGION || 'us-east-1';
    this.useSSL = process.env.S3_USE_SSL !== 'false';

    // Get credentials from Docker secret or environment variables
    const secretCredentials = readS3CredentialsFromSecret();
    const accessKey = secretCredentials?.accessKey || process.env.S3_ACCESS_KEY;
    const secretKey = secretCredentials?.secretKey || process.env.S3_SECRET_KEY;

    if (!accessKey || !secretKey) {
      throw new Error('S3 credentials not configured. Set S3_ACCESS_KEY and S3_SECRET_KEY or mount Docker secret at /run/secrets/aws_credentials');
    }

    // Initialize S3 client with custom endpoint
    this.s3Client = new S3Client({
      region: this.region,
      endpoint: this.endpoint,
      credentials: {
        accessKeyId: accessKey,
        secretAccessKey: secretKey,
      },
      forcePathStyle: true,
      tls: this.useSSL,
    });

    console.log(`S3-compatible storage initialized: ${this.endpoint}`);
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
      console.log(`File uploaded to S3-compatible storage: ${filename}`);
      
      return filename;
    } catch (error) {
      console.error('S3-compatible upload error:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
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
      console.error('S3-compatible getFileUrl error:', error);
      throw new Error(`Failed to get file URL: ${error.message}`);
    }
  }

  async delete(filename) {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: filename,
      });

      await this.s3Client.send(command);
      console.log(`File deleted from S3-compatible storage: ${filename}`);
      return true;
    } catch (error) {
      console.error('S3-compatible delete error:', error);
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
      console.error('S3-compatible exists check error:', error);
      return false;
    }
  }

  async getStream(filename) {
    throw new Error('Direct streaming not supported for S3-compatible storage. Use getFileUrl() instead.');
  }

  /**
   * Clean up S3 client resources
   * Should be called on application shutdown to prevent memory leaks
   */
  destroy() {
    if (this.s3Client) {
      this.s3Client.destroy();
      this.s3Client = null;
      console.log('S3-compatible storage provider destroyed');
    }
  }
}

module.exports = S3CompatibleProvider;