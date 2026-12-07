import { createApp } from '../app.js';

let app;

export function getTestApp() {
  if (!app) {
    app = createApp();
  }
  return app;
}

