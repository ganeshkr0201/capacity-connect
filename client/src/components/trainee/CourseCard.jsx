import { useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, Clock, Users } from 'lucide-react';
import { resolveCategoryIconUrl } from '@capacity-connect/shared';
import { getTraineeCourseRoute } from '@/config/routes.js';

export function CourseCard({ course }) {
  const [iconFailed, setIconFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const slug = course.slug || course.id;
  const durationLabel = course.duration ? `${course.duration} hrs` : 'Self-paced';
  const enrolledCount = course.enrolledCount ?? 0;
  const fallbackIconUrl = resolveCategoryIconUrl(course.category || course.title);

  return (
    <Link
      to={getTraineeCourseRoute(slug)}
      className="group block overflow-hidden rounded-[12px] border border-[#E3E8F0] bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#233A8C]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
    >
      <div className="aspect-video w-full overflow-hidden border-b border-[#E3E8F0] bg-gradient-to-br from-[#EFF2F9] via-white to-[#F8FAFC]">
        {course.thumbnailUrl && !thumbFailed ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            onError={() => setThumbFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : fallbackIconUrl && !iconFailed ? (
          <div className="flex h-full w-full items-center justify-center p-6">
            <img
              src={fallbackIconUrl}
              alt={`${course.title} icon`}
              onError={() => setIconFailed(true)}
              className="h-16 w-16 object-contain transition-transform duration-200 group-hover:scale-105"
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <BookOpen className="h-9 w-9 text-trainee-primary" strokeWidth={1.5} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="p-4 text-left">
        {course.category ? (
          <span className="mb-2 inline-block rounded-full bg-[#EFF2F9] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#233A8C]">
            {course.category}
          </span>
        ) : null}
        <h3 className="line-clamp-2 min-h-[2.75rem] text-sm font-semibold text-trainee-ink group-hover:text-[#233A8C]">
          {course.title}
        </h3>
        <div className="my-3 border-t border-[#E3E8F0]" />
        <div className="flex items-center justify-between gap-2 text-xs text-trainee-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{durationLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-nums">{enrolledCount} enrolled</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
