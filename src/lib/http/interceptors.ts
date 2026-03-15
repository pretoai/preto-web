// Axios Interceptors

import type {
  InternalAxiosRequestConfig,
  AxiosResponse,
  AxiosError,
} from 'axios';
import { API_CONFIG } from '@/config/api';
import { handleApiError } from '@/lib/errors';
import { posthog } from '@/lib/analytics/posthog';
import { Events } from '@/lib/analytics/events';

// Storage keys for auth tokens
const STORAGE_KEYS = {
  TOKEN: 'preto_auth_token',
  REFRESH_TOKEN: 'preto_refresh_token',
} as const;

/**
 * Auth Interceptor - Adds Bearer token to requests
 */
export function authInterceptor(
  config: InternalAxiosRequestConfig
): InternalAxiosRequestConfig {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);

  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
}

/**
 * Workspace Interceptor - Adds workspace ID header
 */
export function workspaceInterceptor(
  config: InternalAxiosRequestConfig
): InternalAxiosRequestConfig {
  // Get current workspace ID from auth context (stored in localStorage for now)
  const workspaceId = localStorage.getItem('preto_current_workspace_id');

  if (workspaceId) {
    config.headers = config.headers || {};
    config.headers['X-Workspace-Id'] = workspaceId;
  }

  return config;
}

/**
 * Logging Interceptor - Logs requests in development
 */
export function loggingInterceptor(
  config: InternalAxiosRequestConfig
): InternalAxiosRequestConfig {
  if (API_CONFIG.enableLogging) {
    console.log('[API Request]', {
      method: config.method?.toUpperCase(),
      url: config.url,
      params: config.params,
      data: config.data,
    });
  }

  return config;
}

/**
 * Response Logging Interceptor
 */
export function responseLoggingInterceptor(
  response: AxiosResponse
): AxiosResponse {
  if (API_CONFIG.enableLogging) {
    console.log('[API Response]', {
      status: response.status,
      url: response.config.url,
      data: response.data,
    });
  }

  return response;
}

/**
 * Error Interceptor - Normalizes error responses
 */
export async function errorInterceptor(error: AxiosError): Promise<never> {
  if (API_CONFIG.enableLogging) {
    console.error('[API Error]', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
      data: error.response?.data,
    });
  }

  // Capture non-401 errors to PostHog
  if (error.response?.status !== 401) {
    posthog.capture(Events.API_ERROR, {
      endpoint: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      error_message: error.message,
    });
  }

  // Handle token refresh on 401
  if (error.response?.status === 401) {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

    // Only attempt refresh if we have a refresh token and this isn't already a refresh request
    if (refreshToken && !error.config?.url?.includes('/auth/refresh')) {
      try {
        // Attempt to refresh token (implementation will be in auth service)
        const { AuthService } = await import('@/services/auth');
        const newToken = await AuthService.refreshToken();

        if (newToken && error.config) {
          // Retry the original request with new token
          error.config.headers.Authorization = `Bearer ${newToken}`;

          // Re-import axios to make the retry request
          const axios = (await import('axios')).default;
          return axios.request(error.config);
        }
      } catch (refreshError) {
        // Refresh failed, clear session and redirect to login
        localStorage.clear();
        window.location.href = '/login';
        throw refreshError;
      }
    }
  }

  // Check for account lockout (403 with specific error code)
  if (error.response?.status === 403) {
    const data = error.response.data as any;
    if (data?.error === 'account_locked') {
      // This will be handled by the login component
      return handleApiError(error);
    }
  }

  return handleApiError(error);
}
