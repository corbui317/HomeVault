# HomeVault - One-Command Deployment Guide

## 🎯 Overview

HomeVault now features a **zero-configuration deployment** with an auto-launch setup wizard. Just run `docker compose up -d` and complete the web-based setup wizard!

## ✨ What's New

- **Auto-Generated MongoDB Credentials**: No manual database setup required
- **Web-Based Setup Wizard**: Configure Firebase through an intuitive UI
- **Dynamic Firebase Configuration**: No hardcoded credentials in code
- **Persistent Configuration**: Encrypted storage of sensitive data
- **One-Command Deployment**: `docker compose up -d` and you're running!

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose installed
- A Firebase project (create one at [Firebase Console](https://console.firebase.google.com/))

### Step 1: Clone and Start

```bash
git clone https://github.com/corbui317/HomeVault.git
cd HomeVault
docker compose up -d
```

That's it! The containers will start automatically.

### Step 2: Complete Setup Wizard

1. Open your browser to **http://localhost:3000**
2. You'll be automatically redirected to **http://localhost:3000/setup**
3. Complete the 4-step wizard:

#### Wizard Steps

**Step 1: Database** (Auto-configured)
- MongoDB credentials are automatically generated
- No action needed - click Next

**Step 2: Firebase Authentication**

You need two pieces from Firebase Console:

##### Part 1: Client Configuration (Web App Config)
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project → **Project Settings** → **General**
3. Scroll to "Your apps" → Click the web app icon (`</>`)
4. Copy the `firebaseConfig` object
5. Paste it into the "Firebase Client Config" field

Example:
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

##### Part 2: Service Account (Server-Side Authentication)
1. In Firebase Console → **Project Settings** → **Service Accounts**
2. Click **"Generate New Private Key"**
3. Download the JSON file
4. Either:
   - **Upload** the JSON file (recommended), OR
   - **Paste** the JSON content directly

**Step 3: Storage** (Auto-configured)
- Local filesystem storage is set by default
- S3 configuration can be added later
- Click Next

**Step 4: Review & Save**
- Review your configuration
- Click **"Save & Finish"**
- The app will restart and redirect to login

### Step 3: Use HomeVault

After completing the wizard:
- You'll be redirected to http://localhost:3000/login
- Sign in with Firebase authentication
- Start uploading and managing your photos!

## 🔒 Security Features

### Automatic Security Measures

1. **Encrypted Service Account**: Firebase credentials are encrypted using AES-256-GCM
2. **Secure File Permissions**: Config file is set to 0600 (owner read/write only)
3. **Random Credentials**: MongoDB credentials use cryptographically secure random generation
4. **No Hardcoded Secrets**: All sensitive data is loaded dynamically

### Configuration File Location

Configuration is stored in a Docker volume at:
```
/config/homevault.json
```

The file contains:
- Auto-generated MongoDB credentials (encrypted)
- Firebase client configuration
- Encrypted Firebase service account
- Storage configuration
- Server settings

## 📦 What Gets Created

### Docker Resources

**Containers:**
- `homevault-init` - Initialization container (runs once then exits)
- `homevault-mongodb` - MongoDB database
- `homevault-backend` - Node.js/Express API server
- `homevault-frontend` - React frontend application

**Volumes:**
- `config_data` - Persistent configuration storage
- `mongodb_data` - MongoDB database files
- `mongo_init` - MongoDB initialization scripts
- `uploads` - Photo storage (local filesystem)

**Network:**
- `homevault-network` - Internal bridge network

## 🔧 Advanced Configuration

### Access Configuration After Setup

After initial setup, you can reconfigure by:

1. **Via API**:
```bash
curl http://localhost:5000/api/config/status
```

2. **Direct File Access**:
```bash
docker run --rm -v homevault_config_data:/config alpine cat /config/homevault.json
```

### Add S3 Storage Later

You can migrate to S3 storage after initial setup:

1. Access the setup wizard again at `/setup`
2. Or manually edit the configuration file
3. See `docs/STORAGE_SETUP.md` for detailed instructions

### MongoDB Credentials

Auto-generated credentials format:
- Username: `homevault_[16-random-characters]`
- Password: `[64-random-characters]`

To retrieve:
```bash
docker exec -it homevault-backend cat /config/homevault.json | grep mongodb -A 5
```

## 🧪 Testing Your Deployment

### Verify Services Running

```bash
# Check all containers are up
docker compose ps

# Expected output:
# homevault-init       exited (0)
# homevault-mongodb    running
# homevault-backend    running
# homevault-frontend   running
```

### Test API Endpoints

```bash
# Check setup status
curl http://localhost:5000/api/config/status

# Before setup:
# {"setupCompleted":false,"firebaseConfigured":false,"mongoConfigured":true}

# After setup:
# {"setupCompleted":true,"firebaseConfigured":true,"mongoConfigured":true}
```

### Test Frontend

1. Open http://localhost:3000
2. Should redirect to /setup if not configured
3. Should redirect to /login after configuration
4. Firebase authentication should work

## 🐛 Troubleshooting

### Setup Wizard Not Showing

**Problem**: Redirects to login instead of setup

**Solution**:
```bash
# Check setup status
curl http://localhost:5000/api/config/status

# If setupCompleted is true but you want to reconfigure:
docker run --rm -v homevault_config_data:/config alpine \
  sed -i 's/"setupCompleted": true/"setupCompleted": false/' /config/homevault.json

# Restart backend
docker compose restart backend frontend
```

### Firebase Initialization Fails

**Problem**: "Firebase not configured" error

**Solution**:
1. Verify both client config AND service account were provided
2. Check backend logs:
```bash
docker compose logs backend | grep -i firebase
```

3. Verify configuration file:
```bash
docker exec -it homevault-backend cat /config/homevault.json | grep -i firebase
```

### MongoDB Connection Issues

**Problem**: "MongoDB connection error"

**Solution**:
```bash
# Check MongoDB is running
docker compose ps mongodb

# Check MongoDB logs
docker compose logs mongodb

# Verify credentials were generated
docker exec -it homevault-backend cat /config/homevault.json | grep mongodb -A 5
```

### Configuration File Permissions

**Problem**: "Permission denied" when accessing config

**Solution**:
```bash
# Fix permissions
docker exec -it homevault-backend chmod 600 /config/homevault.json
```

## 🔄 Reset and Start Fresh

To completely reset and start over:

```bash
# Stop all containers and remove volumes
docker compose down -v

# Remove config volume specifically
docker volume rm homevault_config_data homevault_mongodb_data

# Start fresh
docker compose up -d

# Visit http://localhost:3000 and complete wizard again
```

## 📊 Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    User Browser                      │
│           http://localhost:3000/setup                │
└────────────────────┬────────────────────────────────┘
                     │
           ┌─────────▼──────────┐
           │  Frontend (React)  │
           │  Setup Wizard UI   │
           └─────────┬──────────┘
                     │
     ┌───────────────▼───────────────┐
     │  Backend API (Express)        │
     │  /api/config/complete-setup   │
     │  /api/config/status           │
     └───────────┬───────────────────┘
                 │
    ┌────────────▼─────────────┐
    │  Configuration Service    │
    │  - Load/Save Config       │
    │  - Encrypt Secrets        │
    │  - Generate Credentials   │
    └────────────┬──────────────┘
                 │
        ┌────────▼────────┐
        │  Config Volume   │
        │ homevault.json   │
        └──────────────────┘
```

## 🎓 Next Steps

After successful deployment:

1. **Enable Firebase Auth Providers**: Go to Firebase Console → Authentication → Sign-in method → Enable Google, Facebook, etc.

2. **Set Up Production Domain**: Update `CLIENT_ORIGIN` environment variable for production domain

3. **Configure Backups**: Set up regular backups of `config_data` and `mongodb_data` volumes

4. **Add S3 Storage** (Optional): Follow `docs/STORAGE_SETUP.md` for cloud storage

5. **SSL/HTTPS** (Production): Set up nginx reverse proxy with Let's Encrypt (see `docs/EC2_SETUP.md`)

## 📚 Additional Documentation

- **Storage Setup**: See `docs/STORAGE_SETUP.md` for S3, MinIO, and other providers
- **Environment Configuration**: See `docs/ENV_CONFIG_WIZARD.md` for advanced options
- **Firebase Setup**: See `FIREBASE_SETUP.md` for detailed Firebase configuration
- **Production Deployment**: See `docs/EC2_SETUP.md` for AWS deployment

## ✅ Deployment Checklist

- [ ] Docker and Docker Compose installed
- [ ] Firebase project created
- [ ] Firebase Authentication enabled (Email/Password, Google, etc.)
- [ ] Firebase web app configured
- [ ] Service account generated and downloaded
- [ ] Run `docker compose up -d`
- [ ] Complete setup wizard at http://localhost:3000/setup
- [ ] Test login and photo upload
- [ ] Configure backups (optional)
- [ ] Set up production domain and SSL (for production)

## 🆘 Getting Help

If you encounter issues:

1. Check logs:
```bash
docker compose logs backend
docker compose logs frontend
docker compose logs mongodb
```

2. Verify configuration:
```bash
curl http://localhost:5000/api/config/status
```

3. Review implementation status: See `IMPLEMENTATION_STATUS.md`

4. Create an issue: [GitHub Issues](https://github.com/corbui317/HomeVault/issues)

---

**Congratulations!** 🎉 You now have a fully functional, self-hosted photo management system with Firebase authentication!
