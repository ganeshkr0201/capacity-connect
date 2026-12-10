import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Edit3, Plus, Users } from 'lucide-react';
import { COURSE_STATUS } from '@capacity-connect/shared';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { CourseEditorPanel } from '@/components/trainer/CourseEditorPanel.jsx';
import { Badge, Button, EmptyState, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function TrainerCoursesPage() {
  useDocumentTitle('My Courses — Trainer');
  const { user } = useAuth();
  const [editingCourse, setEditingCourse] = useState(null);
  const [creatingNew, setCreatingNew] = useState(false);

  const { data: courses = [], isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.trainerCourses(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/courses/mine');
      return res.data?.data?.courses || [];
    },
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const activeCourse = editingCourse
    ? courses.find((c) => c.id === editingCourse.id) || editingCourse
    : null;

  return (
    <TrainerShell
      title="My Courses"
      subtitle="Create, structure, and publish free competency-based courses."
      actions={
        !creatingNew &&
        !activeCourse && (
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingCourse(null);
              setCreatingNew(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create course</span>
          </Button>
        )
      }
    >
      {creatingNew || activeCourse ? (
        <CourseEditorPanel
          key={creatingNew ? 'new' : activeCourse?.id}
          course={creatingNew ? null : activeCourse}
          onBack={() => {
            setCreatingNew(false);
            setEditingCourse(null);
          }}
          onSaved={(saved) => {
            setCreatingNew(false);
            if (saved) setEditingCourse(saved);
          }}
        />
      ) : isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-[12px]" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
          <p>Unable to load your courses.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-[12px] border border-trainee-border bg-trainee-surface p-8">
          <EmptyState
            title="No courses created yet"
            description="Create your first course to add modules, video lessons, and assignments."
            action={
              <Button type="button" onClick={() => setCreatingNew(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create course</span>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const isPublished = course.status === COURSE_STATUS.PUBLISHED;
            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-[12px] border border-trainee-border bg-trainee-surface shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-trainee-primary-tint to-slate-100 text-xs font-semibold text-trainee-primary">
                      {course.category || 'Course'}
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <Badge variant={isPublished ? 'active' : 'pending'}>{course.status}</Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <h2 className="line-clamp-2 text-[15px] font-bold leading-snug text-trainee-ink">
                    {course.title}
                  </h2>

                  <div className="mt-4 space-y-3 border-t border-trainee-border pt-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-trainee-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>{course.duration ? `${course.duration} hrs` : 'Self-paced'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>{course.enrolledCount ?? 0} enrolled</span>
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => setEditingCourse(course)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </TrainerShell>
  );
}

export default TrainerCoursesPage;
