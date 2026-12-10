import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { LifeBuoy, Search, Ticket } from 'lucide-react';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { Accordion } from '@/components/trainee/Accordion.jsx';
import { SegmentedTabs } from '@/components/trainee/SegmentedTabs.jsx';
import { Badge, Button, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useTraineeStreak } from '@/hooks/useTraineeStreak.js';
import { useAuth } from '@/context/AuthContext.jsx';

const CORE_FAQS = [
  {
    id: 'faq-1',
    question: 'Where can I see the course information?',
    answer:
      'Open Explore Courses and click any course card to view its overview, curriculum modules, mentors, and certification criteria.',
  },
  {
    id: 'faq-2',
    question: 'How to join the live class?',
    answer:
      'Open your enrolled course player and scroll to the Livestream & Live Chat section to watch in-portal or launch Google Meet.',
  },
  {
    id: 'faq-3',
    question: 'Where do I find the recorded classes?',
    answer:
      'All recorded lectures appear in the Syllabus panel inside your enrolled course player alongside persistent lecture comments.',
  },
  {
    id: 'faq-4',
    question: 'When will the course start?',
    answer:
      'Self-paced modules start immediately upon enrollment. Live cohort commencement dates are shown in the course info strip.',
  },
];

const EXTRA_FAQS = [
  {
    id: 'faq-5',
    question: 'How do I earn my certificate?',
    answer:
      'Meet the attendance and readiness score criteria listed in the Get Certified section of your course.',
  },
  {
    id: 'faq-6',
    question: 'How are competency gaps calculated?',
    answer:
      'Your Skill Gaps view compares your current proficiency level against each competency target level.',
  },
];

export function SupportPage() {
  useDocumentTitle('Support');
  const { user } = useAuth();
  const streakDays = useTraineeStreak();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('help');
  const [search, setSearch] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const {
    data: tickets = [],
    isLoading: ticketsLoading,
    isError: ticketsError,
    refetch: refetchTickets,
  } = useQuery({
    queryKey: QUERY_KEYS.traineeTickets(user?.id),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/trainee/tickets');
        return res.data?.data?.tickets || [];
      } catch (err) {
        if (err?.response?.status === 404) return [];
        throw err;
      }
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/trainee/tickets', payload),
    onSuccess: () => {
      toast.success('Support ticket created.');
      setSubject('');
      setDescription('');
      setContactOpen(false);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.traineeTickets(user?.id) });
    },
    onError: (err) =>
      toast.error(err?.response?.data?.error?.message || 'Unable to submit support ticket.'),
  });

  const visibleFaqs = useMemo(() => {
    const base = showMore ? [...CORE_FAQS, ...EXTRA_FAQS] : CORE_FAQS;
    const term = search.trim().toLowerCase();
    if (!term) return base;
    return base.filter(
      (f) =>
        f.question.toLowerCase().includes(term) || f.answer.toLowerCase().includes(term)
    );
  }, [showMore, search]);

  const filteredTickets = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tickets;
    return tickets.filter((t) => (t.subject || '').toLowerCase().includes(term));
  }, [tickets, search]);

  return (
    <TraineeShell streakDays={streakDays}>
      {/* 1. Segmented control + search */}
      <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-4 sm:flex-row sm:items-center">
        <SegmentedTabs
          ariaLabel="Support sections"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'help', label: 'Help Centre' },
            { value: 'issues', label: 'My Issues' },
          ]}
        />
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-trainee-muted"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search support"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help or tickets..."
            className="min-h-[40px] w-full rounded-[8px] border border-trainee-border bg-page pl-9 pr-3 text-sm text-trainee-ink placeholder:text-trainee-muted/70 focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
          />
        </div>
      </div>

      {tab === 'help' ? (
        <>
          <section className="space-y-4">
            <h1 className="text-xl font-bold tracking-tight text-trainee-ink">
              Tell us how we can help
            </h1>

            {visibleFaqs.length === 0 ? (
              <EmptyState
                title="No matching articles"
                description="Try a different search keyword or open a support ticket below."
              />
            ) : (
              <Accordion items={visibleFaqs} />
            )}

            {!showMore && (
              <div className="flex items-center gap-3 pt-1">
                <div className="h-px flex-1 bg-trainee-border" />
                <button
                  type="button"
                  onClick={() => setShowMore(true)}
                  className="text-sm font-semibold text-trainee-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
                >
                  Show More
                </button>
                <div className="h-px flex-1 bg-trainee-border" />
              </div>
            )}
          </section>

          {/* Still need help? bordered card */}
          <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-6">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-trainee-ink">Still need help?</h2>
                <p className="max-w-md text-sm text-trainee-muted">
                  Create a support ticket and track its progress in My Issues.
                </p>
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setContactOpen((v) => !v)}
                    className="bg-trainee-primary hover:bg-trainee-primary-dark"
                  >
                    Contact Us
                  </Button>
                </div>
              </div>
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[12px] bg-trainee-primary-tint text-trainee-primary">
                <LifeBuoy className="h-9 w-9" strokeWidth={1.5} aria-hidden="true" />
              </div>
            </div>

            {contactOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createTicketMutation.mutate({ subject, description });
                }}
                className="mt-4 space-y-3 border-t border-trainee-border pt-4"
              >
                <Input
                  id="ticket-subject"
                  label="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of your issue"
                  required
                />
                <div className="w-full">
                  <label
                    htmlFor="ticket-description"
                    className="mb-1.5 block text-sm font-medium text-trainee-ink"
                  >
                    Describe your issue
                  </label>
                  <textarea
                    id="ticket-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide details so our team can help quickly..."
                    required
                    className="block w-full rounded-[8px] border border-trainee-border bg-white px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    isLoading={createTicketMutation.isPending}
                    className="bg-trainee-primary hover:bg-trainee-primary-dark"
                  >
                    Submit ticket
                  </Button>
                </div>
              </form>
            )}
          </section>
        </>
      ) : (
        <section className="space-y-4">
          <h1 className="text-xl font-bold tracking-tight text-trainee-ink">My Issues</h1>
          {ticketsLoading ? (
            <Skeleton className="h-32 w-full rounded-[12px]" />
          ) : ticketsError ? (
            <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-800">Unable to load support tickets.</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetchTickets()}>
                Retry
              </Button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <EmptyState
              icon={Ticket}
              title="No support tickets yet"
              description="When you contact support, your open and resolved tickets will appear here."
            />
          ) : (
            <ul className="space-y-3">
              {filteredTickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="space-y-3 rounded-[12px] border border-trainee-border bg-trainee-surface p-4 text-left"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-trainee-ink">{ticket.subject}</p>
                      {ticket.createdAt && (
                        <p className="mt-0.5 text-xs text-trainee-muted">
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        ticket.status === 'Resolved'
                          ? 'active'
                          : ticket.status === 'In progress'
                            ? 'primary'
                            : 'neutral'
                      }
                    >
                      {ticket.status}
                    </Badge>
                  </div>

                  {ticket.description && (
                    <p className="whitespace-pre-line text-sm text-trainee-muted">
                      {ticket.description}
                    </p>
                  )}

                  {Array.isArray(ticket.replies) && ticket.replies.length > 0 && (
                    <div className="space-y-2 border-t border-trainee-border pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-trainee-primary">
                        Support Replies
                      </p>
                      <div className="space-y-2">
                        {ticket.replies.map((reply, idx) => (
                          <div
                            key={reply.id || idx}
                            className="rounded-[8px] border border-trainee-border bg-page p-3 text-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-trainee-muted">
                              <span className="font-semibold text-trainee-ink">
                                {reply.senderName || 'Capacity Connect Support'}
                              </span>
                              {reply.createdAt && (
                                <span>{new Date(reply.createdAt).toLocaleDateString()}</span>
                              )}
                            </div>
                            <p className="mt-1 whitespace-pre-line text-sm text-trainee-ink">
                              {reply.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </TraineeShell>
  );
}
export default SupportPage;
