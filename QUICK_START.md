# HomeVault - Quick Start Guide

## ✅ All Issues Fixed!

The HomeVault setup wizard and configuration issues have been resolved. Here's what you need to know:

## 🎯 What Was Fixed

1. ✅ **Setup Wizard API Errors** - Fixed "Connection error: Unexpected token" issue
2. ✅ **Security Vulnerabilities** - Removed hardcoded Firebase credentials
3. ✅ **Configuration Management** - Proper config directory and encryption
4. ✅ **Error Handling** - Better validation and helpful error messages
5. ✅ **UX Improvements** - Test connection buttons, skip validation, better feedback

## 🚀 Getting Started (Local Development)

### Option 1: Automated (Recommended)

```bash
cd /Users/cxb317/Documents/ai/HomeVault
./scripts/start-dev.sh
```

Then open: `http://localhost:3000/setup`

### Option 2: Manual

```bash
cd /Users/cxb317/Documents/ai/HomeVault

# Install dependencies (if needed)
cd backend && npm install && cd ..
cd frontend && npm install --legacy-peer-deps && cd ..

# Start MongoDB (if not running)
brew services start mongodb-community  # macOS
# OR
sudo systemctl start mongod  # Linux

# Start backend (Terminal 1)
cd backend && node server.js

# Start frontend (Terminal 2)  
cd frontend && npm start
```

Then open: `http://localhost:3000/setup`

## 🌐 Production Deployment (Oracle Cloud)

For your Oracle Cloud instance, follow the comprehensive guide:

```bash
# Read the complete deployment guide
cat ORACLE_CLOUD_SETUP.md

# Or view online at:
# https://github.com/corbui317/HomeVault/blob/main/ORACLE_CLOUD_SETUP.md
```

Key steps:
1. Install Node.js 18+, MongoDB, Nginx
2. Clone repo to `/opt/HomeVault`
3. Configure MongoDB with authentication
4. Set up environment variables
5. Build frontend and start services
6. Access setup wizard at `http://your-domain.com/setup`

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| [SETUP_GUIDE.md](SETUP_GUIDE.md) | Step-by-step setup wizard walkthrough with troubleshooting |
| [ORACLE_CLOUD_SETUP.md](ORACLE_CLOUD_SETUP.md) | Complete Oracle Cloud production deployment guide |
| [FIXES_AND_IMPROVEMENTS.md](FIXES_AND_IMPROVEMENTS.md) | Detailed list of all fixes and improvements made |
| [README.md](README.md) | Original project README with features and API docs |

## 🔧 Setup Wizard Features

### Step 1: MongoDB Configuration
- Enter username, password, and connection URI
- **NEW**: Test connection button before proceeding
- Auto-validation with helpful error messages

### Step 2: Firebase Authentication
- Upload or paste Firebase service account JSON
- Provide Firebase client config
- **NEW**: Better validation and error messages
- Credentials automatically encrypted

### Step 3: Storage Configuration
- Choose: Local, AWS S3, or S3-compatible
- Validation for cloud storage
- **NEW**: Skip validation for advanced users

### Step 4: Review & Save
- Review all settings
- Configuration saved securely
- Auto-redirect to login

## 🔍 Health Check & Debugging

Check if everything is working:

```bash
# Basic health check
curl http://localhost:5000/health

# Detailed system status
curl http://localhost:5000/api/health/detailed

# Setup status
curl http://localhost:5000/api/config/status
```

Expected response (healthy):
```json
{
  "status": "ok",
  "services": {
    "database": { "status": "connected" },
    "firebase": { "status": "initialized" },
    "storage": { "status": "ok" }
  },
  "setup": { "completed": true }
}
```

## ⚠️ Troubleshooting

### "Cannot connect to backend server"

**Solution**:
```bash
# 1. Check backend is running
ps aux | grep node

# 2. Check if port 5000 is in use
lsof -i :5000

# 3. Start backend if not running
cd backend && node server.js
```

### "MongoDB connection failed"

**Solution**:
```bash
# 1. Check MongoDB is running
brew services list  # macOS
sudo systemctl status mongod  # Linux

# 2. Test connection
mongosh -u homevault -p password --authenticationDatabase admin

# 3. Start MongoDB if needed
brew services start mongodb-community  # macOS
sudo systemctl start mongod  # Linux
```

### "Firebase validation failed"

**Solution**:
1. Verify service account JSON is complete
2. Check Firebase Console has Authentication enabled
3. Try downloading a new service account key
4. Ensure you're pasting the entire JSON

### Setup completes but can't login

**Solution**:
```bash
# 1. Check Firebase client config
curl http://localhost:5000/api/config/firebase

# 2. Check Firebase Console → Authentication is enabled
# 3. Clear browser cache and localStorage
# 4. Check backend logs for errors
```

## 🔐 Security Notes

The following improvements protect your credentials:

1. ✅ No hardcoded Firebase credentials
2. ✅ Service accounts encrypted with AES-256-GCM
3. ✅ Config files have restrictive permissions (600)
4. ✅ Config directory excluded from git
5. ✅ All sensitive files in .gitignore

**Important**: 
- Never commit `config/homevault.json` to version control
- Always use strong passwords for MongoDB
- Use HTTPS in production
- Backup `config/` directory securely

## 📋 Next Steps

After setup is complete:

1. ✅ Navigate to `/login` and create an account
2. ✅ Enable authentication providers in Firebase Console (Google, Facebook, etc.)
3. ✅ Upload photos and test functionality
4. ✅ Configure S3 storage if needed (Settings page)
5. ✅ Set up regular backups
6. ✅ Deploy to production (Oracle Cloud guide)

## 🌟 New Features

### Test Connection Buttons
- Test MongoDB connection before proceeding
- Immediate feedback on configuration

### Skip Validation
- For advanced users who know their config is correct
- Speeds up setup for experienced users

### Better Error Messages
- Specific, actionable error messages
- Clear guidance on how to fix issues
- Distinguishes between backend down vs validation failure

### Health Check Endpoints
- `/health` - Basic health
- `/api/health/detailed` - Full system status
- Useful for monitoring and debugging

## 📞 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review [SETUP_GUIDE.md](SETUP_GUIDE.md) for detailed help
3. Use health checks to diagnose: `curl http://localhost:5000/api/health/detailed`
4. Check logs: `tail -f backend/backend.log`
5. Create a GitHub issue with logs and error messages

## 🎉 Success Indicators

You'll know setup is working when:

1. ✅ Backend starts without errors
2. ✅ `/health` endpoint returns `{"status":"ok"}`
3. ✅ Setup wizard loads at `/setup`
4. ✅ MongoDB test connection succeeds
5. ✅ Firebase validation succeeds
6. ✅ Configuration saves successfully
7. ✅ Login page loads and Firebase initializes
8. ✅ You can create an account and login

## 🔄 Configuration Files

### Local Development
- `.env` - Main environment config
- `backend/.env` - Backend-specific config
- `config/homevault.json` - Encrypted configuration (auto-generated)

### Production (Oracle Cloud)
- `/opt/HomeVault/.env` - Environment config
- `/opt/HomeVault/config/homevault.json` - Encrypted configuration

## 🎯 Testing Your Setup

Quick test checklist:

```bash
# 1. Backend is running
curl http://localhost:5000/health
# Expected: {"status":"ok",...}

# 2. Setup status
curl http://localhost:5000/api/config/status
# Expected: {"setupCompleted":false,...} (before setup)

# 3. MongoDB test (from wizard)
# Use the "Test Connection" button in Step 1

# 4. Complete setup wizard
# Navigate to http://localhost:3000/setup

# 5. Verify setup completed
curl http://localhost:5000/api/config/status
# Expected: {"setupCompleted":true,...}

# 6. Test login
# Navigate to http://localhost:3000/login
# Create account and login
```

## 📖 Further Reading

- **Features & API**: [README.md](README.md)
- **Setup Guide**: [SETUP_GUIDE.md](SETUP_GUIDE.md)  
- **Production Deploy**: [ORACLE_CLOUD_SETUP.md](ORACLE_CLOUD_SETUP.md)
- **All Changes**: [FIXES_AND_IMPROVEMENTS.md](FIXES_AND_IMPROVEMENTS.md)

---

**Version**: 1.1.0  
**Last Updated**: January 27, 2026  
**Status**: ✅ All critical issues resolved
