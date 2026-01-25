# HomeVault Changes Summary

## Quick Reference

### Environment Variables Changed/Added

```bash
# NEW - Storage configuration
STORAGE_TYPE=local  # or 's3' or 's3-compatible'

# NEW - Firebase inline JSON support
FIREBASE_SERVICE_ACCOUNT_KEY='{"type":"service_account",...}'

# NEW - S3 configuration
S3_BUCKET_NAME=homevault-photos
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...

# NEW - S3-compatible configuration
S3_ENDPOINT=https://minio:9000
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_USE_SSL=true
S3_REGION=us-east-1
```

### API Endpoints Changed

**Removed:**
- ❌ `/api/auth/*` - JWT/bcrypt authentication routes

**Added:**
- ✅ `GET /api/users/me` - Get or create user profile
- ✅ `PUT /api/users/me` - Update user profile

**Modified:**
- 📝 `GET /api/photos/:filename` - Now returns presigned URLs for S3 storage
- 📝 `POST /api/photos/upload` - Now supports multiple storage backends
- 📝 `DELETE /api/photos/trash/:name` - Now deletes from storage provider

### Database Schema Changes

**User Model (BREAKING CHANGE):**

Before:
```javascript
{
  email: String,
  firstName: String,
  lastName: String,
  username: String,
  password: String  // hashed
}
```

After:
```javascript
{
  firebaseUid: String (required, unique, indexed),
  email: String (required, unique, indexed),
  displayName: String,
  photoURL: String,
  provider: String (enum: google, facebook, twitter, password, github),
  createdAt: Date,
  lastLogin: Date,
  updatedAt: Date
}
```

### Docker Commands Changed

**Development:**
```bash
# Old
docker-compose up -d

# New  
docker compose -f docker-compose.dev.yml up -d
# OR use script:
./scripts/quickstart.sh
```

**Production:**
```bash
# Old
docker-compose up -d

# New
./scripts/setup-secrets.sh  # One-time setup
./scripts/quickstart.sh prod
```

### File Structure Changes

```
HomeVault/
├── backend/
│   ├── services/          # NEW - Service layer
│   │   └── storage/       # NEW - Storage abstraction
│   └── routes/
│       ├── auth.js        # DEPRECATED - Commented out
│       └── users.js       # NEW - User profile endpoints
├── docs/                  # NEW - Documentation
│   └── STORAGE_SETUP.md   # NEW - Storage provider guides
├── scripts/
│   ├── quickstart.sh      # NEW - Quick deployment
│   ├── npm-install.sh     # NEW - NPM setup
│   ├── setup-secrets.sh   # NEW - Secrets configuration
│   └── health-check.sh    # NEW - Health monitoring
├── secrets/               # NEW - Docker secrets
│   ├── README.md
│   └── .gitkeep
├── .dockerignore          # NEW
├── .env.example           # NEW
├── docker-compose.dev.yml # NEW
├── docker-compose.prod.yml# NEW
└── IMPLEMENTATION_SUMMARY.md # NEW
```

### Dependencies Added

**Backend:**
```json
{
  "@aws-sdk/client-s3": "^3.490.0",
  "@aws-sdk/s3-request-presigner": "^3.490.0"
}
```

### Dependencies Removed

**Backend & Root:**
```json
{
  "bcryptjs": "REMOVED"
}
```

### Migration Guide

**For Existing Users:**

1. **Backup your data:**
   ```bash
   tar -czf uploads-backup.tar.gz /opt/HomeVault/uploads
   mongodump --out mongodb-backup
   ```

2. **Update environment:**
   ```bash
   cp .env .env.backup
   cp .env.example .env
   # Migrate your settings from .env.backup to new .env
   ```

3. **User data migration:**
   - Existing user records won't work with new schema
   - Option A: Fresh start (recommended for dev)
   - Option B: Write migration script to convert users

4. **Storage migration:**
   - Local storage: No changes needed
   - To use S3: Upload existing files to S3, update env

5. **Test before going live:**
   ```bash
   ./scripts/quickstart.sh  # Test in dev mode first
   ./scripts/health-check.sh
   ```

### Breaking Changes Checklist

- [ ] User model changed - plan user migration
- [ ] /api/auth routes removed - update frontend if used
- [ ] Environment variables updated
- [ ] Docker Compose files changed
- [ ] bcryptjs removed - no password hashing
- [ ] Firebase authentication required

### Rollback Procedure

If you need to roll back:

```bash
# 1. Stop services
docker compose down

# 2. Restore backups
tar -xzf uploads-backup.tar.gz
mongorestore --drop mongodb-backup

# 3. Git rollback (if using git)
git log  # Find previous commit
git checkout <commit-hash>

# 4. Restart
docker compose up -d
```

### Testing Checklist

- [ ] Frontend builds successfully
- [ ] Backend starts without errors
- [ ] Firebase authentication works
- [ ] Photo upload works (local storage)
- [ ] Photo viewing works
- [ ] Photo deletion works
- [ ] Favorite toggle works
- [ ] Trash functionality works
- [ ] Albums work
- [ ] Sharing works
- [ ] Docker dev mode works
- [ ] Docker prod mode works
- [ ] S3 storage works (if configured)
- [ ] Health check script works

### Support Resources

- README.md - Full documentation
- docs/STORAGE_SETUP.md - Storage provider guides  
- FIREBASE_SETUP.md - Firebase configuration
- IMPLEMENTATION_SUMMARY.md - Implementation details
- secrets/README.md - Secrets setup guide

### Common Issues & Solutions

**Issue: Frontend build fails**
```bash
rm -rf frontend/node_modules
cd frontend && npm install --force
npm run build
```

**Issue: Firebase auth error**
- Check FIREBASE_SERVICE_ACCOUNT_KEY is set correctly
- Verify JSON is valid
- Ensure Firebase project has auth enabled

**Issue: Photos not uploading**
- Check STORAGE_TYPE environment variable
- For S3: Verify credentials and bucket exists
- Check backend logs: `docker compose logs backend`

**Issue: MongoDB connection failed**
- Verify MONGODB_URI is correct
- Check MongoDB is running: `docker compose ps`
- Verify credentials match

**Issue: Permission denied errors**
```bash
sudo chown -R $USER:$USER /opt/HomeVault/frontend
sudo chown -R $USER:$USER /opt/HomeVault/backend
```

---

**Implementation Date:** January 24, 2026
**Status:** ✅ Complete
**Phases:** 6 of 6 completed
