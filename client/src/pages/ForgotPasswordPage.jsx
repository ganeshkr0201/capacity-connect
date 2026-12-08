import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema } from '@shared/schemas/auth.schemas';
import { Button, Card, CardContent, Input, Logo } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot password', `Reset your ${SITE.name} password`);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      await apiClient.post('/auth/forgot-password', { email });
      setSubmittedEmail(email);
    } catch (error) {
      if (!error?.response) {
        setServerError('Unable to reach the server. Please check your connection and try again.');
      } else if (error.response.status === 429) {
        setServerError('Too many requests. Please wait a few minutes and try again.');
      } else {
        setServerError(
          error.response.data?.error?.message || 'Unable to process request. Please try again.'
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
            <h1 className="text-2xl font-bold tracking-tight text-ink">Forgot password</h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Enter your account email and we will send a 6-digit password reset code.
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

            {submittedEmail ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  If an account exists for <span className="font-medium">{submittedEmail}</span>, a
                  password reset code has been sent.
                </div>
                <Link to={ROUTES.RESET_PASSWORD} state={{ email: submittedEmail }}>
                  <Button variant="primary" className="w-full">
                    Enter reset code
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
                <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
                  Send reset code
                </Button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-ink-secondary">
              Remembered your password?{' '}
              <Link to={ROUTES.LOGIN} className="font-semibold text-primary-600 hover:text-primary-700">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
export default ForgotPasswordPage;
