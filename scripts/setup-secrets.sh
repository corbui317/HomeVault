#!/bin/bash

# HomeVault Secrets Setup Script
# Interactive script to create Docker secrets for production deployment

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SECRETS_DIR="$PROJECT_ROOT/secrets"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  HomeVault Secrets Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "This script will help you create secret files for production deployment."
echo ""

# Create secrets directory if it doesn't exist
mkdir -p "$SECRETS_DIR"

# MongoDB username
echo -e "${BLUE}1. MongoDB Configuration${NC}"
echo -n "Enter MongoDB root username (default: homevault): "
read MONGO_USER
MONGO_USER=${MONGO_USER:-homevault}
echo -n "$MONGO_USER" > "$SECRETS_DIR/mongo_root_username.txt"
echo -e "${GREEN}✓ Saved to secrets/mongo_root_username.txt${NC}"

# MongoDB password
echo -n "Enter MongoDB root password: "
read -s MONGO_PASSWORD
echo ""
if [ -z "$MONGO_PASSWORD" ]; then
    echo -e "${RED}Error: Password cannot be empty${NC}"
    exit 1
fi
echo -n "$MONGO_PASSWORD" > "$SECRETS_DIR/mongo_root_password.txt"
echo -e "${GREEN}✓ Saved to secrets/mongo_root_password.txt${NC}"
echo ""

# Firebase service account
echo -e "${BLUE}2. Firebase Service Account${NC}"
echo "Enter the path to your Firebase service account JSON file:"
echo -n "Path: "
read FIREBASE_PATH

if [ ! -f "$FIREBASE_PATH" ]; then
    echo -e "${RED}Error: File not found: $FIREBASE_PATH${NC}"
    exit 1
fi

cp "$FIREBASE_PATH" "$SECRETS_DIR/firebase_service_account.json"
echo -e "${GREEN}✓ Saved to secrets/firebase_service_account.json${NC}"
echo ""

# AWS/S3 credentials (optional)
echo -e "${BLUE}3. Storage Configuration${NC}"
echo "Do you want to configure S3 or S3-compatible storage? (y/N)"
read -n 1 CONFIGURE_S3
echo ""

if [[ $CONFIGURE_S3 =~ ^[Yy]$ ]]; then
    echo "Storage type:"
    echo "  1. AWS S3"
    echo "  2. S3-compatible (MinIO, DigitalOcean Spaces, Backblaze B2, Wasabi)"
    echo -n "Choice (1 or 2): "
    read STORAGE_CHOICE
    
    if [ "$STORAGE_CHOICE" = "1" ]; then
        echo "Enter AWS Access Key ID:"
        read AWS_ACCESS_KEY_ID
        echo "Enter AWS Secret Access Key:"
        read -s AWS_SECRET_ACCESS_KEY
        echo ""
        
        cat > "$SECRETS_DIR/aws_credentials.txt" << EOF
AWS_ACCESS_KEY_ID=$AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=$AWS_SECRET_ACCESS_KEY
EOF
        echo -e "${GREEN}✓ Saved to secrets/aws_credentials.txt${NC}"
    elif [ "$STORAGE_CHOICE" = "2" ]; then
        echo "Enter S3 Access Key:"
        read S3_ACCESS_KEY
        echo "Enter S3 Secret Key:"
        read -s S3_SECRET_KEY
        echo ""
        
        cat > "$SECRETS_DIR/aws_credentials.txt" << EOF
S3_ACCESS_KEY=$S3_ACCESS_KEY
S3_SECRET_KEY=$S3_SECRET_KEY
EOF
        echo -e "${GREEN}✓ Saved to secrets/aws_credentials.txt${NC}"
    fi
else
    # Create empty file for Docker Compose
    touch "$SECRETS_DIR/aws_credentials.txt"
    echo -e "${YELLOW}Skipped - empty file created${NC}"
fi

echo ""

# Set proper file permissions
echo -e "${BLUE}Setting file permissions...${NC}"
chmod 600 "$SECRETS_DIR"/*.txt
chmod 600 "$SECRETS_DIR"/*.json
echo -e "${GREEN}✓ File permissions set to 600 (read/write for owner only)${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Secrets Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Files created in secrets/ directory:"
ls -lh "$SECRETS_DIR"
echo ""
echo "Next steps:"
echo "  1. Review the secrets/README.md for more information"
echo "  2. Start HomeVault in production mode:"
echo "     ./scripts/quickstart.sh prod"
echo ""
echo -e "${YELLOW}IMPORTANT: Never commit secret files to version control!${NC}"
echo ""
