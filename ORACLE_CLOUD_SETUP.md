# HomeVault Deployment Guide for Oracle Cloud

This guide will help you deploy HomeVault on an Oracle Cloud Ubuntu instance.

## Prerequisites

- Oracle Cloud Ubuntu instance (tested on Ubuntu 20.04/22.04)
- SSH access to your instance
- Domain name (optional, but recommended for production)
- Firebase project with credentials

## Step 1: Initial Server Setup

### Connect to your instance

```bash
ssh ubuntu@your-instance-ip
```

### Update system packages

```bash
sudo apt update && sudo apt upgrade -y
```

### Install required packages

```bash
# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu $(lsb_release -cs)/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update
sudo apt install -y mongodb-org

# Install Git and other utilities
sudo apt install -y git nginx certbot python3-certbot-nginx ufw
```

### Configure firewall

```bash
# Allow SSH, HTTP, and HTTPS
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

## Step 2: MongoDB Setup

### Start and enable MongoDB

```bash
sudo systemctl start mongod
sudo systemctl enable mongod
```

### Secure MongoDB

```bash
# Connect to MongoDB
mongosh

# In the MongoDB shell, create admin user
use admin
db.createUser({
  user: "admin",
  pwd: "YOUR_STRONG_ADMIN_PASSWORD",
  roles: ["root"]
})

# Create HomeVault database and user
use homevault
db.createUser({
  user: "homevault",
  pwd: "YOUR_STRONG_HOMEVAULT_PASSWORD",
  roles: [
    { role: "readWrite", db: "homevault" }
  ]
})

# Exit MongoDB shell
exit
```

### Enable MongoDB authentication

```bash
# Edit MongoDB config
sudo nano /etc/mongod.conf

# Add or modify the security section:
security:
  authorization: enabled

# Restart MongoDB
sudo systemctl restart mongod
```

## Step 3: Clone and Setup HomeVault

### Clone the repository

```bash
cd /opt
sudo git clone https://github.com/corbui317/HomeVault.git
sudo chown -R $USER:$USER HomeVault
cd HomeVault
```

### Install dependencies

```bash
# Backend
cd backend
npm install --production
cd ..

# Frontend
cd frontend
npm install --legacy-peer-deps
cd ..
```

### Create environment configuration

```bash
# Copy and edit the .env file
cp .env.example .env
nano .env
```

Update the .env file with your configuration:

```bash
# MongoDB Configuration
MONGODB_URI=mongodb://homevault:YOUR_STRONG_HOMEVAULT_PASSWORD@localhost:27017/homevault?authSource=admin
MONGODB_ROOT_USERNAME=homevault
MONGODB_ROOT_PASSWORD=YOUR_STRONG_HOMEVAULT_PASSWORD

# Firebase - Leave empty, will be configured via setup wizard
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=
FIREBASE_SERVICE_ACCOUNT_KEY=

# Storage Configuration
STORAGE_TYPE=local
UPLOADS_DIR=/opt/HomeVault/uploads

# Server Configuration
BACKEND_PORT=5000
FRONTEND_PORT=3000
NODE_ENV=production
CLIENT_ORIGIN=http://your-domain.com

# Config Directory
CONFIG_DIR=/opt/HomeVault/config
```

### Create necessary directories

```bash
mkdir -p /opt/HomeVault/config
mkdir -p /opt/HomeVault/uploads
chmod 700 /opt/HomeVault/config
chmod 755 /opt/HomeVault/uploads
```

### Build the frontend

```bash
cd frontend
npm run build
cd ..
```

## Step 4: Setup as System Services

### Create backend service

```bash
sudo nano /etc/systemd/system/homevault-backend.service
```

Add the following content:

```ini
[Unit]
Description=HomeVault Backend Service
After=network.target mongod.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/HomeVault/backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node server.js
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

### Create frontend service (for development server)

For production, we'll use Nginx to serve the built files instead.

### Enable and start backend service

```bash
sudo systemctl daemon-reload
sudo systemctl enable homevault-backend
sudo systemctl start homevault-backend
sudo systemctl status homevault-backend
```

## Step 5: Configure Nginx

### Create Nginx configuration

```bash
sudo nano /etc/nginx/sites-available/homevault
```

Add the following configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Increase client max body size for photo uploads
    client_max_body_size 100M;

    # Serve frontend static files
    root /opt/HomeVault/frontend/build;
    index index.html;

    # API proxy to backend
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeout settings for long uploads
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://localhost:5000;
    }

    # Serve uploaded files (if using local storage)
    location /uploads/ {
        alias /opt/HomeVault/uploads/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Frontend routes (React Router)
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Enable the site

```bash
sudo ln -s /etc/nginx/sites-available/homevault /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Step 6: SSL Certificate (Optional but Recommended)

```bash
# Get SSL certificate from Let's Encrypt
sudo certbot --nginx -d your-domain.com

# Certbot will automatically configure HTTPS
```

## Step 7: Complete Setup Wizard

1. Open your browser and navigate to `http://your-domain.com/setup`
2. Follow the setup wizard to configure:
   - MongoDB connection (use the credentials you created earlier)
   - Firebase authentication (upload your service account JSON)
   - Storage configuration
3. Complete the setup and test the login

## Step 8: Testing and Verification

### Check service status

```bash
# Backend service
sudo systemctl status homevault-backend

# MongoDB service
sudo systemctl status mongod

# Nginx service
sudo systemctl status nginx
```

### View logs

```bash
# Backend logs
sudo journalctl -u homevault-backend -f

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log
```

### Test health endpoint

```bash
curl http://localhost:5000/api/health/detailed
```

## Troubleshooting

### Backend not starting

```bash
# Check logs
sudo journalctl -u homevault-backend -n 50

# Check if port is in use
sudo lsof -i :5000

# Restart service
sudo systemctl restart homevault-backend
```

### MongoDB connection issues

```bash
# Test MongoDB connection
mongosh -u homevault -p YOUR_PASSWORD --authenticationDatabase admin homevault

# Check MongoDB status
sudo systemctl status mongod

# Check MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log
```

### Nginx 502 Bad Gateway

```bash
# Check if backend is running
curl http://localhost:5000/health

# Check Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Restart services
sudo systemctl restart homevault-backend
sudo systemctl restart nginx
```

### Permission issues

```bash
# Fix ownership
sudo chown -R ubuntu:ubuntu /opt/HomeVault

# Fix config directory permissions
chmod 700 /opt/HomeVault/config

# Fix uploads directory permissions
chmod 755 /opt/HomeVault/uploads
```

### Setup wizard connection errors

If you see "Cannot connect to backend server" in the setup wizard:

1. Check backend is running: `sudo systemctl status homevault-backend`
2. Check backend logs: `sudo journalctl -u homevault-backend -n 50`
3. Test backend directly: `curl http://localhost:5000/health`
4. Check Nginx configuration: `sudo nginx -t`
5. Check firewall: `sudo ufw status`

## Maintenance

### Updating HomeVault

```bash
cd /opt/HomeVault
git pull origin main

# Update backend
cd backend
npm install --production

# Rebuild frontend
cd ../frontend
npm install --legacy-peer-deps
npm run build

# Restart services
sudo systemctl restart homevault-backend
sudo systemctl reload nginx
```

### Backup Configuration

```bash
# Backup config directory (contains Firebase credentials)
sudo tar -czf homevault-config-backup-$(date +%Y%m%d).tar.gz /opt/HomeVault/config

# Backup MongoDB
mongodump --uri="mongodb://homevault:YOUR_PASSWORD@localhost:27017/homevault?authSource=admin" --out=/tmp/mongodb-backup-$(date +%Y%m%d)
tar -czf mongodb-backup-$(date +%Y%m%d).tar.gz /tmp/mongodb-backup-$(date +%Y%m%d)

# Backup uploads directory
sudo tar -czf homevault-uploads-backup-$(date +%Y%m%d).tar.gz /opt/HomeVault/uploads
```

### Monitoring

```bash
# Check disk space
df -h

# Check memory usage
free -h

# Check system load
uptime

# Monitor backend service
sudo journalctl -u homevault-backend -f
```

## Security Best Practices

1. **Always use HTTPS** in production (use Let's Encrypt)
2. **Strong passwords** for MongoDB and admin users
3. **Regular updates** - Keep system and dependencies updated
4. **Firewall** - Only allow necessary ports
5. **Backup regularly** - Config, database, and uploads
6. **Monitor logs** - Check for suspicious activity
7. **Restrict file permissions** - Especially for config directory (700)
8. **Use environment-specific Firebase projects** - Separate dev/prod

## Performance Optimization

### Enable compression in Nginx

Add to your Nginx configuration:

```nginx
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_comp_level 6;
gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;
```

### Configure MongoDB for production

```bash
# Edit MongoDB config
sudo nano /etc/mongod.conf

# Add/modify:
storage:
  wiredTiger:
    engineConfig:
      cacheSizeGB: 1  # Adjust based on available RAM
```

## Support

For issues and questions:
- Check logs first
- Review this guide
- Visit the GitHub repository: https://github.com/corbui317/HomeVault
- Create an issue with logs and error messages
