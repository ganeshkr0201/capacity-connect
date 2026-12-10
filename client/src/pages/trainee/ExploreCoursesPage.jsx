import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Calendar, Clock, Phone, SlidersHorizontal, Video } from 'lucide-react';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { CourseCard } from '@/components/trainee/CourseCard.jsx';
import { SkillGapAnalyzerCard } from '@/components/trainee/SkillGapAnalyzerCard.jsx';
import { Button, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { SITE } from '@/config/site.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useTraineeStreak } from '@/hooks/useTraineeStreak.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { cn } from '@/lib/cn.js';

export function ExploreCoursesPage() {
  useDocumentTitle('Explore Courses');
  const { user } = useAuth();
  const streakDays = useTraineeStreak();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filterOpen, setFilterOpen] = useState(false);
  const [levelFilter, setLevelFilter] = useState('all');
  const [durationFilter, setDurationFilter] = useState('all');
  const [callbackOpen, setCallbackOpen] = useState(false);
  const [callbackPhone, setCallbackPhone] = useState('');
  const [callbackNotes, setCallbackNotes] = useState('');

  const {
    data: courses = [],
    isLoading: coursesLoading,
    isError: coursesError,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: QUERY_KEYS.publishedCoursesAll,
    queryFn: async () => {
      const res = await apiClient.get('/courses?limit=50');
      return res.data?.data?.courses || [];
    },
  });

  const { data: meta = {} } = useQuery({
    queryKey: QUERY_KEYS.traineeExploreMeta(user?.id),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/trainee/explore-meta');
        return res.data?.data || {};
      } catch {
        return {};
      }
    },
  });

  const registerEventMutation = useMutation({
    mutationFn: (eventId) => apiClient.post(`/trainee/events/${eventId}/register`),
    onSuccess: () => toast.success('Registered for the masterclass.'),
    onError: () => toast.error('Unable to register right now.'),
  });

  const callbackMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/trainee/callbacks', payload),
    onSuccess: () => {
      toast.success('Callback requested. Our counsellor will reach out shortly.');
      setCallbackOpen(false);
      setCallbackPhone('');
      setCallbackNotes('');
    },
    onError: (err) =>
      toast.error(err?.response?.data?.error?.message || 'Unable to submit callback request.'),
  });

  const categories = useMemo(() => {
    const fromMeta = Array.isArray(meta.categories) ? meta.categories : [];
    const fromCourses = courses.map((c) => c.category).filter(Boolean);
    return ['All', ...Array.from(new Set([...fromMeta, ...fromCourses]))];
  }, [meta.categories, courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      if (selectedCategory !== 'All' && course.category !== selectedCategory) return false;
      if (levelFilter !== 'all' && course.difficulty !== levelFilter) return false;
      if (durationFilter === 'short' && (course.duration || 0) > 15) return false;
      if (durationFilter === 'medium' && ((course.duration || 0) <= 15 || (course.duration || 0) > 40)) {
        return false;
      }
      if (durationFilter === 'long' && (course.duration || 0) <= 40) return false;
      return true;
    });
  }, [courses, selectedCategory, levelFilter, durationFilter]);

  const masterclass = meta.masterclass || null;
  const testimonials = Array.isArray(meta.testimonials) ? meta.testimonials.slice(0, 4) : [];
  const counsellorPhone = meta.counsellorPhone || SITE.supportPhone;

  return (
    <TraineeShell streakDays={streakDays}>
      {/* 1. Promo banner */}
      <section className="overflow-hidden rounded-[12px] border border-trainee-border bg-gradient-to-r from-trainee-primary to-trainee-primary-dark p-6 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide">
              <img
                src="https://cdn-icons-png.flaticon.com/512/3976/3976625.png"
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              <span>Structured Learning Tracks</span>
            </span>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Build Role-Ready Skills With Structured Mastery
            </h1>
            <p className="text-sm text-white/85">
              Mentor-led modules, practical assessments, and verified competency credentials.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Choose Your Path + Filter button */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight text-trainee-ink">Choose Your Path</h2>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setFilterOpen((prev) => !prev)}
            className="border-trainee-border"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Filter</span>
          </Button>
        </div>

        {filterOpen && (
          <div className="grid gap-3 rounded-[12px] border border-trainee-border bg-trainee-surface p-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="explore-level-filter"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-trainee-muted"
              >
                Level
              </label>
              <select
                id="explore-level-filter"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="block w-full min-h-[40px] rounded-[8px] border border-trainee-border bg-white px-3 py-2 text-sm text-trainee-ink"
              >
                <option value="all">All levels</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="explore-duration-filter"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-trainee-muted"
              >
                Duration
              </label>
              <select
                id="explore-duration-filter"
                value={durationFilter}
                onChange={(e) => setDurationFilter(e.target.value)}
                className="block w-full min-h-[40px] rounded-[8px] border border-trainee-border bg-white px-3 py-2 text-sm text-trainee-ink"
              >
                <option value="all">Any duration</option>
                <option value="short">Up to 15 hrs</option>
                <option value="medium">16 – 40 hrs</option>
                <option value="long">40+ hrs</option>
              </select>
            </div>
          </div>
        )}

        {/* 3. Horizontally scrollable category tabs */}
        <div
          role="tablist"
          aria-label="Course categories"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary',
                  active
                    ? 'border-trainee-primary bg-trainee-primary-tint text-trainee-primary'
                    : 'border-trainee-border bg-trainee-surface text-trainee-muted hover:text-trainee-ink'
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* 4. Course card grid */}
        {coursesLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-56 rounded-[12px]" />
            <Skeleton className="h-56 rounded-[12px]" />
            <Skeleton className="h-56 rounded-[12px]" />
          </div>
        ) : coursesError ? (
          <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-800">Unable to load courses right now.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetchCourses()}>
              Retry
            </Button>
          </div>
        ) : filteredCourses.length === 0 ? (
          <EmptyState
            title="No matching courses"
            description="Try selecting another category or clearing your filters."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* 4b. Skill Gap (Resume + Tech Stack AI Course Matcher) */}
      <SkillGapAnalyzerCard />

      {/* 5. Top Pick Masterclass */}
      {masterclass && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight text-trainee-ink">Top Pick Masterclass</h2>
          <div className="grid overflow-hidden rounded-[12px] border border-trainee-border bg-trainee-surface sm:grid-cols-[240px_1fr]">
            <div className="flex items-center justify-center bg-gradient-to-br from-warm-wash to-trainee-primary-tint p-6">
              <Video className="h-12 w-12 text-trainee-primary" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <span className="inline-block rounded-full bg-trainee-primary-tint px-2.5 py-0.5 text-xs font-semibold text-trainee-primary">
                  Featured Live Session
                </span>
                <h3 className="text-base font-bold text-trainee-ink">{masterclass.title}</h3>
                <div className="flex flex-wrap items-center gap-4 text-xs text-trainee-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{masterclass.dateLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{masterclass.timeLabel}</span>
                  </span>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                isLoading={registerEventMutation.isPending}
                onClick={() => registerEventMutation.mutate(masterclass.id)}
                className="bg-trainee-primary hover:bg-trainee-primary-dark"
              >
                Register
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* 6. Hear From Our Students */}
      {testimonials.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight text-trainee-ink">
            Hear From Our Students
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-[12px] border border-trainee-border bg-trainee-surface"
              >
                <div className="bg-trainee-primary-tint px-4 py-2.5">
                  <p className="truncate text-xs font-semibold text-trainee-primary">
                    {item.outcome}
                  </p>
                </div>
                <div className="space-y-2 p-4">
                  <p className="text-xs leading-relaxed text-trainee-muted">{item.quote}</p>
                  <p className="text-sm font-semibold text-trainee-ink">{item.name}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 7. Grounded counsellor assistance strip */}
      <section className="rounded-[12px] border border-[#0F254A]/20 bg-[#0F254A] px-5 py-4 text-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Phone className="h-4 w-4 text-white/80" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Talk to our counsellor</p>
              <p className="text-xs text-white/75">{counsellorPhone}</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setCallbackOpen((v) => !v)}
            className="bg-trainee-primary hover:bg-trainee-primary-dark"
          >
            Get Callback
          </Button>
        </div>

        {callbackOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              callbackMutation.mutate({ phone: callbackPhone, notes: callbackNotes });
            }}
            className="mt-3 grid gap-3 border-t border-white/15 pt-3 sm:grid-cols-[1fr_1fr_auto]"
          >
            <Input
              id="counsellor-phone"
              placeholder="Your phone number"
              value={callbackPhone}
              onChange={(e) => setCallbackPhone(e.target.value)}
              required
            />
            <Input
              id="counsellor-notes"
              placeholder="Preferred track or question (optional)"
              value={callbackNotes}
              onChange={(e) => setCallbackNotes(e.target.value)}
            />
            <Button
              type="submit"
              size="sm"
              isLoading={callbackMutation.isPending}
              className="bg-white text-trainee-ink hover:bg-slate-100"
            >
              Submit
            </Button>
          </form>
        )}
      </section>
    </TraineeShell>
  );
}
export default ExploreCoursesPage;
