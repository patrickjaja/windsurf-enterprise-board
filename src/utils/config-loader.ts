/**
 * Configuration Loader
 * Loads and validates environment configuration from .env file
 */

import * as dotenv from 'dotenv';
import { EnvironmentConfig, LogLevel } from '../types/config.types';
import { logger } from './logger';

// Load .env file
dotenv.config();

/**
 * Load and validate environment configuration
 */
export function loadConfig(): EnvironmentConfig {
  const config: EnvironmentConfig = {
    // Windsurf API
    windsurfServiceKey: process.env.WINDSURF_SERVICE_KEY || '',
    windsurfApiUrl: process.env.WINDSURF_API_URL || 'https://server.codeium.com',

    // InfluxDB
    influxUrl: process.env.INFLUXDB_URL || '',
    influxToken: process.env.INFLUXDB_TOKEN || '',
    influxOrg: process.env.INFLUXDB_ORG || '',
    influxBucket: process.env.INFLUXDB_BUCKET || '',

    // Application
    logLevel: (process.env.LOG_LEVEL as LogLevel) || LogLevel.INFO
  };

  validateConfig(config);
  return config;
}

/**
 * Validate required configuration values
 */
function validateConfig(config: EnvironmentConfig): void {
  const errors: string[] = [];

  if (!config.windsurfServiceKey) {
    errors.push('WINDSURF_SERVICE_KEY is required');
  }

  if (!config.influxUrl) {
    errors.push('INFLUXDB_URL is required');
  }

  if (!config.influxToken) {
    errors.push('INFLUXDB_TOKEN is required');
  }

  if (!config.influxOrg) {
    errors.push('INFLUXDB_ORG is required');
  }

  if (!config.influxBucket) {
    errors.push('INFLUXDB_BUCKET is required');
  }

  if (errors.length > 0) {
    logger.error('Configuration validation failed:', { errors });
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }

  logger.debug('Configuration loaded and validated successfully');
}

/**
 * Print current configuration (without sensitive data)
 */
export function printConfig(config: EnvironmentConfig): void {
  console.log('\nConfiguration:');
  console.log('─'.repeat(50));
  console.log(`Windsurf API URL:    ${config.windsurfApiUrl}`);
  console.log(`Windsurf Service Key: ${maskServiceKey(config.windsurfServiceKey)}`);
  console.log(`InfluxDB URL:        ${config.influxUrl}`);
  console.log(`InfluxDB Org:        ${config.influxOrg}`);
  console.log(`InfluxDB Bucket:     ${config.influxBucket}`);
  console.log(`InfluxDB Token:      ${maskToken(config.influxToken)}`);
  console.log(`Log Level:           ${config.logLevel}`);
  console.log('─'.repeat(50) + '\n');
}

/**
 * Mask service key for display
 */
function maskServiceKey(key: string): string {
  if (key.length <= 8) return '***';
  return key.substring(0, 4) + '***' + key.substring(key.length - 4);
}

/**
 * Mask token for display
 */
function maskToken(token: string): string {
  if (token.length <= 8) return '***';
  return token.substring(0, 4) + '***';
}
