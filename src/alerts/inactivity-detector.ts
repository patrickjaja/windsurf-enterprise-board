/**
 * Inactivity Detector
 * Monitors user activity and identifies inactive users
 * Provides alerts for users who haven't been active recently
 */

import { InfluxDBClient } from '../storage/influx-client';
import { logger } from '../utils/logger';
import { formatDisplay } from '../utils/date-utils';

export interface InactiveUser {
  email: string;
  lastActivity: Date | null;
  activeDays: number;
  daysSinceActivity: number;
}

export class InactivityDetector {
  constructor(private influxClient: InfluxDBClient) {}

  /**
   * Check for users who have been inactive for more than specified days
   * @param inactiveDays - Number of days to consider a user inactive (default: 5)
   * @returns List of inactive users with their details
   */
  async detectInactiveUsers(inactiveDays: number = 5): Promise<InactiveUser[]> {
    try {
      logger.info(`Checking for users inactive for ${inactiveDays} days or more`);

      const inactiveUserEmails = await this.influxClient.getInactiveUsers(inactiveDays);

      if (inactiveUserEmails.length === 0) {
        logger.info('No inactive users found');
        return [];
      }

      // Get detailed activity summary for each inactive user
      const inactiveUsers: InactiveUser[] = [];

      for (const email of inactiveUserEmails) {
        try {
          const summary = await this.influxClient.getUserActivitySummary(email);

          const daysSinceActivity = summary.lastActivity
            ? Math.floor((Date.now() - summary.lastActivity.getTime()) / (1000 * 60 * 60 * 24))
            : -1;

          inactiveUsers.push({
            email: summary.email,
            lastActivity: summary.lastActivity,
            activeDays: summary.activeDays,
            daysSinceActivity
          });
        } catch (error) {
          logger.warn(`Failed to get activity summary for ${email}`, error);
        }
      }

      // Sort by days since activity (most inactive first)
      inactiveUsers.sort((a, b) => b.daysSinceActivity - a.daysSinceActivity);

      logger.info(`Found ${inactiveUsers.length} inactive users`);
      return inactiveUsers;
    } catch (error) {
      logger.error('Failed to detect inactive users', error);
      throw new Error('Failed to detect inactive users');
    }
  }

  /**
   * Print inactive users report to console
   */
  printInactiveUsersReport(inactiveUsers: InactiveUser[], inactiveDays: number): void {
    console.log('\n=======================================================');
    console.log('           INACTIVE USERS REPORT');
    console.log('=======================================================\n');

    if (inactiveUsers.length === 0) {
      console.log(`No users have been inactive for ${inactiveDays} or more days.`);
      console.log('\nGreat job! All users are actively using Windsurf.\n');
      return;
    }

    console.log(`Found ${inactiveUsers.length} users inactive for ${inactiveDays}+ days:\n`);

    // Create table header
    console.log('─'.repeat(90));
    console.log(
      this.padRight('User Email', 35) +
      this.padRight('Last Activity', 25) +
      this.padRight('Days Inactive', 15) +
      this.padRight('Total Active Days', 15)
    );
    console.log('─'.repeat(90));

    // Print each inactive user
    for (const user of inactiveUsers) {
      const lastActivity = user.lastActivity
        ? formatDisplay(user.lastActivity)
        : 'Never';

      const daysInactive = user.daysSinceActivity >= 0
        ? user.daysSinceActivity.toString()
        : 'Unknown';

      console.log(
        this.padRight(user.email, 35) +
        this.padRight(lastActivity, 25) +
        this.padRight(daysInactive, 15) +
        this.padRight(user.activeDays.toString(), 15)
      );
    }

    console.log('─'.repeat(90));

    // Summary statistics
    const avgInactiveDays = inactiveUsers.reduce((sum, u) => sum + u.daysSinceActivity, 0) / inactiveUsers.length;
    const maxInactiveDays = Math.max(...inactiveUsers.map(u => u.daysSinceActivity));

    console.log(`\nSummary:`);
    console.log(`  Total inactive users: ${inactiveUsers.length}`);
    console.log(`  Average days inactive: ${avgInactiveDays.toFixed(1)}`);
    console.log(`  Maximum days inactive: ${maxInactiveDays}`);
    console.log('\n=======================================================\n');
  }

  /**
   * Helper function to pad string to right
   */
  private padRight(str: string, length: number): string {
    return str.length >= length ? str.substring(0, length) : str + ' '.repeat(length - str.length);
  }

  /**
   * Get summary statistics for all users
   */
  async getActivityStatistics(): Promise<{
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    inactivityThresholdDays: number;
  }> {
    const inactiveDays = 5;
    const inactiveUsers = await this.detectInactiveUsers(inactiveDays);

    // This is a simplified version - in production you'd want to query all users
    return {
      totalUsers: -1, // Would need to query InfluxDB for total user count
      activeUsers: -1, // Would calculate from InfluxDB
      inactiveUsers: inactiveUsers.length,
      inactivityThresholdDays: inactiveDays
    };
  }
}
