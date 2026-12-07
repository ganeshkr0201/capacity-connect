export class RefreshCoordinator {
  constructor(options = {}) {
    this.channelName = options.channelName || 'capacity_connect_auth';
    this.lockName = options.lockName || 'capacity_connect_refresh_lock';
    this.inFlightPromise = null;
    this.listeners = new Set();

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(this.channelName);
        this.channel.onmessage = (event) => {
          this._notifyListeners(event.data);
        };
      } catch {
        this.channel = null;
      }
    } else {
      this.channel = null;
    }
  }

  async coordinate(refreshFn) {
    if (this.inFlightPromise) {
      return this.inFlightPromise;
    }

    this.inFlightPromise = (async () => {
      try {
        const executeRefresh = async () => {
          const result = await refreshFn();
          const accessToken = typeof result === 'string' ? result : result?.accessToken;
          this.broadcastRefreshSuccess(accessToken);
          return result;
        };

        if (typeof navigator !== 'undefined' && navigator.locks?.request) {
          return await navigator.locks.request(this.lockName, executeRefresh);
        } else {
          return await executeRefresh();
        }
      } catch (error) {
        this.broadcastSessionCleared();
        throw error;
      } finally {
        this.inFlightPromise = null;
      }
    })();

    return this.inFlightPromise;
  }

  broadcastRefreshSuccess(accessToken) {
    if (this.channel) {
      try {
        this.channel.postMessage({ type: 'REFRESH_SUCCESS', accessToken });
      } catch {
        // Safe fallback in environments where messaging fails
      }
    }
  }

  broadcastSessionCleared() {
    if (this.channel) {
      try {
        this.channel.postMessage({ type: 'SESSION_CLEARED' });
      } catch {
        // Safe fallback in environments where messaging fails
      }
    }
  }

  onMessage(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _notifyListeners(data) {
    for (const listener of this.listeners) {
      try {
        listener(data);
      } catch {
        // Do not let listener error disrupt coordination
      }
    }
  }

  destroy() {
    this.listeners.clear();
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // Safe fallback
      }
      this.channel = null;
    }
    this.inFlightPromise = null;
  }
}

export const refreshCoordinator = new RefreshCoordinator();
