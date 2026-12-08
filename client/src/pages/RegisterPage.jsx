import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { ROLES } from '@shared/constants/roles';
import { registerSchema } from '@shared/schemas/auth.schemas';
import { Button, Card, CardContent, Input, Logo, SegmentedControl } from '@/components/ui';
import { PendingApprovalNotice } from '@/components/auth/PendingApprovalNotice.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { ROUTES, getRoleHomeRoute } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const ROLE_OPTIONS = [
  { value: ROLES.TRAINEE, label: 'Trainee' },
  { value: ROLES.TRAINER, label: 'Trainer' },
];

const otpFormSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, 'Verification code must be 6 digits'),
});

export function RegisterPage() {
  useDocumentTitle('Create account', `Create an account on ${SITE.name}`);

  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState('details');
  const [draftDetails, setDraftDetails] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [pendingEmail, setPendingEmail] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  const detailsForm = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: ROLES.TRAINEE,
      firstName: '',
      lastName: '',
      email: '',
      password: '',
    },
  });

  const otpForm = useForm({
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: '' },
  });

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (pendingEmail !== null) {
    return <PendingApprovalNotice email={pendingEmail} />;
  }

  const sendOtp = async (email) => {
    setIsSendingOtp(true);
    setServerError('');
    try {
      await apiClient.post('/auth/register/request-otp', { email });
      setCooldown(60);
      return true;
    } catch (error) {
      if (!error?.response) {
        setServerError('Unable to reach the server. Please check your connection and try again.');
      } else if (error.response.status === 429) {
        setServerError('Too many requests. Please wait a few minutes and try again.');
      } else if (error.response.status === 503) {
        const errCode = error.response.data?.error?.code;
        setServerError(
          errCode === 'EMAIL_SANDBOX_RESTRICTED'
            ? error.response.data?.error?.message
            : 'Unable to send verification email right now. Please try again later.'
        );
      } else {
        setServerError(
          error.response.data?.error?.message || 'Unable to send verification code.'
        );
      }
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  };

  const onDetailsSubmit = async (values) => {
    const sent = await sendOtp(values.email);
    if (sent) {
      setDraftDetails(values);
      otpForm.reset({ otp: '' });
      setStep('otp');
    }
  };

  const onOtpSubmit = async ({ otp }) => {
    if (!draftDetails) return;
    setServerError('');
    try {
      const payload = await registerUser({ ...draftDetails, otp });
      if (payload?.accessToken && payload?.user) {
        navigate(getRoleHomeRoute(payload.user.role), { replace: true });
      } else {
        setPendingEmail(draftDetails.email);
      }
    } catch (error) {
      if (!error?.response) {
        setServerError('Unable to reach the server. Please check your connection and try again.');
        return;
      }
      if (error.response.status === 429) {
        setServerError(
          error.response.data?.error?.message ||
            'Too many failed attempts. Please request a new code.'
        );
        return;
      }
      setServerError(
        error.response.data?.error?.message || 'Unable to verify code. Please try again.'
      );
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
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              {step === 'details' ? 'Create your account' : 'Verify your email'}
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              {step === 'details'
                ? 'Choose whether you are joining as a trainee or applying as a trainer.'
                : `Enter the 6-digit verification code sent to ${draftDetails?.email}.`}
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

            {step === 'details' ? (
              <form
                onSubmit={detailsForm.handleSubmit(onDetailsSubmit)}
                className="mt-6 space-y-4"
                noValidate
              >
                <Controller
                  name="role"
                  control={detailsForm.control}
                  render={({ field }) => (
                    <SegmentedControl
                      label="Account role"
                      options={ROLE_OPTIONS}
                      value={field.value}
                      onChange={(nextRole) => {
                        field.onChange(nextRole);
                        setServerError('');
                      }}
                      disabled={isSendingOtp}
                    />
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="First name"
                    autoComplete="given-name"
                    placeholder="Asha"
                    error={detailsForm.formState.errors.firstName?.message}
                    {...detailsForm.register('firstName')}
                  />
                  <Input
                    label="Last name"
                    autoComplete="family-name"
                    placeholder="Rao"
                    error={detailsForm.formState.errors.lastName?.message}
                    {...detailsForm.register('lastName')}
                  />
                </div>

                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@organization.org"
                  error={detailsForm.formState.errors.email?.message}
                  {...detailsForm.register('email')}
                />

                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    helperText="At least 8 characters with uppercase, lowercase, digit, and symbol."
                    className="pr-12"
                    error={detailsForm.formState.errors.password?.message}
                    {...detailsForm.register('password')}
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

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  isLoading={isSendingOtp}
                >
                  Continue
                </Button>
              </form>
            ) : (
              <form
                onSubmit={otpForm.handleSubmit(onOtpSubmit)}
                className="mt-6 space-y-4"
                noValidate
              >
                <Input
                  label="Verification code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  error={otpForm.formState.errors.otp?.message}
                  {...otpForm.register('otp')}
                />

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  isLoading={otpForm.formState.isSubmitting}
                >
                  Verify &amp; Create Account
                </Button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setServerError('');
                      setStep('details');
                    }}
                  >
                    Edit details
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={cooldown > 0 || isSendingOtp}
                    isLoading={isSendingOtp}
                    onClick={() => sendOtp(draftDetails?.email)}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                  </Button>
                </div>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-ink-secondary">
              Already have an account?{' '}
              <Link
                to={ROUTES.LOGIN}
                className="font-semibold text-primary-600 hover:text-primary-700"
              >
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
export default RegisterPage;
