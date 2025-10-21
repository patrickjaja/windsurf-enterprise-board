# ⚡ Windsurf Analytics - Quick Reference Card

## 🚀 System Status: OPERATIONAL ✅

```
┌─────────────────────────────────────────────────┐
│  Infrastructure: ✅ Running                     │
│  InfluxDB:       ✅ Initialized                 │
│  Grafana:        ✅ Accessible                  │
│  Collector:      ✅ Built                       │
│  Dashboard:      ✅ Configured                  │
│  API Access:     ⚠️ Needs Verification          │
└─────────────────────────────────────────────────┘
```

---

## 🔑 Quick Access

### Grafana Dashboard
```bash
URL:      http://localhost:3000
Login:    admin / grafana-admin-2024
Direct:   http://localhost:3000/d/windsurf-analytics
```

### InfluxDB
```bash
URL:      http://localhost:8086
Login:    admin / windsurf-admin-2024
Org:      windsurf-org
Bucket:   windsurf-metrics
```

---

## ⚡ Common Commands

### Start/Stop
```bash
# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# Restart
docker-compose restart

# View logs
docker-compose logs -f
```

### Collect Data
```bash
# Last 3 hours (recommended)
npm start collect -- --last-3-hours

# Last 24 hours
npm start collect -- --last-24-hours

# Custom range
npm start collect -- --start "2025-10-15T00:00:00Z" --end "2025-10-21T23:59:59Z"

# Check inactive users
npm start check-inactive

# Debug mode
LOG_LEVEL=debug npm start collect -- --last-3-hours
```

### Development
```bash
# Rebuild
npm run build

# Run in dev mode
npm run dev collect -- --last-3-hours

# Check Docker status
docker-compose ps

# View specific logs
docker-compose logs influxdb
docker-compose logs grafana
```

---

## ⚠️ Current Issue: API 500 Errors

**Symptom**: Windsurf API returns "internal error occurred"

**Quick Fix**:
1. Verify service key permissions in Windsurf settings
2. Ensure team has analytics data
3. Try different time ranges
4. Contact Windsurf support if needed

**Test API**:
```bash
# Try last 24 hours
npm start collect -- --last-24-hours

# Try longer period
npm start collect -- --start "2025-10-01T00:00:00Z" --end "2025-10-21T00:00:00Z"
```

---

## 📊 What Gets Tracked

### User Metrics
- Total users
- Active users (last 24h)
- Inactive users (>5 days)
- Last activity per user
- Active days per user

### Feature Usage
- **Autocomplete**: Lines/bytes accepted, acceptance rate
- **Cascade/Chat**: Tool usage (CODE_ACTION, etc.)
- **Commands**: Lines added/removed, generate vs edit

### Visualizations
- User activity heatmap
- Feature usage over time
- Tool distribution (bar chart)
- Language/IDE distribution (pie charts)
- Top users tables
- Inactive users alert

---

## 🔧 Troubleshooting

### Containers not running?
```bash
docker-compose down
docker-compose up -d --force-recreate
docker-compose logs
```

### Can't access Grafana?
```bash
curl http://localhost:3000/api/health
docker-compose restart grafana
lsof -i :3000
```

### Can't access InfluxDB?
```bash
curl http://localhost:8086/health
docker-compose restart influxdb
lsof -i :8086
```

### Collector fails?
```bash
# Check .env
cat .env

# Test InfluxDB connection
curl http://localhost:8086/health

# Run in debug mode
LOG_LEVEL=debug npm start collect -- --last-3-hours
```

---

## 📁 Key Files

### Configuration
- `.env` - Environment variables (passwords, tokens)
- `docker-compose.yml` - Infrastructure definition

### Code
- `src/index.ts` - CLI entry point
- `src/api/windsurf-client.ts` - API client
- `src/collectors/*.ts` - Data collectors
- `src/storage/influx-client.ts` - Database client

### Dashboard
- `grafana/dashboards/windsurf-analytics.json` - Dashboard definition
- `grafana/provisioning/` - Auto-configuration

### Documentation
- `GETTING_STARTED.md` - Complete guide
- `PROJECT_COMPLETE.md` - Full project overview
- `INFRASTRUCTURE.md` - Infrastructure details
- `COLLECTOR_GUIDE.md` - Developer docs

---

## 🎯 Next Steps (Checklist)

- [ ] **1. Verify Windsurf API access**
  ```bash
  # Contact team admin
  # Check service key permissions
  # Verify analytics enabled
  ```

- [ ] **2. First successful collection**
  ```bash
  npm start collect -- --last-24-hours
  ```

- [ ] **3. Verify data in InfluxDB**
  ```bash
  open http://localhost:8086
  # Check Data Explorer
  # Query windsurf-metrics bucket
  ```

- [ ] **4. Check Grafana dashboard**
  ```bash
  open http://localhost:3000/d/windsurf-analytics
  # Verify panels show data
  ```

- [ ] **5. Set up automated collection**
  ```bash
  crontab -e
  # Add: 0 */3 * * * cd /path/to/project && npm start collect -- --last-3-hours
  ```

- [ ] **6. Change default passwords**
  ```bash
  nano .env
  # Update INFLUXDB_ADMIN_PASSWORD
  # Update INFLUXDB_TOKEN
  # Update GRAFANA_ADMIN_PASSWORD
  ```

---

## 💡 Tips

### Performance
- Collect every 3 hours (matches API refresh)
- Use `--last-3-hours` for incremental updates
- Monitor InfluxDB disk usage

### Security
- Change default passwords before production
- Enable HTTPS via reverse proxy
- Restrict network access with firewall
- Enable Grafana SSO/LDAP

### Monitoring
- Check collector logs regularly
- Set up Grafana alerts
- Monitor InfluxDB performance
- Track API rate limits

---

## 📚 Documentation Map

```
Start Here → GETTING_STARTED.md
    ↓
Full Overview → PROJECT_COMPLETE.md
    ↓
Infrastructure → INFRASTRUCTURE.md
    ↓
Development → COLLECTOR_GUIDE.md
    ↓
Quick Ref → QUICK_REFERENCE.md (you are here)
```

---

## 🆘 Need Help?

1. **Check logs**: `docker-compose logs -f`
2. **Read docs**: Start with `GETTING_STARTED.md`
3. **Debug mode**: `LOG_LEVEL=debug npm start collect`
4. **Check health**: `curl http://localhost:8086/health`
5. **Verify API**: Contact Windsurf support

---

## 🎉 You're All Set!

**Everything is built and ready to go.**

**Just verify your Windsurf API access, and you'll have:**
- 📊 Real-time usage analytics
- 👥 User activity tracking
- 🛠️ Feature adoption metrics
- 🔔 Inactivity alerts
- 📈 Historical trends

**Happy monitoring!** 🚀

---

**Quick Links**:
- Grafana: http://localhost:3000
- InfluxDB: http://localhost:8086
- Docs: `GETTING_STARTED.md`
