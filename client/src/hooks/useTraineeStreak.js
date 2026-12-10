import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useAuth } from '@/context/AuthContext.jsx';

export function useTraineeStreak() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: QUERY_KEYS.traineeOverviewMeta(user?.id),
    queryFn: async () => {
      try {
        const res = await apiClient.get('/trainee/overview-meta');
        return res.data?.data || {};
      } catch {
        return {};
      }
    },
    staleTime: 30 * 1000,
  });

  return data?.streakDays ?? 0;
}
