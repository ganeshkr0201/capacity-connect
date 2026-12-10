import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Plus, TrendingUp } from 'lucide-react';
import { COMPETENCY_LEVEL } from '@shared/constants/status';
import { ROLES } from '@shared/constants/roles';
import { createCompetencySchema } from '@shared/schemas/competency.schemas';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function ManageCompetenciesPage() {
  useDocumentTitle('Competencies');
  const { user } = useAuth();
  const Shell = user?.role === ROLES.TRAINER ? TrainerShell : AppShell;
  const queryClient = useQueryClient();

  const { data: competencies = [], isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.competencies,
    queryFn: async () => {
      const res = await apiClient.get('/competencies');
      return res.data?.data?.competencies || [];
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createCompetencySchema),
    defaultValues: {
      name: '',
      category: '',
      description: '',
      targetLevel: COMPETENCY_LEVEL.ADVANCED,
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload) => apiClient.post('/competencies', payload),
    onSuccess: () => {
      toast.success('Competency added.');
      reset();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.competencies });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to create competency.');
    },
  });

  return (
    <Shell
      title="Competency Framework"
      subtitle="Define target skill levels used for trainee gap analysis."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>New Competency</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
              className="space-y-4"
              noValidate
            >
              <Input
                label="Competency name"
                placeholder="Hazard Identification"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Category"
                placeholder="Safety"
                error={errors.category?.message}
                {...register('category')}
              />
              <div>
                <label
                  htmlFor="comp-target-level"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Target level
                </label>
                <select
                  id="comp-target-level"
                  className="block min-h-[44px] w-full rounded-[8px] border border-slate-200 bg-white px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20"
                  {...register('targetLevel')}
                >
                  <option value={1}>1 · Foundational</option>
                  <option value={2}>2 · Intermediate</option>
                  <option value={3}>3 · Advanced</option>
                  <option value={4}>4 · Expert</option>
                </select>
              </div>
              <Button type="submit" variant="primary" className="w-full" isLoading={createMutation.isPending}>
                <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Add competency
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {isLoading ? (
            <Card>
              <CardContent className="space-y-3 py-6">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </CardContent>
            </Card>
          ) : isError ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-sm text-red-700">Unable to load competencies.</p>
                <Button variant="secondary" className="mt-4" onClick={() => refetch()}>
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : competencies.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No competencies yet"
              description="Add your first competency to enable trainee gap analysis."
            />
          ) : (
            competencies.map((comp) => (
              <Card key={comp.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <h2 className="text-base font-semibold text-ink">{comp.name}</h2>
                    <p className="text-xs text-ink-secondary">{comp.category}</p>
                  </div>
                  <Badge variant="primary">Target Level {comp.targetLevel}</Badge>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </Shell>
  );
}
export default ManageCompetenciesPage;
