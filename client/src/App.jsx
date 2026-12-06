import { StrictMode } from 'react';

/**
 * Stage 1 application shell.
 * Routing, providers, and feature pages are added in later stages.
 */
export function App() {
  return (
    <StrictMode>
      <main className="min-h-screen bg-surface text-ink">
        <div className="mx-auto max-w-3xl px-6 py-24 text-center">
          <h1 className="text-4xl font-bold text-primary-600">
            Capacity Connect
          </h1>
          <p className="mt-4 text-lg text-ink-secondary">
            Competency-based capacity building and learning management portal.
          </p>
          <p className="mt-2 text-sm text-ink-secondary">
            Frontend scaffold is ready. Routing and feature modules arrive in the
            next stages.
          </p>
        </div>
      </main>
    </StrictMode>
  );
}
