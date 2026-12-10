import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, Clock, Download } from 'lucide-react';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { apiClient } from '@/lib/api-client.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useAuth } from '@/context/AuthContext.jsx';

function SubmissionRow({ sub, onGradeSaved }) {
  const [marks, setMarks] = useState(
    sub.marks !== null && sub.marks !== undefined ? String(sub.marks) : ''
  );
  const [feedback, setFeedback] = useState(sub.feedback || '');

  const gradeMutation = useMutation({
    mutationFn: async () => {
      const numericMarks = Number(marks);
      const res = await apiClient.patch(`/trainer/submissions/${sub.id}/grade`, {
        marks: numericMarks,
        feedback,
      });
      return res.data?.data?.submission;
    },
    onSuccess: () => {
      toast.success('Grade saved');
      onGradeSaved();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Unable to save grade');
    },
  });

  const handleDownload = async () => {
    try {
      const res = await apiClient.get(`/trainer/submissions/${sub.id}/file`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = sub.fileName || 'submission';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      toast.error('Unable to download file');
    }
  };

  const traineeName = sub.trainee
    ? [sub.trainee.firstName, sub.trainee.lastName].filter(Boolean).join(' ') || sub.trainee.email
    : 'Trainee';
  const maxPoints = sub.maxPoints ?? 100;
  const isReviewed = sub.status === 'reviewed';

  return (
    <article className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-trainee-ink">{traineeName}</h3>
            <span
              className={
                isReviewed
                  ? 'inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700'
                  : 'inline-flex items-center gap-1 rounded-full bg-trainee-primary-tint px-2.5 py-0.5 text-xs font-semibold text-trainee-primary-dark'
              }
            >
              {isReviewed ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isReviewed ? 'Reviewed' : 'Awaiting review'}</span>
            </span>
          </div>
          <p className="text-xs text-trainee-muted">
            <span className="font-medium text-trainee-ink">{sub.course?.title || 'Course'}</span>
            {' · '}
            Assignment: {sub.lessonId}
            {' · '}
            Submitted {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : ''}
          </p>
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={handleDownload}>
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{sub.fileName}</span>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[140px_1fr_auto] sm:items-end">
        <div>
          <label
            htmlFor={`marks-${sub.id}`}
            className="mb-1 block text-xs font-medium text-trainee-ink"
          >
            Marks (out of {maxPoints})
          </label>
          <input
            id={`marks-${sub.id}`}
            type="number"
            min={0}
            max={maxPoints}
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
            className="h-10 w-full rounded-[8px] border border-trainee-border bg-page px-3 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor={`feedback-${sub.id}`}
            className="mb-1 block text-xs font-medium text-trainee-ink"
          >
            Feedback
          </label>
          <input
            id={`feedback-${sub.id}`}
            type="text"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Share constructive feedback..."
            className="h-10 w-full rounded-[8px] border border-trainee-border bg-page px-3 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
          />
        </div>

        <Button
          type="button"
          disabled={marks === '' || gradeMutation.isPending}
          isLoading={gradeMutation.isPending}
          onClick={() => gradeMutation.mutate()}
        >
          Save grade
        </Button>
      </div>
    </article>
  );
}

export function TrainerSubmissionsPage() {
  useDocumentTitle('Submissions');
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.trainerSubmissions(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/trainer/submissions');
      return res.data?.data?.submissions || [];
    },
  });

  const submissions = data || [];

  return (
    <TrainerShell
      title="Submissions"
      subtitle="Review trainee assignment uploads, download answer sheets, and publish grades."
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-[12px]" />
          <Skeleton className="h-32 w-full rounded-[12px]" />
        </div>
      ) : isError ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          <p>Unable to load assignment submissions.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-8">
          <EmptyState
            title="No submissions yet"
            description="Trainee assignment submissions for your courses will appear here for review."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <SubmissionRow
              key={sub.id}
              sub={sub}
              onGradeSaved={() => {
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerSubmissions(user?.id) });
                queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trainerOverview(user?.id) });
              }}
            />
          ))}
        </div>
      )}
    </TrainerShell>
  );
}

export default TrainerSubmissionsPage;
