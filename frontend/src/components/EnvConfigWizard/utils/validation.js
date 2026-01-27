// Validation utilities for configuration wizard

const API_BASE = '/api/config';

export const validateConfiguration = {
  /**
   * Validate MongoDB connection
   */
  mongodb: async (config) => {
    try {
      // Basic validation first
      if (!config.uri || !config.username || !config.password) {
        return {
          valid: false,
          error: 'Please fill in all MongoDB connection fields',
        };
      }

      const response = await fetch(`${API_BASE}/test/mongodb`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {
          valid: false,
          error: 'Backend server not responding correctly. Please ensure the backend is running.',
        };
      }

      const result = await response.json();

      if (!response.ok) {
        return {
          valid: false,
          error: result.error || result.message || 'MongoDB connection failed',
        };
      }

      return {
        valid: true,
        message: result.message || 'MongoDB connection successful',
      };
    } catch (error) {
      console.error('MongoDB validation error:', error);
      
      // Provide more specific error messages
      if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
        return {
          valid: false,
          error: 'Cannot connect to backend server. Please ensure the backend is running on port 5000.',
        };
      }
      
      return {
        valid: false,
        error: `Connection error: ${error.message}`,
      };
    }
  },

  /**
   * Validate Firebase service account
   */
  firebase: async (config) => {
    try {
      // Basic validation
      if (!config.serviceAccountJson) {
        return {
          valid: false,
          error: 'Firebase service account JSON is required',
        };
      }

      if (!config.clientConfigJson) {
        return {
          valid: false,
          error: 'Firebase client configuration JSON is required',
        };
      }

      // Validate service account JSON format
      let serviceAccount;
      try {
        serviceAccount = JSON.parse(config.serviceAccountJson);
      } catch (err) {
        return {
          valid: false,
          error: 'Invalid service account JSON format. Please check and try again.',
        };
      }

      // Validate client config JSON format
      let clientConfig;
      try {
        clientConfig = JSON.parse(config.clientConfigJson);
      } catch (err) {
        return {
          valid: false,
          error: 'Invalid client configuration JSON format. Please check and try again.',
        };
      }

      // Validate required fields in service account
      if (serviceAccount.type !== 'service_account') {
        return {
          valid: false,
          error: 'Not a valid service account file. Please download the service account key from Firebase Console.',
        };
      }

      if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
        return {
          valid: false,
          error: 'Service account is missing required fields (project_id, private_key, client_email)',
        };
      }

      // Validate required fields in client config
      if (!clientConfig.apiKey || !clientConfig.projectId || !clientConfig.authDomain) {
        return {
          valid: false,
          error: 'Client config is missing required fields (apiKey, projectId, authDomain)',
        };
      }

      // Test with backend
      const response = await fetch(`${API_BASE}/test/firebase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceAccount }),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {
          valid: false,
          error: 'Backend server not responding correctly. Please ensure the backend is running.',
        };
      }

      const result = await response.json();

      if (!response.ok) {
        return {
          valid: false,
          error: result.error || result.message || 'Firebase validation failed',
        };
      }

      return {
        valid: true,
        message: `Firebase validated successfully for project: ${serviceAccount.project_id}`,
      };
    } catch (error) {
      console.error('Firebase validation error:', error);
      
      if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
        return {
          valid: false,
          error: 'Cannot connect to backend server. Please ensure the backend is running on port 5000.',
        };
      }
      
      return {
        valid: false,
        error: `Validation error: ${error.message}`,
      };
    }
  },

  /**
   * Validate storage configuration
   */
  storage: async (config) => {
    try {
      const { type } = config;

      if (type === 'local') {
        // Local storage is always valid
        return {
          valid: true,
          message: 'Local storage configured successfully',
        };
      }

      // Validate S3 configuration
      if (type === 's3') {
        const { bucketName, region, accessKeyId, secretAccessKey } = config.s3 || {};
        if (!bucketName || !region || !accessKeyId || !secretAccessKey) {
          return {
            valid: false,
            error: 'Please fill in all S3 configuration fields',
          };
        }
      }

      // Validate S3-compatible configuration
      if (type === 's3-compatible') {
        const { endpoint, bucketName, accessKey, secretKey } = config.s3Compatible || {};
        if (!endpoint || !bucketName || !accessKey || !secretKey) {
          return {
            valid: false,
            error: 'Please fill in all S3-compatible storage configuration fields',
          };
        }
      }

      // Test cloud storage with backend
      const response = await fetch(`${API_BASE}/test/storage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {
          valid: false,
          error: 'Backend server not responding correctly. Please ensure the backend is running.',
        };
      }

      const result = await response.json();

      if (!response.ok) {
        return {
          valid: false,
          error: result.error || result.message || 'Storage validation failed',
        };
      }

      return {
        valid: true,
        message: result.message || 'Storage validated successfully',
      };
    } catch (error) {
      console.error('Storage validation error:', error);
      
      if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
        return {
          valid: false,
          error: 'Cannot connect to backend server. Please ensure the backend is running on port 5000.',
        };
      }
      
      return {
        valid: false,
        error: `Validation error: ${error.message}`,
      };
    }
  },
};

/**
 * Helper to generate .env file content from config
 */
export const generateEnvFile = (config) => {
  const lines = [
    '# HomeVault Environment Configuration',
    '# Generated by Configuration Wizard',
    '',
    '# MongoDB Configuration',
    `MONGODB_URI=${config.mongodb.uri}`,
    `MONGODB_ROOT_USERNAME=${config.mongodb.username}`,
    `MONGODB_ROOT_PASSWORD=${config.mongodb.password}`,
    '',
    '# Firebase Authentication',
  ];

  if (config.firebase.method === 'file') {
    lines.push(`FIREBASE_SERVICE_ACCOUNT_KEY_PATH=/path/to/firebase-key.json`);
    lines.push(`# FIREBASE_SERVICE_ACCOUNT_KEY=${config.firebase.serviceAccountJson}`);
  } else {
    lines.push(`FIREBASE_SERVICE_ACCOUNT_KEY='${config.firebase.serviceAccountJson}'`);
  }

  lines.push('');
  lines.push('# Storage Configuration');
  lines.push(`STORAGE_TYPE=${config.storage.type}`);

  if (config.storage.type === 'local') {
    lines.push(`UPLOADS_DIR=${config.storage.local.uploadsDir}`);
  } else if (config.storage.type === 's3') {
    lines.push(`S3_BUCKET_NAME=${config.storage.s3.bucketName}`);
    lines.push(`AWS_REGION=${config.storage.s3.region}`);
    lines.push(`AWS_ACCESS_KEY_ID=${config.storage.s3.accessKeyId}`);
    lines.push(`AWS_SECRET_ACCESS_KEY=${config.storage.s3.secretAccessKey}`);
  } else if (config.storage.type === 's3-compatible') {
    lines.push(`S3_ENDPOINT=${config.storage.s3Compatible.endpoint}`);
    lines.push(`S3_BUCKET_NAME=${config.storage.s3Compatible.bucketName}`);
    lines.push(`S3_ACCESS_KEY=${config.storage.s3Compatible.accessKey}`);
    lines.push(`S3_SECRET_KEY=${config.storage.s3Compatible.secretKey}`);
    lines.push(`S3_USE_SSL=${config.storage.s3Compatible.useSsl}`);
    lines.push(`S3_REGION=${config.storage.s3Compatible.region}`);
  }

  lines.push('');
  lines.push('# Server Configuration');
  lines.push(`BACKEND_PORT=${config.server.backendPort}`);
  lines.push(`FRONTEND_PORT=${config.server.frontendPort}`);
  lines.push(`NODE_ENV=${config.server.nodeEnv}`);

  return lines.join('\n');
};
