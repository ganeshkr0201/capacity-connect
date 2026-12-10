import { Link, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Lock } from 'lucide-react';
import { CertificateCard } from '@/components/trainee/CertificateCard.jsx';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { Button, Card, CardContent, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { getTraineeExamRoute, getTraineeLearnRoute } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useTraineeStreak } from '@/hooks/useTraineeStreak.js';

export function TraineeCertificatePage() {
  const { courseId } = useParams();
  const streakDays = useTraineeStreak();
  const queryClient = useQueryClient();

  const {
    data: certStatus,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['trainee', 'certificate-status', courseId],
    queryFn: async () => {
      const res = await apiClient.get(`/trainee/certificates/${courseId}/status`);
      return res.data?.data?.status || null;
    },
    enabled: Boolean(courseId),
  });

  const isUnlocked =
    Boolean(certStatus?.eligible) &&
    (certStatus?.bestScore ?? 0) >= 80 &&
    Boolean(certStatus?.certificate);

  useDocumentTitle(
    isUnlocked && certStatus?.certificate?.courseTitle
      ? `${certStatus.certificate.courseTitle} — Certificate`
      : 'Course Certificate'
  );

  return (
    <TraineeShell streakDays={streakDays}>
      <div className="space-y-6">
        <div className="no-print flex flex-wrap items-center gap-4">
          <Link
            to={getTraineeLearnRoute(courseId, 'start')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-trainee-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Course</span>
          </Link>
          <Link
            to={getTraineeExamRoute(courseId)}
            className="text-sm font-medium text-trainee-muted hover:text-trainee-ink hover:underline"
          >
            Final Exam
          </Link>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="space-y-4 py-8">
              <Skeleton className="h-8 w-1/3" />
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        ) : isError ? (
          <Card>
            <CardContent className="py-8 text-sm text-red-700">
              Unable to verify certificate eligibility right now.
            </CardContent>
          </Card>
        ) : !isUnlocked ? (
          <Card>
            <CardContent className="space-y-4 py-10 text-center">
              <Lock className="mx-auto h-8 w-8 text-trainee-primary" aria-hidden="true" />
              <h1 className="text-xl font-bold text-trainee-ink">Certificate Locked</h1>
              <p className="mx-auto max-w-md text-sm text-trainee-muted">
                Complete all course modules and pass the final exam with at least 80% to access and
                download your certificate.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link to={getTraineeExamRoute(courseId)}>
                  <Button type="button" variant="primary">
                    Go to Final Exam
                  </Button>
                </Link>
                <Link to={getTraineeLearnRoute(courseId, 'start')}>
                  <Button type="button" variant="secondary">
                    Back to Course
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <CertificateCard
            certificate={certStatus.certificate}
            courseId={courseId}
            onSignatureSaved={() =>
              queryClient.invalidateQueries({
                queryKey: ['trainee', 'certificate-status', courseId],
              })
            }
          />
        )}
      </div>
    </TraineeShell>
  );
}

export default TraineeCertificatePage;
