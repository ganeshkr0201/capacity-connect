import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Download,
  LifeBuoy,
  Menu,
  Play,
  Star,
  X,
} from 'lucide-react';
import { AssignmentLessonPanel } from '@/components/trainee/AssignmentLessonPanel.jsx';
import { ProgressRing } from '@/components/trainee/ProgressRing.jsx';
import { SegmentedTabs } from '@/components/trainee/SegmentedTabs.jsx';
import { VideoLessonPlayer } from '@/components/trainee/VideoLessonPlayer.jsx';
import { Button, Logo, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import {
  ROUTES,
  getTraineeCourseRoute,
  getTraineeLearnRoute,
} from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { cn } from '@/lib/cn.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

function normalizeModules(course) {
  if (!course) return [];
  if (Array.isArray(course.phases) && course.phases.length > 0) {
    const mods = [];
    for (const phase of course.phases) {
      for (const mod of phase.modules || []) {
        mods.push({
          id: mod.id || mod._id || mod.title,
          title: mod.title,
          subtitle: mod.subtitle || 'Recordings, Assignments',
          lectures: (mod.lectures || []).map((lec) => ({
            ...lec,
            id: String(lec.id || lec._id),
          })),
        });
      }
    }
    if (mods.length > 0) return mods;
  }
  const flatLessons = Array.isArray(course.lessons) ? course.lessons : [];
  if (flatLessons.length === 0) return [];
  return [
    {
      id: 'mod-1',
      title: 'Module 01',
      subtitle: 'Recordings, Assignments',
      lectures: flatLessons.map((l) => ({
        ...l,
        id: String(l._id || l.id),
      })),
    },
  ];
}

export function TraineeLearnPage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsedModules, setCollapsedModules] = useState({});
  const [activeTab, setActiveTab] = useState('attachment');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteLoadedFor, setNoteLoadedFor] = useState('');
  const [noteStatus, setNoteStatus] = useState('');
  const [selectedStars, setSelectedStars] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingLoadedFor, setRatingLoadedFor] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.learnState(courseId),
    queryFn: async () => {
      const res = await apiClient.get(`/trainee/learn/${courseId}/state`);
      return res.data?.data;
    },
    enabled: Boolean(courseId),
  });

  const course = data?.course || null;
  const enrollment = data?.enrollment || null;
  const progressByLesson = data?.progressByLesson || {};

  const modules = useMemo(() => normalizeModules(course), [course]);
  const allLessons = useMemo(() => modules.flatMap((m) => m.lectures), [modules]);
  const activeLesson =
    allLessons.find((l) => l.id === String(lessonId)) || allLessons[0] || null;
  const activeLessonId = activeLesson?.id || lessonId;

  useDocumentTitle(activeLesson?.title || course?.title || 'Course Player');

  const { data: noteData } = useQuery({
    queryKey: QUERY_KEYS.lessonNote(courseId, activeLessonId),
    queryFn: async () => {
      const res = await apiClient.get(
        `/trainee/learn/${courseId}/lessons/${activeLessonId}/notes`
      );
      return res.data?.data?.note ?? null;
    },
    enabled: Boolean(courseId && activeLessonId && course),
  });

  const { data: ratingData } = useQuery({
    queryKey: QUERY_KEYS.lessonRating(courseId, activeLessonId),
    queryFn: async () => {
      const res = await apiClient.get(
        `/trainee/learn/${courseId}/lessons/${activeLessonId}/rating`
      );
      return res.data?.data?.rating ?? null;
    },
    enabled: Boolean(courseId && activeLessonId && course),
  });

  if (noteData && noteLoadedFor !== activeLessonId) {
    setNoteLoadedFor(activeLessonId);
    setNoteDraft(noteData.content || '');
  }
  if (ratingData !== undefined && ratingLoadedFor !== activeLessonId) {
    setRatingLoadedFor(activeLessonId);
    setSelectedStars(ratingData?.rating || 0);
    setRatingComment(ratingData?.comment || '');
  }

  const progressMutation = useMutation({
    mutationFn: (payload) =>
      apiClient.patch(`/trainee/learn/${courseId}/lessons/${activeLessonId}/progress`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.learnState(courseId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments });
    },
  });

  const saveNoteMutation = useMutation({
    mutationFn: (content) =>
      apiClient.put(`/trainee/learn/${courseId}/lessons/${activeLessonId}/notes`, { content }),
    onSuccess: () => setNoteStatus('Saved'),
    onError: () => setNoteStatus('Save failed'),
  });

  useEffect(() => {
    if (noteLoadedFor !== activeLessonId) return undefined;
    if (noteData && noteDraft === (noteData.content || '')) return undefined;
    const timer = setTimeout(() => {
      setNoteStatus('Saving...');
      saveNoteMutation.mutate(noteDraft);
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteDraft, activeLessonId, noteLoadedFor]);

  const saveRatingMutation = useMutation({
    mutationFn: (payload) =>
      apiClient.put(`/trainee/learn/${courseId}/lessons/${activeLessonId}/rating`, payload),
    onSuccess: () => {
      toast.success('Rating saved.');
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.lessonRating(courseId, activeLessonId),
      });
    },
    onError: () => toast.error('Unable to save rating.'),
  });

  const completedIds = useMemo(() => {
    const set = new Set((enrollment?.completedLessons || []).map(String));
    for (const [id, rec] of Object.entries(progressByLesson)) {
      if (rec?.completed) set.add(String(id));
    }
    return set;
  }, [enrollment?.completedLessons, progressByLesson]);

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto bg-trainee-surface p-4 space-y-4">
      {modules.map((mod) => {
        const isCollapsed = Boolean(collapsedModules[mod.id]);
        const doneCount = mod.lectures.filter((l) => completedIds.has(l.id)).length;
        const pct = mod.lectures.length > 0 ? Math.round((doneCount / mod.lectures.length) * 100) : 0;

        return (
          <div key={mod.id} className="overflow-hidden rounded-[10px] border border-trainee-border">
            <button
              type="button"
              aria-expanded={!isCollapsed}
              onClick={() =>
                setCollapsedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
              }
              className="flex w-full items-center justify-between gap-2 bg-trainee-primary-tint/70 px-3.5 py-3 text-left"
            >
              <div>
                <p className="text-sm font-bold text-trainee-ink">{mod.title}</p>
                <p className="text-xs text-trainee-muted">{mod.subtitle}</p>
              </div>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-trainee-muted transition-transform',
                  isCollapsed && '-rotate-90'
                )}
                aria-hidden="true"
              />
            </button>
            <div className="h-1 w-full bg-slate-100">
              <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
            </div>

            {!isCollapsed && (
              <ul className="space-y-1 p-2">
                {mod.lectures.map((lec) => {
                  const isCurrent = lec.id === activeLessonId;
                  const isDone = completedIds.has(lec.id);
                  const isAssignment = lec.type === 'assignment';

                  return (
                    <li key={lec.id} className="relative pl-5">
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-2 top-0 border-l border-dashed border-trainee-border"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          navigate(getTraineeLearnRoute(courseId, lec.id));
                        }}
                        className={cn(
                          'flex w-full items-start gap-2.5 rounded-[8px] px-2.5 py-2 text-left transition-colors',
                          isCurrent
                            ? 'bg-trainee-primary-tint text-trainee-primary'
                            : 'hover:bg-slate-50 text-trainee-ink'
                        )}
                      >
                        <span className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                          ) : isAssignment ? (
                            <ClipboardList className="h-4 w-4 text-trainee-primary" aria-hidden="true" />
                          ) : (
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-dashed border-trainee-muted">
                              <Play className="h-2.5 w-2.5" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold">{lec.title}</span>
                          <span className="block text-[11px] text-trainee-muted">
                            {isAssignment
                              ? lec.dueDate || 'Assignment'
                              : lec.durationSeconds
                                ? `${Math.max(1, Math.round(lec.durationSeconds / 60))} min`
                                : 'Video'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );

  const courseSlug = course?.slug || courseId;
  const lessonProgress = progressByLesson[activeLessonId] || {};
  const attachments = Array.isArray(activeLesson?.attachments) ? activeLesson.attachments : [];

  return (
    <div className="min-h-screen bg-page text-trainee-ink">
      {/* Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-trainee-border bg-white px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open course modules"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Logo variant="responsive" to={ROUTES.TRAINEE_OVERVIEW} />

          <Link
            to={ROUTES.TRAINEE_MY_COURSES}
            aria-label="Back to My Courses"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100 hover:text-trainee-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>

          <h1 className="truncate text-sm font-bold text-trainee-ink sm:text-base">
            {course?.title || 'Course Player'}
          </h1>
        </div>
      </header>

      <div className="flex">
        {/* Desktop Sidebar (~300px) */}
        <aside className="hidden h-[calc(100vh-4rem)] w-[300px] shrink-0 border-r border-trainee-border bg-trainee-surface lg:sticky lg:top-16 lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="fixed inset-0 bg-trainee-ink/30"
              aria-hidden="true"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 z-50 w-[300px] border-r border-trainee-border bg-white shadow-xl">
              <div className="flex justify-end p-2">
                <button
                  type="button"
                  aria-label="Close course modules"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-trainee-muted hover:bg-slate-100"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Player Column */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {isLoading ? (
            <div className="mx-auto max-w-4xl space-y-4">
              <Skeleton className="h-24 w-full rounded-[12px]" />
              <Skeleton className="h-80 w-full rounded-[12px]" />
            </div>
          ) : isError || !course ? (
            <div className="mx-auto max-w-2xl rounded-[12px] border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-800">Unable to load this course player.</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-6 pb-16">
              {/* Course Progress Strip */}
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-trainee-ink">Course Progress</p>
                  <p className="text-xs text-trainee-muted">
                    You are on track to unlock your certificate
                  </p>
                  <Link
                    to={getTraineeCourseRoute(courseSlug)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-trainee-primary hover:underline"
                  >
                    <span>View Details</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <ProgressRing
                  value={enrollment?.progressPercent ?? 0}
                  size={54}
                  strokeWidth={5}
                  color={(enrollment?.progressPercent ?? 0) >= 100 ? 'success' : 'primary'}
                />
              </section>

              {/* Active Lesson */}
              {activeLesson?.type === 'assignment' ? (
                <AssignmentLessonPanel
                  courseId={courseId}
                  lesson={activeLesson}
                  onSubmitted={() => {
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.learnState(courseId) });
                    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments });
                  }}
                />
              ) : activeLesson ? (
                <section className="space-y-4">
                  <h2 className="text-lg font-bold text-trainee-ink">
                    Lecture : {activeLesson.title}
                  </h2>

                  <VideoLessonPlayer
                    src={`${API_BASE}/streams/${courseId}/${activeLessonId}`}
                    videoUrl={activeLesson.videoUrl}
                    title={activeLesson.title}
                    initialPositionSeconds={lessonProgress.positionSeconds || 0}
                    durationSeconds={activeLesson.durationSeconds || 0}
                    onProgress={(payload) => progressMutation.mutate(payload)}
                  />

                  {/* Tabs: Attachment, Notes, Rating */}
                  <div className="space-y-4 rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
                    <SegmentedTabs
                      ariaLabel="Lesson resources and notes"
                      value={activeTab}
                      onChange={setActiveTab}
                      tabs={[
                        { value: 'attachment', label: 'Attachment' },
                        { value: 'notes', label: 'Notes' },
                        { value: 'rating', label: 'Rating' },
                      ]}
                    />

                    {activeTab === 'attachment' && (
                      <div>
                        {attachments.length === 0 ? (
                          <p className="text-sm text-trainee-muted">
                            No attachments for this lecture.
                          </p>
                        ) : (
                          <ul className="divide-y divide-trainee-border">
                            {attachments.map((att) => (
                              <li
                                key={att.id || att.title}
                                className="flex items-center justify-between gap-3 py-2.5 text-sm"
                              >
                                <span className="font-medium text-trainee-ink">{att.title}</span>
                                <a
                                  href={att.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-trainee-primary hover:underline"
                                >
                                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Download</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {activeTab === 'notes' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="lesson-private-notes"
                            className="text-sm font-medium text-trainee-ink"
                          >
                            Private notes
                          </label>
                          {noteStatus && (
                            <span className="text-xs text-trainee-muted">{noteStatus}</span>
                          )}
                        </div>
                        <textarea
                          id="lesson-private-notes"
                          rows={4}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Write your private study notes for this lecture..."
                          className="block w-full rounded-[8px] border border-trainee-border bg-page px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
                        />
                      </div>
                    )}

                    {activeTab === 'rating' && (
                      <div className="space-y-3">
                        <p className="text-sm font-semibold text-trainee-ink">Rate your trainer</p>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((stars) => (
                            <button
                              key={stars}
                              type="button"
                              aria-label={`${stars} stars`}
                              onClick={() => setSelectedStars(stars)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-trainee-border hover:bg-trainee-primary-tint"
                            >
                              <Star
                                className={cn(
                                  'h-4 w-4',
                                  stars <= selectedStars
                                    ? 'fill-trainee-primary text-trainee-primary'
                                    : 'text-trainee-muted'
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          ))}
                        </div>
                        <textarea
                          aria-label="Rating comment"
                          rows={2}
                          value={ratingComment}
                          onChange={(e) => setRatingComment(e.target.value)}
                          placeholder="Optional feedback on this lecture..."
                          className="block w-full rounded-[8px] border border-trainee-border bg-page px-3 py-2 text-sm text-trainee-ink focus:border-trainee-primary focus:outline-none focus:ring-2 focus:ring-trainee-primary/20"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={selectedStars < 1}
                          isLoading={saveRatingMutation.isPending}
                          onClick={() =>
                            saveRatingMutation.mutate({
                              rating: selectedStars,
                              comment: ratingComment,
                            })
                          }
                          className="bg-trainee-primary hover:bg-trainee-primary-dark"
                        >
                          Save rating
                        </Button>
                      </div>
                    )}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </main>
      </div>

      {/* Floating outlined Support pill */}
      <Link
        to={ROUTES.TRAINEE_SUPPORT}
        className="fixed bottom-4 right-5 z-30 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-trainee-primary bg-white px-4 py-2 text-xs font-semibold text-trainee-primary shadow-md hover:bg-trainee-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
      >
        <LifeBuoy className="h-4 w-4" aria-hidden="true" />
        <span>Support</span>
      </Link>
    </div>
  );
}
export default TraineeLearnPage;
