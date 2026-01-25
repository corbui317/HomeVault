#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CONFIG_DIR = process.env.CONFIG_DIR || '/config';
const CONFIG_FILE = path.join(CONFIG_DIR, 'homevault.json');

/**
 * Generate a secure random string
 * @param {number} bytes - Number of random bytes
 * @returns {string} - Hex-encoded random string
 */
function generateSecureRandom(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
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
 * Initialize configuration if it doesn't exist
 */
async function initializeConfig() {
  try {
    // Ensure config directory exists
    if (!fs.existsSync(CONFIG_DIR)) {
      console.log(`Creating config directory: ${CONFIG_DIR}`);
      fs.mkdirSync(CONFIG_DIR, { recursive: true });
    }

    // Check if config already exists
    if (fs.existsSync(CONFIG_FILE)) {
      console.log('Configuration file already exists');
      const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));

      if (config.setupCompleted) {
        console.log('Setup already completed');
      } else {
        console.log('Setup not yet completed - wizard will be shown');
      }

      // Write MongoDB init script for the container
      writeMongoInitScript(config.mongodb);

      process.exit(0);
    }

    console.log('Generating default configuration...');

    // Generate initial configuration
    const config = createDefaultConfig();

    // Write config file
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');

    // Set file permissions to 0600 (owner read/write only)
    fs.chmodSync(CONFIG_FILE, 0o600);

    console.log('✓ Configuration file created successfully');
    console.log(`  File: ${CONFIG_FILE}`);
    console.log(`  MongoDB user: ${config.mongodb.username}`);
    console.log('  MongoDB password: [generated]');
    console.log('');
    console.log('⚠️  Setup wizard required!');
    console.log('   Visit http://localhost:3000/setup to complete configuration');

    // Write MongoDB init script
    writeMongoInitScript(config.mongodb);

    process.exit(0);
  } catch (error) {
    console.error('Failed to initialize configuration:', error);
    process.exit(1);
  }
}

/**
 * Write MongoDB initialization script
 * This creates the database and user with the generated credentials
 */
function writeMongoInitScript(mongoConfig) {
  const mongoInitDir = '/docker-entrypoint-initdb.d';

  // Only write if directory exists (inside docker container)
  if (fs.existsSync(mongoInitDir)) {
    const initScript = `
// MongoDB initialization script for HomeVault
// This script creates the database and user with the generated credentials

db = db.getSiblingDB('admin');

// Create the HomeVault database
db = db.getSiblingDB('${mongoConfig.database}');

// Create user with read/write permissions
db.createUser({
  user: '${mongoConfig.username}',
  pwd: '${mongoConfig.password}',
  roles: [
    {
      role: 'readWrite',
      db: '${mongoConfig.database}'
    }
  ]
});

print('HomeVault database and user created successfully');
`;

    const scriptPath = path.join(mongoInitDir, '01-homevault-init.js');
    fs.writeFileSync(scriptPath, initScript, 'utf8');
    console.log(`✓ MongoDB init script created: ${scriptPath}`);
  }
}

// Run initialization
initializeConfig();
