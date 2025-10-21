#!/usr/bin/env node

/**
 * Windsurf Analytics Collector CLI
 * Main entry point for the application
 */

import { Command } from 'commander';
import { logger } from './utils/logger';
import { loadConfig, printConfig } from './utils/config-loader';
import { parseDate, getLastHoursRange, formatDisplay, validateDateRange } from './utils/date-utils';
import { WindsurfApiClient } from './api/windsurf-client';
import { InfluxDBClient } from './storage/influx-client';
import { UserCollector } from './collectors/user-collector';
import { AutocompleteCollector } from './collectors/autocomplete-collector';
import { CascadeCollector } from './collectors/cascade-collector';
import { CommandCollector } from './collectors/command-collector';
import { ChatCollector } from './collectors/chat-collector';
import { InactivityDetector } from './alerts/inactivity-detector';
import { CollectionSummary, CollectionResult } from './types/collector.types';

const program = new Command();

/**
 * Run data collection for specified time range
 */
async function runCollection(options: {
  start?: string;
  end?: string;
  last3Hours?: boolean;
  last24Hours?: boolean;
}): Promise<void> {
  console.log('\n=======================================================');
  console.log('    WINDSURF ANALYTICS DATA COLLECTION');
  console.log('=======================================================\n');

  const startTime = Date.now();

  try {
    // Load configuration
    const config = loadConfig();
    logger.setLevel(config.logLevel);
    printConfig(config);

    // Determine time range
    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (options.last3Hours) {
      const range = getLastHoursRange(3);
      startDate = range.start;
      endDate = range.end;
      console.log('Time range: Last 3 hours');
    } else if (options.last24Hours) {
      const range = getLastHoursRange(24);
      startDate = range.start;
      endDate = range.end;
      console.log('Time range: Last 24 hours');
    } else if (options.start && options.end) {
      startDate = parseDate(options.start);
      endDate = parseDate(options.end);
      validateDateRange(startDate, endDate);
      console.log(`Time range: ${formatDisplay(startDate)} to ${formatDisplay(endDate)}`);
    } else {
      console.log('Time range: All available data (no date filter)');
    }

    console.log('');

    // Initialize clients
    const windsurfClient = new WindsurfApiClient(config.windsurfApiUrl, config.windsurfServiceKey);
    const influxClient = new InfluxDBClient(
      config.influxUrl,
      config.influxToken,
      config.influxOrg,
      config.influxBucket
    );

    // Initialize collectors
    const collectors = [
      { name: 'User Activity', collector: new UserCollector(windsurfClient) },
      { name: 'Autocomplete Metrics', collector: new AutocompleteCollector(windsurfClient) },
      { name: 'Chat Metrics', collector: new ChatCollector(windsurfClient) },
      { name: 'Command Metrics', collector: new CommandCollector(windsurfClient) },
      { name: 'Cascade Metrics', collector: new CascadeCollector(windsurfClient) }
    ];

    // Run collection
    const summary: CollectionSummary = {
      totalPoints: 0,
      successfulCollectors: 0,
      failedCollectors: 0,
      results: [],
      totalDuration: 0
    };

    console.log('Starting data collection...\n');

    for (const { name, collector } of collectors) {
      const collectorStartTime = Date.now();
      const result: CollectionResult = {
        collectorName: name,
        pointsCollected: 0,
        success: false,
        duration: 0
      };

      try {
        console.log(`[${name}] Collecting data...`);
        const points = await collector.collectAndTransform(startDate, endDate);
        result.pointsCollected = points.length;

        console.log(`[${name}] Writing ${points.length} points to InfluxDB...`);

        // Write to InfluxDB based on collector type
        if (name.includes('User')) {
          await influxClient.writeUserActivity(points);
        } else if (name.includes('Autocomplete')) {
          await influxClient.writeAutocomplete(points);
        } else if (name.includes('Chat')) {
          await influxClient.writeChat(points);
        } else if (name.includes('Command')) {
          await influxClient.writeCommand(points);
        } else if (name.includes('Cascade')) {
          await influxClient.writeCascade(points);
        }

        result.success = true;
        result.duration = Date.now() - collectorStartTime;

        console.log(`[${name}] ✓ Success - ${points.length} points written in ${result.duration}ms\n`);

        summary.totalPoints += points.length;
        summary.successfulCollectors++;
      } catch (error) {
        result.success = false;
        result.duration = Date.now() - collectorStartTime;
        result.error = error instanceof Error ? error.message : 'Unknown error';

        console.error(`[${name}] ✗ Failed - ${result.error}\n`);

        summary.failedCollectors++;
      }

      summary.results.push(result);
    }

    // Close InfluxDB connection
    await influxClient.close();

    summary.totalDuration = Date.now() - startTime;

    // Print summary
    printCollectionSummary(summary);
  } catch (error) {
    logger.error('Collection failed', error);
    console.error('\n✗ Collection failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/**
 * Check for inactive users
 */
async function checkInactiveUsers(options: { days?: string }): Promise<void> {
  console.log('\n=======================================================');
  console.log('    WINDSURF INACTIVE USERS CHECK');
  console.log('=======================================================\n');

  try {
    // Load configuration
    const config = loadConfig();
    logger.setLevel(config.logLevel);

    const inactiveDays = options.days ? parseInt(options.days, 10) : 5;

    console.log(`Checking for users inactive for ${inactiveDays} or more days...\n`);

    // Initialize InfluxDB client
    const influxClient = new InfluxDBClient(
      config.influxUrl,
      config.influxToken,
      config.influxOrg,
      config.influxBucket
    );

    // Initialize inactivity detector
    const detector = new InactivityDetector(influxClient);

    // Detect inactive users
    const inactiveUsers = await detector.detectInactiveUsers(inactiveDays);

    // Print report
    detector.printInactiveUsersReport(inactiveUsers, inactiveDays);

    // Close connection
    await influxClient.close();
  } catch (error) {
    logger.error('Inactive users check failed', error);
    console.error('\n✗ Check failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/**
 * Print collection summary
 */
function printCollectionSummary(summary: CollectionSummary): void {
  console.log('=======================================================');
  console.log('           COLLECTION SUMMARY');
  console.log('=======================================================\n');

  console.log(`Total Points Collected:     ${summary.totalPoints}`);
  console.log(`Successful Collectors:      ${summary.successfulCollectors}`);
  console.log(`Failed Collectors:          ${summary.failedCollectors}`);
  console.log(`Total Duration:             ${summary.totalDuration}ms\n`);

  console.log('Collector Results:');
  console.log('─'.repeat(70));

  for (const result of summary.results) {
    const status = result.success ? '✓' : '✗';
    const statusText = result.success ? 'SUCCESS' : 'FAILED';
    console.log(
      `${status} ${result.collectorName.padEnd(25)} ${statusText.padEnd(10)} ${result.pointsCollected} points (${result.duration}ms)`
    );
  }

  console.log('─'.repeat(70));

  if (summary.failedCollectors > 0) {
    console.log('\nFailed Collectors Details:');
    for (const result of summary.results.filter(r => !r.success)) {
      console.log(`  - ${result.collectorName}: ${result.error}`);
    }
  }

  console.log('\n=======================================================\n');
}

// CLI Configuration
program
  .name('windsurf-analytics')
  .description('Windsurf Analytics data collector for InfluxDB')
  .version('1.0.0');

// Collect command
program
  .command('collect')
  .description('Collect analytics data from Windsurf API')
  .option('--start <date>', 'Start date (ISO 8601 format)')
  .option('--end <date>', 'End date (ISO 8601 format)')
  .option('--last-3-hours', 'Collect data from last 3 hours')
  .option('--last-24-hours', 'Collect data from last 24 hours')
  .action(runCollection);

// Check inactive users command
program
  .command('check-inactive')
  .description('Check for inactive users')
  .option('--days <number>', 'Number of days to consider inactive (default: 5)')
  .action(checkInactiveUsers);

// Parse CLI arguments
program.parse();
