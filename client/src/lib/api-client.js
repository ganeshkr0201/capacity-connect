import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let getAccessToken = null;
let refreshHandler = null;
let inFlightRefreshPromise = null;

export function setAccessTokenGetter(getter) {
  getAccessToken = getter;
}

export function configureRefreshHandler(handler) {
  refreshHandler = handler;
}

// Request interceptor: attach in-memory access token
apiClient.interceptors.request.use((config) => {
  if (typeof getAccessToken === 'function') {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

const AUTH_EXCLUDED_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

// Response interceptor: coordinate 401 retry
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || '';

    const isExcluded = AUTH_EXCLUDED_ENDPOINTS.some((endpoint) => url.includes(endpoint));

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isExcluded &&
      typeof refreshHandler === 'function'
    ) {
      originalRequest._retry = true;

      try {
        if (!inFlightRefreshPromise) {
          inFlightRefreshPromise = Promise.resolve(refreshHandler()).finally(() => {
            inFlightRefreshPromise = null;
          });
        }

        const newToken = await inFlightRefreshPromise;
        if (newToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient.request(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    return data?.error?.message || error.message || 'An unexpected error occurred';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred';
}
