#!/bin/bash

# HomeVault Health Check Script
# Checks the health of all HomeVault services

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Determine which compose file to use
COMPOSE_FILE="docker-compose.dev.yml"
if [ "$1" = "prod" ] || [ "$1" = "production" ]; then
    COMPOSE_FILE="docker-compose.prod.yml"
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  HomeVault Health Check${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Overall health status
HEALTHY=true

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo -e "${RED}✗ Docker is not running${NC}"
    exit 1
fi

# Check backend API health
echo -n "Backend API:        "
if curl -f -s http://localhost:5000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Healthy${NC}"
else
    echo -e "${RED}✗ Unhealthy${NC}"
    HEALTHY=false
fi

# Check MongoDB
echo -n "MongoDB:            "
if docker exec homevault-mongo-dev mongosh --quiet --eval "db.adminCommand('ping')" > /dev/null 2>&1 ||
   docker exec homevault-mongo mongosh --quiet --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Connected${NC}"
else
    echo -e "${RED}✗ Unreachable${NC}"
    HEALTHY=false
fi

# Check frontend (dev mode only)
if [ "$COMPOSE_FILE" = "docker-compose.dev.yml" ]; then
    echo -n "Frontend:           "
    if curl -f -s http://localhost:3000 > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Running${NC}"
    else
        echo -e "${RED}✗ Not responding${NC}"
        HEALTHY=false
    fi
fi

echo ""

# Docker container status
echo -e "${BLUE}Container Status:${NC}"
cd "$PROJECT_ROOT"
docker compose -f "$COMPOSE_FILE" ps

echo ""

# Exit with appropriate code
if [ "$HEALTHY" = true ]; then
    echo -e "${GREEN}All services are healthy${NC}"
    exit 0
else
    echo -e "${RED}Some services are unhealthy${NC}"
    echo ""
    echo "Troubleshooting:"
    echo "  - View logs: docker compose -f $COMPOSE_FILE logs"
    echo "  - Restart services: docker compose -f $COMPOSE_FILE restart"
    echo "  - Check environment: cat .env"
    exit 1
fi
