#!/bin/bash

# HomeVault Setup Completion Script
# This script completes the setup programmatically via API

set -e

echo "🚀 HomeVault Setup Completion Script"
echo "======================================"
echo ""

# Check if backend is running
if ! curl -s http://localhost:5000/api/config/status > /dev/null 2>&1; then
    echo "❌ Error: Backend is not running on port 5000"
    echo "   Start it with: cd backend && node server.js &"
    exit 1
fi

echo "✓ Backend is running"
echo ""

# Check if setup is already completed
SETUP_STATUS=$(curl -s http://localhost:5000/api/config/status | grep -o '"setupCompleted":[^,}]*' | cut -d':' -f2)
if [ "$SETUP_STATUS" = "true" ]; then
    echo "✓ Setup is already completed!"
    exit 0
fi

echo "📋 Setup Status: Not completed - needs Firebase configuration"
echo ""

# Paths for Firebase credentials
FIREBASE_WEB_CONFIG="$1"
FIREBASE_SERVICE_ACCOUNT="$2"

if [ -z "$FIREBASE_WEB_CONFIG" ] || [ -z "$FIREBASE_SERVICE_ACCOUNT" ]; then
    echo "Usage: $0 <path-to-firebase-web-config.json> <path-to-firebase-service-account.json>"
    echo ""
    echo "Example:"
    echo "  $0 ~/firebase-web-config.json ~/firebase-service-account.json"
    echo ""
    echo "Or use the web UI:"
    echo "  Open http://localhost:3000/setup in your browser"
    echo ""
    exit 1
fi

# Check if files exist
if [ ! -f "$FIREBASE_WEB_CONFIG" ]; then
    echo "❌ Error: Firebase web config file not found: $FIREBASE_WEB_CONFIG"
    exit 1
fi

if [ ! -f "$FIREBASE_SERVICE_ACCOUNT" ]; then
    echo "❌ Error: Firebase service account file not found: $FIREBASE_SERVICE_ACCOUNT"
    exit 1
fi

echo "✓ Firebase credential files found"
echo ""

# Read the JSON files
WEB_CONFIG=$(cat "$FIREBASE_WEB_CONFIG")
SERVICE_ACCOUNT=$(cat "$FIREBASE_SERVICE_ACCOUNT")

echo "🧪 Testing Firebase service account..."

# Test Firebase service account
TEST_RESULT=$(curl -s -X POST http://localhost:5000/api/config/test/firebase \
    -H "Content-Type: application/json" \
    -d "{\"serviceAccount\": $SERVICE_ACCOUNT}")

if echo "$TEST_RESULT" | grep -q '"success":true'; then
    PROJECT_ID=$(echo "$TEST_RESULT" | grep -o '"projectId":"[^"]*"' | cut -d'"' -f4)
    echo "✓ Firebase service account validated for project: $PROJECT_ID"
else
    ERROR=$(echo "$TEST_RESULT" | grep -o '"error":"[^"]*"' | cut -d'"' -f4)
    echo "❌ Firebase validation failed: $ERROR"
    exit 1
fi

echo ""
echo "💾 Completing setup..."

# Complete setup via API
SETUP_RESULT=$(curl -s -X POST http://localhost:5000/api/config/complete-setup \
    -H "Content-Type: application/json" \
    -d "{
        \"firebase\": {
            \"clientConfig\": $WEB_CONFIG,
            \"serviceAccount\": $SERVICE_ACCOUNT
        }
    }")

if echo "$SETUP_RESULT" | grep -q '"success":true'; then
    echo "✅ Setup completed successfully!"
    echo ""
    echo "📝 Configuration saved to: config/homevault.json"
    echo ""
    echo "🔒 Verifying file permissions..."
    if [ -f "../config/homevault.json" ]; then
        chmod 600 ../config/homevault.json
        ls -la ../config/homevault.json
    elif [ -f "./config/homevault.json" ]; then
        chmod 600 ./config/homevault.json
        ls -la ./config/homevault.json
    fi
    echo ""
    echo "⚠️  IMPORTANT: Restart the backend server for changes to take effect"
    echo ""
    echo "Restart commands:"
    echo "  pkill -f 'node server.js'"
    echo "  cd backend && node server.js > backend.log 2>&1 &"
    echo ""
    echo "🎉 Next steps:"
    echo "  1. Restart backend (see above)"
    echo "  2. Open http://localhost:3000/login"
    echo "  3. Create a user account"
    echo "  4. Upload photos and test features!"
    echo ""
else
    ERROR=$(echo "$SETUP_RESULT" | grep -o '"error":"[^"]*"' | cut -d'"' -f4)
    echo "❌ Setup failed: $ERROR"
    exit 1
fi

echo "✓ Setup complete!"
