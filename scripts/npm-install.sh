#!/bin/bash

# HomeVault NPM Installation Script
# Installs all dependencies for development without Docker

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

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}    HomeVault NPM Installation${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check Node.js version
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js 18 or higher from: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Error: Node.js version 18 or higher is required${NC}"
    echo "Current version: $(node -v)"
    echo "Please upgrade Node.js from: https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node -v) is installed${NC}"
echo ""

# Install root dependencies
echo -e "${BLUE}Installing root dependencies...${NC}"
cd "$PROJECT_ROOT"
npm install
echo -e "${GREEN}✓ Root dependencies installed${NC}"
echo ""

# Install backend dependencies
echo -e "${BLUE}Installing backend dependencies...${NC}"
cd "$PROJECT_ROOT/backend"
npm install
echo -e "${GREEN}✓ Backend dependencies installed${NC}"
echo ""

# Install frontend dependencies
echo -e "${BLUE}Installing frontend dependencies...${NC}"
cd "$PROJECT_ROOT/frontend"
npm install --legacy-peer-deps
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
echo ""

# Create uploads directory
echo -e "${BLUE}Creating uploads directory...${NC}"
cd "$PROJECT_ROOT"
mkdir -p uploads
echo -e "${GREEN}✓ Uploads directory created${NC}"
echo ""

# Check for .env file
if [ ! -f "$PROJECT_ROOT/.env" ]; then
    echo -e "${YELLOW}⚠ No .env file found${NC}"
    echo "Creating .env from template..."
    
    if [ -f "$PROJECT_ROOT/.env.example" ]; then
        cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
        echo -e "${GREEN}✓ .env file created${NC}"
        echo -e "${YELLOW}Please edit .env and add your configuration${NC}"
    fi
fi

if [ ! -f "$PROJECT_ROOT/backend/.env" ]; then
    echo -e "${YELLOW}⚠ No backend/.env file found${NC}"
    echo "Creating backend/.env from template..."
    
    if [ -f "$PROJECT_ROOT/backend/.env.example" ]; then
        cp "$PROJECT_ROOT/backend/.env.example" "$PROJECT_ROOT/backend/.env"
        echo -e "${GREEN}✓ backend/.env file created${NC}"
        echo -e "${YELLOW}Please edit backend/.env and add your configuration${NC}"
    fi
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Installation Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Next steps:"
echo "  1. Configure .env file with your Firebase credentials"
echo "  2. Start MongoDB (or use Docker: docker run -d -p 27017:27017 mongo:7.0)"
echo "  3. Start backend: cd backend && npm run dev"
echo "  4. Start frontend: cd frontend && npm start"
echo ""
echo "Or use Docker instead:"
echo "  ./scripts/quickstart.sh"
echo ""
