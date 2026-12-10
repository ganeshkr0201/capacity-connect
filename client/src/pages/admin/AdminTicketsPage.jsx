import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { LifeBuoy, RefreshCw, Send } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function AdminTicketsPage() {
  useDocumentTitle('Support Desk');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const { data: tickets = [], isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.adminTickets(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/admin/tickets');
      return res.data?.data?.tickets || [];
    },
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, message }) =>
      apiClient.post(`/admin/tickets/${id}/reply`, { message, status: 'Resolved' }),
    onSuccess: () => {
      toast.success('Reply sent and ticket marked Resolved.');
      setActiveReplyId(null);
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to send reply.');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => apiClient.patch(`/admin/tickets/${id}/status`, { status }),
    onSuccess: (_res, vars) => {
      toast.success(`Ticket status updated to ${vars.status}.`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to update status.');
    },
  });

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'all') return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  return (
    <AppShell
      title="Support Desk"
      subtitle="Review trainee and trainer support tickets, reply directly, and resolve issues."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2 rounded-[12px] border border-[#E3E8F0] bg-white p-4">
          {['all', 'Open', 'In progress', 'Resolved'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-[#233A8C] text-white'
                  : 'bg-slate-100 text-ink-secondary hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All Tickets' : st}
            </button>
          ))}
        </div>

        {isLoading ? (
          <Skeleton className="h-48 w-full rounded-[12px]" />
        ) : isError ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-red-800">Unable to load support tickets.</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : filteredTickets.length === 0 ? (
          <EmptyState
            icon={LifeBuoy}
            title="No support tickets"
            description="No tickets match the selected status filter."
          />
        ) : (
          <div className="space-y-3">
            {filteredTickets.map((ticket) => {
              const requester = ticket.userId
                ? `${ticket.userId.firstName || ''} ${ticket.userId.lastName || ''}`.trim() ||
                  ticket.userId.email
                : 'User';
              const isReplying = activeReplyId === ticket.id;
              return (
                <Card key={ticket.id} className="border-[#E3E8F0] shadow-xs">
                  <CardContent className="space-y-3 p-5 text-left">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-ink">{ticket.subject}</p>
                        <p className="mt-0.5 text-xs text-ink-secondary">
                          From {requester} ({ticket.userId?.email || 'unknown'}) ·{' '}
                          <span className="capitalize">{ticket.userId?.role || 'user'}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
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
                    </div>

                    <p className="whitespace-pre-line text-sm text-ink-secondary">
                      {ticket.description}
                    </p>

                    {Array.isArray(ticket.replies) && ticket.replies.length > 0 && (
                      <div className="space-y-2 border-t border-[#E3E8F0] pt-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#233A8C]">
                          Replies
                        </p>
                        {ticket.replies.map((r, idx) => (
                          <div
                            key={r.id || idx}
                            className="rounded-[8px] border border-[#E3E8F0] bg-slate-50 p-3 text-sm"
                          >
                            <p className="text-xs font-semibold text-ink">
                              {r.senderName || 'Capacity Connect Support'}
                            </p>
                            <p className="mt-1 whitespace-pre-line text-ink-secondary">{r.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setActiveReplyId(isReplying ? null : ticket.id);
                          setReplyText('');
                        }}
                      >
                        Reply &amp; Resolve
                      </Button>
                      {ticket.status !== 'In progress' && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({ id: ticket.id, status: 'In progress' })
                          }
                        >
                          Mark In progress
                        </Button>
                      )}
                      {ticket.status === 'Resolved' && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={statusMutation.isPending}
                          onClick={() => statusMutation.mutate({ id: ticket.id, status: 'Open' })}
                        >
                          Reopen
                        </Button>
                      )}
                    </div>

                    {isReplying && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!replyText.trim()) return;
                          replyMutation.mutate({ id: ticket.id, message: replyText.trim() });
                        }}
                        className="space-y-3 border-t border-[#E3E8F0] pt-3"
                      >
                        <textarea
                          rows={3}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write your support reply (marks ticket Resolved and emails user)..."
                          required
                          className="block w-full rounded-[8px] border border-[#E3E8F0] bg-white px-3 py-2 text-sm text-ink focus:border-[#233A8C] focus:outline-none focus:ring-2 focus:ring-[#233A8C]/20"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setActiveReplyId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            variant="primary"
                            isLoading={replyMutation.isPending}
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            Send Reply
                          </Button>
                        </div>
                      </form>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default AdminTicketsPage;
