/**
 * Cascade Metrics Collector
 * Collects cascade usage data from CascadeAnalytics endpoint
 * Transforms it into InfluxDB points for lines, runs, and tool usage
 */

import { Point } from '@influxdata/influxdb-client';
import { WindsurfApiClient } from '../api/windsurf-client';
import { ICollector } from '../types/collector.types';
import {
  CascadeAnalyticsResponse,
  CascadeLinesMetrics,
  CascadeRunsMetrics,
  CascadeToolUsageMetrics,
  CascadeDataSource
} from '../types/windsurf.types';
import { MeasurementName } from '../types/influx.types';
import { logger } from '../utils/logger';
import { parseDate } from '../utils/date-utils';

export class CascadeCollector implements ICollector<CascadeAnalyticsResponse> {
  constructor(private apiClient: WindsurfApiClient) {}

  /**
   * Collect cascade metrics from API
   */
  async collect(startDate?: Date, endDate?: Date): Promise<CascadeAnalyticsResponse> {
    logger.info('Collecting cascade metrics');
    return await this.apiClient.getCascadeMetrics(startDate, endDate);
  }

  /**
   * Transform cascade metrics into InfluxDB points
   */
  transform(data: CascadeAnalyticsResponse): Point[] {
    logger.info('Transforming cascade metrics');

    const points: Point[] = [];

    for (const result of data.results) {
      switch (result.data_source) {
        case CascadeDataSource.CASCADE_LINES:
          points.push(...this.transformCascadeLines(result.metrics as CascadeLinesMetrics[]));
          break;

        case CascadeDataSource.CASCADE_RUNS:
          points.push(...this.transformCascadeRuns(result.metrics as CascadeRunsMetrics[]));
          break;

        case CascadeDataSource.CASCADE_TOOL_USAGE:
          points.push(...this.transformCascadeToolUsage(result.metrics as CascadeToolUsageMetrics[]));
          break;

        default:
          logger.warn(`Unknown cascade data source: ${result.data_source}`);
      }
    }

    logger.info(`Transformed ${points.length} cascade points`);
    return points;
  }

  /**
   * Transform cascade lines metrics
   */
  private transformCascadeLines(metrics: CascadeLinesMetrics[]): Point[] {
    const points: Point[] = [];

    for (const metric of metrics) {
      try {
        const point = new Point(MeasurementName.CASCADE_LINES);

        // Add tags
        point.tag('user_email', metric.api_key);
        point.tag('language', metric.language || 'unknown');
        point.tag('ide', metric.ide || 'unknown');

        // Add fields
        point.intField('lines_suggested', metric.lines_suggested || 0);
        point.intField('lines_accepted', metric.lines_accepted || 0);

        // Calculate acceptance rate
        if (metric.lines_suggested > 0) {
          const acceptanceRate = (metric.lines_accepted / metric.lines_suggested) * 100;
          point.floatField('acceptance_rate', acceptanceRate);
        }

        // Set timestamp
        const timestamp = parseDate(metric.date);
        point.timestamp(timestamp);

        points.push(point);
      } catch (error) {
        logger.warn('Failed to transform cascade lines metric', error);
      }
    }

    return points;
  }

  /**
   * Transform cascade runs metrics
   */
  private transformCascadeRuns(metrics: CascadeRunsMetrics[]): Point[] {
    const points: Point[] = [];

    for (const metric of metrics) {
      try {
        const point = new Point(MeasurementName.CASCADE_RUNS);

        // Add tags
        point.tag('user_email', metric.api_key);

        // Add fields
        point.intField('num_runs', metric.num_runs || 0);

        // Set timestamp
        const timestamp = parseDate(metric.date);
        point.timestamp(timestamp);

        points.push(point);
      } catch (error) {
        logger.warn('Failed to transform cascade runs metric', error);
      }
    }

    return points;
  }

  /**
   * Transform cascade tool usage metrics
   */
  private transformCascadeToolUsage(metrics: CascadeToolUsageMetrics[]): Point[] {
    const points: Point[] = [];

    for (const metric of metrics) {
      try {
        const point = new Point(MeasurementName.CASCADE_TOOL_USAGE);

        // Add tags
        point.tag('user_email', metric.api_key);
        point.tag('tool_name', metric.tool);
        point.tag('ide', metric.ide || 'unknown');

        // Add fields
        point.intField('tool_count', metric.count || 0);

        // Set timestamp
        const timestamp = parseDate(metric.date);
        point.timestamp(timestamp);

        points.push(point);
      } catch (error) {
        logger.warn('Failed to transform cascade tool usage metric', error);
      }
    }

    return points;
  }

  /**
   * Collect and transform in one operation
   */
  async collectAndTransform(startDate?: Date, endDate?: Date): Promise<Point[]> {
    const data = await this.collect(startDate, endDate);
    return this.transform(data);
  }
}
