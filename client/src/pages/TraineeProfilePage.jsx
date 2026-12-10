import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ROLES } from '@capacity-connect/shared';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { Card, CardContent, Skeleton } from '@/components/ui';
import { ProfileView } from '@/components/profile/ProfileView.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

function ViewerShell({ role, children }) {
  if (role === ROLES.TRAINEE) {
    return <TraineeShell>{children}</TraineeShell>;
  }
  if (role === ROLES.TRAINER) {
    return <TrainerShell title="Trainee Profile">{children}</TrainerShell>;
  }
  return <AppShell title="Trainee Profile">{children}</AppShell>;
}

export function TraineeProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data: trainee, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.traineeProfile(id),
    queryFn: async () => {
      const res = await apiClient.get(`/trainees/${id}`);
      return res.data?.data?.trainee;
    },
    enabled: Boolean(id),
  });

  const fullName = trainee
    ? [trainee.firstName, trainee.lastName].filter(Boolean).join(' ')
    : 'Trainee Profile';
  useDocumentTitle(fullName);

  return (
    <ViewerShell role={user?.role}>
      {isLoading ? (
        <Card>
          <CardContent className="space-y-4 py-8">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      ) : isError || !trainee ? (
        <Card>
          <CardContent className="py-8 text-sm text-[#5C6271]">
            {error?.response?.data?.error?.message ||
              'You do not have permission to view this trainee profile.'}
          </CardContent>
        </Card>
      ) : (
        <ProfileView profile={trainee} isOwner={false} />
      )}
    </ViewerShell>
  );
}
