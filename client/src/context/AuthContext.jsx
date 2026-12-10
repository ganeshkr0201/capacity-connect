import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import {
  apiClient,
  setAccessTokenGetter,
  configureRefreshHandler,
} from '@/lib/api-client.js';
import { queryClient as appQueryClient } from '@/lib/query-client.js';
import { refreshCoordinator } from '@/lib/refresh-coordinator.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const ctxQueryClient = useContext(QueryClientContext);
  const accessTokenRef = useRef(null);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');

  const clearQueryCaches = useCallback(() => {
    if (ctxQueryClient && typeof ctxQueryClient.clear === 'function') {
      ctxQueryClient.clear();
    }
    if (appQueryClient && appQueryClient !== ctxQueryClient) {
      appQueryClient.clear();
    }
  }, [ctxQueryClient]);

  const performRefresh = useCallback(async () => {
    const response = await apiClient.post('/auth/refresh');
    const payload = response.data?.data;
    const nextToken = payload?.accessToken || null;
    accessTokenRef.current = nextToken;
    if (payload?.user) {
      setUser(payload.user);
    }
    return nextToken;
  }, []);

  const clearSessionState = useCallback(() => {
    accessTokenRef.current = null;
    setUser(null);
    setStatus('unauthenticated');
    clearQueryCaches();
  }, [clearQueryCaches]);

  useEffect(() => {
    setAccessTokenGetter(() => accessTokenRef.current);
    configureRefreshHandler(() => refreshCoordinator.coordinate(performRefresh));

    const unsubscribe = refreshCoordinator.onMessage((message) => {
      if (!message || typeof message !== 'object') return;
      if (message.type === 'SESSION_CLEARED') {
        clearSessionState();
      } else if (message.type === 'REFRESH_SUCCESS' && message.accessToken) {
        accessTokenRef.current = message.accessToken;
      }
    });

    let active = true;

    async function restoreSession() {
      try {
        await refreshCoordinator.coordinate(performRefresh);
        const meResponse = await apiClient.get('/auth/me');
        if (!active) return;
        const meUser = meResponse.data?.data?.user || null;
        if (meUser) {
          setUser(meUser);
          setStatus('authenticated');
        } else {
          clearSessionState();
        }
      } catch {
        if (active) {
          clearSessionState();
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
      unsubscribe();
      setAccessTokenGetter(null);
      configureRefreshHandler(null);
    };
  }, [clearSessionState, performRefresh]);

  const login = useCallback(async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    const payload = response.data?.data;
    clearQueryCaches();
    accessTokenRef.current = payload?.accessToken || null;
    setUser(payload?.user || null);
    setStatus('authenticated');
    refreshCoordinator.broadcastRefreshSuccess(accessTokenRef.current);
    return payload;
  }, [clearQueryCaches]);

  const register = useCallback(async (formData) => {
    const response = await apiClient.post('/auth/register', formData);
    const payload = response.data?.data;
    if (payload?.accessToken && payload?.user) {
      clearQueryCaches();
      accessTokenRef.current = payload.accessToken;
      setUser(payload.user);
      setStatus('authenticated');
      refreshCoordinator.broadcastRefreshSuccess(accessTokenRef.current);
    }
    return payload;
  }, [clearQueryCaches]);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearSessionState();
      refreshCoordinator.broadcastSessionCleared();
    }
  }, [clearSessionState]);

  const logoutAll = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout-all');
    } finally {
      clearSessionState();
      refreshCoordinator.broadcastSessionCleared();
    }
  }, [clearSessionState]);

  const getAccessToken = useCallback(() => accessTokenRef.current, []);

  const value = useMemo(
    () => ({
      user,
      status,
      login,
      register,
      logout,
      logoutAll,
      getAccessToken,
      setUser,
    }),
    [user, status, login, register, logout, logoutAll, getAccessToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
