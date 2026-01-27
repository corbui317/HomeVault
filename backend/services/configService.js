const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Use a more appropriate config directory
// In development: ./config in project root
// In production: /config or CONFIG_DIR env variable
const CONFIG_DIR = process.env.CONFIG_DIR || path.join(__dirname, '..', '..', 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'homevault.json');
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';

// Ensure config directory exists on module load
try {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
    console.log(`Created config directory: ${CONFIG_DIR}`);
  }
} catch (error) {
  console.error(`Warning: Could not create config directory: ${error.message}`);
}

// In-memory cache
let configCache = null;

/**
 * Generate a secure random string
 * @param {number} bytes - Number of random bytes
 * @returns {string} - Hex-encoded random string
 */
function generateSecureRandom(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Encrypt a string using AES-256-GCM
 * @param {string} text - Text to encrypt
 * @param {string} encryptionKey - 64-char hex string (32 bytes)
 * @returns {object} - Object with iv, data, and tag
 */
function encrypt(text, encryptionKey) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, Buffer.from(encryptionKey, 'hex'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  return {
    iv: iv.toString('hex'),
    data: encrypted,
    tag: authTag.toString('hex')
  };
}

/**
 * Decrypt a string using AES-256-GCM
 * @param {object} encrypted - Object with iv, data, and tag
 * @param {string} encryptionKey - 64-char hex string (32 bytes)
 * @returns {string} - Decrypted text
 */
function decrypt(encrypted, encryptionKey) {
  const decipher = crypto.createDecipheriv(
    ENCRYPTION_ALGORITHM,
    Buffer.from(encryptionKey, 'hex'),
    Buffer.from(encrypted.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(encrypted.tag, 'hex'));

  let decrypted = decipher.update(encrypted.data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Create default configuration
 * @returns {object} - Default configuration
 */
function createDefaultConfig() {
  const randomUser = `homevault_${generateSecureRandom(8)}`;
  const randomPassword = generateSecureRandom(32);

  return {
    version: '1.0',
    setupCompleted: false,
    createdAt: new Date().toISOString(),
    completedAt: null,

    mongodb: {
      username: randomUser,
      password: randomPassword,
      database: 'homevault',
      host: process.env.MONGODB_HOST || 'mongo',
      port: process.env.MONGODB_PORT || '27017'
    },

    security: {
      jwtSecret: generateSecureRandom(64),
      encryptionKey: generateSecureRandom(64)
    },

    storage: {
      provider: 'local',
      localPath: process.env.UPLOADS_DIR || '/uploads',
      maxFileSize: '100MB'
    },

    firebase: {
      configured: false,
      clientConfig: null,
      serviceAccount: null
    },

    server: {
      backendPort: process.env.BACKEND_PORT || '5000',
      frontendPort: process.env.FRONTEND_PORT || '3000',
      clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000'
    }
  };
}

/**
 * Load configuration from file or return default
 * @returns {object} - Configuration object
 */
function loadConfig() {
  // Return cached config if available
  if (configCache) {
    return JSON.parse(JSON.stringify(configCache)); // Return deep copy
  }

  try {
    // Check if config file exists
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
      const config = JSON.parse(raw);

      // Decrypt sensitive fields if needed
      if (config.firebase?.serviceAccount?.encrypted) {
        try {
          const decrypted = decrypt(config.firebase.serviceAccount.data, config.security.encryptionKey);
          config.firebase.serviceAccount = JSON.parse(decrypted);
        } catch (error) {
          console.error('Failed to decrypt service account:', error.message);
          // Keep encrypted version as-is if decryption fails
        }
      }

      configCache = config;
      return JSON.parse(JSON.stringify(configCache)); // Return deep copy
    }
  } catch (error) {
    console.error('Error loading configuration:', error.message);
  }

  // Return default config if file doesn't exist
  return createDefaultConfig();
}

/**
 * Save configuration to file
 * @param {object} config - Configuration object to save
 */
function saveConfig(config) {
  try {
    // Ensure config directory exists with proper permissions
    if (!fs.existsSync(CONFIG_DIR)) {
      fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
      console.log(`Created config directory: ${CONFIG_DIR}`);
    }

    // Ensure security.encryptionKey exists
    if (!config.security) {
      config.security = {
        jwtSecret: generateSecureRandom(64),
        encryptionKey: generateSecureRandom(64)
      };
    } else if (!config.security.encryptionKey) {
      config.security.encryptionKey = generateSecureRandom(64);
    }

    // Create a copy for encryption
    const configToSave = JSON.parse(JSON.stringify(config));

    // Encrypt sensitive service account data before saving
    if (configToSave.firebase?.serviceAccount && !configToSave.firebase.serviceAccount.encrypted) {
      try {
        const serviceAccountJson = JSON.stringify(configToSave.firebase.serviceAccount);
        const encrypted = encrypt(serviceAccountJson, configToSave.security.encryptionKey);
        configToSave.firebase.serviceAccount = {
          encrypted: true,
          data: encrypted
        };
      } catch (error) {
        console.error('Failed to encrypt service account:', error.message);
        // If encryption fails, save unencrypted (not ideal but better than data loss)
      }
    }

    // Write config file with restricted permissions
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(configToSave, null, 2), 'utf8');
    
    // Set restrictive permissions (read/write for owner only)
    try {
      fs.chmodSync(CONFIG_FILE, 0o600);
    } catch (chmodError) {
      console.warn('Could not set file permissions:', chmodError.message);
    }

    // Invalidate cache so next read gets fresh data
    configCache = null;

    console.log('Configuration saved successfully to', CONFIG_FILE);
  } catch (error) {
    console.error('Failed to save configuration:', error.message);
    throw new Error(`Configuration save failed: ${error.message}`);
  }
}

/**
 * Update a specific config section
 * @param {string} section - Section name (e.g., 'firebase', 'storage')
 * @param {object} updates - Updates to merge into the section
 */
function updateConfig(section, updates) {
  const config = loadConfig();

  if (!config[section]) {
    config[section] = {};
  }

  Object.assign(config[section], updates);
  saveConfig(config);

  return config;
}

/**
 * Get MongoDB connection URI
 * @returns {string} - MongoDB connection string
 */
function getMongoDBUri() {
  const config = loadConfig();
  const { username, password, host, port, database } = config.mongodb;

  return `mongodb://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${database}?authSource=admin`;
}

/**
 * Get Firebase configuration
 * @returns {object} - Firebase configuration with clientConfig and serviceAccount
 */
function getFirebaseConfig() {
  const config = loadConfig();
  return config.firebase || {};
}

/**
 * Get storage configuration
 * @returns {object} - Storage configuration
 */
function getStorageConfig() {
  const config = loadConfig();
  return config.storage || { provider: 'local' };
}

/**
 * Check if setup is completed
 * @returns {boolean} - True if setup completed
 */
function isSetupCompleted() {
  const config = loadConfig();
  return config.setupCompleted === true;
}

/**
 * Mark setup as completed
 */
function markSetupCompleted() {
  const config = loadConfig();
  config.setupCompleted = true;
  config.completedAt = new Date().toISOString();
  saveConfig(config);
}

/**
 * Get entire configuration (internal use only)
 * @returns {object} - Full configuration object
 */
function getConfig() {
  return loadConfig();
}

module.exports = {
  loadConfig,
  saveConfig,
  updateConfig,
  getMongoDBUri,
  getFirebaseConfig,
  getStorageConfig,
  isSetupCompleted,
  markSetupCompleted,
  getConfig,
  createDefaultConfig,
  generateSecureRandom
};
