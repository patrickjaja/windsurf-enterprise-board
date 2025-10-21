#!/bin/bash

# Validation script for Windsurf Analytics setup
# Checks all files and configurations are in place

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "Windsurf Analytics - Setup Validation"
echo "======================================"
echo ""

ERRORS=0
WARNINGS=0

# Function to check file exists
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1"
    else
        echo -e "${RED}✗${NC} $1 (MISSING)"
        ERRORS=$((ERRORS + 1))
    fi
}

# Function to check directory exists
check_dir() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} $1/"
    else
        echo -e "${RED}✗${NC} $1/ (MISSING)"
        ERRORS=$((ERRORS + 1))
    fi
}

# Function to check executable
check_exec() {
    if [ -x "$1" ]; then
        echo -e "${GREEN}✓${NC} $1 (executable)"
    else
        echo -e "${YELLOW}⚠${NC} $1 (not executable)"
        WARNINGS=$((WARNINGS + 1))
    fi
}

echo "Checking core files..."
check_file "docker-compose.yml"
check_file "package.json"
check_file "tsconfig.json"
check_file ".env.example"
check_file "README.md"
check_file "INFRASTRUCTURE.md"
check_file "Makefile"
echo ""

echo "Checking scripts..."
check_file "docker-startup.sh"
check_exec "docker-startup.sh"
check_file "scripts/init-influxdb.sh"
check_exec "scripts/init-influxdb.sh"
echo ""

echo "Checking Grafana configuration..."
check_dir "grafana"
check_dir "grafana/provisioning"
check_dir "grafana/provisioning/datasources"
check_dir "grafana/provisioning/dashboards"
check_dir "grafana/dashboards"
check_file "grafana/provisioning/datasources/influxdb.yml"
check_file "grafana/provisioning/dashboards/dashboard.yml"
check_file "grafana/dashboards/windsurf-analytics.json"
echo ""

echo "Checking source code structure..."
check_dir "src"
check_dir "src/collectors"
check_dir "src/storage"
check_dir "src/types"
check_dir "src/utils"
check_file "src/index.ts"
echo ""

echo "Checking environment configuration..."
if [ -f ".env" ]; then
    echo -e "${GREEN}✓${NC} .env exists"

    # Check for default passwords
    if grep -q "windsurf-admin-2024" .env 2>/dev/null; then
        echo -e "${YELLOW}⚠${NC} Using default InfluxDB password (change in production!)"
        WARNINGS=$((WARNINGS + 1))
    fi

    if grep -q "grafana-admin-2024" .env 2>/dev/null; then
        echo -e "${YELLOW}⚠${NC} Using default Grafana password (change in production!)"
        WARNINGS=$((WARNINGS + 1))
    fi

    if grep -q "windsurf-super-secret-token-change-me" .env 2>/dev/null; then
        echo -e "${YELLOW}⚠${NC} Using default InfluxDB token (change in production!)"
        WARNINGS=$((WARNINGS + 1))
    fi
else
    echo -e "${YELLOW}⚠${NC} .env not found (will be created from .env.example)"
    WARNINGS=$((WARNINGS + 1))
fi
echo ""

echo "Checking Docker..."
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker is installed"
    docker --version
else
    echo -e "${RED}✗${NC} Docker is not installed"
    ERRORS=$((ERRORS + 1))
fi

if command -v docker-compose &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker Compose is installed"
    docker-compose --version
else
    echo -e "${RED}✗${NC} Docker Compose is not installed"
    ERRORS=$((ERRORS + 1))
fi
echo ""

echo "Checking Node.js..."
if command -v node &> /dev/null; then
    echo -e "${GREEN}✓${NC} Node.js is installed"
    node --version
else
    echo -e "${YELLOW}⚠${NC} Node.js is not installed (needed for development)"
    WARNINGS=$((WARNINGS + 1))
fi

if command -v npm &> /dev/null; then
    echo -e "${GREEN}✓${NC} npm is installed"
    npm --version
else
    echo -e "${YELLOW}⚠${NC} npm is not installed (needed for development)"
    WARNINGS=$((WARNINGS + 1))
fi
echo ""

echo "======================================"
echo "Validation Summary"
echo "======================================"

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}✓ All checks passed! Setup is complete.${NC}"
    echo ""
    echo "Next steps:"
    echo "  1. Review and update .env file with secure credentials"
    echo "  2. Run: ./docker-startup.sh"
    echo "  3. Access Grafana at http://localhost:3000"
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠ Setup is functional but has $WARNINGS warning(s).${NC}"
    echo ""
    echo "You can proceed, but address warnings for production use."
    exit 0
else
    echo -e "${RED}✗ Setup has $ERRORS error(s) and $WARNINGS warning(s).${NC}"
    echo ""
    echo "Please fix errors before proceeding."
    exit 1
fi
