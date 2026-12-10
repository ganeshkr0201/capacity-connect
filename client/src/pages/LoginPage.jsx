import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { loginSchema } from '@shared/schemas/auth.schemas';
import { Button, Input, Logo } from '@/components/ui';
import { PendingApprovalNotice } from '@/components/auth/PendingApprovalNotice.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES, getRoleHomeRoute, isRouteAllowedForRole } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

function mapLoginError(error) {
  if (!error?.response) {
    return {
      type: 'error',
      message: 'Unable to reach the server. Please check your connection and try again.',
    };
  }

  const status = error.response.status;
  const code = error.response.data?.error?.code;

  if (status === 403 && code === 'ACCOUNT_PENDING_APPROVAL') {
    return { type: 'pending' };
  }
  if (status === 403 && code === 'ACCOUNT_INACTIVE') {
    return {
      type: 'error',
      message: 'Your account is inactive or rejected. Please contact an administrator.',
    };
  }
  if (status === 429) {
    return {
      type: 'error',
      message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
    };
  }
  if (status === 401 || code === 'INVALID_CREDENTIALS') {
    return {
      type: 'error',
      message: 'Invalid email or password.',
    };
  }

  return {
    type: 'error',
    message: error.response.data?.error?.message || 'Unable to sign in. Please try again.',
  };
}

export function LoginPage() {
  useDocumentTitle('Sign in', `Sign in to ${SITE.name}`);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [pendingEmail, setPendingEmail] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (pendingEmail !== null) {
    return (
      <PendingApprovalNotice
        email={pendingEmail}
        onBackToLogin={() => setPendingEmail(null)}
      />
    );
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = await login(values);
      const role = payload?.user?.role;
      const fromPath = location.state?.from?.pathname;
      const target = isRouteAllowedForRole(fromPath, role)
        ? fromPath
        : getRoleHomeRoute(role);
      navigate(target, { replace: true });
    } catch (error) {
      const mapped = mapLoginError(error);
      if (mapped.type === 'pending') {
        setPendingEmail(values.email);
        return;
      }
      setServerError(mapped.message);
    }
  };

  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <div className="flex flex-col justify-center px-4 py-12 sm:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="flex justify-center">
            <Logo variant="full" className="logo--auth" padded to={ROUTES.HOME} />
          </div>

          <h1 className="mt-8 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Sign in to your account
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Enter your credentials to access your learning or administration workspace.
          </p>

          {serverError && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-6 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@organization.org"
              error={errors.email?.message}
              {...register('email')}
            />

            <div>
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="pr-12"
                  error={errors.password?.message}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-[29px] inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className="mt-2 flex justify-end">
                <Link
                  to={ROUTES.FORGOT_PASSWORD}
                  className="text-xs font-medium text-primary-600 hover:text-primary-700"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
            >
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-sm text-ink-secondary">
            New to {SITE.name}?{' '}
            <Link
              to={ROUTES.REGISTER}
              className="font-semibold text-primary-600 hover:text-primary-700"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>

      <aside className="hidden flex-col justify-center bg-primary-600 px-12 py-16 text-white lg:flex">
        <div className="mx-auto max-w-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-200">
            {SITE.programLabel}
          </p>
          <h2 className="mt-4 text-3xl font-bold leading-tight">
            Structured competency growth for every team.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-primary-100">
            {SITE.tagline}
          </p>
          <ul className="mt-8 space-y-4 text-sm text-primary-50">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-200" strokeWidth={1.75} aria-hidden="true" />
              <span>Role-specific workspaces for trainees, trainers, and administrators.</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-200" strokeWidth={1.75} aria-hidden="true" />
              <span>Targeted courses mapped directly to verified competency gaps.</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-200" strokeWidth={1.75} aria-hidden="true" />
              <span>Secure session management synchronized across browser tabs.</span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
