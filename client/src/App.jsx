import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from '@/components/ErrorBoundary.jsx';
import { AuthProvider } from '@/context/AuthContext.jsx';
import { PublicOnlyRoute } from '@/components/auth/PublicOnlyRoute.jsx';
import { ForbiddenPage } from '@/pages/ForbiddenPage.jsx';
import { Button, Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const LoginPage = lazy(() =>
  import('@/pages/LoginPage.jsx').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/pages/RegisterPage.jsx').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage.jsx').then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage.jsx').then((m) => ({
    default: m.ResetPasswordPage,
  }))
);

/**
 * Routing shell. Feature pages (trainee, trainer, admin) are wired
 * into this router in later stages as they land.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function HomePlaceholder() {
  useDocumentTitle('Capacity Connect');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <Logo variant="full" height={44} />
      <h1 className="mt-8 text-4xl font-bold text-primary-600">Capacity Connect</h1>
      <p className="mt-4 max-w-xl text-lg text-ink-secondary">
        Competency-based capacity building and learning management portal.
      </p>
      <p className="mt-2 text-sm text-ink-secondary">
        Routing, guards, and the auth layer are in place. Pages arrive in the next stages.
      </p>
    </main>
  );
}

function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface p-8 text-center">
      <div className="mb-4">
        <Logo variant="mark" height={44} padded />
      </div>
      <h1 className="text-6xl font-bold text-slate-300">404</h1>
      <p className="mt-4 text-lg text-ink-secondary">Page not found</p>
      <Link to={ROUTES.HOME} className="mt-6">
        <Button variant="primary">Go Home</Button>
      </Link>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Suspense>
              <Routes>
                <Route path={ROUTES.HOME} element={<HomePlaceholder />} />

                <Route element={<PublicOnlyRoute />}>
                  <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                  <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
                  <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                  <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
                </Route>

                <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: '8px',
                padding: '12px 16px',
              },
            }}
          />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
