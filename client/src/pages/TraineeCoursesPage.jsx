import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { BookOpen, Search } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { getCoursePlayerRoute } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useAuth } from '@/context/AuthContext.jsx';

export function TraineeCoursesPage() {
  useDocumentTitle('Course Catalog');
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: coursesData, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.publishedCourses(search, ''),
    queryFn: async () => {
      const res = await apiClient.get('/courses', {
        params: search ? { q: search } : undefined,
      });
      return res.data?.data?.courses || [];
    },
  });

  const { data: enrollmentsData } = useQuery({
    queryKey: QUERY_KEYS.myEnrollments(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/enrollments/me');
      return res.data?.data?.enrollments || [];
    },
  });

  const enrollMutation = useMutation({
    mutationFn: (courseId) => apiClient.post(`/courses/${courseId}/enroll`),
    onSuccess: () => {
      toast.success('Enrolled successfully.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments(user?.id) });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to enroll in course.');
    },
  });

  const enrolledIds = new Set(
    (enrollmentsData || []).map((e) => e.courseId?.id || e.courseId?._id || e.courseId)
  );
  const courses = coursesData || [];

  return (
    <AppShell
      title="Course Catalog"
      subtitle="Browse published courses and enroll to start closing skill gaps."
    >
      <div className="mb-6 max-w-md">
        <div className="relative">
          <Input
            label="Search courses"
            placeholder="Search by title or topic"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
          <Search
            className="pointer-events-none absolute left-3 top-[39px] h-4 w-4 text-ink-secondary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-[12px]" />
          <Skeleton className="h-48 w-full rounded-[12px]" />
          <Skeleton className="h-48 w-full rounded-[12px]" />
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-red-700">Unable to load courses.</p>
            <Button variant="secondary" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No published courses found"
          description="Check back soon or adjust your search filter."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const isEnrolled = enrolledIds.has(course.id);
            return (
              <Card key={course.id} className="flex flex-col justify-between">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="primary">{course.category}</Badge>
                    <span className="text-xs capitalize text-ink-secondary">{course.difficulty}</span>
                  </div>
                  <h2 className="mt-3 text-lg font-semibold text-ink">{course.title}</h2>
                  <p className="mt-2 line-clamp-3 text-sm text-ink-secondary">
                    {course.description}
                  </p>
                </CardContent>
                <div className="px-6 pb-6 pt-2">
                  {isEnrolled ? (
                    <Link to={getCoursePlayerRoute(course.id)}>
                      <Button variant="secondary" className="w-full">
                        Continue learning
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      variant="primary"
                      className="w-full"
                      isLoading={enrollMutation.isPending && enrollMutation.variables === course.id}
                      onClick={() => enrollMutation.mutate(course.id)}
                    >
                      Enroll
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
export default TraineeCoursesPage;
