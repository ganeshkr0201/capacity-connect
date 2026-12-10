import { Navbar } from '@/components/layout/Navbar.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const POLICY_SECTIONS = [
  {
    id: 'collect',
    heading: '1. Information We Collect',
    paragraphs: [
      'Capacity Connect Pvt. Ltd. collects information you provide directly when registering and using the platform, including your name, email address, account role, profile details, and optional bio or portfolio links.',
      'As you learn or instruct, we record course enrollments, lesson progress, learning streaks, assessment attempts, uploaded resumes for skill-gap matching, and support ticket correspondence.',
    ],
  },
  {
    id: 'use',
    heading: '2. How We Use Information',
    paragraphs: [
      'We use your information to deliver courses, track module completion and daily learning streaks, match your resume or tech stack to relevant courses, issue verified certificates, and respond to support tickets or callback requests.',
      'We also use operational records to enforce role-based access control, prevent abuse, and keep platform services reliable.',
    ],
  },
  {
    id: 'security',
    heading: '3. Cookies, Authentication Sessions, & Data Security',
    paragraphs: [
      'Authentication access tokens are kept strictly in browser memory, while refresh tokens are stored in httpOnly, SameSite=Strict cookies scoped to authentication endpoints.',
      'We do not store access tokens or sensitive session credentials in localStorage or sessionStorage, and we enforce server-side role authorization on all protected routes.',
    ],
  },
  {
    id: 'retention',
    heading: '4. Data Retention, User Rights, & Third-Party Services',
    paragraphs: [
      'We retain account, learning progress, and certificate records for as long as your account remains active or as required to verify issued credentials.',
      'External links such as third-party test portals or study repositories open outside Capacity Connect and are governed by their respective privacy policies. You may request profile updates or account assistance by emailing support@capacityconnect.in.',
    ],
  },
  {
    id: 'updates',
    heading: '5. Policy Updates & Contact Details',
    paragraphs: [
      'Capacity Connect Pvt. Ltd. may update this Privacy Policy as platform features evolve. Material updates will be reflected on this page.',
    ],
  },
];

export function PolicyPage() {
  useDocumentTitle('Privacy Policy — Capacity Connect');
  const { user, status } = useAuth();
  const isAuthenticated = status === 'authenticated' && Boolean(user);

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-ink">
      <Navbar />

      <main>
        <section className="bg-gradient-to-br from-[#0F254A] via-[#163164] to-[#233A8C] text-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              Data &amp; Privacy
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
              How Capacity Connect Pvt. Ltd. collects, uses, and protects your account and learning
              information.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-4">
              <nav
                aria-label="Privacy policy table of contents"
                className="rounded-[16px] border border-slate-200 bg-white p-5 shadow-xs lg:sticky lg:top-24"
              >
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#0F254A]">
                  Contents
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                  {POLICY_SECTIONS.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="block rounded-[6px] py-1 transition-colors hover:text-[#233A8C]"
                      >
                        {section.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>

            <div className="space-y-6 lg:col-span-8">
              {POLICY_SECTIONS.map((section) => (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-[16px] border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <h2 className="text-lg font-bold text-[#0F254A]">{section.heading}</h2>
                  <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-secondary">
                    {section.paragraphs.map((text, idx) => (
                      <p key={idx}>{text}</p>
                    ))}
                    {section.id === 'updates' && (
                      <p>
                        Questions or privacy requests can be sent to{' '}
                        <a
                          href="mailto:support@capacityconnect.in"
                          className="font-medium text-[#233A8C] hover:underline"
                        >
                          support@capacityconnect.in
                        </a>{' '}
                        or +91 6205106008.
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer isAuthenticated={isAuthenticated} userRole={user?.role} />
    </div>
  );
}

export default PolicyPage;
