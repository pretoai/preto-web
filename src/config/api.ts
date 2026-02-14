// API Configuration Module

export const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
  proxyURL: import.meta.env.VITE_PROXY_URL || 'https://proxy.preto.ai/v1/openai',
  timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 30000,
  useMockData: import.meta.env.VITE_USE_MOCK_DATA === 'true',
  enableLogging: import.meta.env.VITE_ENABLE_REQUEST_LOGGING === 'true',
} as const;

export const RETRY_CONFIG = {
  maxRetries: 3,
  retryDelay: 1000, // Start with 1 second
  retryableStatuses: [408, 429, 500, 502, 503, 504],
} as const;
