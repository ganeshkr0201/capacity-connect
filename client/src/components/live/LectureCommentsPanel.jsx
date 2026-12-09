import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { lectureCommentSchema } from '@shared/schemas/live.schemas';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';

export function LectureCommentsPanel({ courseId, lessonId }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState('');

  const { data: comments = [], isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.lectureComments(courseId, lessonId),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${courseId}/lectures/${lessonId}/comments`);
      return res.data?.data?.comments || [];
    },
    enabled: Boolean(courseId && lessonId),
  });

  const postMutation = useMutation({
    mutationFn: (payload) =>
      apiClient.post(`/courses/${courseId}/lectures/${lessonId}/comments`, payload),
    onSuccess: () => {
      setBody('');
      setFormError('');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.lectureComments(courseId, lessonId) });
    },
    onError: (err) => {
      setFormError(err?.response?.data?.error?.message || 'Unable to post comment.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = lectureCommentSchema.safeParse({ body });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please enter a valid comment.');
      return;
    }
    setFormError('');
    postMutation.mutate(parsed.data);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary-600" strokeWidth={1.75} aria-hidden="true" />
          <CardTitle>Lecture Comments</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Skeleton className="h-24 w-full rounded-[8px]" />
        ) : isError ? (
          <div role="alert" className="rounded-[8px] border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <p>Unable to load comments right now.</p>
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : comments.length === 0 ? (
          <p className="text-sm text-ink-secondary">
            No comments yet. Ask a question or share a takeaway below.
          </p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className="rounded-[8px] border border-slate-200 bg-surface p-3 text-left"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{comment.authorName}</span>
                    <Badge variant={comment.authorRole === 'trainer' ? 'primary' : 'neutral'}>
                      {comment.authorRole}
                    </Badge>
                  </div>
                  {comment.createdAt && (
                    <span className="text-xs text-ink-secondary">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink">{comment.body}</p>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSubmit} className="space-y-2 border-t border-slate-100 pt-4">
          {formError && (
            <p role="alert" className="text-sm text-red-700">
              {formError}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                id={`comment-input-${lessonId}`}
                label="Add a comment"
                value={body}
                onChange={(e) => {
                  setFormError('');
                  setBody(e.target.value);
                }}
                placeholder="Write a comment or question about this lecture..."
              />
            </div>
            <Button type="submit" size="sm" isLoading={postMutation.isPending}>
              Post comment
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
