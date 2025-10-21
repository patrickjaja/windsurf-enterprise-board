/**
 * Windsurf API Type Definitions
 * API Documentation: Windsurf Enterprise Analytics Endpoints
 */

// ==================== Common Types ====================

export interface TimeRange {
  start_timestamp?: string; // RFC 3339 format
  end_timestamp?: string;   // RFC 3339 format
}

// ==================== UserPageAnalytics Endpoint ====================

export interface UserPageAnalyticsRequest {
  service_key: string;
  start_timestamp?: string;
  end_timestamp?: string;
}

export interface UserActivityData {
  email: string;
  name?: string;
  last_activity: string; // RFC 3339 timestamp
  active_days: number;
  last_autocomplete?: string;
  last_chat?: string;
  last_command?: string;
  last_cascade?: string;
}

export interface UserPageAnalyticsResponse {
  userTableStats: UserActivityData[];
}

// ==================== Analytics Endpoint ====================

export enum QueryDataSource {
  USER_DATA = 'QUERY_DATA_SOURCE_USER_DATA',           // Autocomplete
  CHAT_DATA = 'QUERY_DATA_SOURCE_CHAT_DATA',           // Chat
  COMMAND_DATA = 'QUERY_DATA_SOURCE_COMMAND_DATA'      // Command
}

export interface QueryRequest {
  data_source: QueryDataSource;
  api_key?: string;
  start_timestamp?: string;
  end_timestamp?: string;
}

export interface AnalyticsRequest {
  service_key: string;
  query_requests: QueryRequest[];
}

// Autocomplete Analytics (USER_DATA)
export interface AutocompleteMetrics {
  api_key: string;
  date: string;
  language: string;
  ide: string;
  version: string;
  num_acceptances: number;
  num_lines_accepted: number;
  num_bytes_accepted: number;
  num_suggestions: number;
  num_characters_prompted: number;
  num_characters_accepted: number;
}

// Chat Analytics (CHAT_DATA)
export interface ChatMetrics {
  api_key: string;
  date: string;
  language: string;
  ide: string;
  num_chats: number;
  num_chat_turns: number;
}

// Command Analytics (COMMAND_DATA)
export interface CommandMetrics {
  api_key: string;
  date: string;
  language: string;
  command_source: string;
  mode: string;
  lines_added: number;
  lines_removed: number;
  bytes_added: number;
  bytes_removed: number;
  accepted: number;
}

export interface AnalyticsResponse {
  results: Array<{
    data_source: QueryDataSource;
    metrics: AutocompleteMetrics[] | ChatMetrics[] | CommandMetrics[];
  }>;
}

// ==================== CascadeAnalytics Endpoint ====================

export enum CascadeDataSource {
  CASCADE_LINES = 'cascade_lines',
  CASCADE_RUNS = 'cascade_runs',
  CASCADE_TOOL_USAGE = 'cascade_tool_usage'
}

export enum CascadeTool {
  CODE_ACTION = 'CODE_ACTION',
  WRITE = 'WRITE',
  EDIT = 'EDIT',
  INSERT = 'INSERT',
  REPLACE = 'REPLACE',
  DELETE = 'DELETE',
  REGEX_REPLACE = 'REGEX_REPLACE',
  CREATE_FILE = 'CREATE_FILE',
  RENAME_FILE = 'RENAME_FILE',
  MOVE_FILE = 'MOVE_FILE',
  DELETE_FILE = 'DELETE_FILE',
  RUN_TERMINAL_COMMAND = 'RUN_TERMINAL_COMMAND',
  LIST_DIRECTORY = 'LIST_DIRECTORY',
  WEB_FETCH = 'WEB_FETCH'
}

export interface CascadeQueryRequest {
  data_source: CascadeDataSource;
  api_key?: string;
}

export interface CascadeAnalyticsRequest {
  service_key: string;
  query_requests: CascadeQueryRequest[];
  start_timestamp?: string;
  end_timestamp?: string;
}

// Cascade Lines Metrics
export interface CascadeLinesMetrics {
  api_key: string;
  date: string;
  language: string;
  ide: string;
  lines_suggested: number;
  lines_accepted: number;
}

// Cascade Runs Metrics
export interface CascadeRunsMetrics {
  api_key: string;
  date: string;
  num_runs: number;
}

// Cascade Tool Usage Metrics
export interface CascadeToolUsageMetrics {
  api_key: string;
  date: string;
  tool: CascadeTool;
  ide: string;
  count: number;
}

export interface CascadeAnalyticsResponse {
  results: Array<{
    data_source: CascadeDataSource;
    metrics: CascadeLinesMetrics[] | CascadeRunsMetrics[] | CascadeToolUsageMetrics[];
  }>;
}

// ==================== API Error Response ====================

export interface ApiError {
  error: string;
  message?: string;
  status?: number;
}
