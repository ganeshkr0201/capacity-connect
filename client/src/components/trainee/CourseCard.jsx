import { Link } from 'react-router';
import { BookOpen, Clock, Users } from 'lucide-react';
import { getTraineeCourseRoute } from '@/config/routes.js';

export function CourseCard({ course }) {
  const slug = course.slug || course.id;
  const durationLabel = course.duration ? `${course.duration} hrs` : 'Self-paced';
  const enrolledCount = course.enrolledCount ?? 0;

  return (
    <Link
      to={getTraineeCourseRoute(slug)}
      className="group block overflow-hidden rounded-[12px] border border-trainee-border bg-trainee-surface transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
    >
      <div className="aspect-video w-full overflow-hidden bg-trainee-primary-tint">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-trainee-primary-tint to-cool-wash">
            <BookOpen className="h-9 w-9 text-trainee-primary" strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="p-4">
        <h3 className="line-clamp-2 min-h-[2.75rem] text-sm font-semibold text-trainee-ink group-hover:text-trainee-primary">
          {course.title}
        </h3>
        <div className="my-3 border-t border-trainee-border" />
        <div className="flex items-center justify-between gap-2 text-xs text-trainee-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{durationLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{enrolledCount} enrolled</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
