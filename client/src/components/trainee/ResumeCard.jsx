import { Link } from 'react-router';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { getTraineeLearnRoute } from '@/config/routes.js';
import { ProgressRing } from './ProgressRing.jsx';

export function ResumeCard({ enrollment }) {
  const course = enrollment?.courseId || {};
  const courseId = course.id || course._id || enrollment?.courseId;
  const lessons = Array.isArray(course.lessons) ? course.lessons : [];
  const completedIds = new Set((enrollment?.completedLessons || []).map(String));
  const completedCount = completedIds.size;
  const totalCount = lessons.length;

  const currentLesson =
    lessons.find((l) => !completedIds.has(String(l._id || l.id))) || lessons[0] || null;
  const progressPercent =
    typeof enrollment?.progressPercent === 'number'
      ? enrollment.progressPercent
      : totalCount > 0
        ? Math.round((completedCount / totalCount) * 100)
        : 0;

  const currentLessonId = currentLesson?._id || currentLesson?.id || 'start';

  return (
    <div className="flex flex-col gap-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <div className="hidden h-20 w-32 shrink-0 overflow-hidden rounded-[8px] bg-trainee-primary-tint sm:flex sm:items-center sm:justify-center">
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl}
              alt={course.title || 'Course'}
              className="h-full w-full object-cover"
            />
          ) : (
            <PlayCircle className="h-8 w-8 text-trainee-primary" strokeWidth={1.5} aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 space-y-1">
          <h3 className="truncate text-base font-semibold text-trainee-ink">
            {course.title || 'Course'}
          </h3>
          <p className="truncate text-sm text-trainee-muted">
            {currentLesson?.title || 'Ready to start'}
          </p>
          <p className="text-xs font-medium text-trainee-muted">
            {completedCount}/{totalCount} Modules Completed
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <ProgressRing
          value={progressPercent}
          size={48}
          strokeWidth={4}
          color={progressPercent >= 100 ? 'success' : 'primary'}
          label=""
        />
        <Link
          to={getTraineeLearnRoute(courseId, currentLessonId)}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[8px] bg-trainee-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-trainee-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
        >
          <span>Continue Learning</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
