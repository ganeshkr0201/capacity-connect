import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ROLES } from '@capacity-connect/shared';
import { Badge, Button } from '@/components/ui';

export function ProfileAccountSection({
  profile,
  onUpdatePrivacy,
  onLogoutAll,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <section
      id="account"
      aria-labelledby="account-heading"
      className="scroll-mt-32 py-8"
    >
      <div className="rounded-2xl border border-[#E3E8F0] bg-white p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#283987]" aria-hidden="true" />
          <h2 id="account-heading" className="text-xl font-bold text-[#1C1F29]">
            Account &amp; Security
          </h2>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
              Email
            </dt>
            <dd className="mt-1 font-medium text-[#1C1F29]">{profile?.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
              Role
            </dt>
            <dd className="mt-1">
              <Badge variant="info">{profile?.role}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
              Status
            </dt>
            <dd className="mt-1">
              <Badge variant="success">{profile?.status}</Badge>
            </dd>
          </div>
        </dl>

        {/* Privacy Controls */}
        <div className="mt-6 space-y-3 border-t border-[#E3E8F0] pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C6271]">
            Privacy
          </h3>
          <label className="flex items-center justify-between gap-3 text-sm text-[#1C1F29]">
            <span>Show email address on profile</span>
            <input
              type="checkbox"
              checked={Boolean(profile?.showEmail)}
              onChange={(e) => onUpdatePrivacy?.({ showEmail: e.target.checked })}
              className="h-4 w-4 accent-[#283987]"
            />
          </label>
          {profile?.role === ROLES.TRAINEE && (
            <label className="flex items-center justify-between gap-3 text-sm text-[#1C1F29]">
              <span>Share progress with my trainers</span>
              <input
                type="checkbox"
                checked={profile?.shareProgress !== false}
                onChange={(e) => onUpdatePrivacy?.({ shareProgress: e.target.checked })}
                className="h-4 w-4 accent-[#283987]"
              />
            </label>
          )}
        </div>

        <div className="mt-6 border-t border-[#E3E8F0] pt-5">
          {!confirmOpen ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmOpen(true)}
              className="border border-red-300 bg-white text-red-700 hover:bg-red-50"
            >
              Sign out of all devices
            </Button>
          ) : (
            <div
              role="alertdialog"
              aria-labelledby="confirm-signout-title"
              className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p id="confirm-signout-title" className="text-sm text-red-900">
                This will revoke all active sessions across your devices. Continue?
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setConfirmOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setConfirmOpen(false);
                    onLogoutAll?.();
                  }}
                  className="border border-red-400 bg-white text-red-700 hover:bg-red-100"
                >
                  Confirm sign out
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
