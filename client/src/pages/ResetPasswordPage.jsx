import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { resetPasswordWithOtpSchema } from '@shared/schemas/auth.schemas';
import { Button, Card, CardContent, Input, Logo } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function ResetPasswordPage() {
  useDocumentTitle('Reset password', `Set a new ${SITE.name} password`);
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [isDone, setIsDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordWithOtpSchema),
    defaultValues: {
      email: location.state?.email || '',
      otp: '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await apiClient.post('/auth/reset-password', values);
      setIsDone(true);
    } catch (error) {
      if (!error?.response) {
        setServerError('Unable to reach the server. Please check your connection and try again.');
      } else {
        setServerError(
          error.response.data?.error?.message || 'Unable to reset password. Please try again.'
        );
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo variant="full" className="logo--auth" padded to={ROUTES.HOME} />
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-ink">Reset password</h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Enter your email, the 6-digit reset code, and your new password.
            </p>

            {serverError && (
              <div
                role="alert"
                aria-live="polite"
                className="mt-5 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {serverError}
              </div>
            )}

            {isDone ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  Password updated. All previous sessions have been signed out.
                </div>
                <Link to={ROUTES.LOGIN}>
                  <Button variant="primary" className="w-full">
                    Sign in with new password
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@organization.org"
                  error={errors.email?.message}
                  {...register('email')}
                />

                <Input
                  label="Reset code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  error={errors.otp?.message}
                  {...register('otp')}
                />

                <div className="relative">
                  <Input
                    label="New password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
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

                <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
                  Reset password
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
export default ResetPasswordPage;
