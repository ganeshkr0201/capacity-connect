import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import {
  apiClient,
  setAccessTokenGetter,
  configureRefreshHandler,
} from '../api-client.js';

describe('apiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setAccessTokenGetter(null);
    configureRefreshHandler(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. should attach Authorization header from in-memory token getter', async () => {
    setAccessTokenGetter(() => 'memory-token-abc');

    const requestInterceptor = apiClient.interceptors.request.handlers[0];
    const config = await requestInterceptor.fulfilled({ headers: {} });

    expect(config.headers.Authorization).toBe('Bearer memory-token-abc');
  });

  it('2. should not attach Authorization header when token getter returns null', async () => {
    setAccessTokenGetter(() => null);

    const requestInterceptor = apiClient.interceptors.request.handlers[0];
    const config = await requestInterceptor.fulfilled({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
  });

  it('3. should coordinate concurrent 401s, calling refresh only once and retrying queued requests with new token', async () => {
    let currentToken = 'old-token';
    setAccessTokenGetter(() => currentToken);

    let refreshCallCount = 0;
    let resolveRefresh;
    const refreshPromise = new Promise((resolve) => {
      resolveRefresh = resolve;
    });

    const mockRefreshHandler = vi.fn().mockImplementation(() => {
      refreshCallCount++;
      return refreshPromise;
    });

    configureRefreshHandler(mockRefreshHandler);

    // Mock apiClient call for retried requests
    const clientSpy = vi.spyOn(apiClient, 'request').mockImplementation((config) => {
      return Promise.resolve({ data: 'success', config });
    });

    const responseInterceptor = apiClient.interceptors.response.handlers[0];

    const error1 = {
      response: { status: 401 },
      config: { url: '/courses', headers: {} },
    };
    const error2 = {
      response: { status: 401 },
      config: { url: '/profile', headers: {} },
    };

    // Trigger two 401s concurrently
    const retry1Promise = responseInterceptor.rejected(error1);
    const retry2Promise = responseInterceptor.rejected(error2);

    expect(mockRefreshHandler).toHaveBeenCalledTimes(1);

    // Now complete the refresh
    currentToken = 'new-refreshed-token';
    resolveRefresh('new-refreshed-token');

    const [res1, res2] = await Promise.all([retry1Promise, retry2Promise]);

    expect(mockRefreshHandler).toHaveBeenCalledTimes(1);
    expect(res1.data).toBe('success');
    expect(res2.data).toBe('success');
    expect(clientSpy).toHaveBeenCalledTimes(2);
    expect(res1.config.headers.Authorization).toBe('Bearer new-refreshed-token');
    expect(res2.config.headers.Authorization).toBe('Bearer new-refreshed-token');
  });

  it('4. should skip refresh on auth endpoints when receiving 401', async () => {
    const mockRefresh = vi.fn().mockResolvedValue('token');
    configureRefreshHandler(mockRefresh);

    const responseInterceptor = apiClient.interceptors.response.handlers[0];

    const authEndpoints = [
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/auth/logout',
    ];

    for (const endpoint of authEndpoints) {
      const error = {
        response: { status: 401 },
        config: { url: endpoint, headers: {} },
      };

      await expect(responseInterceptor.rejected(error)).rejects.toEqual(error);
    }

    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('5. should reject cleanly and not retry infinitely when refresh fails', async () => {
    const refreshError = new Error('Refresh failed (expired cookie)');
    const mockRefresh = vi.fn().mockRejectedValue(refreshError);
    configureRefreshHandler(mockRefresh);

    const clientSpy = vi.spyOn(apiClient, 'request');
    const responseInterceptor = apiClient.interceptors.response.handlers[0];

    const error = {
      response: { status: 401 },
      config: { url: '/courses', headers: {} },
    };

    await expect(responseInterceptor.rejected(error)).rejects.toThrow('Refresh failed');

    // Should not retry the original request
    expect(clientSpy).not.toHaveBeenCalled();
    expect(error.config._retry).toBe(true);

    // Subsequent 401 with _retry: true must immediately reject without calling refresh
    await expect(responseInterceptor.rejected(error)).rejects.toEqual(error);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});
