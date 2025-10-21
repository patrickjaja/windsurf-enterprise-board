# Windsurf Analytics - Infrastructure Documentation

## Overview

Production-ready monitoring infrastructure for Windsurf Analytics using Docker Compose, InfluxDB 2.x, and Grafana.

## Architecture

```
┌─────────────────┐
│  Node.js App    │
│  (Collector)    │
└────────┬────────┘
         │ HTTP/Write
         ▼
┌─────────────────┐
│   InfluxDB 2.x  │ Port 8086
│  (Time Series   │ Retention: 30 days
│   Database)     │
└────────┬────────┘
         │ Flux Query
         ▼
┌─────────────────┐
│    Grafana      │ Port 3000
│  (Dashboards)   │ Auto-provisioned
└─────────────────┘
```

## Quick Start

### 1. Initial Setup

```bash
# Clone or navigate to project
cd /home/patrickjaja/development/windsurf-enterprise-board

# Create .env file from example
cp .env.example .env

# Edit .env and update credentials
nano .env
```

### 2. Start Infrastructure

```bash
# Start all services with one command
./docker-startup.sh
```

This will:
- Pull Docker images
- Start InfluxDB and Grafana
- Wait for services to be healthy
- Initialize InfluxDB bucket with 30-day retention
- Auto-provision Grafana datasource and dashboard

### 3. Access Services

- **InfluxDB UI**: http://localhost:8086
- **Grafana Dashboard**: http://localhost:3000
- **Windsurf Analytics Dashboard**: http://localhost:3000/d/windsurf-analytics

Default credentials are in `.env` file.

## Manual Operations

### Start Services

```bash
docker-compose up -d
```

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f influxdb
docker-compose logs -f grafana
```

### Stop Services

```bash
# Stop containers (keeps data)
docker-compose down

# Stop and remove volumes (deletes all data!)
docker-compose down -v
```

### Restart Services

```bash
docker-compose restart
```

### Check Service Health

```bash
docker-compose ps
```

## Data Schema

### InfluxDB Measurements

#### 1. user_activity
```
Tags:
  - user_email: string
  - user_name: string

Fields:
  - active_days: integer
  - last_activity_timestamp: timestamp
```

#### 2. autocomplete_usage
```
Tags:
  - user_email: string
  - language: string
  - ide: string
  - version: string

Fields:
  - num_acceptances: integer
  - num_lines_accepted: integer
  - num_bytes_accepted: integer
```

#### 3. cascade_usage
```
Tags:
  - user_email: string
  - tool_name: string
  - ide: string

Fields:
  - tool_count: integer
  - lines_suggested: integer
  - lines_accepted: integer
  - num_chats: integer
```

#### 4. command_usage
```
Tags:
  - user_email: string
  - language: string
  - command_source: string
  - mode: string

Fields:
  - lines_added: integer
  - lines_removed: integer
  - bytes_added: integer
  - accepted: boolean
```

## Grafana Dashboard Features

### Overview Row
- **Total Users**: Count of unique users
- **Active Users Last 24h**: Recent activity indicator
- **Inactive Users >5 days**: Alert metric with red threshold

### User Activity Row
- **User Activity Heatmap**: Daily activity visualization
- **Active Days Timeline**: Trend analysis over time

### Feature Usage Row
- **Autocomplete Usage**: Lines accepted over time
- **Cascade/Chat Usage**: Tool usage and chat metrics
- **Command Usage**: Lines added/removed tracking

### Tool Usage Breakdown Row
- **Top 15 Cascade Tools**: Bar chart of most-used tools
- **Language Distribution**: Pie chart of programming languages
- **IDE Distribution**: Donut chart of IDE usage

### Top Users Row
- **Most Active Users**: Ranked by active days
- **Top Autocomplete Users**: Ranked by lines accepted
- **Top Cascade Users**: Ranked by tool invocations

### Inactive Users Alert Row
- **Inactive Users List**: Users with no activity >5 days

### Dashboard Settings
- **Time Range**: Default last 30 days (configurable)
- **Auto-Refresh**: 5 minutes
- **User Filter**: Multi-select variable for filtering by user

## Configuration

### Environment Variables

Edit `.env` file to customize:

```bash
# InfluxDB
INFLUXDB_URL=http://localhost:8086
INFLUXDB_TOKEN=your-secure-token-here
INFLUXDB_ORG=windsurf-org
INFLUXDB_BUCKET=windsurf-metrics
INFLUXDB_RETENTION=30d
INFLUXDB_ADMIN_USER=admin
INFLUXDB_ADMIN_PASSWORD=secure-password

# Grafana
GRAFANA_ADMIN_USER=admin
GRAFANA_ADMIN_PASSWORD=secure-password

# Application
COLLECTION_INTERVAL=60
LOG_LEVEL=info
```

### Generate Secure Tokens

```bash
# Generate InfluxDB token
openssl rand -base64 32

# Generate password
openssl rand -base64 24
```

## Data Retention

Default retention policy: **30 days**

To change retention:

```bash
# Edit .env
INFLUXDB_RETENTION=60d  # 60 days

# Restart services
docker-compose restart influxdb

# Re-run initialization
./scripts/init-influxdb.sh
```

## Writing Data to InfluxDB

### Using Line Protocol

```bash
curl -X POST "http://localhost:8086/api/v2/write?org=windsurf-org&bucket=windsurf-metrics" \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: text/plain" \
  --data-binary "user_activity,user_email=user@example.com,user_name=John active_days=5,last_activity_timestamp=$(date +%s)000000000"
```

### From Node.js Application

```javascript
const { InfluxDB, Point } = require('@influxdata/influxdb-client');

const client = new InfluxDB({
  url: process.env.INFLUXDB_URL,
  token: process.env.INFLUXDB_TOKEN
});

const writeApi = client.getWriteApi(
  process.env.INFLUXDB_ORG,
  process.env.INFLUXDB_BUCKET
);

// Write user activity
const point = new Point('user_activity')
  .tag('user_email', 'user@example.com')
  .tag('user_name', 'John Doe')
  .intField('active_days', 5)
  .timestamp(new Date());

writeApi.writePoint(point);
await writeApi.close();
```

## Querying Data with Flux

### Example Queries

```flux
// Get all user activity
from(bucket: "windsurf-metrics")
  |> range(start: -30d)
  |> filter(fn: (r) => r["_measurement"] == "user_activity")

// Get top autocomplete users
from(bucket: "windsurf-metrics")
  |> range(start: -30d)
  |> filter(fn: (r) => r["_measurement"] == "autocomplete_usage")
  |> filter(fn: (r) => r["_field"] == "num_lines_accepted")
  |> group(columns: ["user_email"])
  |> sum()
  |> sort(columns: ["_value"], desc: true)
  |> limit(n: 10)

// Get inactive users
import "date"

from(bucket: "windsurf-metrics")
  |> range(start: -30d)
  |> filter(fn: (r) => r["_measurement"] == "user_activity")
  |> filter(fn: (r) => r["_field"] == "last_activity_timestamp")
  |> group(columns: ["user_email"])
  |> last()
  |> map(fn: (r) => ({
      r with days_inactive: int(v: (uint(v: now()) - uint(v: r._value)) / uint(v: 86400000000000))
    }))
  |> filter(fn: (r) => r.days_inactive > 5)
```

## Backup and Restore

### Backup InfluxDB Data

```bash
# Backup to local directory
docker-compose exec influxdb influx backup /var/lib/influxdb2/backup

# Copy backup from container
docker cp windsurf-influxdb:/var/lib/influxdb2/backup ./backup
```

### Restore InfluxDB Data

```bash
# Copy backup to container
docker cp ./backup windsurf-influxdb:/var/lib/influxdb2/backup

# Restore from backup
docker-compose exec influxdb influx restore /var/lib/influxdb2/backup
```

### Backup Grafana Dashboards

Dashboards are stored in `./grafana/dashboards/` directory and are version controlled.

## Troubleshooting

### InfluxDB Not Starting

```bash
# Check logs
docker-compose logs influxdb

# Check disk space
df -h

# Remove volumes and restart
docker-compose down -v
docker-compose up -d
```

### Grafana Not Showing Data

```bash
# Check datasource configuration
docker-compose exec grafana cat /etc/grafana/provisioning/datasources/influxdb.yml

# Restart Grafana
docker-compose restart grafana

# Check Grafana logs
docker-compose logs grafana
```

### Connection Refused Errors

```bash
# Verify services are running
docker-compose ps

# Check network
docker network inspect windsurf-enterprise-board_windsurf-network

# Restart all services
docker-compose restart
```

### Data Not Appearing in Dashboard

1. Verify data is being written to InfluxDB:
```bash
docker-compose exec influxdb influx query \
  'from(bucket:"windsurf-metrics") |> range(start:-1h) |> limit(n:10)'
```

2. Check Grafana query in dashboard panel
3. Verify time range in Grafana matches data timestamps
4. Check InfluxDB token permissions

## Performance Tuning

### InfluxDB

Add to `docker-compose.yml` under influxdb service:

```yaml
environment:
  - INFLUXDB_DATA_CACHE_MAX_MEMORY_SIZE=1073741824  # 1GB
  - INFLUXDB_DATA_QUERY_CONCURRENCY=4
```

### Grafana

Add to `docker-compose.yml` under grafana service:

```yaml
environment:
  - GF_DATABASE_CACHE_MODE=shared
  - GF_DATAPROXY_TIMEOUT=300
```

## Security Considerations

1. **Change Default Passwords**: Update all credentials in `.env`
2. **Use HTTPS**: Configure reverse proxy (nginx/traefik) for production
3. **Network Isolation**: Use Docker networks to isolate services
4. **Token Security**: Rotate InfluxDB tokens regularly
5. **Firewall Rules**: Restrict access to ports 3000 and 8086
6. **Backup Encryption**: Encrypt backups before storage

## Monitoring the Monitoring System

### Service Health Checks

Built-in health checks in docker-compose.yml:
- InfluxDB: `influx ping`
- Grafana: HTTP health endpoint

### Resource Usage

```bash
# Monitor container resources
docker stats windsurf-influxdb windsurf-grafana

# Check disk usage
du -sh /var/lib/docker/volumes/windsurf-enterprise-board_*
```

## Upgrading

### InfluxDB

```bash
# Backup data first!
./scripts/backup.sh

# Update version in docker-compose.yml
# influxdb:2.7-alpine -> influxdb:2.8-alpine

# Pull new image
docker-compose pull influxdb

# Restart
docker-compose up -d influxdb
```

### Grafana

```bash
# Update version in docker-compose.yml
# grafana/grafana:10.4.1 -> grafana/grafana:10.5.0

# Pull and restart
docker-compose pull grafana
docker-compose up -d grafana
```

## Support and Documentation

- **InfluxDB Docs**: https://docs.influxdata.com/influxdb/v2/
- **Grafana Docs**: https://grafana.com/docs/grafana/latest/
- **Flux Language**: https://docs.influxdata.com/flux/v0/

## License

[Your License Here]
