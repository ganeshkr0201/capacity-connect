import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, Award, Lock } from 'lucide-react';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { Button, Card, CardContent, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { getTraineeCertificateRoute, getTraineeLearnRoute } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useTraineeStreak } from '@/hooks/useTraineeStreak.js';
import { useAuth } from '@/context/AuthContext.jsx';

export function TraineeExamPage() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const streakDays = useTraineeStreak();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState({});
  const [attemptResult, setAttemptResult] = useState(null);

  const { data: learnData, isLoading: loadingCourse } = useQuery({
    queryKey: QUERY_KEYS.learnState(courseId, user?.id),
    queryFn: async () => {
      const res = await apiClient.get(`/trainee/learn/${courseId}/state`);
      return res.data?.data;
    },
    enabled: Boolean(courseId),
  });

  const {
    data: assessmentPayload,
    isLoading: loadingAssessments,
    isError,
  } = useQuery({
    queryKey: QUERY_KEYS.courseAssessments(courseId),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${courseId}/assessments`);
      return res.data?.data;
    },
    enabled: Boolean(courseId),
  });

  const { data: certStatus } = useQuery({
    queryKey: ['trainee', 'certificate-status', courseId],
    queryFn: async () => {
      const res = await apiClient.get(`/trainee/certificates/${courseId}/status`);
      return res.data?.data?.status || null;
    },
    enabled: Boolean(courseId),
  });

  const course = learnData?.course || null;
  const assessments = assessmentPayload?.assessments || [];
  const activeAssessment = assessments[0] || null;
  const completion = assessmentPayload?.courseCompletion || certStatus || {};
  const totalLessons = completion.totalLessons ?? 0;
  const lessonsCompleted = completion.lessonsCompleted ?? 0;
  const allLessonsCompleted =
    completion.allLessonsCompleted ?? (totalLessons === 0 || lessonsCompleted >= totalLessons);

  useDocumentTitle(activeAssessment?.title ? `${activeAssessment.title} — Exam` : 'Course Exam');

  const submitMutation = useMutation({
    mutationFn: ({ assessmentId, payloadAnswers }) =>
      apiClient.post(`/assessments/${assessmentId}/submit`, { answers: payloadAnswers }),
    onSuccess: (res) => {
      const data = res.data?.data;
      setAttemptResult(data);
      queryClient.invalidateQueries({ queryKey: ['trainee', 'certificate-status', courseId] });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.learnState(courseId, user?.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.courseAssessments(courseId) });
      if (data?.passed) {
        toast.success(`Passed with ${data.score}%!`);
      } else {
        toast.error(`Scored ${data?.score ?? 0}%. At least 80% is required to pass.`);
      }
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to submit exam.');
    },
  });

  const passMark = Math.max(80, activeAssessment?.passingScore || 80);

  return (
    <TraineeShell streakDays={streakDays}>
      <div className="space-y-6">
        <div className="no-print flex items-center gap-3">
          <Link
            to={getTraineeLearnRoute(courseId, 'start')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-trainee-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to {course?.title || 'Course'}</span>
          </Link>
        </div>

        {loadingCourse || loadingAssessments ? (
          <Card>
            <CardContent className="space-y-4 py-8">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        ) : isError ? (
          <Card>
            <CardContent className="py-8 text-sm text-red-700">
              Unable to load the course exam right now.
            </CardContent>
          </Card>
        ) : !allLessonsCompleted && totalLessons > 0 ? (
          <Card>
            <CardContent className="space-y-4 py-8 text-center">
              <Lock className="mx-auto h-8 w-8 text-trainee-primary" aria-hidden="true" />
              <h1 className="text-xl font-bold text-trainee-ink">Final Exam Locked</h1>
              <p className="text-sm text-trainee-muted">
                Complete all course modules before taking the exam. ({lessonsCompleted} of{' '}
                {totalLessons} lessons completed)
              </p>
              <Link to={getTraineeLearnRoute(courseId, 'start')}>
                <Button type="button" variant="primary">
                  Continue Learning
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : !activeAssessment ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-trainee-muted">
              No exam has been published for this course yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <section className="no-print rounded-[12px] border border-trainee-border bg-trainee-surface p-6 space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-trainee-ink">{activeAssessment.title}</h1>
                <p className="mt-1 text-sm text-trainee-muted">
                  Minimum {passMark}% score required to pass and unlock your certificate.
                </p>
              </div>

              <div className="space-y-4">
                {(activeAssessment.questions || []).map((q, qIdx) => {
                  const qId = String(q.id || q._id);
                  return (
                    <fieldset
                      key={qId}
                      className="rounded-[10px] border border-trainee-border bg-page p-4 space-y-2"
                    >
                      <legend className="text-sm font-semibold text-trainee-ink">
                        {qIdx + 1}. {q.prompt}
                      </legend>
                      <div className="space-y-1.5">
                        {(q.options || []).map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className="flex cursor-pointer items-center gap-2.5 text-sm text-trainee-ink"
                          >
                            <input
                              type="radio"
                              name={`exam-q-${qId}`}
                              checked={answers[qId] === optIdx}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [qId]: optIdx }))
                              }
                              className="h-4 w-4 accent-[#283987]"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  );
                })}
              </div>

              {attemptResult && (
                <div
                  role="status"
                  className={`rounded-[10px] border p-4 text-sm font-medium ${
                    attemptResult.passed
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-900'
                  }`}
                >
                  Score: {attemptResult.score}% —{' '}
                  {attemptResult.passed
                    ? 'Passed! Your certificate is unlocked on the certificate page.'
                    : `Below ${passMark}% pass threshold. Review your answers and retake the exam.`}
                  {attemptResult.passed && (
                    <div className="mt-3">
                      <Link to={getTraineeCertificateRoute(courseId)}>
                        <Button type="button" variant="primary" size="sm">
                          <Award className="h-4 w-4" aria-hidden="true" />
                          View &amp; Download Certificate
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                {attemptResult && !attemptResult.passed && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setAnswers({});
                      setAttemptResult(null);
                    }}
                  >
                    Retake Exam
                  </Button>
                )}
                <Button
                  type="button"
                  isLoading={submitMutation.isPending}
                  disabled={
                    Object.keys(answers).length < (activeAssessment.questions?.length || 1)
                  }
                  onClick={() =>
                    submitMutation.mutate({
                      assessmentId: activeAssessment.id,
                      payloadAnswers: Object.entries(answers).map(
                        ([questionId, selectedOptionIndex]) => ({
                          questionId,
                          selectedOptionIndex,
                        })
                      ),
                    })
                  }
                >
                  Submit Exam
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>
    </TraineeShell>
  );
}
export default TraineeExamPage;
