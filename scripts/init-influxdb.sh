#!/bin/bash

# InfluxDB Initialization Script for Windsurf Analytics
# This script waits for InfluxDB to be ready and ensures the bucket is properly configured

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Default values
INFLUXDB_URL="${INFLUXDB_URL:-http://localhost:8086}"
INFLUXDB_TOKEN="${INFLUXDB_TOKEN:-windsurf-super-secret-token-change-me}"
INFLUXDB_ORG="${INFLUXDB_ORG:-windsurf-org}"
INFLUXDB_BUCKET="${INFLUXDB_BUCKET:-windsurf-metrics}"
INFLUXDB_RETENTION="${INFLUXDB_RETENTION:-30d}"

echo -e "${YELLOW}Waiting for InfluxDB to be ready...${NC}"

# Wait for InfluxDB to be ready (max 60 seconds)
MAX_TRIES=60
COUNTER=0

until curl -s "${INFLUXDB_URL}/health" | grep -q '"status":"pass"' 2>/dev/null; do
    COUNTER=$((COUNTER+1))
    if [ $COUNTER -gt $MAX_TRIES ]; then
        echo -e "${RED}InfluxDB failed to start within 60 seconds${NC}"
        exit 1
    fi
    echo -n "."
    sleep 1
done

echo -e "\n${GREEN}InfluxDB is ready!${NC}"

# Check if bucket exists
echo -e "${YELLOW}Checking if bucket '${INFLUXDB_BUCKET}' exists...${NC}"

BUCKET_CHECK=$(curl -s -X GET "${INFLUXDB_URL}/api/v2/buckets?org=${INFLUXDB_ORG}&name=${INFLUXDB_BUCKET}" \
    -H "Authorization: Token ${INFLUXDB_TOKEN}" \
    -H "Content-Type: application/json")

if echo "$BUCKET_CHECK" | grep -q "\"name\":\"${INFLUXDB_BUCKET}\""; then
    echo -e "${GREEN}Bucket '${INFLUXDB_BUCKET}' already exists${NC}"

    # Update retention policy
    BUCKET_ID=$(echo "$BUCKET_CHECK" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

    echo -e "${YELLOW}Updating retention policy to ${INFLUXDB_RETENTION}...${NC}"
    curl -s -X PATCH "${INFLUXDB_URL}/api/v2/buckets/${BUCKET_ID}" \
        -H "Authorization: Token ${INFLUXDB_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "{\"retentionRules\": [{\"type\": \"expire\", \"everySeconds\": 2592000}]}" > /dev/null

    echo -e "${GREEN}Retention policy updated${NC}"
else
    echo -e "${YELLOW}Creating bucket '${INFLUXDB_BUCKET}' with ${INFLUXDB_RETENTION} retention...${NC}"

    # Create bucket with retention policy (30 days = 2592000 seconds)
    curl -s -X POST "${INFLUXDB_URL}/api/v2/buckets" \
        -H "Authorization: Token ${INFLUXDB_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "{
            \"orgID\": \"${INFLUXDB_ORG}\",
            \"name\": \"${INFLUXDB_BUCKET}\",
            \"retentionRules\": [
                {
                    \"type\": \"expire\",
                    \"everySeconds\": 2592000
                }
            ]
        }" > /dev/null

    echo -e "${GREEN}Bucket created successfully${NC}"
fi

# Display connection details
echo ""
echo -e "${GREEN}================== InfluxDB Configuration ==================${NC}"
echo -e "URL:          ${INFLUXDB_URL}"
echo -e "Organization: ${INFLUXDB_ORG}"
echo -e "Bucket:       ${INFLUXDB_BUCKET}"
echo -e "Retention:    ${INFLUXDB_RETENTION}"
echo -e "Token:        ${INFLUXDB_TOKEN:0:20}... (truncated)"
echo -e "${GREEN}============================================================${NC}"
echo ""

# Test write access
echo -e "${YELLOW}Testing write access to bucket...${NC}"

TEST_WRITE=$(curl -s -X POST "${INFLUXDB_URL}/api/v2/write?org=${INFLUXDB_ORG}&bucket=${INFLUXDB_BUCKET}&precision=ns" \
    -H "Authorization: Token ${INFLUXDB_TOKEN}" \
    -H "Content-Type: text/plain; charset=utf-8" \
    --data-binary "test_metric,source=init_script value=1" \
    -w "%{http_code}")

if [ "$TEST_WRITE" = "204" ]; then
    echo -e "${GREEN}Write test successful!${NC}"
else
    echo -e "${RED}Write test failed with HTTP code: ${TEST_WRITE}${NC}"
    exit 1
fi

echo -e "${GREEN}InfluxDB initialization complete!${NC}"
