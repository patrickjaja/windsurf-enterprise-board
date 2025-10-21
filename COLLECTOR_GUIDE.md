# Windsurf Analytics Collector - Developer Guide

## Overview

This is a production-ready TypeScript application that collects analytics data from the Windsurf Enterprise API and stores it in InfluxDB. The system is designed following **SOLID principles** and **Clean Code** practices.

## Architecture

### Design Principles

- **Single Responsibility**: Each class/module has one well-defined purpose
- **Open/Closed**: Extensible through interfaces without modifying existing code
- **Liskov Substitution**: All collectors implement ICollector interface
- **Interface Segregation**: Small, focused interfaces
- **Dependency Inversion**: Depends on abstractions, not concrete implementations
- **KISS**: Keep It Simple - no over-engineering
- **DRY**: Don't Repeat Yourself - reusable components

### Component Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         CLI Layer                            │
│                       (src/index.ts)                         │
│  Commands: collect, check-inactive                           │
└───────────────────┬─────────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
┌───────▼──────────┐   ┌───────▼──────────┐
│  API Layer       │   │  Storage Layer   │
│  (Windsurf API)  │   │   (InfluxDB)     │
└───────┬──────────┘   └───────▲──────────┘
        │                       │
┌───────▼───────────────────────┴──────────┐
│          Collector Layer                  │
│  - UserCollector                          │
│  - AutocompleteCollector                  │
│  - ChatCollector                          │
│  - CommandCollector                       │
│  - CascadeCollector                       │
│  All implement ICollector interface       │
└───────────────────────────────────────────┘
```

## Directory Structure

```
src/
├── api/                      # External API clients
│   └── windsurf-client.ts    # Windsurf API client (SOLID: Single Responsibility)
│
├── collectors/               # Data collection & transformation
│   ├── user-collector.ts     # User activity collector
│   ├── autocomplete-collector.ts
│   ├── chat-collector.ts
│   ├── command-collector.ts
│   └── cascade-collector.ts
│   # All implement ICollector interface (SOLID: Interface Segregation)
│
├── storage/                  # Data persistence layer
│   └── influx-client.ts      # InfluxDB operations
│
├── alerts/                   # Alert and monitoring
│   └── inactivity-detector.ts
│
├── types/                    # TypeScript type definitions
│   ├── windsurf.types.ts     # API request/response types
│   ├── influx.types.ts       # InfluxDB point structures
│   ├── config.types.ts       # Configuration types
│   └── collector.types.ts    # Collector interfaces
│
├── utils/                    # Shared utilities
│   ├── logger.ts             # Logging (singleton pattern)
│   ├── date-utils.ts         # Date manipulation
│   └── config-loader.ts      # Environment config loader
│
└── index.ts                  # CLI entry point (Commander.js)
```

## Key Components

### 1. Windsurf API Client (`src/api/windsurf-client.ts`)

**Purpose**: Encapsulates all interactions with Windsurf API

**Features**:
- Axios-based HTTP client with interceptors
- Automatic error handling and logging
- Methods for each API endpoint:
  - `getUserActivity()` - UserPageAnalytics endpoint
  - `getAutocompleteMetrics()` - Analytics endpoint (USER_DATA)
  - `getChatMetrics()` - Analytics endpoint (CHAT_DATA)
  - `getCommandMetrics()` - Analytics endpoint (COMMAND_DATA)
  - `getCascadeMetrics()` - CascadeAnalytics endpoint

**Error Handling**:
```typescript
try {
  const data = await client.getUserActivity(startDate, endDate);
} catch (error) {
  // Errors are logged automatically by interceptors
  // Re-throw with user-friendly message
}
```

### 2. Data Collectors (`src/collectors/`)

**Pattern**: Strategy Pattern + Interface Segregation

All collectors implement the `ICollector` interface:

```typescript
interface ICollector<TData> {
  collect(startDate?: Date, endDate?: Date): Promise<TData>;
  transform(data: TData): Point[];
  collectAndTransform(startDate?: Date, endDate?: Date): Promise<Point[]>;
}
```

**Example: UserCollector**

```typescript
class UserCollector implements ICollector<UserPageAnalyticsResponse> {
  async collect(startDate?: Date, endDate?: Date) {
    // Fetch from API
    return await this.apiClient.getUserActivity(startDate, endDate);
  }

  transform(data: UserPageAnalyticsResponse) {
    // Transform to InfluxDB points
    return data.userTableStats.map(user => this.createPoint(user));
  }

  async collectAndTransform(startDate?: Date, endDate?: Date) {
    const data = await this.collect(startDate, endDate);
    return this.transform(data);
  }
}
```

**Why This Design?**
- **Separation of Concerns**: API calls separated from data transformation
- **Testability**: Each method can be unit tested independently
- **Reusability**: `transform()` can be called with cached data
- **Type Safety**: Generic `ICollector<TData>` ensures type correctness

### 3. InfluxDB Client (`src/storage/influx-client.ts`)

**Purpose**: Manages all InfluxDB operations

**Key Methods**:
- `writePoints(points: Point[])` - Batch write (efficient)
- `writeUserActivity(points: Point[])` - Domain-specific write
- `getInactiveUsers(days: number)` - Query for inactive users
- `getUserActivitySummary(email: string)` - User activity query

**Best Practices**:
- Uses batch writes for performance
- Automatic connection management
- Graceful error handling
- Proper resource cleanup with `close()`

### 4. Type System (`src/types/`)

**Full Type Safety** - No `any` types allowed!

**windsurf.types.ts**:
- API request/response interfaces
- Enums for data sources and tools
- Type-safe API contracts

**influx.types.ts**:
- InfluxDB measurement schemas
- Tag and field definitions
- Point builder helpers

**collector.types.ts**:
- `ICollector` interface
- `CollectionResult` and `CollectionSummary`

**config.types.ts**:
- Environment configuration
- CLI options
- Log levels

## Data Flow

### Collection Flow

```
1. CLI Command
   ↓
2. Load Config from .env
   ↓
3. Initialize Clients (Windsurf API, InfluxDB)
   ↓
4. Create Collectors
   ↓
5. For Each Collector:
   a. Fetch data from API (collect)
   b. Transform to InfluxDB points (transform)
   c. Write to InfluxDB (batch)
   ↓
6. Print Summary
   ↓
7. Close Connections
```

### Data Transformation Example

**API Response** (UserPageAnalytics):
```json
{
  "userTableStats": [{
    "email": "user@example.com",
    "name": "John Doe",
    "last_activity": "2024-01-15T10:30:00Z",
    "active_days": 25
  }]
}
```

**InfluxDB Point**:
```
Measurement: user_activity
Tags:
  - user_email: "user@example.com"
  - user_name: "John Doe"
Fields:
  - active_days: 25 (int)
  - last_activity_timestamp: 1705318200 (unix timestamp)
Timestamp: 2024-01-15T10:30:00Z
```

## CLI Usage

### Basic Commands

```bash
# Collect all data
npm run dev collect

# Collect last 3 hours
npm run dev collect -- --last-3-hours

# Collect last 24 hours
npm run dev collect -- --last-24-hours

# Collect specific date range
npm run dev collect -- \
  --start "2024-01-01T00:00:00Z" \
  --end "2024-01-31T23:59:59Z"

# Check inactive users (default: 5 days)
npm run dev check-inactive

# Check inactive users (custom threshold)
npm run dev check-inactive -- --days 7
```

### Production Commands

```bash
# Build
npm run build

# Run production build
npm start collect -- --last-24-hours
```

## Configuration

### Environment Variables

Required in `.env`:

```bash
# Windsurf API
WINDSURF_SERVICE_KEY=your_key_here      # Required: API authentication
WINDSURF_API_URL=https://server.codeium.com  # Optional: defaults to this

# InfluxDB
INFLUXDB_URL=http://localhost:8086      # Required: InfluxDB URL
INFLUXDB_TOKEN=your_token_here          # Required: InfluxDB auth token
INFLUXDB_ORG=windsurf-org              # Required: InfluxDB organization
INFLUXDB_BUCKET=windsurf_analytics     # Required: Bucket name

# Application
LOG_LEVEL=info                          # Optional: debug|info|warn|error
```

### Configuration Validation

The app validates all required config on startup:
```typescript
const config = loadConfig();  // Throws if required values missing
```

## Error Handling Strategy

### Levels of Error Handling

1. **API Level**: Axios interceptors log all errors
2. **Collector Level**: Individual record failures don't stop collection
3. **Application Level**: Fatal errors exit with code 1

### Example Pattern

```typescript
// Collector level - continue on individual errors
for (const user of data.userTableStats) {
  try {
    const point = this.createUserActivityPoint(user);
    points.push(point);
  } catch (error) {
    logger.warn(`Failed to transform user data for ${user.email}`, error);
    // Continue with next user
  }
}
```

## Logging

### Log Levels

- **DEBUG**: Detailed info (API requests, transformations)
- **INFO**: General info (collection started, points written)
- **WARN**: Warnings (individual failures, missing data)
- **ERROR**: Errors (API failures, DB errors)

### Usage

```typescript
import { logger } from './utils/logger';

logger.debug('Detailed debug info', { data });
logger.info('Operation completed');
logger.warn('Non-critical issue', { details });
logger.error('Critical error', error);
logger.success('Success message', { metrics });
```

## InfluxDB Schema

### Measurements

#### `user_activity`
```
Tags:
  - user_email: string (indexed)
  - user_name: string
Fields:
  - active_days: int
  - last_activity_timestamp: int (unix timestamp)
  - last_autocomplete_timestamp: int
  - last_chat_timestamp: int
  - last_command_timestamp: int
  - last_cascade_timestamp: int
```

#### `autocomplete_usage`
```
Tags:
  - user_email: string
  - language: string
  - ide: string
  - version: string
Fields:
  - num_acceptances: int
  - num_lines_accepted: int
  - num_bytes_accepted: int
  - num_suggestions: int
  - num_characters_prompted: int
  - num_characters_accepted: int
  - acceptance_rate: float (calculated)
```

#### `chat_usage`
```
Tags:
  - user_email: string
  - language: string
  - ide: string
Fields:
  - num_chats: int
  - num_chat_turns: int
  - avg_turns_per_chat: float (calculated)
```

#### `command_usage`
```
Tags:
  - user_email: string
  - language: string
  - command_source: string
  - mode: string
Fields:
  - lines_added: int
  - lines_removed: int
  - bytes_added: int
  - bytes_removed: int
  - accepted: int
  - net_lines: int (calculated)
  - net_bytes: int (calculated)
```

#### `cascade_lines`
```
Tags:
  - user_email: string
  - language: string
  - ide: string
Fields:
  - lines_suggested: int
  - lines_accepted: int
  - acceptance_rate: float (calculated)
```

#### `cascade_runs`
```
Tags:
  - user_email: string
Fields:
  - num_runs: int
```

#### `cascade_tool_usage`
```
Tags:
  - user_email: string
  - tool_name: string (CODE_ACTION, WRITE, EDIT, etc.)
  - ide: string
Fields:
  - tool_count: int
```

## Extending the System

### Adding a New Collector

1. **Create Type Definitions** (`src/types/windsurf.types.ts`):
```typescript
export interface NewMetrics {
  api_key: string;
  date: string;
  metric_value: number;
}
```

2. **Create Collector** (`src/collectors/new-collector.ts`):
```typescript
export class NewCollector implements ICollector<NewMetrics[]> {
  constructor(private apiClient: WindsurfApiClient) {}

  async collect(startDate?: Date, endDate?: Date): Promise<NewMetrics[]> {
    // API call
  }

  transform(data: NewMetrics[]): Point[] {
    // Transform to points
  }

  async collectAndTransform(startDate?: Date, endDate?: Date): Promise<Point[]> {
    const data = await this.collect(startDate, endDate);
    return this.transform(data);
  }
}
```

3. **Add to CLI** (`src/index.ts`):
```typescript
const collectors = [
  // ... existing collectors
  { name: 'New Metrics', collector: new NewCollector(windsurfClient) }
];
```

### Adding a New CLI Command

```typescript
program
  .command('new-command')
  .description('Description')
  .option('--flag <value>', 'Description')
  .action(async (options) => {
    // Implementation
  });
```

## Testing Strategy

### Unit Testing (Recommended)

Test each component in isolation:

```typescript
// Example: Testing UserCollector
describe('UserCollector', () => {
  it('should transform user data to InfluxDB points', () => {
    const mockData: UserPageAnalyticsResponse = {
      userTableStats: [{
        email: 'test@example.com',
        last_activity: '2024-01-15T10:30:00Z',
        active_days: 10
      }]
    };

    const collector = new UserCollector(mockApiClient);
    const points = collector.transform(mockData);

    expect(points).toHaveLength(1);
    expect(points[0].name).toBe('user_activity');
  });
});
```

### Integration Testing

Test with real APIs (use test accounts):

```bash
# Set test environment
export WINDSURF_SERVICE_KEY=test_key
export INFLUXDB_BUCKET=test_bucket

# Run collection
npm run dev collect -- --last-3-hours
```

## Performance Considerations

### Batch Operations

Always use batch writes:
```typescript
// Good ✓
await influxClient.writePoints(points);

// Bad ✗
for (const point of points) {
  await influxClient.writePoint(point);  // Slow!
}
```

### Memory Management

- Data is processed in batches by collector
- InfluxDB client flushes after each batch
- No large in-memory accumulation

### Optimization Tips

1. **Reduce API Calls**: Use time ranges to limit data
2. **Batch Writes**: Write all points at once
3. **Parallel Collection**: Collectors are independent
4. **Efficient Queries**: Use InfluxDB tags for filtering

## Troubleshooting

### Build Errors

```bash
# Clean and rebuild
rm -rf dist
npm run build
```

### Type Errors

- Check TypeScript version: `tsc --version`
- Ensure all imports are correct
- No `any` types allowed - fix with proper typing

### Runtime Errors

**API Connection Fails**:
- Verify `WINDSURF_SERVICE_KEY` is correct
- Check API URL is reachable
- Review logs: `LOG_LEVEL=debug`

**InfluxDB Connection Fails**:
- Verify InfluxDB is running: `curl http://localhost:8086/health`
- Check `INFLUXDB_TOKEN` is valid
- Verify bucket exists

**No Data Collected**:
- Check time range (use `--last-24-hours` for testing)
- Verify API returns data (check logs)
- Confirm transformations are working

## Best Practices

### Code Style

- **Use TypeScript types** - No `any` types
- **Descriptive names** - `getUserActivity()` not `get()`
- **Small functions** - Single responsibility
- **Error handling** - Always try/catch async operations
- **Logging** - Log important operations

### Architecture

- **SOLID principles** - Follow them strictly
- **DRY** - Reuse common logic
- **KISS** - Don't over-engineer
- **Separation of concerns** - API ≠ Storage ≠ Business Logic

### Performance

- **Batch operations** - Write multiple points at once
- **Connection pooling** - Reuse HTTP connections
- **Efficient queries** - Use InfluxDB indexes (tags)
- **Memory management** - Process in chunks

### Security

- **Environment variables** - Never commit `.env`
- **Secret masking** - Mask tokens in logs
- **Input validation** - Validate date ranges
- **Error messages** - Don't expose sensitive data

## Production Deployment

### Docker Deployment (Recommended)

```dockerfile
FROM node:24-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist
COPY .env .

CMD ["node", "dist/index.js", "collect", "--last-24-hours"]
```

### Cron Job Setup

```bash
# Run every hour
0 * * * * cd /path/to/app && npm start collect -- --last-3-hours >> /var/log/windsurf-collector.log 2>&1
```

### Kubernetes CronJob

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: windsurf-collector
spec:
  schedule: "0 * * * *"  # Every hour
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: collector
            image: windsurf-collector:latest
            command: ["node", "dist/index.js", "collect", "--last-3-hours"]
            envFrom:
            - secretRef:
                name: windsurf-secrets
          restartPolicy: OnFailure
```

## Monitoring

### Health Checks

Monitor these metrics:
- Collection success rate
- Points written per collection
- API response times
- Error rates

### Alerts

Set up alerts for:
- Collection failures
- API errors > threshold
- InfluxDB write failures
- Inactive users > threshold

## Support

For questions or issues:
1. Check logs with `LOG_LEVEL=debug`
2. Review this guide
3. Check existing GitHub issues
4. Open new issue with logs

---

**Built with TypeScript, following Clean Code and SOLID principles.**
