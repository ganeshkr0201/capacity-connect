import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { updateProfileSchema } from '@shared/schemas/user.schemas';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

export function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, setUser, logoutAll } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.profileMe,
    queryFn: async () => {
      const res = await apiClient.get('/users/me');
      return res.data?.data?.user;
    },
  });

  const profile = data || user;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      firstName: profile?.firstName || '',
      lastName: profile?.lastName || '',
      bio: profile?.bio || '',
      organization: profile?.organization || '',
      designation: profile?.designation || '',
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        bio: profile.bio || '',
        organization: profile.organization || '',
        designation: profile.designation || '',
      });
    }
  }, [profile, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload) => apiClient.patch('/users/me', payload),
    onSuccess: (res) => {
      const updatedUser = res.data?.data?.user;
      if (updatedUser && typeof setUser === 'function') {
        setUser(updatedUser);
      }
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profileMe });
      toast.success('Profile updated.');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to update profile.');
    },
  });

  const onSubmit = (values) => {
    updateMutation.mutate(values);
  };

  return (
    <AppShell title="Your Profile" subtitle="Manage your personal details and active sessions.">
      {isLoading ? (
        <Card>
          <CardContent className="space-y-4 py-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Profile Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="First name"
                    error={errors.firstName?.message}
                    {...register('firstName')}
                  />
                  <Input
                    label="Last name"
                    error={errors.lastName?.message}
                    {...register('lastName')}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Organization"
                    placeholder="Department or organization"
                    error={errors.organization?.message}
                    {...register('organization')}
                  />
                  <Input
                    label="Designation"
                    placeholder="Your role or title"
                    error={errors.designation?.message}
                    {...register('designation')}
                  />
                </div>
                <div>
                  <label htmlFor="profile-bio" className="mb-1.5 block text-sm font-medium text-ink">
                    Bio
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    placeholder="Short summary of your focus areas"
                    className="block w-full rounded-[8px] border border-slate-200 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-secondary/60 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20"
                    {...register('bio')}
                  />
                  {errors.bio?.message && (
                    <p className="mt-1 text-sm text-red-700" role="alert">
                      {errors.bio.message}
                    </p>
                  )}
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>
                    Save changes
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account &amp; Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary">Email</span>
                <span className="font-medium text-ink break-all">{profile?.email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary">Role</span>
                <Badge variant="primary">{profile?.role}</Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-secondary">Status</span>
                <Badge variant={profile?.status}>{profile?.status}</Badge>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <Button variant="danger" className="w-full" onClick={() => logoutAll()}>
                  Sign out of all devices
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
export default ProfilePage;
