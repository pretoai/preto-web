// Error Classes and Handlers

export class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication failed', details?: Record<string, any>) {
    super(message, 401, details);
    this.name = 'AuthenticationError';
  }
}

export class NetworkError extends Error {
  constructor(message: string = 'Network error occurred') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class ValidationError extends APIError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 422, details);
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends APIError {
  constructor(
    message: string = 'Rate limit exceeded',
    public retryAfter?: number,
    details?: Record<string, any>
  ) {
    super(message, 429, details);
    this.name = 'RateLimitError';
  }
}

/**
 * Normalize error responses from API
 */
export function handleApiError(error: any): never {
  // Network errors (no response)
  if (!error.response) {
    throw new NetworkError(error.message || 'Failed to connect to server');
  }

  const { status, data } = error.response;

  // Extract error message from various response formats
  const message = data?.detail || data?.message || data?.error || error.message || 'An error occurred';
  const details = data?.details || data;

  // Map status codes to specific error types
  switch (status) {
    case 401:
    case 403:
      throw new AuthenticationError(message, details);
    case 422:
      throw new ValidationError(message, details);
    case 429:
      const retryAfter = error.response.headers['retry-after'];
      throw new RateLimitError(message, retryAfter ? parseInt(retryAfter) : undefined, details);
    default:
      throw new APIError(message, status, details);
  }
}
