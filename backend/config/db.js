const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { getMongoDBUri } = require('../services/configService');

/**
 * Read a Docker secret from file
 * @param {string} secretName - Name of the secret file
 * @returns {string|null} - Secret value or null if not found
 */
const readDockerSecret = (secretName) => {
  const secretPath = path.join('/run/secrets', secretName);
  try {
    if (fs.existsSync(secretPath)) {
      return fs.readFileSync(secretPath, 'utf8').trim();
    }
  } catch (err) {
    console.warn(`Could not read secret ${secretName}:`, err.message);
  }
  return null;
};

/**
 * Build MongoDB URI from secrets, environment variables, or config service
 * @returns {string} - MongoDB connection URI
 */
const buildMongoUri = () => {
  // First check for complete MONGODB_URI with credentials (backward compatibility)
  if (process.env.MONGODB_URI && process.env.MONGODB_URI.includes('@')) {
    return process.env.MONGODB_URI;
  }

  // Try to read credentials from Docker secrets (backward compatibility)
  const username = readDockerSecret('mongo_root_username');
  const password = readDockerSecret('mongo_root_password');

  if (username && password) {
    // Build URI with secrets - use MONGODB_HOST or default to 'mongo'
    const host = process.env.MONGODB_HOST || 'mongo';
    const port = process.env.MONGODB_PORT || '27017';
    const database = process.env.MONGODB_DATABASE || 'homevault';
    const authSource = process.env.MONGODB_AUTH_SOURCE || 'admin';

    return `mongodb://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}/${database}?authSource=${authSource}`;
  }

  // Try to use configService for new config system
  try {
    return getMongoDBUri();
  } catch (error) {
    console.warn('Failed to get URI from configService:', error.message);
  }

  // Fall back to MONGODB_URI without credentials (for local dev without auth)
  if (process.env.MONGODB_URI) {
    return process.env.MONGODB_URI;
  }

  // Default local connection
  return 'mongodb://localhost:27017/homevault';
};

const connectDB = async () => {
  try {
    const mongoUri = buildMongoUri();
    // Log sanitized URI (hide password)
    const sanitizedUri = mongoUri.replace(/:([^@]+)@/, ':****@');
    console.log(`Connecting to MongoDB: ${sanitizedUri}`);

    await mongoose.connect(mongoUri);
    console.log('MongoDB Connected');
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
