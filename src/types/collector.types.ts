/**
 * Collector Interface Definitions
 * Common interfaces for all data collectors
 */

import { Point } from '@influxdata/influxdb-client';

// ==================== Collector Interface ====================

export interface ICollector<TData = unknown> {
  /**
   * Collect data from Windsurf API
   * @param startDate - Optional start date for data collection
   * @param endDate - Optional end date for data collection
   * @returns Raw data from API
   */
  collect(startDate?: Date, endDate?: Date): Promise<TData>;

  /**
   * Transform raw API data into InfluxDB points
   * @param data - Raw data from API
   * @returns Array of InfluxDB points ready to be written
   */
  transform(data: TData): Point[];

  /**
   * Collect and transform data in one operation
   * @param startDate - Optional start date
   * @param endDate - Optional end date
   * @returns Array of InfluxDB points
   */
  collectAndTransform(startDate?: Date, endDate?: Date): Promise<Point[]>;
}

// ==================== Collection Result ====================

export interface CollectionResult {
  collectorName: string;
  pointsCollected: number;
  success: boolean;
  error?: string;
  duration: number; // milliseconds
}

export interface CollectionSummary {
  totalPoints: number;
  successfulCollectors: number;
  failedCollectors: number;
  results: CollectionResult[];
  totalDuration: number;
}
