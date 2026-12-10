import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { BookOpen, RefreshCw, Search, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, EmptyState, Input, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function AdminCoursesPage() {
  useDocumentTitle('Admin Courses');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const { data: courses = [], isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.adminCourses({ statusFilter, search }, user?.id),
    queryFn: async () => {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.q = search.trim();
      const res = await apiClient.get('/admin/courses', { params });
      return res.data?.data?.courses || [];
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => apiClient.patch(`/admin/courses/${id}/status`, { status }),
    onSuccess: (_res, vars) => {
      toast.success(`Course updated to ${vars.status}.`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.publishedCoursesAll });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.landingStats });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to update course status.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiClient.delete(`/admin/courses/${id}`),
    onSuccess: () => {
      toast.success('Course deleted.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.publishedCoursesAll });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.landingStats });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to delete course.');
    },
  });

  return (
    <AppShell
      title="Courses Oversight"
      subtitle="Review all platform courses across trainers and manage publishing status."
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-[12px] border border-[#E3E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {['all', 'published', 'draft', 'archived'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === st
                    ? 'bg-[#233A8C] text-white'
                    : 'bg-slate-100 text-ink-secondary hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
              aria-hidden="true"
            />
            <Input
              aria-label="Search courses"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or category..."
              className="pl-9"
            />
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-48 w-full rounded-[12px]" />
        ) : isError ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-red-800">Unable to load courses.</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses found"
            description="No courses match your current filters."
          />
        ) : (
          <Card className="overflow-hidden border-[#E3E8F0] shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[#E3E8F0] bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  <tr>
                    <th scope="col" className="px-5 py-3">Course</th>
                    <th scope="col" className="px-5 py-3">Trainer</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8F0] bg-white">
                  {courses.map((course) => {
                    const trainerName = course.trainerId
                      ? `${course.trainerId.firstName || ''} ${course.trainerId.lastName || ''}`.trim() ||
                        course.trainerId.email
                      : 'Unknown';
                    const isPublished = course.status === 'published';
                    return (
                      <tr key={course.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-ink">{course.title}</p>
                          <p className="text-xs text-ink-secondary">{course.category || 'General'}</p>
                        </td>
                        <td className="px-5 py-3.5 text-ink-secondary">{trainerName}</td>
                        <td className="px-5 py-3.5">
                          <Badge
                            variant={
                              isPublished ? 'active' : course.status === 'archived' ? 'neutral' : 'primary'
                            }
                          >
                            {course.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap justify-end gap-2">
                            {isPublished ? (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={statusMutation.isPending}
                                onClick={() =>
                                  statusMutation.mutate({ id: course.id, status: 'archived' })
                                }
                              >
                                Archive
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                disabled={statusMutation.isPending}
                                onClick={() =>
                                  statusMutation.mutate({ id: course.id, status: 'published' })
                                }
                              >
                                Publish
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              aria-label={`Delete ${course.title}`}
                              disabled={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(course.id)}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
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
        )}
      </div>
    </AppShell>
  );
}

export default AdminCoursesPage;
