/**
 * InfluxDB Client
 * Manages connections and write operations to InfluxDB
 * Implements batch writing for optimal performance
 */

import { InfluxDB, Point, WriteApi, QueryApi } from '@influxdata/influxdb-client';
import { logger } from '../utils/logger';
import { MeasurementName } from '../types/influx.types';

export class InfluxDBClient {
  private influxDB: InfluxDB;
  private writeApi: WriteApi;
  private queryApi: QueryApi;
  private readonly org: string;
  private readonly bucket: string;

  constructor(url: string, token: string, org: string, bucket: string) {
    this.org = org;
    this.bucket = bucket;

    this.influxDB = new InfluxDB({ url, token });
    this.writeApi = this.influxDB.getWriteApi(this.org, this.bucket, 'ns');
    this.queryApi = this.influxDB.getQueryApi(this.org);

    // Configure write options for batch optimization
    this.writeApi.useDefaultTags({});

    logger.info('InfluxDB client initialized', { url, org, bucket });
  }

  /**
   * Write a single point to InfluxDB
   */
  async writePoint(point: Point): Promise<void> {
    try {
      this.writeApi.writePoint(point);
      await this.writeApi.flush();
      logger.debug('Point written to InfluxDB');
    } catch (error) {
      logger.error('Failed to write point to InfluxDB', error);
      throw new Error('Failed to write point to InfluxDB');
    }
  }

  /**
   * Write multiple points to InfluxDB in batch
   * More efficient than writing points individually
   */
  async writePoints(points: Point[]): Promise<void> {
    if (points.length === 0) {
      logger.warn('No points to write');
      return;
    }

    try {
      logger.info(`Writing ${points.length} points to InfluxDB`);
      this.writeApi.writePoints(points);
      await this.writeApi.flush();
      logger.success(`Successfully wrote ${points.length} points to InfluxDB`);
    } catch (error) {
      logger.error('Failed to write points to InfluxDB', error);
      throw new Error('Failed to write points to InfluxDB');
    }
  }

  /**
   * Write user activity data
   */
  async writeUserActivity(points: Point[]): Promise<void> {
    logger.info(`Writing ${points.length} user activity points`);
    await this.writePoints(points);
  }

  /**
   * Write autocomplete usage data
   */
  async writeAutocomplete(points: Point[]): Promise<void> {
    logger.info(`Writing ${points.length} autocomplete usage points`);
    await this.writePoints(points);
  }

  /**
   * Write cascade metrics data
   */
  async writeCascade(points: Point[]): Promise<void> {
    logger.info(`Writing ${points.length} cascade metrics points`);
    await this.writePoints(points);
  }

  /**
   * Write command usage data
   */
  async writeCommand(points: Point[]): Promise<void> {
    logger.info(`Writing ${points.length} command usage points`);
    await this.writePoints(points);
  }

  /**
   * Write chat usage data
   */
  async writeChat(points: Point[]): Promise<void> {
    logger.info(`Writing ${points.length} chat usage points`);
    await this.writePoints(points);
  }

  /**
   * Query for inactive users (no activity in last N days)
   * @param days - Number of days to look back
   * @returns Array of inactive user emails
   */
  async getInactiveUsers(days: number): Promise<string[]> {
    try {
      logger.info(`Querying for users inactive for ${days} days`);

      const query = `
        from(bucket: "${this.bucket}")
          |> range(start: -${days}d)
          |> filter(fn: (r) => r._measurement == "${MeasurementName.USER_ACTIVITY}")
          |> filter(fn: (r) => r._field == "active_days")
          |> group(columns: ["user_email"])
          |> last()
      `;

      const inactiveUsers: string[] = [];
      const allUsers = new Set<string>();
      const activeUsers = new Set<string>();

      // Query all users first
      const allUsersQuery = `
        from(bucket: "${this.bucket}")
          |> range(start: -365d)
          |> filter(fn: (r) => r._measurement == "${MeasurementName.USER_ACTIVITY}")
          |> filter(fn: (r) => r._field == "active_days")
          |> group(columns: ["user_email"])
          |> last()
      `;

      await new Promise<void>((resolve, reject) => {
        this.queryApi.queryRows(allUsersQuery, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row);
            if (record.user_email) {
              allUsers.add(record.user_email as string);
            }
          },
          error: (error) => {
            logger.error('Failed to query all users', error);
            reject(error);
          },
          complete: () => {
            resolve();
          }
        });
      });

      // Query active users in the period
      await new Promise<void>((resolve, reject) => {
        this.queryApi.queryRows(query, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row);
            if (record.user_email) {
              activeUsers.add(record.user_email as string);
            }
          },
          error: (error) => {
            logger.error('Failed to query active users', error);
            reject(error);
          },
          complete: () => {
            resolve();
          }
        });
      });

      // Find inactive users (in all users but not in active users)
      allUsers.forEach((user) => {
        if (!activeUsers.has(user)) {
          inactiveUsers.push(user);
        }
      });

      logger.info(`Found ${inactiveUsers.length} inactive users`);
      return inactiveUsers;
    } catch (error) {
      logger.error('Failed to query inactive users', error);
      throw new Error('Failed to query inactive users');
    }
  }

  /**
   * Query for user activity summary
   * @param userEmail - Email of the user
   * @returns User activity summary
   */
  async getUserActivitySummary(userEmail: string): Promise<{
    email: string;
    lastActivity: Date | null;
    activeDays: number;
  }> {
    try {
      const query = `
        from(bucket: "${this.bucket}")
          |> range(start: -30d)
          |> filter(fn: (r) => r._measurement == "${MeasurementName.USER_ACTIVITY}")
          |> filter(fn: (r) => r.user_email == "${userEmail}")
          |> last()
      `;

      let lastActivity: Date | null = null;
      let activeDays = 0;

      await new Promise<void>((resolve, reject) => {
        this.queryApi.queryRows(query, {
          next: (row, tableMeta) => {
            const record = tableMeta.toObject(row);
            if (record._field === 'last_activity_timestamp' && record._value) {
              lastActivity = new Date((record._value as number) * 1000);
            }
            if (record._field === 'active_days' && record._value) {
              activeDays = record._value as number;
            }
          },
          error: (error) => {
            reject(error);
          },
          complete: () => {
            resolve();
          }
        });
      });

      return {
        email: userEmail,
        lastActivity,
        activeDays
      };
    } catch (error) {
      logger.error(`Failed to get activity summary for ${userEmail}`, error);
      throw error;
    }
  }

  /**
   * Close the InfluxDB connection and flush any remaining data
   */
  async close(): Promise<void> {
    try {
      await this.writeApi.close();
      logger.info('InfluxDB connection closed');
    } catch (error) {
      logger.error('Failed to close InfluxDB connection', error);
      throw new Error('Failed to close InfluxDB connection');
    }
  }
}
