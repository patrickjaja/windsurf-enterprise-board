/**
 * Chat Metrics Collector
 * Collects chat usage data from Analytics endpoint
 * Transforms it into InfluxDB points
 */

import { Point } from '@influxdata/influxdb-client';
import { WindsurfApiClient } from '../api/windsurf-client';
import { ICollector } from '../types/collector.types';
import { AnalyticsResponse, ChatMetrics } from '../types/windsurf.types';
import { MeasurementName } from '../types/influx.types';
import { logger } from '../utils/logger';
import { parseDate } from '../utils/date-utils';

export class ChatCollector implements ICollector<AnalyticsResponse> {
  constructor(private apiClient: WindsurfApiClient) {}

  /**
   * Collect chat metrics from API
   */
  async collect(startDate?: Date, endDate?: Date): Promise<AnalyticsResponse> {
    logger.info('Collecting chat metrics');
    return await this.apiClient.getChatMetrics(startDate, endDate);
  }

  /**
   * Transform chat metrics into InfluxDB points
   */
  transform(data: AnalyticsResponse): Point[] {
    logger.info('Transforming chat metrics');

    const points: Point[] = [];

    for (const result of data.results) {
      const metrics = result.metrics as ChatMetrics[];

      for (const metric of metrics) {
        try {
          const point = this.createChatPoint(metric);
          points.push(point);
        } catch (error) {
          logger.warn('Failed to transform chat metric', error);
        }
      }
    }

    logger.info(`Transformed ${points.length} chat points`);
    return points;
  }

  /**
   * Create a single chat usage point
   */
  private createChatPoint(metric: ChatMetrics): Point {
    const point = new Point(MeasurementName.CHAT_USAGE);

    // Add tags
    point.tag('user_email', metric.api_key);
    point.tag('language', metric.language || 'unknown');
    point.tag('ide', metric.ide || 'unknown');

    // Add fields
    point.intField('num_chats', metric.num_chats || 0);
    point.intField('num_chat_turns', metric.num_chat_turns || 0);

    // Calculate average turns per chat
    if (metric.num_chats > 0) {
      const avgTurnsPerChat = metric.num_chat_turns / metric.num_chats;
      point.floatField('avg_turns_per_chat', avgTurnsPerChat);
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
