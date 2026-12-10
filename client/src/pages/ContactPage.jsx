import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, Mail, Phone, Send } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { Button, Input } from '@/components/ui';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { apiClient } from '@/lib/api-client.js';

const SUPPORT_EMAIL = 'support@capacityconnect.in';
const SUPPORT_PHONE = '+91 6205106008';

const TOPIC_OPTIONS = [
  'General Inquiry',
  'Trainee Support',
  'Trainer Onboarding',
  'Admin & Institution Partnership',
  'Technical Issue',
];

export function ContactPage() {
  useDocumentTitle('Contact Us — Capacity Connect');
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const isAuthenticated = status === 'authenticated' && Boolean(user);

  const [fullName, setFullName] = useState(
    [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || ''
  );
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState(TOPIC_OPTIONS[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!isAuthenticated) {
      navigate(ROUTES.LOGIN, { state: { from: location } });
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (trimmedPhone.length < 7) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    if (trimmedMessage.length < 5) {
      setFormError('Please describe your question or request.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await apiClient.post('/public/contact', {
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        topic,
        subject: trimmedSubject,
        message: trimmedMessage,
      });
      const data = response?.data?.data;
      const refId = data?.referenceId;
      setFormSuccess(
        data?.message ||
          (refId
            ? `Inquiry #${refId} sent to ${SUPPORT_EMAIL}. Our team will follow up via email or phone.`
            : `Inquiry sent to ${SUPPORT_EMAIL}. Our team will follow up via email or phone.`)
      );
      setSubject('');
      setMessage('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.traineeTickets(user?.id) }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerTickets(user?.id) }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminTickets(user?.id) }),
      ]);
    } catch (err) {
      setFormError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          `Unable to submit your inquiry right now. Please email ${SUPPORT_EMAIL} directly.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-ink">
      <Navbar />

      <main>
        <section className="bg-gradient-to-br from-[#0F254A] via-[#163164] to-[#233A8C] text-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              Capacity Connect Support
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Contact Capacity Connect
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
              Reach our support team for trainee assistance, trainer onboarding, or institutional
              inquiries.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left column: Direct contact channels & role guidance */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-[16px] border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-lg font-bold text-[#0F254A]">Direct Contact Channels</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  Capacity Connect Pvt. Ltd. responds to inquiries through our official support
                  channels below.
                </p>

                <dl className="mt-5 space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#233A8C]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold text-ink">Support Email</dt>
                      <dd className="mt-0.5">
                        <a
                          href={`mailto:${SUPPORT_EMAIL}`}
                          className="text-[#233A8C] hover:underline"
                        >
                          {SUPPORT_EMAIL}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#233A8C]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold text-ink">Phone &amp; Callback</dt>
                      <dd className="mt-0.5">
                        <a href="tel:+916205106008" className="text-[#233A8C] hover:underline">
                          {SUPPORT_PHONE}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#233A8C]" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold text-ink">Support Hours</dt>
                      <dd className="mt-0.5 text-ink-secondary">
                        Monday to Saturday, 9:30 AM – 6:30 PM IST
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </div>

            {/* Right column: Interactive inquiry form */}
            <div className="rounded-[16px] border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
              <h2 className="text-xl font-bold text-[#0F254A]">Send an Inquiry</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Share your contact details and message. Our team will follow up via email or phone.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    id="contact-full-name"
                    label="Full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                  <Input
                    id="contact-email"
                    type="email"
                    label="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    id="contact-phone"
                    type="tel"
                    label="Phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    required
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-topic"
                      className="block text-sm font-medium text-ink"
                    >
                      Role / Topic
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3 text-sm text-ink focus:border-[#233A8C] focus:outline-none focus:ring-2 focus:ring-[#233A8C]/20"
                    >
                      {TOPIC_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Input
                  id="contact-subject"
                  label="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your inquiry"
                />

                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="block text-sm font-medium text-ink">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our team assist you?"
                    className="w-full rounded-[10px] border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-[#233A8C] focus:outline-none focus:ring-2 focus:ring-[#233A8C]/20"
                    required
                  />
                </div>

                {formError && (
                  <p role="alert" className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {formError}
                  </p>
                )}

                {formSuccess && (
                  <p
                    role="status"
                    className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                  >
                    {formSuccess}
                  </p>
                )}

                <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                  <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Sending inquiry...' : 'Send Inquiry'}
                </Button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <Footer isAuthenticated={isAuthenticated} userRole={user?.role} />
    </div>
  );
}

export default ContactPage;
