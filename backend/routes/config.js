const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const mongoose = require('mongoose');
const admin = require('firebase-admin');
const { S3Client, HeadBucketCommand, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const {
  loadConfig,
  saveConfig,
  isSetupCompleted,
  markSetupCompleted,
  getFirebaseConfig
} = require('../services/configService');

// Middleware: require auth if Firebase is configured, otherwise allow setup
function optionalAuth(req, res, next) {
  // If Firebase has no apps initialized, allow unauthenticated access (first-time setup)
  if (admin.apps.length === 0 || !isSetupCompleted()) {
    return next();
  }
  const token = req.header("Authorization")?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ msg: "Authentication required" });
  }
  admin.auth().verifyIdToken(token)
    .then(decoded => { req.user = decoded; next(); })
    .catch(() => res.status(401).json({ msg: "Invalid token" }));
}

router.use(optionalAuth);

/**
 * Get setup status
 */
router.get('/status', (req, res) => {
  try {
    const config = loadConfig();
    const firebaseConfig = getFirebaseConfig();

    res.json({
      setupCompleted: config.setupCompleted || false,
      firebaseConfigured: firebaseConfig.configured || false,
      mongoConfigured: !!(config.mongodb && config.mongodb.username),
      version: config.version || '1.0'
    });
  } catch (error) {
    console.error('Error getting status:', error);
    res.json({
      setupCompleted: false,
      firebaseConfigured: false,
      mongoConfigured: false,
      version: '1.0'
    });
  }
});

/**
 * Get Firebase client configuration (public only)
 */
router.get('/firebase', (req, res) => {
  try {
    const firebaseConfig = getFirebaseConfig();

    if (!firebaseConfig.configured || !firebaseConfig.clientConfig) {
      return res.status(404).json({
        configured: false,
        message: 'Firebase not configured. Please complete setup wizard.'
      });
    }

    res.json({
      configured: true,
      config: firebaseConfig.clientConfig
    });
  } catch (error) {
    console.error('Error getting Firebase config:', error);
    res.status(404).json({
      configured: false,
      message: 'Firebase not configured'
    });
  }
});

/**
 * Test MongoDB connection
 */
router.post('/test/mongodb', async (req, res) => {
  const { uri, username, password } = req.body;

  try {
    // Create a test connection
    const testConnection = await mongoose.createConnection(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    // Test the connection
    await testConnection.asPromise();
    
    // Close test connection
    await testConnection.close();

    res.json({
      success: true,
      message: 'MongoDB connection successful',
    });
  } catch (error) {
    console.error('MongoDB test failed:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'MongoDB connection failed',
    });
  }
});

/**
 * Test Firebase service account
 */
router.post('/test/firebase', async (req, res) => {
  const { serviceAccount } = req.body;
  let testApp = null;

  try {
    // Validate service account structure
    if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
      throw new Error('Invalid service account: missing required fields');
    }

    // Try to initialize Firebase (in test mode)
    const testAppName = `test-${Date.now()}`;
    testApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    }, testAppName);

    // Verify by trying to access auth
    await testApp.auth().listUsers(1);

    res.json({
      success: true,
      message: `Firebase service account validated for project: ${serviceAccount.project_id}`,
      projectId: serviceAccount.project_id,
    });
  } catch (error) {
    console.error('Firebase test failed:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Firebase validation failed',
    });
  } finally {
    if (testApp) {
      try { await testApp.delete(); } catch (_) {}
    }
  }
});

/**
 * Test storage configuration
 */
router.post('/test/storage', async (req, res) => {
  const { type, s3, s3Compatible } = req.body;

  try {
    if (type === 's3') {
      // Test AWS S3
      const client = new S3Client({
        region: s3.region,
        credentials: {
          accessKeyId: s3.accessKeyId,
          secretAccessKey: s3.secretAccessKey,
        },
      });

      // Test bucket access
      const command = new HeadBucketCommand({ Bucket: s3.bucketName });
      await client.send(command);

      // Try to write a test file then clean it up
      const testKey = `test-${Date.now()}.txt`;
      const putCommand = new PutObjectCommand({
        Bucket: s3.bucketName,
        Key: testKey,
        Body: Buffer.from('test'),
      });
      await client.send(putCommand);

      // Clean up test file
      const deleteCommand = new DeleteObjectCommand({
        Bucket: s3.bucketName,
        Key: testKey,
      });
      await client.send(deleteCommand);

      res.json({
        success: true,
        message: `AWS S3 bucket '${s3.bucketName}' is accessible`,
      });
    } else if (type === 's3-compatible') {
      // Test S3-compatible storage
      const client = new S3Client({
        region: s3Compatible.region,
        endpoint: s3Compatible.endpoint,
        credentials: {
          accessKeyId: s3Compatible.accessKey,
          secretAccessKey: s3Compatible.secretKey,
        },
        forcePathStyle: true,
        tls: s3Compatible.useSsl,
      });

      // Test bucket access
      const command = new HeadBucketCommand({ Bucket: s3Compatible.bucketName });
      await client.send(command);

      res.json({
        success: true,
        message: `S3-compatible storage '${s3Compatible.bucketName}' is accessible`,
      });
    } else {
      res.json({
        success: true,
        message: 'Local storage configured',
      });
    }
  } catch (error) {
    console.error('Storage test failed:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Storage validation failed',
    });
  }
});

/**
 * Complete setup - save Firebase configuration and mark setup as complete
 */
router.post('/complete-setup', async (req, res) => {
  const { firebase } = req.body;

  try {
    // Validate Firebase configuration
    if (!firebase || !firebase.clientConfig || !firebase.serviceAccount) {
      return res.status(400).json({
        success: false,
        error: 'Firebase configuration is required (clientConfig and serviceAccount)'
      });
    }

    // Load current config
    const config = loadConfig();

    // Update Firebase configuration
    config.firebase = {
      configured: true,
      clientConfig: firebase.clientConfig,
      serviceAccount: firebase.serviceAccount
    };

    // Save configuration (this will encrypt the service account)
    saveConfig(config);

    // Mark setup as completed
    markSetupCompleted();

    res.json({
      success: true,
      message: 'Setup completed successfully. Please restart the application.'
    });
  } catch (error) {
    console.error('Complete setup failed:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to complete setup'
    });
  }
});

/**
 * Save configuration to .env file (backward compatibility)
 */
router.post('/save', async (req, res) => {
  const config = req.body;

  try {
    // Generate .env content
    const envLines = [
      '# HomeVault Environment Configuration',
      '# Generated by Configuration Wizard',
      `# Generated: ${new Date().toISOString()}`,
      '',
      '# MongoDB Configuration',
      `MONGODB_URI=${config.mongodb.uri}`,
      `MONGODB_ROOT_USERNAME=${config.mongodb.username}`,
      `MONGODB_ROOT_PASSWORD=${config.mongodb.password}`,
      '',
      '# Firebase Authentication',
    ];

    if (config.firebase.method === 'inline') {
      envLines.push(`FIREBASE_SERVICE_ACCOUNT_KEY='${config.firebase.serviceAccountJson}'`);
    } else {
      // Save service account to file
      const keyPath = path.join(__dirname, '..', '..', 'firebase-service-account.json');
      await fs.writeFile(keyPath, config.firebase.serviceAccountJson, 'utf8');
      envLines.push(`FIREBASE_SERVICE_ACCOUNT_KEY_PATH=${keyPath}`);
    }

    envLines.push('');
    envLines.push('# Storage Configuration');
    envLines.push(`STORAGE_TYPE=${config.storage.type}`);

    if (config.storage.type === 'local') {
      envLines.push(`UPLOADS_DIR=${config.storage.local.uploadsDir}`);
    } else if (config.storage.type === 's3') {
      envLines.push(`S3_BUCKET_NAME=${config.storage.s3.bucketName}`);
      envLines.push(`AWS_REGION=${config.storage.s3.region}`);
      envLines.push(`AWS_ACCESS_KEY_ID=${config.storage.s3.accessKeyId}`);
      envLines.push(`AWS_SECRET_ACCESS_KEY=${config.storage.s3.secretAccessKey}`);
    } else if (config.storage.type === 's3-compatible') {
      envLines.push(`S3_ENDPOINT=${config.storage.s3Compatible.endpoint}`);
      envLines.push(`S3_BUCKET_NAME=${config.storage.s3Compatible.bucketName}`);
      envLines.push(`S3_ACCESS_KEY=${config.storage.s3Compatible.accessKey}`);
      envLines.push(`S3_SECRET_KEY=${config.storage.s3Compatible.secretKey}`);
      envLines.push(`S3_USE_SSL=${config.storage.s3Compatible.useSsl}`);
      envLines.push(`S3_REGION=${config.storage.s3Compatible.region}`);
    }

    envLines.push('');
    envLines.push('# Server Configuration');
    envLines.push(`BACKEND_PORT=${config.server.backendPort}`);
    envLines.push(`FRONTEND_PORT=${config.server.frontendPort}`);
    envLines.push(`NODE_ENV=${config.server.nodeEnv}`);

    // Write .env file
    const envPath = path.join(__dirname, '..', '..', '.env');
    await fs.writeFile(envPath, envLines.join('\n'), 'utf8');

    // Also write backend .env
    const backendEnvPath = path.join(__dirname, '..', '.env');
    await fs.writeFile(backendEnvPath, envLines.join('\n'), 'utf8');

    res.json({
      success: true,
      message: 'Configuration saved successfully',
      envPath,
    });
  } catch (error) {
    console.error('Save configuration failed:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to save configuration',
    });
  }
});

/**
 * Get current configuration from .env
 */
router.get('/current', async (req, res) => {
  try {
    res.json({
      mongodb: {
        uri: process.env.MONGODB_URI || '',
        username: process.env.MONGODB_ROOT_USERNAME || 'homevault',
        password: '', // Don't send password
      },
      firebase: {
        method: process.env.FIREBASE_SERVICE_ACCOUNT_KEY ? 'inline' : 'file',
        projectId: '', // Extract from service account if needed
      },
      storage: {
        type: process.env.STORAGE_TYPE || 'local',
      },
      server: {
        backendPort: process.env.BACKEND_PORT || '5000',
        frontendPort: process.env.FRONTEND_PORT || '3000',
        nodeEnv: process.env.NODE_ENV || 'development',
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to load configuration',
    });
  }
});

module.exports = router;
