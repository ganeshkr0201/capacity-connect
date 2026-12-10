import { Link } from 'react-router';
import { ROLES } from '@shared/constants/roles';
import { Logo } from '@/components/ui';
import { ROUTES } from '@/config/routes.js';
import { SITE } from '@/config/site.js';

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
    </svg>
  );
}

function TwitterIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function Footer({ isAuthenticated = false, userRole } = {}) {
  const isTrainer = isAuthenticated && userRole === ROLES.TRAINER;
  const isAdmin = isAuthenticated && userRole === ROLES.ADMIN;

  const moduleLinks = [
    {
      label: 'Online Courses',
      to: isTrainer ? ROUTES.TRAINER_COURSES : isAdmin ? ROUTES.ADMIN_TRAINERS : ROUTES.TRAINEE_EXPLORE,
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
      label: 'Skill Gap Assessments',
      to: isTrainer ? ROUTES.TRAINER_COURSES : ROUTES.TRAINEE_EXPLORE,
    },
    {
      label: 'Certifications',
      to: isTrainer ? ROUTES.TRAINER_DASHBOARD : ROUTES.TRAINEE_OVERVIEW,
    },
    {
      label: 'Support & Callback',
      to: isTrainer ? ROUTES.TRAINER_SUPPORT : ROUTES.TRAINEE_SUPPORT,
    },
    {
      label: 'About Us',
      to: ROUTES.ABOUT,
    },
    {
      label: 'Contact',
      to: ROUTES.CONTACT,
    },
    {
      label: 'Terms of Service',
      to: ROUTES.TERMS,
    },
    {
      label: 'Policy',
      to: ROUTES.POLICY,
    },
  ];

  const socialItems = [
    { label: 'LinkedIn', href: SITE.socialLinks.linkedin, Icon: LinkedInIcon },
    { label: 'Instagram', href: SITE.socialLinks.instagram, Icon: InstagramIcon },
    { label: 'Twitter', href: SITE.socialLinks.twitter, Icon: TwitterIcon },
  ];

  return (
    <footer className="border-t border-slate-200 bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xs space-y-3">
          <Logo variant="responsive" to={ROUTES.HOME} />
          <p className="text-sm leading-relaxed text-ink-secondary">
            Structured skill mapping, targeted courses, and verified certifications.
          </p>
          <div className="flex items-center gap-3 pt-1">
            {socialItems.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink-secondary transition-colors hover:border-primary-600 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink">Modules</h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-ink-secondary sm:grid-cols-3">
            {moduleLinks.map((item) => (
              <li key={item.label}>
                {item.href && item.href.startsWith('https://') ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-[4px]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    to={item.to}
                    className="transition-colors hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-[4px]"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 py-5 text-center text-xs text-ink-secondary">
        Capacity Connect Pvt. Ltd. © All Rights Reserved.
      </div>
    </footer>
  );
}
