/**
 * InfluxDB Type Definitions
 * Defines the structure of data points written to InfluxDB
 */

import { Point } from '@influxdata/influxdb-client';

// ==================== User Activity Measurement ====================

export interface UserActivityFields {
  active_days: number;
  last_activity_timestamp: number; // Unix timestamp in seconds
}

export interface UserActivityTags {
  user_email: string;
  user_name?: string;
}

// ==================== Autocomplete Usage Measurement ====================

export interface AutocompleteUsageFields {
  num_acceptances: number;
  num_lines_accepted: number;
  num_bytes_accepted: number;
  num_suggestions: number;
  num_characters_prompted: number;
  num_characters_accepted: number;
}

export interface AutocompleteUsageTags {
  user_email: string;
  language: string;
  ide: string;
  version: string;
}

// ==================== Cascade Usage Measurement ====================

export interface CascadeLinesFields {
  lines_suggested: number;
  lines_accepted: number;
}

export interface CascadeLinesTags {
  user_email: string;
  language: string;
  ide: string;
}

export interface CascadeToolUsageFields {
  tool_count: number;
}

export interface CascadeToolUsageTags {
  user_email: string;
  tool_name: string;
  ide: string;
}

export interface CascadeRunsFields {
  num_runs: number;
}

export interface CascadeRunsTags {
  user_email: string;
}

// ==================== Command Usage Measurement ====================

export interface CommandUsageFields {
  lines_added: number;
  lines_removed: number;
  bytes_added: number;
  bytes_removed: number;
  accepted: number;
}

export interface CommandUsageTags {
  user_email: string;
  language: string;
  command_source: string;
  mode: string;
}

// ==================== Chat Usage Measurement ====================

export interface ChatUsageFields {
  num_chats: number;
  num_chat_turns: number;
}

export interface ChatUsageTags {
  user_email: string;
  language: string;
  ide: string;
}

// ==================== Measurement Names ====================

export enum MeasurementName {
  USER_ACTIVITY = 'user_activity',
  AUTOCOMPLETE_USAGE = 'autocomplete_usage',
  CASCADE_LINES = 'cascade_lines',
  CASCADE_TOOL_USAGE = 'cascade_tool_usage',
  CASCADE_RUNS = 'cascade_runs',
  COMMAND_USAGE = 'command_usage',
  CHAT_USAGE = 'chat_usage'
}

// ==================== Point Builder Helpers ====================

export type InfluxPoint = Point;

export interface PointBuilderOptions {
  measurement: MeasurementName;
  tags: Record<string, string>;
  fields: Record<string, number>;
  timestamp?: Date;
}
