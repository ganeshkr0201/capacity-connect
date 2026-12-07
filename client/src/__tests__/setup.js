import '@testing-library/jest-dom/vitest';

/**
 * jsdom does not implement BroadcastChannel, and Node's native
 * implementation delivers events that jsdom's Event classes reject.
 * The auth refresh coordinator relies on it for cross-tab messaging,
 * so force an in-memory implementation for the test environment.
 */
{
  const channels = new Map();

  class BroadcastChannelPolyfill {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      this.closed = false;
      if (!channels.has(name)) channels.set(name, new Set());
      channels.get(name).add(this);
    }

    postMessage(data) {
      if (this.closed) return;
      for (const peer of channels.get(this.name) || []) {
        if (peer !== this && !peer.closed && typeof peer.onmessage === 'function') {
          peer.onmessage({ data, target: peer.name });
        }
      }
    }

    close() {
      this.closed = true;
      channels.get(this.name)?.delete(this);
    }
  }

  globalThis.BroadcastChannel = BroadcastChannelPolyfill;
}
