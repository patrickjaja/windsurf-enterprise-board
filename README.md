# Windsurf Analytics Enterprise Board

Production-ready analytics and monitoring system for Windsurf IDE usage across your organization.

## Features

- Real-time user activity tracking
- Autocomplete usage analytics
- Cascade/Chat tool monitoring
- Command execution metrics
- 30-day data retention
- Auto-refreshing dashboards
- Inactive user alerts

## Stack

- **Data Collection**: Node.js with TypeScript
- **Time-Series Database**: InfluxDB 2.x
- **Visualization**: Grafana 10.x
- **Deployment**: Docker Compose

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for development)
- 4GB+ RAM recommended

### Installation

```bash
# 1. Clone repository
git clone <your-repo-url>
cd windsurf-enterprise-board

# 2. Install dependencies (for development)
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env and update credentials

# 4. Start infrastructure
./docker-startup.sh
```

### Access Services

After running `./docker-startup.sh`, access:

- **Grafana Dashboard**: http://localhost:3000
  - Username: `admin`
  - Password: (see `.env`)
  - Dashboard: http://localhost:3000/d/windsurf-analytics

- **InfluxDB UI**: http://localhost:8086
  - Username: `admin`
  - Password: (see `.env`)

## Project Structure

```
windsurf-enterprise-board/
├── src/                          # Node.js application source
│   ├── collectors/               # Data collectors
│   ├── services/                 # InfluxDB service layer
│   └── index.ts                  # Main entry point
├── grafana/
│   ├── provisioning/
│   │   ├── datasources/          # Auto-configured InfluxDB connection
│   │   └── dashboards/           # Dashboard provisioning config
│   └── dashboards/
│       └── windsurf-analytics.json  # Main analytics dashboard
├── scripts/
│   └── init-influxdb.sh          # Database initialization
├── docker-compose.yml            # Service orchestration
├── docker-startup.sh             # One-command startup
└── .env.example                  # Environment template
```

## Dashboard Overview

### Panels Included

1. **Overview Metrics**
   - Total Users
   - Active Users (24h)
   - Inactive Users (>5 days)

2. **User Activity**
   - Activity Heatmap
   - Active Days Timeline

3. **Feature Usage**
   - Autocomplete Lines Accepted
   - Cascade/Chat Usage
   - Command Execution

4. **Tool Analytics**
   - Top 15 Cascade Tools
   - Language Distribution
   - IDE Distribution

5. **Top Users**
   - Most Active Users
   - Top Autocomplete Users
   - Top Cascade Users

6. **Alerts**
   - Inactive Users List

## Development

### Run Collector Locally

```bash
# Build TypeScript
npm run build

# Start collector
npm start
```

### Watch Mode

```bash
npm run dev
```

### Linting

```bash
npm run lint
```

## Data Collection

The system collects four types of metrics:

1. **User Activity**: Active days, last activity timestamp
2. **Autocomplete Usage**: Acceptances, lines/bytes accepted
3. **Cascade Usage**: Tool invocations, chats, suggestions
4. **Command Usage**: Lines added/removed, bytes modified

Data is collected hourly by default (configurable via `COLLECTION_INTERVAL`).

## Configuration

### Environment Variables

Key variables in `.env`:

```bash
# InfluxDB
INFLUXDB_URL=http://localhost:8086
INFLUXDB_TOKEN=your-secure-token
INFLUXDB_ORG=windsurf-org
INFLUXDB_BUCKET=windsurf-metrics
INFLUXDB_RETENTION=30d

# Grafana
GRAFANA_ADMIN_PASSWORD=secure-password

# Collection
COLLECTION_INTERVAL=60  # minutes
LOG_LEVEL=info
```

## Operations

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
# Stop (keeps data)
docker-compose down

# Stop and remove all data
docker-compose down -v
```

### Restart Services

```bash
docker-compose restart
```

### Check Health

```bash
docker-compose ps
```

## Data Retention

Default: **30 days**

To change:
1. Edit `.env`: `INFLUXDB_RETENTION=60d`
2. Restart: `docker-compose restart influxdb`
3. Re-initialize: `./scripts/init-influxdb.sh`

## Backup

### Backup InfluxDB

```bash
docker-compose exec influxdb influx backup /var/lib/influxdb2/backup
docker cp windsurf-influxdb:/var/lib/influxdb2/backup ./backup
```

### Restore InfluxDB

```bash
docker cp ./backup windsurf-influxdb:/var/lib/influxdb2/backup
docker-compose exec influxdb influx restore /var/lib/influxdb2/backup
```

## Security

1. **Change default passwords** in `.env`
2. **Rotate tokens** regularly
3. **Use HTTPS** in production (configure reverse proxy)
4. **Restrict network access** to ports 3000/8086
5. **Enable firewall rules**

Generate secure credentials:

```bash
# Token
openssl rand -base64 32

# Password
openssl rand -base64 24
```

## Troubleshooting

### Services Won't Start

```bash
# Check logs
docker-compose logs

# Remove volumes and restart
docker-compose down -v
./docker-startup.sh
```

### No Data in Dashboard

1. Verify InfluxDB has data:
```bash
docker-compose exec influxdb influx query \
  'from(bucket:"windsurf-metrics") |> range(start:-1h) |> limit(n:10)'
```

2. Check time range in Grafana
3. Verify datasource connection in Grafana settings

### Permission Errors

```bash
# Fix script permissions
chmod +x docker-startup.sh scripts/init-influxdb.sh
```

## Documentation

- **Infrastructure Guide**: [INFRASTRUCTURE.md](./INFRASTRUCTURE.md)
- **InfluxDB Docs**: https://docs.influxdata.com/influxdb/v2/
- **Grafana Docs**: https://grafana.com/docs/grafana/latest/

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Submit pull request

## License

[Your License]

## Support

For issues and questions, please open a GitHub issue.
