import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { TrendingUp } from 'lucide-react';
import { COMPETENCY_LEVEL } from '@shared/constants/status';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { getCoursePlayerRoute } from '@/config/routes.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

const LEVEL_LABELS = {
  0: 'Not assessed',
  [COMPETENCY_LEVEL.FOUNDATIONAL]: '1 · Foundational',
  [COMPETENCY_LEVEL.INTERMEDIATE]: '2 · Intermediate',
  [COMPETENCY_LEVEL.ADVANCED]: '3 · Advanced',
  [COMPETENCY_LEVEL.EXPERT]: '4 · Expert',
};

const GAP_BADGE_STYLES = {
  gap: 'border-orange-200 bg-orange-50 text-[#C2410C]',
  developing: 'border-amber-200 bg-amber-50 text-[#D99A00]',
  proficient: 'border-teal-200 bg-teal-50 text-[#0F8A7B]',
  advanced: 'border-primary-200 bg-primary-50 text-primary-600',
};

export function TraineeCompetenciesPage() {
  useDocumentTitle('Skill Gaps & Competencies');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.myGapAnalysis,
    queryFn: async () => {
      const res = await apiClient.get('/competencies/gap-analysis/me');
      return res.data?.data || { summary: { totalCompetencies: 0, gapsCount: 0, proficientCount: 0 }, items: [] };
    },
  });

  const updateLevelMutation = useMutation({
    mutationFn: ({ competencyId, currentLevel }) =>
      apiClient.patch(`/competencies/me/${competencyId}`, { currentLevel }),
    onSuccess: () => {
      toast.success('Competency level updated.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myGapAnalysis });
    },
    onError: () => toast.error('Unable to update competency level.'),
  });

  const summary = data?.summary || { totalCompetencies: 0, gapsCount: 0, proficientCount: 0 };
  const items = data?.items || [];

  return (
    <AppShell
      title="Competency & Gap Analysis"
      subtitle="Track your current proficiency levels and view courses that close open skill gaps."
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full rounded-[12px]" />
          <Skeleton className="h-40 w-full rounded-[12px]" />
        </div>
      ) : isError ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-sm text-red-700">Unable to load gap analysis.</p>
            <Button variant="secondary" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
                  Tracked Competencies
                </p>
                <p className="mt-2 text-2xl font-bold text-ink">{summary.totalCompetencies}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
                  Open Gaps
                </p>
                <p className="mt-2 text-2xl font-bold text-[#C2410C]">{summary.gapsCount}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary">
                  Target Met
                </p>
                <p className="mt-2 text-2xl font-bold text-[#0F8A7B]">{summary.proficientCount}</p>
              </CardContent>
            </Card>
          </div>

          {items.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No competencies defined yet"
              description="Once trainers or administrators define competencies, your skill-gap map will appear here."
            />
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const comp = item.competency;
                return (
                  <Card key={comp.id}>
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <CardTitle>{comp.name}</CardTitle>
                          <p className="mt-1 text-xs text-ink-secondary">
                            {comp.category} · Target: {LEVEL_LABELS[item.targetLevel]}
                          </p>
                        </div>
                        <Badge className={GAP_BADGE_STYLES[item.status] || ''}>
                          {item.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <label
                          htmlFor={`comp-level-${comp.id}`}
                          className="text-sm font-medium text-ink"
                        >
                          Current level for {comp.name}
                        </label>
                        <select
                          id={`comp-level-${comp.id}`}
                          aria-label={`Current level for ${comp.name}`}
                          value={item.currentLevel || ''}
                          disabled={updateLevelMutation.isPending}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            if (next >= 1) {
                              updateLevelMutation.mutate({
                                competencyId: comp.id,
                                currentLevel: next,
                              });
                            }
                          }}
                          className="min-h-[44px] rounded-[8px] border border-slate-200 bg-white px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20"
                        >
                          <option value="" disabled>
                            Select level
                          </option>
                          <option value={1}>1 · Foundational</option>
                          <option value={2}>2 · Intermediate</option>
                          <option value={3}>3 · Advanced</option>
                          <option value={4}>4 · Expert</option>
                        </select>
                      </div>

                      {item.recommendedCourses?.length > 0 && (
                        <div className="rounded-[8px] border border-slate-200 bg-surface p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-primary-600">
                            Recommended to close gap
                          </p>
                          <ul className="mt-2 space-y-2">
                            {item.recommendedCourses.map((course) => (
                              <li
                                key={course.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-sm"
                              >
                                <div>
                                  <span className="font-medium text-ink">{course.title}</span>
                                  <p className="text-xs text-ink-secondary">{course.reason}</p>
                                </div>
                                <Link
                                  to={getCoursePlayerRoute(course.id)}
                                  className="text-xs font-semibold text-primary-600 hover:text-primary-700"
                                >
                                  Open course
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
export default TraineeCompetenciesPage;
