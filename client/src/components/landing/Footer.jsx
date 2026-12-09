import { Link } from 'react-router';
import { Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';
import { FOOTER_WORKSPACES } from '@/data/landing.js';

export function Footer({ isAuthenticated, workspaceRoute, onSignOut }) {
  return (
    <footer className="border-t border-slate-200 bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Logo variant="responsive" to={ROUTES.HOME} />
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            Digital Capacity Building &amp; Competency-Based Learning Management Portal
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">Platform</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            <li>
              <a href="#roles" className="hover:text-ink">
                Choose your role
              </a>
            </li>
            <li>
              <a href="#how-it-works" className="hover:text-ink">
                How it works
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">Workspaces</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            {FOOTER_WORKSPACES.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">Account</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
            {isAuthenticated ? (
              <>
                <li>
                  <Link to={workspaceRoute} className="hover:text-ink">
                    Go to workspace
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="text-left hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-[4px]"
                  >
                    Sign out
                  </button>
                </li>
              </>
            ) : (
              <li>
                <Link to={ROUTES.LOGIN} className="hover:text-ink">
                  Sign in
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 py-5 text-center text-xs text-ink-secondary">
        {SITE.name} · {SITE.programLabel}
      </div>
    </footer>
  );
}
