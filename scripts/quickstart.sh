#!/bin/bash

# HomeVault Quick Start Script
# Automatically sets up and starts HomeVault in development or production mode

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

# Default to development mode
MODE="${1:-dev}"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    HomeVault Quick Start${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed${NC}"
    echo "Please install Docker Desktop from: https://www.docker.com/products/docker-desktop"
    exit 1
fi

# Check if Docker Compose is available
if ! docker compose version &> /dev/null; then
    echo -e "${RED}Error: Docker Compose is not available${NC}"
    echo "Please install Docker Compose or upgrade Docker Desktop"
    exit 1
fi

echo -e "${GREEN}✓ Docker and Docker Compose are installed${NC}"
echo ""

# Check for .env file
if [ ! -f "$PROJECT_ROOT/.env" ]; then
    echo -e "${YELLOW}⚠ No .env file found${NC}"
    echo "Creating .env from template..."
    
    if [ -f "$PROJECT_ROOT/.env.example" ]; then
        cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
        echo -e "${GREEN}✓ .env file created${NC}"
        echo -e "${YELLOW}Please edit .env and add your Firebase credentials${NC}"
    else
        echo -e "${RED}Error: .env.example not found${NC}"
        exit 1
    fi
fi

# Check for Firebase configuration
if ! grep -q "FIREBASE_SERVICE_ACCOUNT_KEY" "$PROJECT_ROOT/.env" || \
   [ -z "$(grep FIREBASE_SERVICE_ACCOUNT_KEY $PROJECT_ROOT/.env | grep -v '^#' | cut -d'=' -f2-)" ]; then
    echo -e "${YELLOW}⚠ Firebase configuration not found in .env${NC}"
    echo "Please add FIREBASE_SERVICE_ACCOUNT_KEY or FIREBASE_SERVICE_ACCOUNT_KEY_PATH to .env"
    echo "See FIREBASE_SETUP.md for instructions"
fi

echo ""

# Start based on mode
if [ "$MODE" = "prod" ] || [ "$MODE" = "production" ]; then
    echo -e "${BLUE}Starting HomeVault in ${GREEN}PRODUCTION${BLUE} mode...${NC}"
    echo ""
    
    # Check for production secrets
    if [ ! -d "$PROJECT_ROOT/secrets" ] || [ -z "$(ls -A $PROJECT_ROOT/secrets/*.txt 2>/dev/null)" ]; then
        echo -e "${YELLOW}⚠ Production secrets not found${NC}"
        echo "Run ./scripts/setup-secrets.sh to create secret files"
        echo ""
        read -p "Continue anyway? (y/N) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
    
    # Build and start production services
    cd "$PROJECT_ROOT"
    docker compose -f docker-compose.prod.yml build
    docker compose -f docker-compose.prod.yml up -d
    
    echo ""
    echo -e "${GREEN}✓ HomeVault started in production mode${NC}"
    echo ""
    echo "Services:"
    echo "  - Application: http://localhost:5000"
    echo "  - MongoDB: localhost:27017"
    echo ""
    echo "Useful commands:"
    echo "  View logs:    docker compose -f docker-compose.prod.yml logs -f"
    echo "  Stop:         docker compose -f docker-compose.prod.yml down"
    echo "  Restart:      docker compose -f docker-compose.prod.yml restart"
    echo "  Health check: ./scripts/health-check.sh"
    
else
    echo -e "${BLUE}Starting HomeVault in ${YELLOW}DEVELOPMENT${BLUE} mode...${NC}"
    echo ""
    
    # Build and start development services
    cd "$PROJECT_ROOT"
    docker compose -f docker-compose.dev.yml build
    docker compose -f docker-compose.dev.yml up -d
    
    echo ""
    echo -e "${GREEN}✓ HomeVault started in development mode${NC}"
    echo ""
    echo "Services:"
    echo "  - Frontend:   http://localhost:3000"
    echo "  - Backend:    http://localhost:5000"
    echo "  - MongoDB:    localhost:27017"
    echo ""
    echo "Useful commands:"
    echo "  View logs:    docker compose -f docker-compose.dev.yml logs -f"
    echo "  Stop:         docker compose -f docker-compose.dev.yml down"
    echo "  Restart:      docker compose -f docker-compose.dev.yml restart"
    echo "  Shell:        docker compose -f docker-compose.dev.yml exec backend sh"
fi

echo ""
echo -e "${BLUE}========================================${NC}"
