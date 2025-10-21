.PHONY: help start stop restart logs status clean init backup test

# Default target
help:
	@echo "Windsurf Analytics - Available Commands"
	@echo "========================================"
	@echo "  make start      - Start all services"
	@echo "  make stop       - Stop all services"
	@echo "  make restart    - Restart all services"
	@echo "  make logs       - View all logs (tail -f)"
	@echo "  make status     - Check service status"
	@echo "  make clean      - Stop and remove all data (DESTRUCTIVE!)"
	@echo "  make init       - Initialize InfluxDB bucket"
	@echo "  make backup     - Backup InfluxDB data"
	@echo "  make test       - Test write to InfluxDB"
	@echo "  make build      - Build Node.js application"
	@echo "  make dev        - Run application in dev mode"

# Start all services
start:
	@echo "Starting Windsurf Analytics infrastructure..."
	./docker-startup.sh

# Stop services
stop:
	@echo "Stopping services..."
	docker-compose down

# Restart services
restart:
	@echo "Restarting services..."
	docker-compose restart

# View logs
logs:
	docker-compose logs -f

# Service status
status:
	docker-compose ps

# Clean everything (WARNING: destroys data)
clean:
	@echo "WARNING: This will remove all data!"
	@read -p "Are you sure? (y/N) " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose down -v; \
		echo "All data removed."; \
	fi

# Initialize InfluxDB
init:
	@echo "Initializing InfluxDB..."
	./scripts/init-influxdb.sh

# Backup InfluxDB data
backup:
	@echo "Creating backup..."
	@mkdir -p ./backups
	docker-compose exec influxdb influx backup /var/lib/influxdb2/backup
	docker cp windsurf-influxdb:/var/lib/influxdb2/backup ./backups/backup-$(shell date +%Y%m%d-%H%M%S)
	@echo "Backup completed!"

# Test write to InfluxDB
test:
	@echo "Testing InfluxDB write..."
	@. ./.env && curl -X POST "$$INFLUXDB_URL/api/v2/write?org=$$INFLUXDB_ORG&bucket=$$INFLUXDB_BUCKET" \
		-H "Authorization: Token $$INFLUXDB_TOKEN" \
		-H "Content-Type: text/plain" \
		--data-binary "test_metric,source=makefile value=1" \
		&& echo "Write test successful!" || echo "Write test failed!"

# Build Node.js application
build:
	@echo "Building Node.js application..."
	npm run build

# Run application in dev mode
dev:
	@echo "Running in development mode..."
	npm run dev

# Install dependencies
install:
	@echo "Installing dependencies..."
	npm install

# Setup project
setup: install
	@echo "Setting up project..."
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env file. Please update credentials!"; \
	fi
	@chmod +x docker-startup.sh scripts/init-influxdb.sh
	@echo "Setup complete!"
