import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RefreshCoordinator, refreshCoordinator } from '../refresh-coordinator.js';

describe('RefreshCoordinator', () => {
  let coordinator;
  let originalLocks;

  beforeEach(() => {
    originalLocks = navigator.locks;
    delete navigator.locks;
    coordinator = new RefreshCoordinator({
      channelName: `test_auth_${Date.now()}_${Math.random()}`,
      lockName: `test_lock_${Date.now()}_${Math.random()}`,
    });
  });

  afterEach(() => {
    coordinator?.destroy();
    refreshCoordinator?.destroy();
    if (originalLocks !== undefined) {
      Object.defineProperty(navigator, 'locks', {
        value: originalLocks,
        configurable: true,
        writable: true,
      });
    } else {
      delete navigator.locks;
    }
    vi.restoreAllMocks();
  });

  it('1. should execute refreshFn and return the result when navigator.locks is unavailable', async () => {
    const refreshFn = vi.fn().mockResolvedValue({ accessToken: 'token-123' });

    const result = await coordinator.coordinate(refreshFn);

    expect(refreshFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ accessToken: 'token-123' });
  });

  it('2. should deduplicate simultaneous in-flight refresh calls into a single execution', async () => {
    let resolveRefresh;
    const refreshPromise = new Promise((resolve) => {
      resolveRefresh = resolve;
    });
    const refreshFn = vi.fn().mockImplementation(() => refreshPromise);

    const call1 = coordinator.coordinate(refreshFn);
    const call2 = coordinator.coordinate(refreshFn);
    const call3 = coordinator.coordinate(refreshFn);

    expect(refreshFn).toHaveBeenCalledTimes(1);

    resolveRefresh({ accessToken: 'deduped-token' });

    const [res1, res2, res3] = await Promise.all([call1, call2, call3]);

    expect(res1).toEqual({ accessToken: 'deduped-token' });
    expect(res2).toEqual({ accessToken: 'deduped-token' });
    expect(res3).toEqual({ accessToken: 'deduped-token' });
    expect(refreshFn).toHaveBeenCalledTimes(1);
  });

  it('3. should allow subsequent refresh calls after previous in-flight refresh completes', async () => {
    const refreshFn = vi
      .fn()
      .mockResolvedValueOnce({ accessToken: 'token-1' })
      .mockResolvedValueOnce({ accessToken: 'token-2' });

    const res1 = await coordinator.coordinate(refreshFn);
    expect(res1).toEqual({ accessToken: 'token-1' });

    const res2 = await coordinator.coordinate(refreshFn);
    expect(res2).toEqual({ accessToken: 'token-2' });

    expect(refreshFn).toHaveBeenCalledTimes(2);
  });

  it('4. should use navigator.locks.request when available', async () => {
    const mockRequest = vi.fn().mockImplementation((_name, cb) => cb());
    Object.defineProperty(navigator, 'locks', {
      value: { request: mockRequest },
      configurable: true,
      writable: true,
    });

    const refreshFn = vi.fn().mockResolvedValue({ accessToken: 'locked-token' });

    const result = await coordinator.coordinate(refreshFn);

    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest.mock.calls[0][0]).toBe(coordinator.lockName);
    expect(refreshFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ accessToken: 'locked-token' });
  });

  it('5. should broadcast REFRESH_SUCCESS across tabs when refresh succeeds', async () => {
    const channelName = `bc_success_test_${Date.now()}`;
    const coordA = new RefreshCoordinator({ channelName });
    const coordB = new RefreshCoordinator({ channelName });

    const receivedMessages = [];
    coordB.onMessage((msg) => receivedMessages.push(msg));

    try {
      await coordA.coordinate(async () => ({ accessToken: 'broadcast-token' }));

      // Give BroadcastChannel event loop a tick
      await new Promise((r) => setTimeout(r, 50));

      expect(receivedMessages).toContainEqual({
        type: 'REFRESH_SUCCESS',
        accessToken: 'broadcast-token',
      });
    } finally {
      coordA.destroy();
      coordB.destroy();
    }
  });

  it('6. should broadcast SESSION_CLEARED and reject cleanly when refresh fails', async () => {
    const channelName = `bc_fail_test_${Date.now()}`;
    const coordA = new RefreshCoordinator({ channelName });
    const coordB = new RefreshCoordinator({ channelName });

    const receivedMessages = [];
    coordB.onMessage((msg) => receivedMessages.push(msg));

    const refreshError = new Error('Token revoked');

    try {
      await expect(
        coordA.coordinate(async () => {
          throw refreshError;
        })
      ).rejects.toThrow('Token revoked');

      await new Promise((r) => setTimeout(r, 50));

      expect(receivedMessages).toContainEqual({
        type: 'SESSION_CLEARED',
      });
    } finally {
      coordA.destroy();
      coordB.destroy();
    }
  });

  it('7. should cleanly close channel and clear listeners on destroy()', () => {
    const listener = vi.fn();
    const unsub = coordinator.onMessage(listener);

    coordinator.destroy();

    expect(coordinator.channel).toBeNull();
    expect(coordinator.listeners.size).toBe(0);

    // Unsubscribe after destroy should not throw
    expect(() => unsub()).not.toThrow();
  });
});
