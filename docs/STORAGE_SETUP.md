# Storage Configuration Guide

HomeVault supports multiple storage backends through a pluggable storage abstraction layer. This guide covers setup for each supported storage provider.

## Overview

HomeVault can store photos in:
- **Local Filesystem** - Simple, suitable for development and small deployments
- **AWS S3** - Scalable cloud storage with global distribution
- **DigitalOcean Spaces** - Cost-effective S3-compatible storage
- **MinIO** - Self-hosted S3-compatible storage
- **Backblaze B2** - Low-cost cloud storage
- **Wasabi** - High-performance hot cloud storage

## Local Filesystem (Default)

### Configuration

```bash
STORAGE_TYPE=local
UPLOADS_DIR=./uploads
```

### Pros
- Simple setup, no external dependencies
- No API costs
- Fast for local access

### Cons
- Limited scalability
- Single server only
- No redundancy
- Manual backups required

### Best For
- Development
- Small single-server deployments
- Testing

---

## AWS S3

### Prerequisites
- AWS account
- IAM user with S3 permissions
- S3 bucket

### Setup Steps

#### 1. Create S3 Bucket

```bash
aws s3 mb s3://homevault-photos --region us-east-1
```

Or via AWS Console:
1. Go to S3 Console
2. Click "Create bucket"
3. Name: `homevault-photos` (must be globally unique)
4. Region: Choose closest to your users
5. Block all public access: **Enabled** (important!)
6. Versioning: Optional (recommended for safety)
7. Encryption: Enable server-side encryption

#### 2. Create IAM User

```bash
# Create user
aws iam create-user --user-name homevault-s3

# Create policy
cat > homevault-s3-policy.json << 'POLICY'
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::homevault-photos",
        "arn:aws:s3:::homevault-photos/*"
      ]
    }
  ]
}
POLICY

# Attach policy
aws iam put-user-policy --user-name homevault-s3 \
  --policy-name HomeVaultS3Access \
  --policy-document file://homevault-s3-policy.json

# Create access key
aws iam create-access-key --user-name homevault-s3
```

#### 3. Configure CORS (Optional, for direct uploads)

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["https://yourdomain.com"],
    "ExposeHeaders": ["ETag"]
  }
]
```

#### 4. Environment Configuration

```bash
STORAGE_TYPE=s3
S3_BUCKET_NAME=homevault-photos
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
```

### Pricing (as of 2025)
- Storage: $0.023/GB/month
- PUT requests: $0.005 per 1,000
- GET requests: $0.0004 per 1,000
- Data transfer out: $0.09/GB (first 10 TB/month)

**Estimated cost for 10,000 photos (50GB):**
- Storage: ~$1.15/month
- Requests: ~$0.05/month
- Total: ~$1.20/month + data transfer

---

## DigitalOcean Spaces

### Prerequisites
- DigitalOcean account
- Spaces subscription ($5/month includes 250GB storage and 1TB transfer)

### Setup Steps

#### 1. Create Space

1. Go to DigitalOcean → Spaces
2. Click "Create Space"
3. Region: Choose closest to users
4. CDN: Enable (recommended)
5. Name: `homevault-photos`
6. File listing: Private (keep disabled)

#### 2. Create API Key

1. Go to API → Spaces access keys
2. Click "Generate New Key"
3. Name: `homevault`
4. Save access key and secret key

#### 3. Environment Configuration

```bash
STORAGE_TYPE=s3-compatible
S3_ENDPOINT=https://nyc3.digitaloceanspaces.com  # Change region as needed
S3_BUCKET_NAME=homevault-photos
S3_ACCESS_KEY=your_access_key
S3_SECRET_KEY=your_secret_key
S3_USE_SSL=true
S3_REGION=us-east-1  # Required but not used by DO Spaces
```

### Available Regions
- `nyc3` - New York 3
- `sfo3` - San Francisco 3
- `ams3` - Amsterdam 3
- `sgp1` - Singapore 1
- `fra1` - Frankfurt 1

### Pricing
- $5/month flat rate
- Includes:
  - 250GB storage
  - 1TB outbound transfer
- Overages:
  - Storage: $0.02/GB/month
  - Transfer: $0.01/GB

---

## MinIO (Self-Hosted)

### Prerequisites
- Docker and Docker Compose
- Server with storage space

### Setup Steps

#### 1. Create MinIO Docker Compose

```yaml
# docker-compose.minio.yml
version: '3.8'

services:
  minio:
    image: minio/minio:latest
    container_name: minio
    restart: always
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: changeme123
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio-data:/data
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:9000/minio/health/live"]
      interval: 30s
      timeout: 20s
      retries: 3

volumes:
  minio-data:
    driver: local
```

#### 2. Start MinIO

```bash
docker-compose -f docker-compose.minio.yml up -d
```

#### 3. Create Bucket

Access MinIO Console at `http://localhost:9001`:
1. Login with root credentials
2. Go to Buckets → Create Bucket
3. Name: `homevault-photos`
4. Versioning: Optional
5. Click Create

Or via CLI:
```bash
mc alias set myminio http://localhost:9000 minioadmin changeme123
mc mb myminio/homevault-photos
```

#### 4. Environment Configuration

```bash
STORAGE_TYPE=s3-compatible
S3_ENDPOINT=http://minio:9000
S3_BUCKET_NAME=homevault-photos
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=changeme123
S3_USE_SSL=false
S3_REGION=us-east-1
```

### Pros
- Complete control over data
- No API costs
- Can use existing hardware
- S3-compatible API

### Cons
- Requires server maintenance
- You handle backups and redundancy
- Scaling requires manual setup

---

## Backblaze B2

### Prerequisites
- Backblaze account
- B2 subscription

### Setup Steps

#### 1. Create Bucket

1. Go to Backblaze → B2 Cloud Storage
2. Click "Create a Bucket"
3. Bucket Name: `homevault-photos`
4. Files in Bucket: Private
5. Object Lock: Disabled
6. Encryption: Optional

#### 2. Create Application Key

1. Go to App Keys
2. Click "Add a New Application Key"
3. Name: `homevault`
4. Access: Read and Write
5. Bucket: `homevault-photos`
6. Save keyID and applicationKey

#### 3. Get S3 Endpoint

Find your endpoint at: `https://s3.us-west-001.backblazeb2.com`
(Region varies based on bucket location)

#### 4. Environment Configuration

```bash
STORAGE_TYPE=s3-compatible
S3_ENDPOINT=https://s3.us-west-001.backblazeb2.com
S3_BUCKET_NAME=homevault-photos
S3_ACCESS_KEY=your_key_id
S3_SECRET_KEY=your_application_key
S3_USE_SSL=true
S3_REGION=us-west-001
```

### Pricing
- Storage: $0.005/GB/month
- Download: $0.01/GB
- **No fees for uploads or API calls**

**Example for 50GB:**
- Storage: $0.25/month
- One of the most cost-effective options!

---

## Wasabi

### Prerequisites
- Wasabi account

### Setup Steps

#### 1. Create Bucket

1. Login to Wasabi Console
2. Go to Buckets → Create Bucket
3. Bucket Name: `homevault-photos`
4. Region: Select closest to users
5. Logging: Optional
6. Versioning: Optional
7. Create Bucket

#### 2. Create Access Keys

1. Go to Access Keys
2. Create New Access Key
3. Save Access Key and Secret Key

#### 3. Environment Configuration

```bash
STORAGE_TYPE=s3-compatible
S3_ENDPOINT=https://s3.us-east-1.wasabisys.com  # Change region as needed
S3_BUCKET_NAME=homevault-photos
S3_ACCESS_KEY=your_access_key
S3_SECRET_KEY=your_secret_key
S3_USE_SSL=true
S3_REGION=us-east-1
```

### Available Regions
- `us-east-1` - Virginia
- `us-east-2` - N. Virginia
- `us-west-1` - Oregon
- `eu-central-1` - Amsterdam
- `ap-northeast-1` - Tokyo

### Pricing
- $5.99/TB/month minimum
- **No egress fees**
- **No API fees**
- Fast performance

---

## Migration Between Storage Providers

### Export from Current Storage

```bash
# If using local storage
tar -czf uploads-backup.tar.gz /opt/HomeVault/uploads

# If using S3
aws s3 sync s3://old-bucket ./uploads-backup
```

### Import to New Storage

```bash
# Update STORAGE_TYPE in .env
vim .env

# Restart application
docker-compose restart

# For S3-based storage, upload existing files
aws s3 sync ./uploads-backup s3://new-bucket
```

### Database Migration

No database changes needed - filenames remain the same across storage providers.

---

## Best Practices

### Security
1. **Use private buckets** - Never make buckets publicly accessible
2. **IAM least privilege** - Grant only required permissions
3. **Enable encryption** - Use server-side encryption
4. **Rotate keys** - Regularly rotate access keys
5. **HTTPS only** - Always use SSL/TLS

### Performance
1. **CDN** - Use CloudFront or CDN for S3/Spaces
2. **Region selection** - Choose regions close to users
3. **Compression** - Compress images before upload
4. **Caching** - Enable browser caching for static assets

### Cost Optimization
1. **Lifecycle policies** - Auto-delete old trash items
2. **Intelligent tiering** - Use S3 Intelligent-Tiering for infrequent access
3. **Monitor usage** - Set up billing alerts
4. **Choose right provider** - Match provider to usage patterns

### Backup
1. **Versioning** - Enable bucket versioning
2. **Cross-region replication** - For critical data
3. **Regular backups** - Export database regularly
4. **Test restores** - Verify backups work

---

## Troubleshooting

### "Access Denied" Errors
- Verify credentials are correct
- Check IAM/bucket policies allow required actions
- Ensure bucket exists and name is correct

### "Endpoint Not Found"
- Verify S3_ENDPOINT URL is correct
- Check region matches endpoint
- Ensure SSL setting matches endpoint (HTTP vs HTTPS)

### Slow Upload/Download
- Check network connectivity
- Verify region selection is optimal
- Consider enabling CDN
- Check server resources

### CORS Errors (Browser)
- Configure CORS policy on bucket
- Verify allowed origins match your domain
- Check allowed methods include required operations

---

## Provider Comparison

| Provider | Storage Cost | Transfer Out | Setup Complexity | Best For |
|----------|-------------|--------------|------------------|----------|
| **Local** | Disk cost | N/A | Very Easy | Development |
| **AWS S3** | $0.023/GB | $0.09/GB | Medium | Enterprise, global scale |
| **DO Spaces** | $0.02/GB | Included (1TB) | Easy | Small-medium apps |
| **MinIO** | Hardware cost | N/A | Medium | Self-hosted, privacy |
| **Backblaze B2** | $0.005/GB | $0.01/GB | Easy | Cost-conscious |
| **Wasabi** | $5.99/TB min | Free | Easy | High bandwidth |

---

## Recommendations

- **Development**: Local filesystem
- **Small app (<100GB)**: DigitalOcean Spaces
- **Medium app (100GB-1TB)**: Backblaze B2
- **Large app (>1TB)**: Wasabi or AWS S3
- **Privacy-focused**: Self-hosted MinIO
- **Enterprise**: AWS S3 with CloudFront CDN

---

## Need Help?

- Check application logs: `docker compose logs backend`
- Verify credentials: `echo $S3_ACCESS_KEY`
- Test connectivity: `aws s3 ls` or provider's CLI tool
- Review bucket policies and IAM permissions
