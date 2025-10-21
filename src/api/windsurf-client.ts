/**
 * Windsurf API Client
 * Handles all interactions with Windsurf Analytics API endpoints
 * Implements SOLID principles with proper error handling
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { logger } from '../utils/logger';
import { toRFC3339 } from '../utils/date-utils';
import {
  UserPageAnalyticsRequest,
  UserPageAnalyticsResponse,
  AnalyticsRequest,
  AnalyticsResponse,
  CascadeAnalyticsRequest,
  CascadeAnalyticsResponse,
  QueryDataSource,
  CascadeDataSource,
  ApiError
} from '../types/windsurf.types';

export class WindsurfApiClient {
  private client: AxiosInstance;
  private serviceKey: string;

  constructor(apiUrl: string, serviceKey: string) {
    this.serviceKey = serviceKey;
    this.client = axios.create({
      baseURL: apiUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('API Request Error', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        this.handleApiError(error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Handle API errors with detailed logging
   */
  private handleApiError(error: AxiosError<ApiError>): void {
    if (error.response) {
      // Server responded with error status
      logger.error(`API Error ${error.response.status}`, {
        url: error.config?.url,
        status: error.response.status,
        data: error.response.data
      });
    } else if (error.request) {
      // Request made but no response received
      logger.error('API No Response', {
        url: error.config?.url,
        message: error.message
      });
    } else {
      // Error in request setup
      logger.error('API Request Setup Error', {
        message: error.message
      });
    }
  }

  /**
   * Get user activity data from UserPageAnalytics endpoint
   * @param startDate - Optional start date for filtering
   * @param endDate - Optional end date for filtering
   */
  async getUserActivity(
    startDate?: Date,
    endDate?: Date
  ): Promise<UserPageAnalyticsResponse> {
    try {
      logger.info('Fetching user activity data');

      const request: UserPageAnalyticsRequest = {
        service_key: this.serviceKey
      };

      if (startDate) {
        request.start_timestamp = toRFC3339(startDate);
      }
      if (endDate) {
        request.end_timestamp = toRFC3339(endDate);
      }

      const response = await this.client.post<UserPageAnalyticsResponse>(
        '/api/v1/UserPageAnalytics',
        request
      );

      logger.info(`Fetched ${response.data.userTableStats.length} user records`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch user activity', error);
      throw new Error('Failed to fetch user activity data');
    }
  }

  /**
   * Get autocomplete metrics from Analytics endpoint
   * @param startDate - Optional start date
   * @param endDate - Optional end date
   */
  async getAutocompleteMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<AnalyticsResponse> {
    try {
      logger.info('Fetching autocomplete metrics');

      const request: AnalyticsRequest = {
        service_key: this.serviceKey,
        query_requests: [
          {
            data_source: QueryDataSource.USER_DATA,
            start_timestamp: startDate ? toRFC3339(startDate) : undefined,
            end_timestamp: endDate ? toRFC3339(endDate) : undefined
          }
        ]
      };

      const response = await this.client.post<AnalyticsResponse>(
        '/api/v1/Analytics',
        request
      );

      logger.info('Autocomplete metrics fetched successfully');
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch autocomplete metrics', error);
      throw new Error('Failed to fetch autocomplete metrics');
    }
  }

  /**
   * Get chat metrics from Analytics endpoint
   * @param startDate - Optional start date
   * @param endDate - Optional end date
   */
  async getChatMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<AnalyticsResponse> {
    try {
      logger.info('Fetching chat metrics');

      const request: AnalyticsRequest = {
        service_key: this.serviceKey,
        query_requests: [
          {
            data_source: QueryDataSource.CHAT_DATA,
            start_timestamp: startDate ? toRFC3339(startDate) : undefined,
            end_timestamp: endDate ? toRFC3339(endDate) : undefined
          }
        ]
      };

      const response = await this.client.post<AnalyticsResponse>(
        '/api/v1/Analytics',
        request
      );

      logger.info('Chat metrics fetched successfully');
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch chat metrics', error);
      throw new Error('Failed to fetch chat metrics');
    }
  }

  /**
   * Get command metrics from Analytics endpoint
   * @param startDate - Optional start date
   * @param endDate - Optional end date
   */
  async getCommandMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<AnalyticsResponse> {
    try {
      logger.info('Fetching command metrics');

      const request: AnalyticsRequest = {
        service_key: this.serviceKey,
        query_requests: [
          {
            data_source: QueryDataSource.COMMAND_DATA,
            start_timestamp: startDate ? toRFC3339(startDate) : undefined,
            end_timestamp: endDate ? toRFC3339(endDate) : undefined
          }
        ]
      };

      const response = await this.client.post<AnalyticsResponse>(
        '/api/v1/Analytics',
        request
      );

      logger.info('Command metrics fetched successfully');
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch command metrics', error);
      throw new Error('Failed to fetch command metrics');
    }
  }

  /**
   * Get cascade metrics from CascadeAnalytics endpoint
   * Fetches all cascade data sources in one request
   * @param startDate - Optional start date
   * @param endDate - Optional end date
   */
  async getCascadeMetrics(
    startDate?: Date,
    endDate?: Date
  ): Promise<CascadeAnalyticsResponse> {
    try {
      logger.info('Fetching cascade metrics');

      const request: CascadeAnalyticsRequest = {
        service_key: this.serviceKey,
        query_requests: [
          { data_source: CascadeDataSource.CASCADE_LINES },
          { data_source: CascadeDataSource.CASCADE_RUNS },
          { data_source: CascadeDataSource.CASCADE_TOOL_USAGE }
        ],
        start_timestamp: startDate ? toRFC3339(startDate) : undefined,
        end_timestamp: endDate ? toRFC3339(endDate) : undefined
      };

      const response = await this.client.post<CascadeAnalyticsResponse>(
        '/api/v1/CascadeAnalytics',
        request
      );

      logger.info('Cascade metrics fetched successfully');
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch cascade metrics', error);
      throw new Error('Failed to fetch cascade metrics');
    }
  }
}
