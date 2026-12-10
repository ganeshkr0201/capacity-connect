import '@testing-library/jest-dom/vitest';

// jsdom does not implement BroadcastChannel, and the Node global one does not
// deliver inside the vitest jsdom realm. Install a lightweight in-realm stub so
// refresh coordination (cross-tab token broadcasts) can be exercised in tests.
if (typeof globalThis.window !== 'undefined' || typeof window !== 'undefined') {
  const registries = new Map();

  class BroadcastChannelStub {
    constructor(name) {
      this.name = String(name);
      this.onmessage = null;
      if (!registries.has(this.name)) registries.set(this.name, new Set());
      registries.get(this.name).add(this);
    }

    postMessage(data) {
      const listeners = registries.get(this.name) || new Set();
      for (const channel of listeners) {
        if (channel === this) continue;
        const event = { data };
        if (typeof channel.onmessage === 'function') {
          channel.onmessage(event);
        }
        for (const handler of channel._messageListeners || []) {
          handler(event);
        }
      }
    }

    addEventListener(type, handler) {
      if (type !== 'message') return;
      if (!this._messageListeners) this._messageListeners = new Set();
      this._messageListeners.add(handler);
    }

    removeEventListener(type, handler) {
      if (type !== 'message' || !this._messageListeners) return;
      this._messageListeners.delete(handler);
    }

    close() {
      (registries.get(this.name) || new Set()).delete(this);
      if (registries.get(this.name)?.size === 0) registries.delete(this.name);
    }
  }

  globalThis.BroadcastChannel = BroadcastChannelStub;
  if (typeof window !== 'undefined') {
    window.BroadcastChannel = BroadcastChannelStub;
  }
}

