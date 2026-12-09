import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { LifeBuoy, Search, Ticket } from 'lucide-react';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { Accordion } from '@/components/trainee/Accordion.jsx';
import { SegmentedTabs } from '@/components/trainee/SegmentedTabs.jsx';
import { Badge, Button, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const TRAINER_FAQS = [
  {
    id: 'tr-faq-1',
    question: 'How do I structure modules and lessons?',
    answer:
      'Open My Courses, select a course to edit, and open the Modules & Lessons tab to add modules, video lectures, or assignment lessons.',
  },
  {
    id: 'tr-faq-2',
    question: 'How do trainees submit assignments?',
    answer:
      'Assignment lessons let trainees upload PDF, JPG, or PNG answer sheets under 10 MB. You can review and grade them under Submissions.',
  },
  {
    id: 'tr-faq-3',
    question: 'When should I publish a course?',
    answer:
      'Keep courses in Draft while building modules, then switch to Published under the Settings tab when ready for trainees.',
  },
];

export function TrainerSupportPage() {
  useDocumentTitle('Trainer Support');
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('faqs');
  const [searchTerm, setSearchTerm] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const { data: tickets = [], isLoading: ticketsLoading } = useQuery({
    queryKey: QUERY_KEYS.trainerTickets,
    queryFn: async () => {
      const res = await apiClient.get('/trainer/tickets');
      return res.data?.data?.tickets || [];
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/trainer/tickets', payload),
    onSuccess: () => {
      toast.success('Support ticket created');
      setSubject('');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerTickets });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Unable to submit ticket');
    },
  });

  const filteredFaqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return TRAINER_FAQS;
    return TRAINER_FAQS.filter(
      (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    createTicketMutation.mutate({
      subject: subject.trim(),
      message: message.trim(),
      category: 'trainer-support',
    });
  };

  return (
    <TrainerShell
      title="Support"
      subtitle="Answers to common trainer questions and direct support tickets."
    >
      <div className="max-w-[810px] space-y-6">
        <SegmentedTabs
          ariaLabel="Trainer support sections"
          value={activeTab}
          onChange={setActiveTab}
          tabs={[
            { value: 'faqs', label: 'FAQs' },
            { value: 'tickets', label: 'Support Tickets' },
          ]}
        />

        {activeTab === 'faqs' ? (
          <div className="space-y-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-trainee-muted"
                aria-hidden="true"
              />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search trainer FAQs..."
                className="pl-10"
              />
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-6">
                <EmptyState
                  title="No matching FAQs"
                  description="Try another keyword or open a support ticket."
                />
              </div>
            ) : (
              <Accordion items={filteredFaqs} />
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-5"
            >
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
                <h2 className="text-base font-bold text-trainee-ink">Create a support ticket</h2>
              </div>
              <Input
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Briefly describe the issue"
                required
              />
              <div>
                <label
                  htmlFor="trainer-ticket-message"
                  className="mb-1.5 block text-sm font-medium text-trainee-ink"
                >
                  Message
                </label>
                <textarea
                  id="trainer-ticket-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share details so our team can help..."
                  required
                  className="block w-full rounded-[8px] border border-trainee-border bg-page px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
                />
              </div>
              <Button type="submit" isLoading={createTicketMutation.isPending}>
                Submit Ticket
              </Button>
            </form>

            <div className="space-y-3 rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
                <h2 className="text-base font-bold text-trainee-ink">Your tickets</h2>
              </div>

              {ticketsLoading ? (
                <Skeleton className="h-20 w-full rounded-[8px]" />
              ) : tickets.length === 0 ? (
                <EmptyState
                  title="No tickets yet"
                  description="Submitted trainer support requests will appear here."
                />
              ) : (
                <ul className="divide-y divide-trainee-border">
                  {tickets.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-semibold text-trainee-ink">{t.subject}</p>
                        <p className="text-xs text-trainee-muted">{t.message}</p>
                      </div>
                      <Badge variant={t.status === 'resolved' ? 'success' : 'primary'}>
                        {t.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </TrainerShell>
  );
}

export default TrainerSupportPage;
