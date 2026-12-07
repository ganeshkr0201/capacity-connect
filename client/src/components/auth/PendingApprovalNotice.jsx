import { Link } from 'react-router';
import { Clock } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';

export function PendingApprovalNotice({ email, onBackToLogin }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-900">
            <Clock className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold text-ink">Awaiting admin approval</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            {email ? (
              <>
                Your trainer account for <span className="font-medium text-ink">{email}</span> has
                been submitted and is waiting for administrator review.
              </>
            ) : (
              'Your trainer account has been submitted and is waiting for administrator review.'
            )}
          </p>
          <div className="mt-5 rounded-[8px] border border-slate-200 bg-surface p-4 text-left text-sm text-ink-secondary">
            <p className="font-medium text-ink">What happens next</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>An administrator reviews pending trainer registrations.</li>
              <li>Once approved, you can sign in and access your Trainer Studio.</li>
              {(SITE.adminEmail || SITE.supportEmail) && (
                <li>Need help? Contact {SITE.adminEmail || SITE.supportEmail}.</li>
              )}
            </ul>
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {onBackToLogin ? (
              <Button variant="primary" onClick={onBackToLogin}>
                Back to sign in
              </Button>
            ) : (
              <Link to={ROUTES.LOGIN}>
                <Button variant="primary">Go to sign in</Button>
              </Link>
            )}
            <Link to={ROUTES.HOME}>
              <Button variant="secondary" className="w-full sm:w-auto">
                Return home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
