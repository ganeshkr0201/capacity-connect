import { Navbar } from '@/components/layout/Navbar.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    heading: '1. Acceptance of Terms & Account Eligibility',
    paragraphs: [
      'By accessing or using Capacity Connect, operated by Capacity Connect Pvt. Ltd., you agree to be bound by these Terms of Service and our Privacy Policy.',
      'You must provide accurate registration details and maintain the confidentiality of your account credentials. If you do not agree to these terms, you must discontinue use of the platform.',
    ],
  },
  {
    id: 'roles',
    heading: '2. User Roles & Account Responsibilities',
    paragraphs: [
      'Capacity Connect enforces strict single-role account isolation across Trainee, Trainer, and Admin accounts. Each account is scoped exclusively to its assigned role and permissions.',
      'Trainers are subject to administrative review before publishing courses. You may not attempt to bypass role boundaries, access another user’s workspace or records, or share credentials across accounts.',
    ],
  },
  {
    id: 'certificates',
    heading: '3. Courses, Assessments, & Certificate Eligibility',
    paragraphs: [
      'Course completion and certificate issuance require completing all assigned modules and achieving at least an 80% passing score on the course assessment.',
      'Issued certificates represent verified completion by the named account holder and are non-transferable.',
    ],
  },
  {
    id: 'ip-use',
    heading: '4. Intellectual Property & Acceptable Use',
    paragraphs: [
      'Platform software, branding, and instructional materials published by Capacity Connect Pvt. Ltd. or verified trainers remain the property of their respective owners.',
      'You agree not to scrape platform content, upload malicious or unauthorized files, disrupt live sessions, or misuse assessment and support workflows.',
    ],
  },
  {
    id: 'availability',
    heading: '5. Service Availability, Modifications, & Limitation of Liability',
    paragraphs: [
      'We strive to keep learning portals, video streams, and assessment tools reliable, but scheduled maintenance or external network interruptions may occur.',
      'To the maximum extent permitted by applicable law, Capacity Connect Pvt. Ltd. is not liable for indirect or consequential damages arising from platform use or temporary unavailability.',
    ],
  },
  {
    id: 'governing-law',
    heading: '6. Governing Law & Contact Information',
    paragraphs: [
      'These Terms of Service are governed by the laws of India. Any disputes are subject to the jurisdiction of competent courts in India.',
    ],
  },
];

export function TermsPage() {
  useDocumentTitle('Terms of Service — Capacity Connect');
  const { user, status } = useAuth();
  const isAuthenticated = status === 'authenticated' && Boolean(user);

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-ink">
      <Navbar />

      <main>
        <section className="bg-gradient-to-br from-[#0F254A] via-[#163164] to-[#233A8C] text-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              Legal &amp; Governance
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Terms of Service
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
              Platform terms governing Trainee, Trainer, and Admin access on Capacity Connect Pvt.
              Ltd.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-4">
              <nav
                aria-label="Terms table of contents"
                className="rounded-[16px] border border-slate-200 bg-white p-5 shadow-xs lg:sticky lg:top-24"
              >
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#0F254A]">
                  Contents
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                  {TERMS_SECTIONS.map((section) => (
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
              {TERMS_SECTIONS.map((section) => (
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
                    {section.id === 'governing-law' && (
                      <p>
                        For questions regarding these terms, contact{' '}
                        <a
                          href="mailto:support@capacityconnect.in"
                          className="font-medium text-[#233A8C] hover:underline"
                        >
                          support@capacityconnect.in
                        </a>
                        .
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

export default TermsPage;
