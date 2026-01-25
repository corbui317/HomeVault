# Secrets Directory

This directory contains sensitive configuration files for production deployment using Docker secrets.

## Required Files

Create the following files in this directory for production deployment:

### 1. mongo_root_username.txt
MongoDB root username (single line, no newline at end):
```bash
echo -n "homevault" > mongo_root_username.txt
```

### 2. mongo_root_password.txt
MongoDB root password (single line, no newline at end):
```bash
echo -n "your_secure_password_here" > mongo_root_password.txt
```

### 3. firebase_service_account.json
Your Firebase service account JSON file. Download from:
Firebase Console → Project Settings → Service Accounts → Generate New Private Key

```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "...",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-...@your-project-id.iam.gserviceaccount.com",
  "client_id": "...",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "..."
}
```

### 4. aws_credentials.txt (Optional - only if using S3 storage)
AWS credentials in the format:
```
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
```

Or for S3-compatible storage (MinIO, DigitalOcean Spaces, etc.):
```
S3_ACCESS_KEY=your_access_key
S3_SECRET_KEY=your_secret_key
```

## File Permissions

Set restrictive permissions on all secret files:
```bash
chmod 600 mongo_root_username.txt
chmod 600 mongo_root_password.txt
chmod 600 firebase_service_account.json
chmod 600 aws_credentials.txt
```

## Security Notes

- **NEVER** commit these files to version control
- These files are already listed in `.gitignore`
- Rotate credentials regularly
- Use strong, unique passwords
- Consider using a secrets management service (AWS Secrets Manager, HashiCorp Vault, etc.) for production

## Quick Setup Script

Use the provided setup script to create these files interactively:
```bash
./scripts/setup-secrets.sh
```
