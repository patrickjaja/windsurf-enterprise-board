#!/bin/bash

# Windsurf Analytics - Docker Startup Script
# This script starts all services and performs initialization

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ASCII Art Banner
echo -e "${BLUE}"
cat << "EOF"
╦ ╦┬┌┐┌┌┬┐┌─┐┬ ┬┬─┐┌─┐  ╔═╗┌┐┌┌─┐┬ ┬ ┬┌┬┐┬┌─┐┌─┐
║║║││││ ││└─┐│ │├┬┘├┤   ╠═╣│││├─┤│ └┬┘ │ ││  └─┐
╚╩╝┴┘└┘─┴┘└─┘└─┘┴└─└    ╩ ╩┘└┘┴ ┴┴─┘┴  ┴ ┴└─┘└─┘
EOF
echo -e "${NC}"

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}No .env file found. Creating from .env.example...${NC}"
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${GREEN}.env file created. Please review and update the credentials!${NC}"
        echo -e "${YELLOW}Press Enter to continue or Ctrl+C to exit and edit .env first...${NC}"
        read
    else
        echo -e "${RED}Error: .env.example not found!${NC}"
        exit 1
    fi
fi

# Load environment variables
export $(cat .env | grep -v '^#' | xargs)

echo -e "${YELLOW}Starting Windsurf Analytics Infrastructure...${NC}"
echo ""

# Stop any existing containers
echo -e "${YELLOW}Stopping any existing containers...${NC}"
docker-compose down 2>/dev/null || true

# Pull latest images
echo -e "${YELLOW}Pulling latest Docker images...${NC}"
docker-compose pull

# Start services
echo -e "${YELLOW}Starting services...${NC}"
docker-compose up -d

echo ""
echo -e "${YELLOW}Waiting for services to be healthy...${NC}"

# Wait for InfluxDB
echo -n "Waiting for InfluxDB"
MAX_TRIES=60
COUNTER=0

until docker-compose exec -T influxdb influx ping &>/dev/null; do
    COUNTER=$((COUNTER+1))
    if [ $COUNTER -gt $MAX_TRIES ]; then
        echo -e "\n${RED}InfluxDB failed to start${NC}"
        docker-compose logs influxdb
        exit 1
    fi
    echo -n "."
    sleep 1
done

echo -e "\n${GREEN}InfluxDB is ready!${NC}"

# Wait for Grafana
echo -n "Waiting for Grafana"
COUNTER=0

until curl -s http://localhost:3000/api/health &>/dev/null; do
    COUNTER=$((COUNTER+1))
    if [ $COUNTER -gt $MAX_TRIES ]; then
        echo -e "\n${RED}Grafana failed to start${NC}"
        docker-compose logs grafana
        exit 1
    fi
    echo -n "."
    sleep 1
done

echo -e "\n${GREEN}Grafana is ready!${NC}"

# Run InfluxDB initialization
echo ""
echo -e "${YELLOW}Running InfluxDB initialization...${NC}"
./scripts/init-influxdb.sh

echo ""
echo -e "${GREEN}================== All Services Started! ==================${NC}"
echo ""
echo -e "${BLUE}Access URLs:${NC}"
echo -e "  InfluxDB UI:  ${GREEN}http://localhost:8086${NC}"
echo -e "  Grafana:      ${GREEN}http://localhost:3000${NC}"
echo ""
echo -e "${BLUE}Default Credentials:${NC}"
echo -e "  InfluxDB:"
echo -e "    Username: ${INFLUXDB_ADMIN_USER}"
echo -e "    Password: ${INFLUXDB_ADMIN_PASSWORD}"
echo -e "    Token:    ${INFLUXDB_TOKEN:0:20}... (see .env)"
echo ""
echo -e "  Grafana:"
echo -e "    Username: ${GRAFANA_ADMIN_USER}"
echo -e "    Password: ${GRAFANA_ADMIN_PASSWORD}"
echo ""
echo -e "${BLUE}Dashboard:${NC}"
echo -e "  The Windsurf Analytics dashboard will be automatically"
echo -e "  provisioned in Grafana at:"
echo -e "  ${GREEN}http://localhost:3000/d/windsurf-analytics${NC}"
echo ""
echo -e "${YELLOW}Note: Please change default passwords in production!${NC}"
echo -e "${GREEN}============================================================${NC}"
echo ""
echo -e "${YELLOW}To view logs:${NC}"
echo -e "  docker-compose logs -f"
echo ""
echo -e "${YELLOW}To stop services:${NC}"
echo -e "  docker-compose down"
echo ""
echo -e "${YELLOW}To stop and remove volumes:${NC}"
echo -e "  docker-compose down -v"
echo ""
