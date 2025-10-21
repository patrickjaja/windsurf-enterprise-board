/**
 * User Activity Collector
 * Collects user activity data from UserPageAnalytics endpoint
 * Transforms it into InfluxDB points
 */

import { Point } from '@influxdata/influxdb-client';
import { WindsurfApiClient } from '../api/windsurf-client';
import { ICollector } from '../types/collector.types';
import { UserPageAnalyticsResponse, UserActivityData } from '../types/windsurf.types';
import { MeasurementName } from '../types/influx.types';
import { logger } from '../utils/logger';
import { toUnixTimestamp, fromRFC3339 } from '../utils/date-utils';

export class UserCollector implements ICollector<UserPageAnalyticsResponse> {
  constructor(private apiClient: WindsurfApiClient) {}

  /**
   * Collect user activity data from API
   */
  async collect(startDate?: Date, endDate?: Date): Promise<UserPageAnalyticsResponse> {
    logger.info('Collecting user activity data');
    return await this.apiClient.getUserActivity(startDate, endDate);
  }

  /**
   * Transform user activity data into InfluxDB points
   */
  transform(data: UserPageAnalyticsResponse): Point[] {
    logger.info(`Transforming ${data.userTableStats.length} user records`);

    const points: Point[] = [];

    for (const user of data.userTableStats) {
      try {
        const point = this.createUserActivityPoint(user);
        points.push(point);
      } catch (error) {
        logger.warn(`Failed to transform user data for ${user.email}`, error);
      }
    }

    logger.info(`Transformed ${points.length} user activity points`);
    return points;
  }

  /**
   * Create a single user activity point
   */
  private createUserActivityPoint(user: UserActivityData): Point {
    const point = new Point(MeasurementName.USER_ACTIVITY);

    // Add tags
    point.tag('user_email', user.email);
    if (user.name) {
      point.tag('user_name', user.name);
    }

    // Add fields
    point.intField('active_days', user.active_days);

    // Convert last_activity to Unix timestamp
    const lastActivityDate = fromRFC3339(user.last_activity);
    point.intField('last_activity_timestamp', toUnixTimestamp(lastActivityDate));

    // Add feature-specific last activity timestamps
    if (user.last_autocomplete) {
      const timestamp = toUnixTimestamp(fromRFC3339(user.last_autocomplete));
      point.intField('last_autocomplete_timestamp', timestamp);
    }

    if (user.last_chat) {
      const timestamp = toUnixTimestamp(fromRFC3339(user.last_chat));
      point.intField('last_chat_timestamp', timestamp);
    }

    if (user.last_command) {
      const timestamp = toUnixTimestamp(fromRFC3339(user.last_command));
      point.intField('last_command_timestamp', timestamp);
    }

    if (user.last_cascade) {
      const timestamp = toUnixTimestamp(fromRFC3339(user.last_cascade));
      point.intField('last_cascade_timestamp', timestamp);
    }

    // Set timestamp to last activity time
    point.timestamp(lastActivityDate);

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
