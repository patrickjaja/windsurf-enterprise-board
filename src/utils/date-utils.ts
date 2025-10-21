/**
 * Date Utility Functions
 * Handles RFC 3339 formatting and relative date calculations
 */

import { format, subHours, subDays, parseISO } from 'date-fns';

/**
 * Convert Date to RFC 3339 format (ISO 8601 with timezone)
 * Example: 2024-01-15T10:30:00Z
 */
export function toRFC3339(date: Date): string {
  return date.toISOString();
}

/**
 * Parse RFC 3339 string to Date
 */
export function fromRFC3339(dateString: string): Date {
  return parseISO(dateString);
}

/**
 * Get date X hours ago from now
 */
export function hoursAgo(hours: number): Date {
  return subHours(new Date(), hours);
}

/**
 * Get date X days ago from now
 */
export function daysAgo(days: number): Date {
  return subDays(new Date(), days);
}

/**
 * Parse date string in various formats to Date object
 * Supports: ISO 8601, RFC 3339, and common formats
 */
export function parseDate(dateString: string): Date {
  const parsed = parseISO(dateString);
  if (isNaN(parsed.getTime())) {
    throw new Error(`Invalid date format: ${dateString}`);
  }
  return parsed;
}

/**
 * Format date for display
 */
export function formatDisplay(date: Date): string {
  return format(date, 'yyyy-MM-dd HH:mm:ss');
}

/**
 * Get Unix timestamp in seconds
 */
export function toUnixTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
}

/**
 * Convert Unix timestamp (seconds) to Date
 */
export function fromUnixTimestamp(timestamp: number): Date {
  return new Date(timestamp * 1000);
}

/**
 * Get current date/time
 */
export function now(): Date {
  return new Date();
}

/**
 * Calculate time range for "last N hours"
 */
export function getLastHoursRange(hours: number): { start: Date; end: Date } {
  const end = now();
  const start = hoursAgo(hours);
  return { start, end };
}

/**
 * Calculate time range for "last N days"
 */
export function getLastDaysRange(days: number): { start: Date; end: Date } {
  const end = now();
  const start = daysAgo(days);
  return { start, end };
}

/**
 * Validate date range (start must be before end)
 */
export function validateDateRange(start: Date, end: Date): void {
  if (start >= end) {
    throw new Error('Start date must be before end date');
  }
}
