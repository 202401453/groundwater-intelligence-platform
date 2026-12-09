import axios, { AxiosError, AxiosInstance } from 'axios';

export interface ApiError {
  message: string;
  statusCode?: number;
  endpoint?: string;
}

/**
 * Environment toggle for future FastAPI integration.
 * Set VITE_USE_MOCK_DATA=false in .env when connecting to the full Python backend,
 * or set VITE_USE_LIVE_ML=true to route only ML forecast inference to FastAPI.
 */
export const API_CONFIG = {
  baseURL: import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  useMockData: import.meta.env?.VITE_USE_MOCK_DATA !== 'false',
  useLiveMl:
    import.meta.env?.VITE_USE_LIVE_ML === 'true' ||
    import.meta.env?.VITE_USE_MOCK_DATA === 'false',
  timeoutMs: 15000,
};

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeoutMs,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    // Placeholder for future bearer token or tenant headers when auth is added
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string; message?: string }>) => {
    const normalized: ApiError = {
      message:
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        'An unexpected network error occurred while communicating with the analytics server.',
      statusCode: error.response?.status,
      endpoint: error.config?.url,
    };
    return Promise.reject(normalized);
  }
);

/**
 * Simulates realistic brief network latency in demonstration mode so loading
 * indicators and async UI states behave authentically.
 */
export function simulateApiDelay<T>(payload: T, delayMs = 220): Promise<T> {
  return new Promise((resolve) => {
    globalThis.setTimeout(() => resolve(payload), delayMs);
  });
}
