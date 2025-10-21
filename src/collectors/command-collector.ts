/**
 * Command Metrics Collector
 * Collects command usage data from Analytics endpoint
 * Transforms it into InfluxDB points
 */

import { Point } from '@influxdata/influxdb-client';
import { WindsurfApiClient } from '../api/windsurf-client';
import { ICollector } from '../types/collector.types';
import { AnalyticsResponse, CommandMetrics } from '../types/windsurf.types';
import { MeasurementName } from '../types/influx.types';
import { logger } from '../utils/logger';
import { parseDate } from '../utils/date-utils';

export class CommandCollector implements ICollector<AnalyticsResponse> {
  constructor(private apiClient: WindsurfApiClient) {}

  /**
   * Collect command metrics from API
   */
  async collect(startDate?: Date, endDate?: Date): Promise<AnalyticsResponse> {
    logger.info('Collecting command metrics');
    return await this.apiClient.getCommandMetrics(startDate, endDate);
  }

  /**
   * Transform command metrics into InfluxDB points
   */
  transform(data: AnalyticsResponse): Point[] {
    logger.info('Transforming command metrics');

    const points: Point[] = [];

    for (const result of data.results) {
      const metrics = result.metrics as CommandMetrics[];

      for (const metric of metrics) {
        try {
          const point = this.createCommandPoint(metric);
          points.push(point);
        } catch (error) {
          logger.warn('Failed to transform command metric', error);
        }
      }
    }

    logger.info(`Transformed ${points.length} command points`);
    return points;
  }

  /**
   * Create a single command usage point
   */
  private createCommandPoint(metric: CommandMetrics): Point {
    const point = new Point(MeasurementName.COMMAND_USAGE);

    // Add tags
    point.tag('user_email', metric.api_key);
    point.tag('language', metric.language || 'unknown');
    point.tag('command_source', metric.command_source || 'unknown');
    point.tag('mode', metric.mode || 'unknown');

    // Add fields
    point.intField('lines_added', metric.lines_added || 0);
    point.intField('lines_removed', metric.lines_removed || 0);
    point.intField('bytes_added', metric.bytes_added || 0);
    point.intField('bytes_removed', metric.bytes_removed || 0);
    point.intField('accepted', metric.accepted || 0);

    // Calculate net changes
    const netLines = (metric.lines_added || 0) - (metric.lines_removed || 0);
    const netBytes = (metric.bytes_added || 0) - (metric.bytes_removed || 0);
    point.intField('net_lines', netLines);
    point.intField('net_bytes', netBytes);

    // Set timestamp from metric date
    const timestamp = parseDate(metric.date);
    point.timestamp(timestamp);

    return point;
  }

  /**
   * Collect and transform in one operation
   */
  async collectAndTransform(startDate?: Date, endDate?: Date): Promise<Point[]> {
    const data = await this.collect(startDate, endDate);
    return this.transform(data);
  }
}
