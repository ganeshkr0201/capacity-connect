import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Navbar } from '@/components/layout/Navbar.jsx';
import { Footer } from '@/components/landing/Footer.jsx';
import { Card, CardContent, Skeleton } from '@/components/ui';
import { ProfileView } from '@/components/profile/ProfileView.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function TrainerProfilePage() {
  const { id } = useParams();
  const { user, status } = useAuth();
  const isAuthenticated = status === 'authenticated' && Boolean(user);

  const { data: trainer, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.publicTrainerProfile(id),
    queryFn: async () => {
      const res = await apiClient.get(`/public/trainers/${id}`);
      return res.data?.data?.trainer;
    },
    enabled: Boolean(id),
  });

  const fullName = trainer
    ? trainer.name || [trainer.firstName, trainer.lastName].filter(Boolean).join(' ')
    : 'Trainer Profile';
  useDocumentTitle(fullName);

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-ink">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {isLoading ? (
          <Card>
            <CardContent className="space-y-4 py-8">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        ) : isError || !trainer ? (
          <Card>
            <CardContent className="py-8 text-sm text-[#5C6271]">
              {error?.response?.data?.error?.message || 'Trainer profile not found.'}
            </CardContent>
          </Card>
        ) : (
          <ProfileView profile={trainer} isOwner={false} />
        )}
      </main>

      <Footer isAuthenticated={isAuthenticated} userRole={user?.role} />
    </div>
  );
}

export default TrainerProfilePage;
