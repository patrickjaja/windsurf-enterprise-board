/**
 * Autocomplete Metrics Collector
 * Collects autocomplete usage data from Analytics endpoint
 * Transforms it into InfluxDB points
 */

import { Point } from '@influxdata/influxdb-client';
import { WindsurfApiClient } from '../api/windsurf-client';
import { ICollector } from '../types/collector.types';
import { AnalyticsResponse, AutocompleteMetrics } from '../types/windsurf.types';
import { MeasurementName } from '../types/influx.types';
import { logger } from '../utils/logger';
import { parseDate } from '../utils/date-utils';

export class AutocompleteCollector implements ICollector<AnalyticsResponse> {
  constructor(private apiClient: WindsurfApiClient) {}

  /**
   * Collect autocomplete metrics from API
   */
  async collect(startDate?: Date, endDate?: Date): Promise<AnalyticsResponse> {
    logger.info('Collecting autocomplete metrics');
    return await this.apiClient.getAutocompleteMetrics(startDate, endDate);
  }

  /**
   * Transform autocomplete metrics into InfluxDB points
   */
  transform(data: AnalyticsResponse): Point[] {
    logger.info('Transforming autocomplete metrics');

    const points: Point[] = [];

    for (const result of data.results) {
      const metrics = result.metrics as AutocompleteMetrics[];

      for (const metric of metrics) {
        try {
          const point = this.createAutocompletePoint(metric);
          points.push(point);
        } catch (error) {
          logger.warn(`Failed to transform autocomplete metric`, error);
        }
      }
    }

    logger.info(`Transformed ${points.length} autocomplete points`);
    return points;
  }

  /**
   * Create a single autocomplete usage point
   */
  private createAutocompletePoint(metric: AutocompleteMetrics): Point {
    const point = new Point(MeasurementName.AUTOCOMPLETE_USAGE);

    // Add tags
    point.tag('user_email', metric.api_key); // api_key represents user
    point.tag('language', metric.language || 'unknown');
    point.tag('ide', metric.ide || 'unknown');
    point.tag('version', metric.version || 'unknown');

    // Add fields
    point.intField('num_acceptances', metric.num_acceptances || 0);
    point.intField('num_lines_accepted', metric.num_lines_accepted || 0);
    point.intField('num_bytes_accepted', metric.num_bytes_accepted || 0);
    point.intField('num_suggestions', metric.num_suggestions || 0);
    point.intField('num_characters_prompted', metric.num_characters_prompted || 0);
    point.intField('num_characters_accepted', metric.num_characters_accepted || 0);

    // Calculate acceptance rate if suggestions exist
    if (metric.num_suggestions > 0) {
      const acceptanceRate = (metric.num_acceptances / metric.num_suggestions) * 100;
      point.floatField('acceptance_rate', acceptanceRate);
    }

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
