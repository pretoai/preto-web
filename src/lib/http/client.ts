// HTTP Client Factory using Axios

import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { API_CONFIG, RETRY_CONFIG } from '@/config/api';
import {
  authInterceptor,
  workspaceInterceptor,
  loggingInterceptor,
  responseLoggingInterceptor,
  errorInterceptor,
} from './interceptors';

// Track in-flight requests for deduplication
const pendingRequests = new Map<string, Promise<any>>();

/**
 * Generate a unique key for request deduplication
 */
function generateRequestKey(config: AxiosRequestConfig): string {
  const { method = 'get', url = '', params, data } = config;
  return `${method.toUpperCase()}:${url}:${JSON.stringify(params)}:${JSON.stringify(data)}`;
}

/**
 * Exponential backoff delay calculation
 */
function calculateRetryDelay(retryCount: number): number {
  return Math.min(RETRY_CONFIG.retryDelay * Math.pow(2, retryCount), 10000);
}

/**
 * Retry logic for failed requests
 */
async function retryRequest(
  axiosInstance: AxiosInstance,
  config: AxiosRequestConfig,
  error: any,
  retryCount: number = 0
): Promise<any> {
  const { maxRetries, retryableStatuses } = RETRY_CONFIG;

  // Don't retry if max retries exceeded
  if (retryCount >= maxRetries) {
    throw error;
  }

  // Only retry specific status codes
  // Check both error.response.status (axios error) and error.statusCode (custom error)
  const status = error.response?.status || error.statusCode;
  if (status && !retryableStatuses.includes(status)) {
    throw error;
  }

  // Calculate delay with exponential backoff
  const delay = calculateRetryDelay(retryCount);

  if (API_CONFIG.enableLogging) {
    console.log(`[Retry] Attempt ${retryCount + 1}/${maxRetries} after ${delay}ms`);
  }

  // Wait before retrying
  await new Promise(resolve => setTimeout(resolve, delay));

  // Retry the request
  try {
    return await axiosInstance.request(config);
  } catch (retryError) {
    return retryRequest(axiosInstance, config, retryError, retryCount + 1);
  }
}

/**
 * Create and configure the HTTP client instance
 */
function createHttpClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: API_CONFIG.baseURL,
    timeout: API_CONFIG.timeout,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptors (executed in order)
  instance.interceptors.request.use(authInterceptor);
  instance.interceptors.request.use(workspaceInterceptor);
  instance.interceptors.request.use(loggingInterceptor);

  // Response interceptors
  instance.interceptors.response.use(
    responseLoggingInterceptor,
    errorInterceptor
  );

  return instance;
}

// Create singleton instance
const httpClient = createHttpClient();
const originalRequest = httpClient.request.bind(httpClient) as <T = any>(config: import('axios').AxiosRequestConfig) => Promise<import('axios').AxiosResponse<T>>;

// Typed request function with deduplication and retry
async function makeRequest<T = any>(config: AxiosRequestConfig): Promise<T> {
  const requestKey = generateRequestKey(config);
  const pending = pendingRequests.get(requestKey);

  if (pending) {
    if (API_CONFIG.enableLogging) {
      console.log('[Dedup] Using existing request:', requestKey);
    }
    return pending as Promise<T>;
  }

  const requestPromise: Promise<T> = (async () => {
    try {
      const response = await originalRequest<T>(config);
      return response.data;
    } catch (error) {
      const response = await retryRequest(httpClient, config, error);
      return response.data;
    } finally {
      pendingRequests.delete(requestKey);
    }
  })();

  pendingRequests.set(requestKey, requestPromise);
  return requestPromise;
}

// Export convenience methods
export const http = {
  get: <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    makeRequest<T>({ ...config, method: 'GET', url }),

  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> =>
    makeRequest<T>({ ...config, method: 'POST', url, data }),

  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> =>
    makeRequest<T>({ ...config, method: 'PUT', url, data }),

  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> =>
    makeRequest<T>({ ...config, method: 'PATCH', url, data }),

  delete: <T = any>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    makeRequest<T>({ ...config, method: 'DELETE', url }),
};
