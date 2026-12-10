import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertCircle, Check, RefreshCw, Users, X } from 'lucide-react';
import { USER_STATUS } from '@shared/constants/status';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, EmptyState, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useAuth } from '@/context/AuthContext.jsx';

const PAGE_LIMIT = 10;

async function fetchPendingTrainers(page, limit) {
  const response = await apiClient.get('/admin/trainers/pending', {
    params: { page, limit },
  });
  return response.data?.data || { trainers: [], meta: { page, limit, total: 0, totalPages: 0 } };
}

function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function AdminPendingTrainersPage() {
  useDocumentTitle('Pending Trainers');

  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [directoryTab, setDirectoryTab] = useState('pending');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [conflictNotice, setConflictNotice] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setRejectTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: QUERY_KEYS.pendingTrainers(page, PAGE_LIMIT, user?.id),
    queryFn: () => fetchPendingTrainers(page, PAGE_LIMIT),
  });

  const {
    data: usersData,
    isLoading: usersLoading,
    isError: usersError,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: QUERY_KEYS.adminUsers({ role: userRoleFilter }, user?.id),
    enabled: directoryTab === 'users',
    queryFn: async () => {
      const params = userRoleFilter !== 'all' ? { role: userRoleFilter } : {};
      const res = await apiClient.get('/admin/users', { params });
      return res.data?.data?.users || [];
    },
  });

  const userStatusMutation = useMutation({
    mutationFn: ({ id, status }) => apiClient.patch(`/admin/users/${id}/status`, { status }),
    onSuccess: (_res, vars) => {
      toast.success(`User status updated to ${vars.status}.`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to update user status.');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => apiClient.patch(`/admin/trainers/${id}/status`, { status }),
    onSuccess: (_response, variables) => {
      setConflictNotice('');
      setRejectTarget(null);
      const actionLabel = variables.status === USER_STATUS.ACTIVE ? 'approved' : 'rejected';
      toast.success(`Trainer ${actionLabel} successfully.`);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pendingTrainersAll(user?.id) });
    },
    onError: (error) => {
      setRejectTarget(null);
      if (error?.response?.status === 409) {
        const message = 'Already processed by another admin';
        setConflictNotice(message);
        toast.error(message);
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.pendingTrainersAll(user?.id) });
        return;
      }
      toast.error(
        error?.response?.data?.error?.message ||
          'Unable to update trainer status. Please try again.'
      );
    },
  });

  const trainers = data?.trainers || [];
  const meta = data?.meta || { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 };
  const activeMutationId = statusMutation.isPending ? statusMutation.variables?.id : null;

  return (
    <AppShell
      title="Pending Trainer Approvals"
      subtitle="Review trainer registrations before granting course-authoring access, or manage registered users."
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDirectoryTab('pending')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            directoryTab === 'pending'
              ? 'bg-[#233A8C] text-white'
              : 'border border-[#E3E8F0] bg-white text-ink-secondary hover:bg-slate-50'
          }`}
        >
          Pending Trainers
        </button>
        <button
          type="button"
          onClick={() => setDirectoryTab('users')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            directoryTab === 'users'
              ? 'bg-[#233A8C] text-white'
              : 'border border-[#E3E8F0] bg-white text-ink-secondary hover:bg-slate-50'
          }`}
        >
          All Registered Users
        </button>
      </div>

      {directoryTab === 'users' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-[12px] border border-[#E3E8F0] bg-white p-4">
            {['all', 'trainee', 'trainer', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setUserRoleFilter(r)}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                  userRoleFilter === r
                    ? 'bg-[#233A8C] text-white'
                    : 'bg-slate-100 text-ink-secondary hover:bg-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {usersLoading ? (
            <Skeleton className="h-48 w-full rounded-[12px]" />
          ) : usersError ? (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-6">
                <p className="text-sm font-medium text-red-800">Unable to load registered users.</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetchUsers()}>
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : (usersData || []).length === 0 ? (
            <EmptyState
              icon={Users}
              title="No users found"
              description="No accounts match the selected role filter."
            />
          ) : (
            <Card className="overflow-hidden border-[#E3E8F0] shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-[#E3E8F0] bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    <tr>
                      <th scope="col" className="px-5 py-3">User</th>
                      <th scope="col" className="px-5 py-3">Role</th>
                      <th scope="col" className="px-5 py-3">Status</th>
                      <th scope="col" className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8F0] bg-white">
                    {(usersData || []).map((u) => {
                      const isSelf = u.id === user?.id;
                      const isSuspended = u.status === USER_STATUS.SUSPENDED;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-ink">
                              {`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email}
                            </p>
                            <p className="text-xs text-ink-secondary">{u.email}</p>
                          </td>
                          <td className="px-5 py-3.5 capitalize text-ink-secondary">{u.role}</td>
                          <td className="px-5 py-3.5">
                            <Badge variant={u.status}>{u.status}</Badge>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {isSelf ? (
                              <span className="text-xs text-ink-secondary">Current admin</span>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant={isSuspended ? 'primary' : 'secondary'}
                                disabled={userStatusMutation.isPending}
                                onClick={() =>
                                  userStatusMutation.mutate({
                                    id: u.id,
                                    status: isSuspended ? USER_STATUS.ACTIVE : USER_STATUS.SUSPENDED,
                                  })
                                }
                              >
                                {isSuspended ? 'Activate' : 'Suspend'}
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <>
      {conflictNotice && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-6 flex items-center justify-between gap-4 rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <span>{conflictNotice}</span>
          <Button variant="ghost" size="sm" onClick={() => setConflictNotice('')}>
            Dismiss
          </Button>
        </div>
      )}

      {isLoading ? (
        <Card>
          <CardContent className="space-y-4 py-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">
              Unable to load pending trainers
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              Please check your connection or try again in a moment.
            </p>
            <Button variant="primary" className="mt-6" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : trainers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No pending trainers"
          description="All trainer registrations have been reviewed."
          action={
            <Button variant="secondary" onClick={() => refetch()} isLoading={isFetching}>
              Refresh list
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Desktop Table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Trainer</th>
                    <th scope="col" className="px-6 py-3.5">Email</th>
                    <th scope="col" className="px-6 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5">Submitted</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {trainers.map((trainer) => {
                    const name = `${trainer.firstName} ${trainer.lastName}`.trim();
                    const isBusy = activeMutationId === trainer.id;
                    return (
                      <tr key={trainer.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 font-medium text-ink">{name}</td>
                        <td className="px-6 py-4 text-ink-secondary">{trainer.email}</td>
                        <td className="px-6 py-4">
                          <Badge variant={trainer.status}>{trainer.status}</Badge>
                        </td>
                        <td className="px-6 py-4 text-ink-secondary">
                          {formatDate(trainer.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={statusMutation.isPending}
                              isLoading={isBusy && statusMutation.variables?.status === USER_STATUS.ACTIVE}
                              onClick={() =>
                                statusMutation.mutate({
                                  id: trainer.id,
                                  status: USER_STATUS.ACTIVE,
                                })
                              }
                            >
                              <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={statusMutation.isPending}
                              onClick={() => setRejectTarget(trainer)}
                            >
                              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                              Reject
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {trainers.map((trainer) => {
              const name = `${trainer.firstName} ${trainer.lastName}`.trim();
              const isBusy = activeMutationId === trainer.id;
              return (
                <Card key={trainer.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink">{name}</p>
                        <p className="mt-0.5 text-sm text-ink-secondary break-all">
                          {trainer.email}
                        </p>
                      </div>
                      <Badge variant={trainer.status}>{trainer.status}</Badge>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Submitted {formatDate(trainer.createdAt)}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={statusMutation.isPending}
                        isLoading={isBusy && statusMutation.variables?.status === USER_STATUS.ACTIVE}
                        onClick={() =>
                          statusMutation.mutate({
                            id: trainer.id,
                            status: USER_STATUS.ACTIVE,
                          })
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() => setRejectTarget(trainer)}
                      >
                        Reject
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {meta.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-sm text-ink-secondary">
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || isFetching}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= meta.totalPages || isFetching}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog for Reject */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reject-dialog-title"
            aria-describedby="reject-dialog-desc"
            className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 id="reject-dialog-title" className="text-lg font-bold text-ink">
              Reject trainer registration?
            </h2>
            <p id="reject-dialog-desc" className="mt-2 text-sm text-ink-secondary">
              {rejectTarget.firstName} {rejectTarget.lastName} ({rejectTarget.email}) will not be
              able to sign in as a trainer.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                disabled={statusMutation.isPending}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                isLoading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: rejectTarget.id,
                    status: USER_STATUS.REJECTED,
                  })
                }
              >
                Confirm reject
              </Button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </AppShell>
  );
}
export default AdminPendingTrainersPage;
