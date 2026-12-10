import { useState } from 'react';
import { useParams, Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, Circle, ExternalLink, FileText, PlayCircle } from 'lucide-react';
import { parseYouTubeUrl } from '@shared/utils/url';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton } from '@/components/ui';
import { CachedVideoPlayer } from '@/components/video/CachedVideoPlayer.jsx';
import { LivestreamEmbed } from '@/components/live/LivestreamEmbed.jsx';
import { LectureCommentsPanel } from '@/components/live/LectureCommentsPanel.jsx';
import { LiveChatPanel } from '@/components/live/LiveChatPanel.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

export function CoursePlayerPage() {
  const { id: courseId } = useParams();
  const { user, getAccessToken } = useAuth();
  const queryClient = useQueryClient();
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [lastResult, setLastResult] = useState(null);

  const { data: course, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.courseDetail(courseId),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${courseId}`);
      return res.data?.data?.course;
    },
  });

  const { data: enrollments } = useQuery({
    queryKey: QUERY_KEYS.myEnrollments(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/enrollments/me');
      return res.data?.data?.enrollments || [];
    },
  });

  const { data: resources = [] } = useQuery({
    queryKey: QUERY_KEYS.courseResources(courseId),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${courseId}/resources`);
      return res.data?.data?.resources || [];
    },
    enabled: !!courseId,
  });

  const { data: assessments = [] } = useQuery({
    queryKey: QUERY_KEYS.courseAssessments(courseId),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${courseId}/assessments`);
      return res.data?.data?.assessments || [];
    },
    enabled: !!courseId,
  });

  useDocumentTitle(course?.title || 'Course Player');

  const progressMutation = useMutation({
    mutationFn: ({ lessonId, completed }) =>
      apiClient.patch(`/enrollments/${courseId}/lessons/${lessonId}/progress`, { completed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myEnrollments(user?.id) });
      toast.success('Progress updated.');
    },
    onError: () => toast.error('Unable to update progress.'),
  });

  const submitAssessmentMutation = useMutation({
    mutationFn: ({ assessmentId, answers }) =>
      apiClient.post(`/assessments/${assessmentId}/submit`, { answers }),
    onSuccess: (res, variables) => {
      const result = res.data?.data;
      setLastResult({ assessmentId: variables.assessmentId, ...result });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.myAssessmentAttempts(variables.assessmentId, user?.id),
      });
      toast.success(result?.passed ? 'Assessment passed!' : 'Assessment submitted.');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to submit assessment.');
    },
  });

  const enrollment = (enrollments || []).find(
    (e) => (e.courseId?.id || e.courseId?._id || e.courseId) === courseId
  );
  const completedSet = new Set((enrollment?.completedLessons || []).map(String));
  const lessons = course?.lessons || [];
  const activeLesson =
    lessons.find((l) => (l._id || l.id) === selectedLessonId) || lessons[0] || null;
  const activeLessonId = activeLesson?._id || activeLesson?.id;

  const handleAnswerSelect = (assessmentId, questionId, optionIndex) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [assessmentId]: {
        ...(prev[assessmentId] || {}),
        [questionId]: optionIndex,
      },
    }));
  };

  const handleSubmitAssessment = (assessment) => {
    const assessmentId = assessment.id || assessment._id;
    const answersObj = selectedAnswers[assessmentId] || {};
    const answers = Object.entries(answersObj).map(([questionId, selectedOptionIndex]) => ({
      questionId,
      selectedOptionIndex,
    }));

    if (answers.length === 0) {
      toast.error('Please select at least one answer before submitting.');
      return;
    }

    submitAssessmentMutation.mutate({ assessmentId, answers });
  };

  return (
    <AppShell
      title={course?.title || 'Course Player'}
      subtitle={course?.description}
    >
      {isLoading ? (
        <Skeleton className="h-80 w-full rounded-[12px]" />
      ) : isError || !course ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-red-700">Unable to load course details.</p>
            <Button variant="secondary" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {lessons.length === 0 ? (
            <EmptyState
              icon={PlayCircle}
              title="No video lessons yet"
              description="Check the resources and assessments below, or return to the catalog."
              action={
                <Link to={ROUTES.TRAINEE_COURSES}>
                  <Button variant="secondary">Back to catalog</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                <Card>
                  <CardContent className="p-4 sm:p-6">
                    {activeLesson &&
                      (activeLesson.videoUrl ? (
                        (() => {
                          const yt = parseYouTubeUrl(activeLesson.videoUrl);
                          if (yt) {
                            return (
                              <div className="space-y-3">
                                <div className="aspect-video w-full overflow-hidden rounded-[8px] border border-slate-200 bg-slate-950">
                                  <iframe
                                    src={yt.embedUrl}
                                    title={activeLesson.title}
                                    className="h-full w-full"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    referrerPolicy="strict-origin-when-cross-origin"
                                  />
                                </div>
                                <a
                                  href={yt.watchUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-600 hover:text-primary-700"
                                >
                                  <span>Open lecture on YouTube</span>
                                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </a>
                              </div>
                            );
                          }
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-slate-200 bg-surface p-4">
                              <span className="text-sm text-ink-secondary">
                                Recorded lecture hosted externally.
                              </span>
                              <a
                                href={activeLesson.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Button variant="secondary" size="sm" type="button">
                                  <span>Open lecture link</span>
                                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </Button>
                              </a>
                            </div>
                          );
                        })()
                      ) : (
                        <CachedVideoPlayer
                          streamUrl={`${API_BASE}/streams/${courseId}/${activeLessonId}`}
                          accessToken={typeof getAccessToken === 'function' ? getAccessToken() : null}
                          title={activeLesson.title}
                        />
                      ))}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-lg font-semibold text-ink">{activeLesson?.title}</h2>
                        {enrollment && (
                          <p className="mt-1 text-xs text-ink-secondary">
                            Course progress: {enrollment.progressPercent ?? 0}%
                          </p>
                        )}
                      </div>
                      {enrollment && activeLessonId && (
                        <Button
                          variant={completedSet.has(String(activeLessonId)) ? 'secondary' : 'primary'}
                          size="sm"
                          isLoading={progressMutation.isPending}
                          onClick={() =>
                            progressMutation.mutate({
                              lessonId: activeLessonId,
                              completed: !completedSet.has(String(activeLessonId)),
                            })
                          }
                        >
                          {completedSet.has(String(activeLessonId))
                            ? 'Completed'
                            : 'Mark completed'}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {activeLessonId && (
                  <LectureCommentsPanel courseId={courseId} lessonId={activeLessonId} />
                )}
              </div>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Syllabus</CardTitle>
                    {enrollment && (
                      <Badge variant={enrollment.status === 'completed' ? 'active' : 'primary'}>
                        {enrollment.progressPercent ?? 0}%
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {lessons.map((lesson, idx) => {
                    const lid = lesson._id || lesson.id;
                    const isDone = completedSet.has(String(lid));
                    const isCurrent = String(lid) === String(activeLessonId);
                    return (
                      <button
                        key={lid}
                        type="button"
                        onClick={() => setSelectedLessonId(lid)}
                        className={`flex min-h-[44px] w-full items-center gap-3 rounded-[8px] border px-3 py-2 text-left text-sm transition-colors ${
                          isCurrent
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-slate-200 bg-white text-ink hover:bg-slate-50'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" strokeWidth={1.75} />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-ink-secondary" strokeWidth={1.75} />
                        )}
                        <span className="font-medium">
                          {idx + 1}. {lesson.title}
                        </span>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Livestream & Live Chat */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-ink">Livestream &amp; Live Chat</h2>
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <LivestreamEmbed livestream={course.livestream} />
              </div>
              <LiveChatPanel courseId={courseId} />
            </div>
          </div>

          {/* Resources */}
          <Card>
            <CardHeader>
              <CardTitle>Learning Resources</CardTitle>
            </CardHeader>
            <CardContent>
              {resources.length === 0 ? (
                <p className="text-sm text-ink-secondary">No additional resources attached yet.</p>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {resources.map((res) => (
                    <li key={res.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-primary-600" strokeWidth={1.75} aria-hidden="true" />
                        <div>
                          <p className="text-sm font-medium text-ink">{res.title}</p>
                          <p className="text-xs capitalize text-ink-secondary">{res.type}</p>
                        </div>
                      </div>
                      {res.url && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Assessments */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-ink">Assessments</h2>
            {assessments.length === 0 ? (
              <Card>
                <CardContent className="py-6 text-sm text-ink-secondary">
                  No active assessments for this course yet.
                </CardContent>
              </Card>
            ) : (
              assessments.map((assessment) => {
                const aId = assessment.id || assessment._id;
                const currentResult =
                  lastResult?.assessmentId === aId ? lastResult : null;

                return (
                  <Card key={aId}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle>{assessment.title}</CardTitle>
                        <Badge variant="primary">Pass: {assessment.passingScore}%</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {currentResult && (
                        <div
                          role="status"
                          className={`rounded-[8px] border px-4 py-3 text-sm font-medium ${
                            currentResult.passed
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-amber-200 bg-amber-50 text-amber-900'
                          }`}
                        >
                          Score: {currentResult.score}% · {currentResult.passed ? 'Passed' : 'Not passed'}
                        </div>
                      )}

                      {(assessment.questions || []).map((q, qIdx) => {
                        const qId = String(q.id || q._id);
                        const chosen = selectedAnswers[aId]?.[qId];
                        return (
                          <fieldset key={qId} className="space-y-2">
                            <legend className="text-sm font-semibold text-ink">
                              {qIdx + 1}. {q.prompt}
                            </legend>
                            <div className="space-y-2 pt-1">
                              {q.options.map((opt, optIdx) => (
                                <label
                                  key={optIdx}
                                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[8px] border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                                >
                                  <input
                                    type="radio"
                                    name={`q-${aId}-${qId}`}
                                    checked={chosen === optIdx}
                                    onChange={() => handleAnswerSelect(aId, qId, optIdx)}
                                    className="h-4 w-4 accent-primary-600"
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          </fieldset>
                        );
                      })}

                      <Button
                        variant="primary"
                        isLoading={submitAssessmentMutation.isPending}
                        onClick={() => handleSubmitAssessment(assessment)}
                      >
                        Submit assessment
                      </Button>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
export default CoursePlayerPage;
