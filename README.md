# HomeVault

A modern, secure photo sharing application built with the MERN stack (MongoDB, Express, React, Node.js) and Firebase Authentication. HomeVault provides a seamless photo management experience with flexible storage options and robust sharing capabilities.

## Features

- **Firebase Authentication**: Secure authentication with support for email/password, Google, Facebook, Twitter, and GitHub
- **Photo Management**: Upload, organize, favorite, and trash photos with an intuitive interface
- **Albums**: Create and manage photo albums
- **Sharing**: Share photos with other users via email
- **Flexible Storage**: Choose between local filesystem, AWS S3, or S3-compatible storage providers (MinIO, DigitalOcean Spaces, Backblaze B2, Wasabi)
- **Docker-First**: Production-ready Docker setup with development and production configurations
- **Responsive Design**: Material-UI based interface that works on desktop and mobile
- **Performance Optimized**: Caching, optimized queries, and lazy loading for fast performance

## Tech Stack

- **Frontend**: React 18, Material-UI, Firebase Auth, Framer Motion
- **Backend**: Node.js, Express, Firebase Admin SDK
- **Database**: MongoDB with Mongoose ODM
- **Storage**: Pluggable storage system (Local, S3, S3-compatible)
- **Deployment**: Docker, Docker Compose

## Quick Start

### Prerequisites

- Docker and Docker Compose (recommended)
- OR Node.js 18+ and MongoDB (for manual installation)

### Option 1: Docker Installation (Recommended)

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/homevault.git
cd homevault
```

2. **Create environment file**
```bash
cp .env.example .env
# Edit .env and add your Firebase credentials
```

3. **Start in development mode**
```bash
./scripts/quickstart.sh
```

4. **Access the application**
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

### Option 2: NPM Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/homevault.git
cd homevault
```

2. **Install dependencies**
```bash
./scripts/npm-install.sh
```

3. **Configure environment**
```bash
cp .env.example .env
cp backend/.env.example backend/.env
# Edit both .env files with your configuration
```

4. **Start MongoDB**
```bash
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```

5. **Start the application**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm start
```

## Configuration

### Environment Variables

Key environment variables in `.env`:

#### MongoDB
```bash
MONGODB_URI=mongodb://homevault:password@mongo:27017/homevault?authSource=admin
MONGODB_ROOT_USERNAME=homevault
MONGODB_ROOT_PASSWORD=change_this_password
```

#### Firebase Authentication
Choose one of the following:

**Option 1: Service Account JSON file**
```bash
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=/path/to/firebase-service-account.json
```

**Option 2: Inline JSON (for Docker/Cloud)**
```bash
FIREBASE_SERVICE_ACCOUNT_KEY='{"type":"service_account","project_id":"..."}'
```

#### Storage Configuration
```bash
# Local storage (default)
STORAGE_TYPE=local
UPLOADS_DIR=./uploads

# AWS S3
STORAGE_TYPE=s3
S3_BUCKET_NAME=homevault-photos
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret

# S3-compatible (MinIO, DigitalOcean Spaces, etc.)
STORAGE_TYPE=s3-compatible
S3_ENDPOINT=https://nyc3.digitaloceanspaces.com
S3_BUCKET_NAME=homevault-photos
S3_ACCESS_KEY=your_key
S3_SECRET_KEY=your_secret
S3_USE_SSL=true
S3_REGION=us-east-1
```

See [docs/STORAGE_SETUP.md](docs/STORAGE_SETUP.md) for detailed storage configuration guides.

### Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing
3. Enable Authentication providers (Email/Password, Google, etc.)
4. Go to Project Settings → Service Accounts
5. Click "Generate New Private Key"
6. Save the JSON file securely
7. Add to `.env` as shown above

See [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for detailed instructions.

## Project Structure

```
homevault/
├── backend/                 # Backend API
│   ├── config/             # Database configuration
│   ├── middleware/         # Express middleware (auth, upload)
│   ├── models/             # Mongoose models
│   ├── routes/             # API routes
│   └── services/           # Business logic & storage abstraction
│       └── storage/        # Storage providers
├── frontend/               # React frontend
│   ├── public/            # Static files
│   └── src/               # React components
├── scripts/               # Deployment & utility scripts
├── secrets/               # Docker secrets (production)
├── uploads/               # Local file storage
├── docker-compose.dev.yml # Development Docker configuration
├── docker-compose.prod.yml # Production Docker configuration
└── Dockerfile             # Multi-stage Docker build
```

## API Documentation

### Authentication
All endpoints require Firebase authentication token in Authorization header:
```
Authorization: Bearer <firebase-id-token>
```

### Endpoints

#### Users
- `GET /api/users/me` - Get or create user profile
- `PUT /api/users/me` - Update user profile

#### Photos
- `GET /api/photos` - List all accessible photos
- `GET /api/photos/:filename` - Get specific photo
- `POST /api/photos/upload` - Upload photo (multipart/form-data)
- `DELETE /api/photos/:filename` - Move photo to trash
- `POST /api/photos/:filename/favorite` - Toggle favorite
- `POST /api/photos/:filename/share` - Share photo with email
- `DELETE /api/photos/:filename/share/:email` - Unshare photo

#### Trash
- `GET /api/photos/trash` - List trashed photos
- `POST /api/photos/trash/:name/restore` - Restore from trash
- `DELETE /api/photos/trash/:name` - Permanently delete

#### Albums
- `GET /api/albums` - List all albums
- `POST /api/albums` - Create album
- `GET /api/albums/:id` - Get album details
- `PUT /api/albums/:id` - Update album
- `DELETE /api/albums/:id` - Delete album
- `POST /api/albums/:id/photos` - Add photos to album
- `DELETE /api/albums/:id/photos/:photoId` - Remove photo from album

## Storage Architecture

HomeVault uses a pluggable storage system that supports multiple backends:

### Local Storage
Files stored in `./uploads` directory. Suitable for development and single-server deployments.

### AWS S3
Scalable cloud storage with presigned URLs for secure access.

### S3-Compatible Storage
Support for MinIO, DigitalOcean Spaces, Backblaze B2, Wasabi, and other S3-compatible providers.

### Switching Storage Providers
Simply change the `STORAGE_TYPE` environment variable:
```bash
STORAGE_TYPE=s3  # or 'local' or 's3-compatible'
```

See [docs/STORAGE_SETUP.md](docs/STORAGE_SETUP.md) for detailed setup instructions.

## Production Deployment

### Docker Production Mode

1. **Set up secrets**
```bash
./scripts/setup-secrets.sh
```

2. **Configure environment**
```bash
cp .env.example .env
# Edit .env with production values
```

3. **Start in production mode**
```bash
./scripts/quickstart.sh prod
```

4. **Verify health**
```bash
./scripts/health-check.sh prod
```

### Production Checklist

- [ ] Configure Firebase authentication
- [ ] Set strong MongoDB passwords
- [ ] Configure storage provider (S3 recommended for production)
- [ ] Set up HTTPS reverse proxy (Nginx, Caddy, Traefik)
- [ ] Enable MongoDB authentication
- [ ] Set up regular backups
- [ ] Configure firewall rules
- [ ] Set up monitoring and logging
- [ ] Rotate secrets regularly

## Troubleshooting

### Frontend build fails
```bash
# Clear node_modules and reinstall
rm -rf frontend/node_modules
cd frontend && npm install --legacy-peer-deps
```

### Firebase authentication errors
- Verify service account JSON is valid
- Check environment variable is set correctly
- Ensure Firebase project has authentication enabled
- Verify frontend Firebase config matches project

### Photos not uploading
- Check STORAGE_TYPE environment variable
- For S3: verify credentials and bucket permissions
- Check disk space for local storage
- Review backend logs: `docker compose logs backend`

### MongoDB connection issues
- Verify MONGODB_URI is correct
- Check MongoDB is running: `docker compose ps`
- Verify credentials match secrets files
- Check MongoDB logs: `docker compose logs mongo`

### Port already in use
```bash
# Change ports in docker-compose files or stop conflicting services
sudo lsof -i :5000  # Find what's using the port
```

## Development

### Running Tests
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Linting
```bash
# Backend
cd backend
npm run lint

# Frontend
cd frontend
npm run lint
```

### Hot Reload
Development mode includes hot-reload for both frontend and backend:
```bash
./scripts/quickstart.sh  # Starts dev mode with hot-reload
```

## Security Best Practices

1. **Never commit secrets**: All sensitive files are in `.gitignore`
2. **Use Docker secrets**: Production uses Docker secrets for credentials
3. **HTTPS in production**: Always use HTTPS with valid SSL certificates
4. **Strong passwords**: Use strong, unique passwords for MongoDB
5. **Regular updates**: Keep dependencies updated (`npm audit`)
6. **Firebase security rules**: Configure proper security rules in Firebase Console
7. **S3 bucket policies**: Use least-privilege IAM roles and private buckets
8. **Rate limiting**: Consider adding rate limiting to API endpoints

## Performance Optimizations

- **MongoDB indexing**: Optimized indexes on frequently queried fields
- **Query optimization**: Aggregation pipelines for complex queries
- **Caching**: 5-minute TTL cache for photo lists
- **Image optimization**: Client-side image compression before upload
- **Lazy loading**: Photos load as user scrolls
- **CDN**: Use CloudFront or CDN for S3-stored images

## License

ISC

## Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests.

## Support

For issues and questions:
- Create an issue on GitHub
- Check existing issues for solutions
- Review documentation in `docs/` directory

## Roadmap

- [ ] Image processing (thumbnails, watermarks)
- [ ] Facial recognition and auto-tagging
- [ ] Mobile apps (React Native)
- [ ] Video support
- [ ] Advanced search and filters
- [ ] Collaborative albums
- [ ] Export/import functionality
