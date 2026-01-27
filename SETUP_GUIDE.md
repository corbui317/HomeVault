# HomeVault Setup Guide

This guide will walk you through setting up HomeVault using the improved setup wizard.

## Overview

HomeVault now features an improved setup wizard that guides you through configuring:

1. **MongoDB Database** - For storing photos, users, and albums
2. **Firebase Authentication** - For secure user authentication
3. **Storage Configuration** - Choose between local, AWS S3, or S3-compatible storage
4. **Security** - Automatic encryption of sensitive credentials

## Prerequisites

Before starting the setup wizard, ensure you have:

- [ ] MongoDB installed and running
- [ ] Node.js 18+ installed
- [ ] Firebase project created with credentials
- [ ] (Optional) S3 or S3-compatible storage credentials

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/corbui317/HomeVault.git
cd HomeVault

# Start in development mode
./scripts/start-dev.sh
```

Or manually:

```bash
# Install dependencies
cd backend && npm install && cd ..
cd frontend && npm install --legacy-peer-deps && cd ..

# Create .env files
cp .env.example .env
cp backend/.env.example backend/.env

# Start MongoDB (if not running)
# macOS: brew services start mongodb-community
# Linux: sudo systemctl start mongod

# Start backend
cd backend && node server.js &

# Start frontend
cd frontend && npm start
```

### 2. Access Setup Wizard

Navigate to: `http://localhost:3000/setup`

The setup wizard will automatically launch if setup has not been completed.

## Setup Wizard Walkthrough

### Step 1: MongoDB Configuration

Configure your MongoDB database connection.

**Fields:**

- **MongoDB Username**: Database user with read/write permissions (default: `homevault`)
- **MongoDB Password**: Strong password for database authentication
- **MongoDB Connection URI**: Full connection string

**Examples:**

For local MongoDB:
```
mongodb://homevault:password@localhost:27017/homevault?authSource=admin
```

For Docker:
```
mongodb://homevault:password@mongo:27017/homevault?authSource=admin
```

**Features:**

- **Test Connection** button - Verify your connection before proceeding
- Auto-validation on "Next"
- Detailed error messages if connection fails

**Troubleshooting:**

- **"Cannot connect to backend server"** - Ensure backend is running on port 5000
- **"MongoDB connection failed"** - Check username, password, and MongoDB status
- **"Authentication failed"** - Verify MongoDB has auth enabled and credentials are correct

### Step 2: Firebase Authentication

Configure Firebase for user authentication.

You need **two pieces of configuration** from Firebase Console:

#### A. Firebase Client Config (Web App Config)

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Project Settings** → **General**
4. Scroll to "Your apps" → Select or create a **Web app**
5. Copy the `firebaseConfig` object

**Example:**
```json
{
  "apiKey": "AIzaSy...",
  "authDomain": "your-app.firebaseapp.com",
  "projectId": "your-project-id",
  "storageBucket": "your-app.appspot.com",
  "messagingSenderId": "1234567890",
  "appId": "1:1234567890:web:..."
}
```

#### B. Firebase Service Account (Server-Side)

1. In Firebase Console, go to **Project Settings** → **Service Accounts**
2. Click **Generate New Private Key**
3. Download the JSON file

**Two options to provide the service account:**

1. **Upload JSON file** (Recommended) - Click "Upload Service Account JSON" and select the downloaded file
2. **Paste JSON** - Copy and paste the entire JSON content

**Security Note:**

- Service account credentials are automatically encrypted using AES-256-GCM before storage
- Never commit service account files to version control
- The setup wizard validates both configurations before proceeding

**Troubleshooting:**

- **"Invalid JSON format"** - Ensure you copied the entire JSON without modifications
- **"Not a valid service account file"** - Make sure you downloaded the service account (not client config)
- **"Firebase validation failed"** - Check that authentication is enabled in Firebase Console

### Step 3: Storage Configuration

Choose where to store uploaded photos.

**Options:**

#### Local Storage (Default)

- Stores files on the server's filesystem
- Good for: Development, single-server deployments
- Uploads directory: `./uploads`

#### AWS S3

- Scalable cloud storage with AWS S3
- Good for: Production, distributed systems
- Required: Bucket name, region, access key, secret key

#### S3-Compatible Storage

- Works with MinIO, DigitalOcean Spaces, Backblaze B2, Wasabi
- Good for: Cost-effective cloud storage
- Required: Endpoint, bucket name, access key, secret key

**Validation:**

- Local storage is always valid
- Cloud storage providers are tested with write/delete operations
- Validation ensures bucket access before proceeding

**Troubleshooting:**

- **"Bucket not accessible"** - Check credentials and bucket permissions
- **"Invalid endpoint"** - Ensure endpoint URL is correct and accessible
- **"Permission denied"** - Verify IAM permissions for S3/S3-compatible storage

### Step 4: Review & Save

Review all your configuration settings.

**What happens when you click "Save & Finish":**

1. Configuration is validated one final time
2. Firebase service account is encrypted using AES-256-GCM
3. Configuration is saved to `config/homevault.json` with restrictive permissions (600)
4. Setup is marked as completed
5. You're redirected to the login page

**After Setup:**

- Application automatically reloads with new configuration
- Firebase authentication is initialized
- MongoDB connection is established
- You can now create an account and start using HomeVault

## Advanced Features

### Skip Validation

For advanced users who want to configure manually:

- Check "Skip validation" checkbox on each step
- Allows proceeding without testing connections
- Useful for complex network setups or troubleshooting

### Manual Configuration

If you prefer to configure manually without the wizard:

1. Edit `config/homevault.json` directly
2. Ensure proper JSON format
3. Restart the application

**Example structure:**
```json
{
  "version": "1.0",
  "setupCompleted": true,
  "mongodb": {
    "username": "homevault",
    "password": "encrypted_password",
    "database": "homevault",
    "host": "localhost",
    "port": "27017"
  },
  "firebase": {
    "configured": true,
    "clientConfig": { ... },
    "serviceAccount": {
      "encrypted": true,
      "data": { ... }
    }
  },
  "storage": {
    "provider": "local",
    "localPath": "./uploads"
  },
  "security": {
    "encryptionKey": "auto_generated_key"
  }
}
```

## Security Best Practices

1. **Strong Passwords**: Use strong, unique passwords for MongoDB
2. **Secure Storage**: The `config/` directory contains sensitive data - never commit it
3. **File Permissions**: Config file is automatically set to 600 (owner read/write only)
4. **Encryption**: Service account credentials are encrypted at rest
5. **HTTPS**: Always use HTTPS in production with valid SSL certificates
6. **Backups**: Regularly backup the `config/` directory securely

## Troubleshooting

### Setup Wizard Not Loading

**Issue**: Blank page or loading forever

**Solutions:**
1. Check backend is running: `curl http://localhost:5000/health`
2. Check browser console for errors (F12)
3. Clear browser cache and reload
4. Check backend logs for errors

### "Cannot connect to backend server"

**Issue**: Validation fails with connection error

**Solutions:**
1. Verify backend is running: `ps aux | grep node`
2. Check backend is on port 5000: `netstat -an | grep 5000`
3. Check `.env` file has correct configuration
4. Try accessing backend directly: `curl http://localhost:5000/api/config/status`

### MongoDB Connection Fails

**Issue**: "MongoDB connection failed" error

**Solutions:**
1. Check MongoDB is running: 
   - macOS: `brew services list`
   - Linux: `sudo systemctl status mongod`
2. Test MongoDB connection: `mongosh -u homevault -p password --authenticationDatabase admin`
3. Check MongoDB logs: `tail -f /var/log/mongodb/mongod.log`
4. Verify authentication is enabled in `/etc/mongod.conf`
5. Check firewall isn't blocking port 27017

### Firebase Validation Fails

**Issue**: "Firebase validation failed" error

**Solutions:**
1. Verify service account JSON is complete and valid
2. Check Firebase project has Authentication enabled
3. Ensure service account has necessary permissions
4. Try creating a new service account key
5. Check Firebase Console for any quota or billing issues

### Setup Completes but Login Fails

**Issue**: Can't login after completing setup

**Solutions:**
1. Check Firebase Authentication is enabled in Firebase Console
2. Verify email/password authentication is enabled
3. Clear browser localStorage: `localStorage.clear()`
4. Check backend logs for errors
5. Try accessing: `http://localhost:5000/api/config/firebase`

### Permission Errors

**Issue**: "Permission denied" or "Cannot write to config"

**Solutions:**
```bash
# Fix config directory permissions
chmod 700 config
chown $USER:$USER config

# Fix uploads directory permissions
chmod 755 uploads
chown $USER:$USER uploads
```

## Health Check Endpoints

Use these endpoints to debug issues:

### Basic Health Check
```bash
curl http://localhost:5000/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-01-27T...",
  "uptime": 123.45
}
```

### Detailed Health Check
```bash
curl http://localhost:5000/api/health/detailed
```

**Response:**
```json
{
  "status": "ok",
  "services": {
    "database": {
      "status": "connected",
      "message": "MongoDB connected successfully"
    },
    "firebase": {
      "status": "initialized",
      "message": "Firebase Admin SDK initialized"
    },
    "storage": {
      "type": "local",
      "status": "ok"
    }
  },
  "setup": {
    "completed": true,
    "configExists": true
  }
}
```

### Setup Status
```bash
curl http://localhost:5000/api/config/status
```

**Response:**
```json
{
  "setupCompleted": true,
  "firebaseConfigured": true,
  "mongoConfigured": true,
  "version": "1.0"
}
```

## Re-running Setup

If you need to reconfigure HomeVault:

1. Stop the application
2. Delete or backup `config/homevault.json`
3. Restart the application
4. Navigate to `/setup` to run the wizard again

**Warning**: This will remove existing Firebase configuration. Make sure to backup if needed.

## Next Steps

After completing setup:

1. **Create an account** at `/login`
2. **Enable authentication providers** in Firebase Console (Google, Facebook, etc.)
3. **Configure storage** if using S3 or S3-compatible storage
4. **Set up HTTPS** for production deployments
5. **Configure backups** for database and configuration
6. **Review security settings** in Firebase Console

## Support

For issues and questions:

- Check this guide first
- Review [ORACLE_CLOUD_SETUP.md](ORACLE_CLOUD_SETUP.md) for production deployment
- Check backend logs: `tail -f backend/backend.log`
- Visit the GitHub repository: https://github.com/corbui317/HomeVault
- Create an issue with logs and error messages

## Configuration Reference

### Environment Variables

Key environment variables in `.env`:

```bash
# MongoDB
MONGODB_URI=mongodb://user:pass@host:27017/db?authSource=admin
MONGODB_ROOT_USERNAME=homevault
MONGODB_ROOT_PASSWORD=strong_password

# Firebase (leave empty - configured via wizard)
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=
FIREBASE_SERVICE_ACCOUNT_KEY=

# Storage
STORAGE_TYPE=local                    # or 's3' or 's3-compatible'
UPLOADS_DIR=./uploads

# Server
BACKEND_PORT=5000
FRONTEND_PORT=3000
NODE_ENV=development                  # or 'production'
CLIENT_ORIGIN=http://localhost:3000

# Config
CONFIG_DIR=./config
```

### Configuration File Location

- Development: `./config/homevault.json`
- Production: `/config/homevault.json` or `$CONFIG_DIR/homevault.json`

### Backup Strategy

**What to backup:**
1. `config/homevault.json` - Contains all configuration and encrypted credentials
2. MongoDB database - User data, photos metadata, albums
3. `uploads/` directory - Actual photo files (if using local storage)

**Backup commands:**
```bash
# Backup config
tar -czf config-backup-$(date +%Y%m%d).tar.gz config/

# Backup MongoDB
mongodump --uri="$MONGODB_URI" --out=mongodb-backup-$(date +%Y%m%d)

# Backup uploads
tar -czf uploads-backup-$(date +%Y%m%d).tar.gz uploads/
```
