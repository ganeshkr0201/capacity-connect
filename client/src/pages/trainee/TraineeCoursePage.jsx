import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Layers,
  MessageCircle,
  MessageSquare,
  Mic,
  Share2,
  Sparkles,
  Users,
  Video,
  Wrench,
} from 'lucide-react';
import { TraineeCourseHeader } from '@/components/trainee/TraineeCourseHeader.jsx';
import { Carousel } from '@/components/trainee/Carousel.jsx';
import { Accordion } from '@/components/trainee/Accordion.jsx';
import { SectionNav } from '@/components/trainee/SectionNav.jsx';
import { Button, Logo, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES, getTraineeLearnRoute } from '@/config/routes.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const DEFAULT_ABOUT_POINTS = [
  {
    title: 'Mentor-Led Learning',
    description: 'Guided live sessions and structured feedback from domain practitioners.',
  },
  {
    title: 'Build Every Part',
    description: 'Hands-on implementation exercises across every core competency.',
  },
  {
    title: 'Production Capstone',
    description: 'Deliver an end-to-end capstone evaluated against real rubrics.',
  },
  {
    title: 'Complete Stack',
    description: 'Cohesive curriculum connecting foundations through deployment.',
  },
  {
    title: 'Certification',
    description: 'Earn verified completion credentials upon meeting assessment criteria.',
  },
];

const EXCLUSIVE_OFFERINGS = [
  { label: 'Weekend Live Sessions', icon: Video },
  { label: 'Doubt Sessions', icon: MessageSquare },
  { label: 'Complete Stack', icon: Layers },
  { label: 'Project-Led Learning', icon: Wrench },
  { label: 'Production Capstone Project', icon: Sparkles },
  { label: 'Stage-Wise Assessments', icon: CheckCircle2 },
  { label: 'Co-Branded Certification', icon: Award },
  { label: 'AI Mock Interviews', icon: Sparkles },
  { label: 'Speaking Practice App', icon: Mic },
  { label: 'Resume & LinkedIn Masterclass', icon: FileText },
  { label: 'Soft Skills & Human-Led Mock Interviews', icon: Users },
];

export function TraineeCoursePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { status: authStatus } = useAuth();
  const [navVisible, setNavVisible] = useState(true);
  const heroRef = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !heroRef.current) return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setNavVisible(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    obs.observe(heroRef.current);
    return () => obs.disconnect();
  }, []);

  const {
    data: course,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.courseDetail(slug),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${slug}`);
      return res.data?.data?.course;
    },
    enabled: Boolean(slug),
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: QUERY_KEYS.myEnrollments,
    queryFn: async () => {
      try {
        const res = await apiClient.get('/enrollments/me');
        return res.data?.data?.enrollments || [];
      } catch {
        return [];
      }
    },
  });

  useDocumentTitle(course?.title || 'Course Detail');

  const enrollment = enrollments.find(
    (e) =>
      String(e.courseId?.id || e.courseId?._id || e.courseId) === String(course?.id || slug)
  );
  const isEnrolled = Boolean(enrollment);

  const orderedLessonIds = useMemo(() => {
    if (!course) return [];
    const ids = [];
    for (const phase of course.phases || []) {
      for (const mod of phase.modules || []) {
        for (const lec of mod.lectures || []) {
          const id = lec.id || lec._id;
          if (id) ids.push(String(id));
        }
      }
    }
    if (ids.length === 0) {
      for (const l of course.lessons || []) {
        const id = l._id || l.id;
        if (id) ids.push(String(id));
      }
    }
    return ids;
  }, [course]);

  const enrollMutation = useMutation({
    mutationFn: () => apiClient.post(`/courses/${course.id}/enroll`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments });
      const firstId = orderedLessonIds[0] || 'start';
      navigate(getTraineeLearnRoute(course.id, firstId));
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to enroll in this course.');
    },
  });

  const handleStartOrContinue = () => {
    if (!course?.id) return;
    if (authStatus && authStatus !== 'authenticated') {
      navigate(ROUTES.LOGIN);
      return;
    }
    if (isEnrolled) {
      const done = new Set((enrollment?.completedLessons || []).map(String));
      const nextLessonId =
        orderedLessonIds.find((id) => !done.has(id)) || orderedLessonIds[0] || 'start';
      navigate(getTraineeLearnRoute(course.id, nextLessonId));
      return;
    }
    enrollMutation.mutate();
  };

  const tools = Array.isArray(course?.tools) ? course.tools : [];
  const testimonials = Array.isArray(course?.testimonials) ? course.testimonials : [];
  const faqs = Array.isArray(course?.faqs) ? course.faqs : [];

  const visibleSectionIds = useMemo(() => {
    const ids = ['overview', 'offerings', 'certifications'];
    if (testimonials.length > 0) ids.push('testimonial');
    if (faqs.length > 0) ids.push('faqs');
    return ids;
  }, [testimonials.length, faqs.length]);

  const handleShare = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      }
      toast.success('Course link copied.');
    } catch {
      toast.success('Ready to share.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-page">
        <TraineeCourseHeader />
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <Skeleton className="h-80 w-full rounded-[12px]" />
          <Skeleton className="h-24 w-full rounded-[12px]" />
        </div>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="min-h-screen bg-page">
        <TraineeCourseHeader />
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-[12px] border border-red-200 bg-red-50 p-8 text-center">
            <p className="text-sm text-red-800">Unable to load this course right now.</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const aboutPoints =
    Array.isArray(course.aboutPoints) && course.aboutPoints.length > 0
      ? course.aboutPoints
      : DEFAULT_ABOUT_POINTS;

  return (
    <div className="min-h-screen bg-page pb-24 text-trainee-ink">
      {/* Header */}
      <TraineeCourseHeader />

      {/* Hero */}
      <section
        ref={heroRef}
        className="border-b border-trainee-border bg-gradient-to-br from-warm-wash via-white to-cool-wash"
      >
        <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-trainee-muted">
            <Link to={ROUTES.TRAINEE_OVERVIEW} className="hover:text-trainee-primary">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{course.category || 'Courses'}</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium text-trainee-ink">{course.title}</span>
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              {course.badgeLabel && (
                <span className="inline-block rounded-full bg-trainee-primary-tint px-3 py-1 text-xs font-semibold text-trainee-primary">
                  {course.badgeLabel}
                </span>
              )}
              <h1 className="text-3xl font-bold tracking-tight text-trainee-ink sm:text-4xl">
                {course.title}
              </h1>
              <p className="line-clamp-2 max-w-2xl text-base leading-relaxed text-trainee-muted">
                {course.description}
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Share course"
                  onClick={handleShare}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-trainee-border bg-white text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary"
                >
                  <Share2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <span className="text-sm font-semibold text-trainee-primary">
                  Free for everyone
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="button"
                  size="lg"
                  onClick={handleStartOrContinue}
                  className="min-w-[200px] bg-trainee-primary hover:bg-trainee-primary-dark shadow-[0_10px_24px_-6px_rgba(40,57,135,0.32)]"
                >
                  {isEnrolled ? 'Continue Learning' : 'Start Learning'}
                </Button>

                <button
                  type="button"
                  aria-label="Download brochure"
                  onClick={() => toast.success('Course brochure summary prepared.')}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-[8px] border border-trainee-border bg-white text-trainee-ink hover:bg-trainee-primary-tint hover:text-trainee-primary"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-video overflow-hidden rounded-[12px] border border-trainee-border bg-trainee-primary-tint shadow-sm">
                {course.thumbnailUrl ? (
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-trainee-primary-tint to-white p-6 text-center">
                    <BookOpen className="h-12 w-12 text-trainee-primary" strokeWidth={1.5} aria-hidden="true" />
                    <span className="text-sm font-semibold text-trainee-primary">{course.category}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1280px] space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {/* Info strip */}
        <section aria-label="Course key details">
          <div className="grid grid-cols-2 divide-y divide-trainee-border rounded-[12px] border border-trainee-border bg-trainee-surface sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            {[
              { label: 'LANGUAGE', value: course.language || 'English' },
              { label: 'DATE OF COMMENCEMENT', value: course.commencementDate || 'Self-paced' },
              {
                label: 'DURATION',
                value: course.duration ? `${course.duration} Weeks` : 'Flexible',
              },
              { label: 'DELIVERY MODE', value: course.deliveryMode || 'Live + Recorded' },
              { label: 'CERTIFICATION', value: course.certificationLabel || 'Verified' },
            ].map((cell) => (
              <div key={cell.label} className="p-4 text-center sm:p-5">
                <p className="text-sm font-bold text-trainee-ink">{cell.value}</p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-trainee-muted">
                  {cell.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* About the course */}
        <section id="overview" className="space-y-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-trainee-ink">
            About the course
          </h2>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <p className="text-sm leading-relaxed text-trainee-muted">{course.description}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {aboutPoints.map((pt) => (
                  <div key={pt.title} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-trainee-ink">{pt.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-trainee-muted">
                        {pt.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="flex aspect-[4/3] items-center justify-center rounded-[12px] border border-trainee-border bg-trainee-primary-tint/60 p-8">
                <Sparkles className="h-16 w-16 text-trainee-primary" strokeWidth={1.25} aria-hidden="true" />
              </div>
            </div>
          </div>
        </section>

        {/* Exclusive Course Offerings */}
        <section id="offerings" className="space-y-6">
          <h2 className="text-center text-2xl font-bold tracking-tight text-trainee-ink">
            Exclusive Course Offerings
          </h2>
          <div className="grid grid-cols-2 divide-x divide-y divide-trainee-border sm:grid-cols-4">
            {EXCLUSIVE_OFFERINGS.map(({ label, icon: Icon }) => (
              <div key={label} className="flex flex-col items-center gap-2.5 p-5 text-center">
                <Icon className="h-5 w-5 text-trainee-primary" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs font-medium text-trainee-ink">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Master these Tools */}
        {tools.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-center text-2xl font-bold tracking-tight text-trainee-ink">
              Master these Tools
            </h2>
            <Carousel
              items={tools}
              ariaLabel="Course tools"
              renderItem={(tool) => (
                <div className="flex h-24 items-center justify-center rounded-[12px] border border-trainee-border bg-white px-4 text-center shadow-2xs">
                  <span className="text-sm font-semibold text-trainee-ink">
                    {typeof tool === 'string' ? tool : tool.name}
                  </span>
                </div>
              )}
            />
          </section>
        )}

        {/* Get Certified */}
        <section id="certifications" className="space-y-6">
          <h2 className="text-center text-2xl font-bold tracking-tight text-trainee-ink">
            Get Certified
          </h2>
          <div className="grid items-center gap-8 rounded-[12px] border border-trainee-border bg-trainee-surface p-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h3 className="text-lg font-bold text-trainee-ink">{course.title}</h3>
              <p className="text-sm text-trainee-muted">
                Earn your certificate by meeting the required lesson completion and assignment score
                thresholds
              </p>
              <ul className="space-y-2 text-sm text-trainee-ink">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>
                    Complete the required percentage of course lessons and meet the minimum
                    assignment score threshold to unlock your certificate.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>
                    If lesson completion is met but assignment score is below threshold, status
                    remains &ldquo;Not yet eligible&rdquo; until you pass a retake.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-[12px] border-2 border-trainee-primary/30 bg-gradient-to-br from-warm-wash via-white to-trainee-primary-tint p-6 text-center shadow-sm">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center -rotate-12 text-4xl font-black tracking-widest text-trainee-primary/10"
                >
                  SAMPLE
                </span>
                <div className="relative space-y-3">
                  <Logo variant="full" height={34} padded />
                  <p className="text-xs uppercase tracking-widest text-trainee-muted">
                    Certificate of Competency
                  </p>
                  <p className="text-base font-bold text-trainee-primary">{course.title}</p>
                  <p className="text-xs text-trainee-muted">SAMPLE</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        {testimonials.length > 0 && (
          <section id="testimonial" className="space-y-6">
            <h2 className="text-center text-2xl font-bold tracking-tight text-trainee-ink">
              Alumni Testimonies
            </h2>
            <Carousel
              items={testimonials}
              ariaLabel="Alumni testimonies"
              renderItem={(item) => (
                <article className="flex h-full flex-col justify-between rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
                  <div className="space-y-3">
                    <div className="flex h-28 items-center justify-center rounded-[8px] bg-trainee-primary-tint text-trainee-primary">
                      <Video className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <p className="text-xs leading-relaxed text-trainee-muted">{item.quote}</p>
                  </div>
                  <div className="mt-4 border-t border-trainee-border pt-3">
                    <p className="text-sm font-bold text-trainee-ink">{item.name}</p>
                    <p className="text-xs text-trainee-muted">{item.role}</p>
                  </div>
                </article>
              )}
            />
          </section>
        )}

        {/* FAQs */}
        {faqs.length > 0 && (
          <section id="faqs" className="space-y-6">
            <h2 className="text-center text-2xl font-bold tracking-tight text-trainee-ink">
              FAQs
            </h2>
            <Accordion items={faqs} />
          </section>
        )}
      </main>

      {/* Floating SectionNav + Chat button */}
      <SectionNav
        visible={navVisible}
        visibleSectionIds={visibleSectionIds}
        isEnrolled={isEnrolled}
        onAction={handleStartOrContinue}
      />
      <Link
        to={ROUTES.TRAINEE_SUPPORT}
        aria-label="Open support chat"
        className="fixed bottom-20 right-5 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-trainee-primary text-white shadow-lg transition-transform hover:scale-105 hover:bg-trainee-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
      >
        <MessageCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </div>
  );
}
export default TraineeCoursePage;
