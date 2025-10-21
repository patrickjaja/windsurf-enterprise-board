# Windsurf Analytics Collector - Quick Start Guide

## Prerequisites Check

```bash
# Check Node.js version (should be >= 24.0.0)
node --version

# Check npm
npm --version

# Verify project location
pwd  # Should be in windsurf-enterprise-board directory
```

## Installation (5 minutes)

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Configure Environment

```bash
# Copy example config
cp .env.example .env

# Edit .env file
nano .env  # or use your preferred editor
```

**Required Configuration**:
```env
WINDSURF_SERVICE_KEY=your_actual_service_key_here
INFLUXDB_URL=http://localhost:8086
INFLUXDB_TOKEN=your_influxdb_token
INFLUXDB_ORG=your_org_name
INFLUXDB_BUCKET=windsurf_analytics
```

### Step 3: Build the Application

```bash
npm run build
```

You should see:
```
> windsurf-analytics-collector@1.0.0 build
> tsc
```

No errors = success!

## First Run (2 minutes)

### Option A: Test with Last 3 Hours (Recommended for Testing)

```bash
npm run dev collect -- --last-3-hours
```

**Expected Output**:
```
=======================================================
    WINDSURF ANALYTICS DATA COLLECTION
=======================================================

Configuration:
──────────────────────────────────────────────────────
Windsurf API URL:    https://server.codeium.com
Windsurf Service Key: ntGU***nwo=
InfluxDB URL:        http://localhost:8086
InfluxDB Org:        windsurf-org
InfluxDB Bucket:     windsurf_analytics
InfluxDB Token:      your***
Log Level:           info
──────────────────────────────────────────────────────

Time range: Last 3 hours

Starting data collection...

[User Activity] Collecting data...
[User Activity] Writing 25 points to InfluxDB...
[User Activity] ✓ Success - 25 points written in 523ms

[Autocomplete Metrics] Collecting data...
[Autocomplete Metrics] Writing 150 points to InfluxDB...
[Autocomplete Metrics] ✓ Success - 150 points written in 892ms

...

=======================================================
           COLLECTION SUMMARY
=======================================================

Total Points Collected:     450
Successful Collectors:      5
Failed Collectors:          0
Total Duration:             3245ms
```

### Option B: Check Inactive Users

```bash
npm run dev check-inactive
```

**Expected Output**:
```
=======================================================
           INACTIVE USERS REPORT
=======================================================

Found 3 users inactive for 5+ days:

──────────────────────────────────────────────────────────────────────────────
User Email                          Last Activity            Days Inactive    Total Active Days
──────────────────────────────────────────────────────────────────────────────
inactive.user@company.com          2024-01-10 14:23:45      15              120
another.user@company.com           2024-01-12 09:15:30      13              85
test.user@company.com              2024-01-14 16:42:10      11              45
──────────────────────────────────────────────────────────────────────────────

Summary:
  Total inactive users: 3
  Average days inactive: 13.0
  Maximum days inactive: 15
```

## Common Commands

### Development

```bash
# Run with debugging
LOG_LEVEL=debug npm run dev collect -- --last-3-hours

# Check TypeScript compilation
npm run build

# Run linting (if configured)
npm run lint
```

### Production

```bash
# Build for production
npm run build

# Run production build
npm start collect -- --last-24-hours

# Run specific date range
npm start collect -- \
  --start "2024-01-01T00:00:00Z" \
  --end "2024-01-31T23:59:59Z"
```

## Verification Steps

### 1. Verify Build Output

```bash
ls -la dist/
```

You should see:
- `alerts/` directory
- `api/` directory
- `collectors/` directory
- `storage/` directory
- `types/` directory
- `utils/` directory
- `index.js` and `index.d.ts`

### 2. Verify InfluxDB Connection

Before running the collector, test InfluxDB:

```bash
# Check InfluxDB health
curl http://localhost:8086/health

# Should return:
# {"name":"influxdb","message":"ready for queries and writes","status":"pass","checks":[],"version":"2.x.x","commit":"..."}
```

### 3. Test Configuration

```bash
# Run a dry-run test
npm run dev collect -- --last-3-hours
```

Watch for:
- ✓ Configuration loads successfully
- ✓ Connects to Windsurf API
- ✓ Connects to InfluxDB
- ✓ Collects data
- ✓ Writes to InfluxDB

## Troubleshooting

### Build Fails

**Error**: `Cannot find module 'typescript'`

**Solution**:
```bash
npm install --save-dev typescript
npm run build
```

### Configuration Error

**Error**: `Configuration validation failed: INFLUXDB_TOKEN is required`

**Solution**: Edit `.env` and add all required variables:
```bash
nano .env
```

### API Connection Fails

**Error**: `Failed to fetch user activity`

**Solutions**:
1. Verify service key: `echo $WINDSURF_SERVICE_KEY`
2. Test API manually:
```bash
curl -X POST https://server.codeium.com/api/v1/UserPageAnalytics \
  -H "Content-Type: application/json" \
  -d '{"service_key": "your_key_here"}'
```

### InfluxDB Connection Fails

**Error**: `Failed to write points to InfluxDB`

**Solutions**:
1. Check InfluxDB is running: `curl http://localhost:8086/health`
2. Verify token is valid in InfluxDB UI
3. Check bucket exists
4. Verify organization name

### No Data Collected

**Possible Causes**:
1. Time range too narrow (no data exists)
2. API returns empty results
3. Transformation errors

**Debug**:
```bash
LOG_LEVEL=debug npm run dev collect -- --last-24-hours
```

Check logs for:
- API response sizes
- Transformation errors
- Points created vs. written

## Next Steps

### 1. Set Up Automated Collection

**Cron Job** (Linux/Mac):
```bash
# Edit crontab
crontab -e

# Add hourly collection
0 * * * * cd /path/to/windsurf-enterprise-board && npm start collect -- --last-3-hours >> /var/log/windsurf-collector.log 2>&1
```

**Task Scheduler** (Windows):
```powershell
# Create scheduled task
$action = New-ScheduledTaskAction -Execute "npm" -Argument "start collect -- --last-3-hours" -WorkingDirectory "C:\path\to\project"
$trigger = New-ScheduledTaskTrigger -Once -At 3am -RepetitionInterval (New-TimeSpan -Hours 1)
Register-ScheduledTask -Action $action -Trigger $trigger -TaskName "WindsurfCollector"
```

### 2. Monitor Inactive Users

Set up daily check:
```bash
# Daily at 9 AM
0 9 * * * cd /path/to/windsurf-enterprise-board && npm start check-inactive >> /var/log/inactive-users.log 2>&1
```

### 3. View Data in InfluxDB

Open InfluxDB UI: http://localhost:8086

**Example Query**:
```flux
from(bucket: "windsurf_analytics")
  |> range(start: -24h)
  |> filter(fn: (r) => r._measurement == "user_activity")
  |> filter(fn: (r) => r._field == "active_days")
```

### 4. Create Grafana Dashboards

1. Add InfluxDB data source in Grafana
2. Create panels using measurements:
   - `user_activity`
   - `autocomplete_usage`
   - `chat_usage`
   - `command_usage`
   - `cascade_lines`
   - `cascade_runs`
   - `cascade_tool_usage`

## CLI Command Reference

### collect

Collect analytics data from Windsurf API

**Options**:
- `--last-3-hours` - Collect last 3 hours of data
- `--last-24-hours` - Collect last 24 hours of data
- `--start <date>` - Start date (ISO 8601 format)
- `--end <date>` - End date (ISO 8601 format)

**Examples**:
```bash
# All data (no time filter)
npm run dev collect

# Last 3 hours
npm run dev collect -- --last-3-hours

# Last 24 hours
npm run dev collect -- --last-24-hours

# Specific range
npm run dev collect -- \
  --start "2024-01-01T00:00:00Z" \
  --end "2024-01-31T23:59:59Z"
```

### check-inactive

Check for inactive users

**Options**:
- `--days <number>` - Days to consider inactive (default: 5)

**Examples**:
```bash
# Default (5 days)
npm run dev check-inactive

# Custom threshold (7 days)
npm run dev check-inactive -- --days 7

# 30 days
npm run dev check-inactive -- --days 30
```

## Performance Tips

### Optimal Collection Frequency

- **Hourly**: Use `--last-3-hours` (overlap ensures no data loss)
- **Daily**: Use `--last-24-hours`
- **Weekly**: Use custom date range

### Memory Usage

Typical memory usage:
- Small dataset (< 100 users): ~50MB
- Medium dataset (100-500 users): ~100MB
- Large dataset (> 500 users): ~200MB

### Batch Size

All writes use batching automatically. No configuration needed.

## Getting Help

### Check Logs

Always run with debug logging first:
```bash
LOG_LEVEL=debug npm run dev collect -- --last-3-hours
```

### Common Issues

1. **Build errors**: Check TypeScript version
2. **Connection errors**: Verify .env configuration
3. **No data**: Check time range and API response
4. **InfluxDB errors**: Verify bucket and token

### Documentation

- [COLLECTOR_GUIDE.md](./COLLECTOR_GUIDE.md) - Complete developer guide
- [README.md](./README.md) - Project overview
- [INFRASTRUCTURE.md](./INFRASTRUCTURE.md) - Infrastructure setup

### Support

For issues:
1. Check logs with `LOG_LEVEL=debug`
2. Review documentation
3. Open GitHub issue with logs

---

**You're ready to start collecting Windsurf analytics data!**

Run your first collection:
```bash
npm run dev collect -- --last-3-hours
```
