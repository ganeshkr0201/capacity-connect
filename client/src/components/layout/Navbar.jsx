import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { LayoutDashboard, LogOut, Mail, Menu, Phone, User, X } from 'lucide-react';
import { ROLES } from '@shared/constants/roles';
import { Button, Input, Logo } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { ROUTES, getRoleHomeRoute } from '@/config/routes.js';
import { apiClient } from '@/lib/api-client.js';

const SUPPORT_EMAIL = 'support@capacityconnect.in';
const SUPPORT_PHONE = '6205106008';

function getInitials(user) {
  const first = String(user?.firstName || '').trim().charAt(0);
  const last = String(user?.lastName || '').trim().charAt(0);
  const combined = `${first}${last}`.toUpperCase();
  if (combined) return combined;
  const emailFirst = String(user?.email || '').trim().charAt(0).toUpperCase();
  return emailFirst || '';
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const userMenuRef = useRef(null);

  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = status === 'authenticated' && !!user;
  const initials = getInitials(user);
  const workspaceRoute = isAuthenticated ? getRoleHomeRoute(user.role) : ROUTES.HOME;

  const navItems = [
    {
      label: 'Online Courses',
      to: isAuthenticated
        ? user.role === ROLES.TRAINER
          ? ROUTES.TRAINER_COURSES
          : user.role === ROLES.TRAINEE
            ? ROUTES.TRAINEE_EXPLORE
            : ROUTES.ADMIN_TRAINERS
        : '/#skill-categories',
    },
    {
      label: 'Test Series',
      href: 'https://test.sanfoundry.com/programming-tests/',
    },
    {
      label: 'Study Material',
      href: 'https://github.com/EbookFoundation/free-programming-books/blob/main/courses/free-courses-hi.md',
    },
    {
      label: 'About Us',
      to: ROUTES.ABOUT,
    },
    {
      label: 'Contact',
      to: ROUTES.CONTACT,
    },
  ];

  useEffect(() => {
    if (!callbackOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setCallbackOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [callbackOpen]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  const openCallbackModal = () => {
    if (!isAuthenticated) {
      setUserMenuOpen(false);
      setMobileOpen(false);
      navigate(ROUTES.LOGIN, { state: { from: location } });
      return;
    }
    setSubmitError('');
    setSubmitSuccess('');
    setCallbackOpen(true);
    setUserMenuOpen(false);
    setMobileOpen(false);
  };

  const handleCallbackSubmit = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      setCallbackOpen(false);
      navigate(ROUTES.LOGIN, { state: { from: location } });
      return;
    }
    setSubmitError('');
    setSubmitSuccess('');

    if (!name.trim() || name.trim().length < 2) {
      setSubmitError('Please enter your full name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setSubmitError('Please enter a valid phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/public/callback', {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        notes: notes.trim(),
      });
      setSubmitSuccess(
        `Callback request submitted. Our team (${SUPPORT_EMAIL} / ${SUPPORT_PHONE}) will contact you soon.`
      );
      setName('');
      setPhone('');
      setEmail('');
      setNotes('');
    } catch (err) {
      setSubmitError(
        err?.response?.data?.error?.message ||
          `Unable to submit callback request. Please call ${SUPPORT_PHONE} or email ${SUPPORT_EMAIL}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderNavItem = (item, className, onClick) => {
    if (item.href && item.href.startsWith('https://')) {
      return (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClick}
          className={className}
        >
          {item.label}
        </a>
      );
    }
    if (item.to?.startsWith('/#')) {
      return (
        <a key={item.label} href={item.to} onClick={onClick} className={className}>
          {item.label}
        </a>
      );
    }
    return (
      <Link key={item.label} to={item.to} onClick={onClick} className={className}>
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Logo variant="responsive" to={ROUTES.HOME} />

            <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
              {navItems.map((item) =>
                renderNavItem(
                  item,
                  'whitespace-nowrap text-sm font-medium text-ink-secondary transition-colors hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-[4px]'
                )
              )}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={openCallbackModal}
              aria-label="Request a Callback"
              title="Request a Callback"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white shadow-xs transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 cursor-pointer"
            >
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>

            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-label="User menu"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-primary-600 bg-white text-sm font-bold text-primary-600 shadow-xs transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2 cursor-pointer"
                >
                  {initials || <User className="h-4 w-4" aria-hidden="true" />}
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    aria-label="User actions"
                    className="absolute right-0 mt-2 w-52 rounded-[12px] border border-slate-200 bg-white py-1.5 shadow-lg z-40"
                  >
                    <Link
                      to={ROUTES.PROFILE}
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-slate-50 hover:text-primary-600"
                    >
                      <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>User Profile</span>
                    </Link>
                    <Link
                      to={workspaceRoute}
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-slate-50 hover:text-primary-600"
                    >
                      <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Go to Workspace</span>
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={async () => {
                        setUserMenuOpen(false);
                        await logout();
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to={ROUTES.LOGIN}
                className="inline-flex h-10 items-center justify-center rounded-full border-2 border-primary-600 bg-white px-5 text-sm font-bold text-ink transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
              >
                Login
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={openCallbackModal}
              aria-label="Request a Callback"
              title="Request a Callback"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 text-white shadow-xs transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 md:hidden cursor-pointer"
            >
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-ink-secondary hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav"
            className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col gap-2">
              {navItems.map((item) =>
                renderNavItem(
                  item,
                  'flex min-h-[44px] items-center rounded-[8px] px-3 text-sm font-medium text-ink-secondary hover:bg-slate-50 hover:text-ink',
                  () => setMobileOpen(false)
                )
              )}
              <button
                type="button"
                onClick={openCallbackModal}
                className="flex min-h-[44px] items-center gap-2 rounded-[8px] px-3 text-left text-sm font-semibold text-primary-600 hover:bg-primary-50"
              >
                <Phone className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                Request a Callback
              </button>

              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3 md:hidden">
                {isAuthenticated ? (
                  <>
                    <Link
                      to={ROUTES.PROFILE}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center gap-2 rounded-[8px] px-3 text-sm font-medium text-ink hover:bg-slate-50"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>User Profile</span>
                    </Link>
                    <Link
                      to={workspaceRoute}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center gap-2 rounded-[8px] px-3 text-sm font-medium text-ink hover:bg-slate-50"
                    >
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      <span>Go to Workspace</span>
                    </Link>
                    <Button
                      variant="secondary"
                      className="w-full"
                      onClick={async () => {
                        setMobileOpen(false);
                        await logout();
                      }}
                    >
                      Logout
                    </Button>
                  </>
                ) : (
                  <Link
                    to={ROUTES.LOGIN}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border-2 border-primary-600 bg-white px-5 text-sm font-bold text-ink transition-colors hover:bg-primary-50"
                  >
                    Login
                  </Link>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {callbackOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="callback-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="callback-modal-title" className="text-lg font-bold text-ink">
                  Request a Callback
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Share your contact details and our team will call you back.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCallbackOpen(false)}
                aria-label="Close callback dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-[10px] border border-slate-200 bg-surface px-3.5 py-2.5 text-xs text-ink-secondary">
              <a
                href={`tel:+91${SUPPORT_PHONE}`}
                className="inline-flex items-center gap-1.5 font-semibold text-primary-600 hover:underline"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {SUPPORT_PHONE}
              </a>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-primary-600"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {SUPPORT_EMAIL}
              </a>
            </div>

            <form onSubmit={handleCallbackSubmit} className="mt-4 space-y-3">
              <Input
                label="Full name"
                id="callback-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
              />
              <Input
                label="Phone number"
                id="callback-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter 10-digit phone number"
                required
              />
              <Input
                label="Email (optional)"
                id="callback-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <div>
                <label
                  htmlFor="callback-notes"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Notes (optional)
                </label>
                <textarea
                  id="callback-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Course or assessment questions"
                  className="w-full rounded-[8px] border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20"
                />
              </div>

              {submitError && (
                <p role="alert" className="text-sm font-medium text-red-600">
                  {submitError}
                </p>
              )}
              {submitSuccess && (
                <p role="status" className="text-sm font-medium text-emerald-700">
                  {submitSuccess}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setCallbackOpen(false)}
                >
                  Close
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Callback Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
