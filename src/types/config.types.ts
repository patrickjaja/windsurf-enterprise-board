/**
 * Configuration Type Definitions
 * Application configuration and environment variables
 */

// ==================== Environment Configuration ====================

export interface EnvironmentConfig {
  // Windsurf API
  windsurfServiceKey: string;
  windsurfApiUrl: string;

  // InfluxDB
  influxUrl: string;
  influxToken: string;
  influxOrg: string;
  influxBucket: string;

  // Application
  logLevel: LogLevel;
}

// ==================== Logger Configuration ====================

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

// ==================== CLI Options ====================

export interface CollectOptions {
  start?: string;
  end?: string;
  lastHours?: number;
  last3Hours?: boolean;
  last24Hours?: boolean;
}

export interface InactivityOptions {
  days?: number; // Number of days to consider a user inactive
}

// ==================== Collector Configuration ====================

export interface CollectorConfig {
  windsurfServiceKey: string;
  windsurfApiUrl: string;
  timeRange?: {
    start: Date;
    end: Date;
  };
}

// ==================== User Mapping ====================

export interface UserMapping {
  apiKey: string;
  email: string;
  name?: string;
}
