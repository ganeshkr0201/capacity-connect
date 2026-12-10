import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ROLES } from '@capacity-connect/shared';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { TraineeShell } from '@/components/trainee/TraineeShell.jsx';
import { TrainerShell } from '@/components/trainer/TrainerShell.jsx';
import { Card, CardContent, Skeleton } from '@/components/ui';
import { ProfileView } from '@/components/profile/ProfileView.jsx';
import {
  EditAboutModal,
  EditEducationModal,
  EditExperienceModal,
  EditOfficeHoursModal,
  EditProfileModal,
} from '@/components/profile/ProfileEditModals.jsx';
import { PhotoUploadModal } from '@/components/profile/PhotoUploadModal.jsx';
import { useAuth } from '@/context/AuthContext.jsx';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';

function RoleShell({ role, profilePercent, streakDays, title, children }) {
  if (role === ROLES.TRAINEE) {
    return (
      <TraineeShell streakDays={streakDays} profilePercent={profilePercent}>
        {children}
      </TraineeShell>
    );
  }
  if (role === ROLES.TRAINER) {
    return <TrainerShell title={title}>{children}</TrainerShell>;
  }
  return <AppShell title={title}>{children}</AppShell>;
}

export function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, setUser, logoutAll } = useAuth();
  const queryClient = useQueryClient();
  const [activeModal, setActiveModal] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);

  const { data: profile, isLoading, isError } = useQuery({
    queryKey: QUERY_KEYS.profileMe(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/profiles/me');
      return res.data?.data?.profile;
    },
  });

  const syncProfileCache = (updatedProfile, successMessage) => {
    if (updatedProfile) {
      queryClient.setQueryData(QUERY_KEYS.profileMe(user?.id), updatedProfile);
      if (typeof setUser === 'function') {
        setUser((prev) => ({ ...(prev || {}), ...updatedProfile }));
      }
    } else {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profileMe(user?.id) });
    }
    if (successMessage) toast.success(successMessage);
    setActiveModal(null);
    setEditingEntry(null);
  };

  const handleMutationError = (err, fallback) => {
    toast.error(err?.response?.data?.error?.message || fallback);
  };

  const updateProfileMutation = useMutation({
    mutationFn: (payload) => apiClient.patch('/profiles/me', payload),
    onSuccess: (res) => syncProfileCache(res.data?.data?.profile, 'Profile updated.'),
    onError: (err) => handleMutationError(err, 'Unable to update profile.'),
  });

  const uploadPhotoMutation = useMutation({
    mutationFn: (formData) =>
      apiClient.post('/profiles/me/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
    onSuccess: (res) => syncProfileCache(res.data?.data?.profile, 'Profile photo updated.'),
    onError: (err) => handleMutationError(err, 'Unable to upload photo.'),
  });

  const removePhotoMutation = useMutation({
    mutationFn: () => apiClient.delete('/profiles/me/photo'),
    onSuccess: (res) => syncProfileCache(res.data?.data?.profile, 'Profile photo removed.'),
    onError: (err) => handleMutationError(err, 'Unable to remove photo.'),
  });

  const saveTimelineMutation = useMutation({
    mutationFn: ({ type, data, entryId }) => {
      const base = `/profiles/me/${type}`;
      return entryId ? apiClient.patch(`${base}/${entryId}`, data) : apiClient.post(base, data);
    },
    onSuccess: (res) => syncProfileCache(res.data?.data?.profile, 'Saved successfully.'),
    onError: (err) => handleMutationError(err, 'Unable to save entry.'),
  });

  const deleteTimelineMutation = useMutation({
    mutationFn: ({ type, entryId }) => apiClient.delete(`/profiles/me/${type}/${entryId}`),
    onSuccess: (res) => syncProfileCache(res.data?.data?.profile, 'Entry deleted.'),
    onError: (err) => handleMutationError(err, 'Unable to delete entry.'),
  });

  const reorderTimelineMutation = useMutation({
    mutationFn: ({ type, orderedIds }) =>
      apiClient.patch(`/profiles/me/${type}/reorder`, { orderedIds }),
    onSuccess: (res) => syncProfileCache(res.data?.data?.profile, 'Order updated.'),
    onError: (err) => handleMutationError(err, 'Unable to reorder entries.'),
  });

  const activeProfile = profile || user;
  const percent = activeProfile?.completeness?.percentage;
  const streakDays = activeProfile?.stats?.dayStreak ?? 0;

  return (
    <RoleShell
      role={user?.role}
      profilePercent={percent}
      streakDays={streakDays}
      title="Profile"
    >
      {isLoading ? (
        <Card>
          <CardContent className="space-y-4 py-8">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      ) : isError && !activeProfile ? (
        <Card>
          <CardContent className="py-8 text-sm text-red-700">
            Unable to load your profile right now. Please try again.
          </CardContent>
        </Card>
      ) : (
        <>
          <ProfileView
            profile={activeProfile}
            isOwner
            onEditProfile={() => setActiveModal('profile')}
            onChangePhoto={() => setActiveModal('photo')}
            onEditAbout={() => setActiveModal('about')}
            onAddExperience={() => {
              setEditingEntry(null);
              setActiveModal('experience');
            }}
            onEditExperience={(entry) => {
              setEditingEntry(entry);
              setActiveModal('experience');
            }}
            onDeleteExperience={(entry) =>
              deleteTimelineMutation.mutate({ type: 'experience', entryId: entry.id })
            }
            onReorderExperience={(orderedIds) =>
              reorderTimelineMutation.mutate({ type: 'experience', orderedIds })
            }
            onAddEducation={() => {
              setEditingEntry(null);
              setActiveModal('education');
            }}
            onEditEducation={(entry) => {
              setEditingEntry(entry);
              setActiveModal('education');
            }}
            onDeleteEducation={(entry) =>
              deleteTimelineMutation.mutate({ type: 'education', entryId: entry.id })
            }
            onReorderEducation={(orderedIds) =>
              reorderTimelineMutation.mutate({ type: 'education', orderedIds })
            }
            onEditOfficeHours={() => setActiveModal('officeHours')}
            onUpdatePrivacy={(privacyPatch) => updateProfileMutation.mutate(privacyPatch)}
            onLogoutAll={logoutAll}
          />

          {activeModal === 'profile' && (
            <EditProfileModal
              open
              profile={activeProfile}
              isSaving={updateProfileMutation.isPending}
              onSave={(data) => updateProfileMutation.mutate(data)}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'about' && (
            <EditAboutModal
              open
              profile={activeProfile}
              isSaving={updateProfileMutation.isPending}
              onSave={(data) => updateProfileMutation.mutate(data)}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'experience' && (
            <EditExperienceModal
              open
              entry={editingEntry}
              isSaving={saveTimelineMutation.isPending}
              onSave={(data, entryId) =>
                saveTimelineMutation.mutate({ type: 'experience', data, entryId })
              }
              onClose={() => {
                setActiveModal(null);
                setEditingEntry(null);
              }}
            />
          )}

          {activeModal === 'education' && (
            <EditEducationModal
              open
              entry={editingEntry}
              isSaving={saveTimelineMutation.isPending}
              onSave={(data, entryId) =>
                saveTimelineMutation.mutate({ type: 'education', data, entryId })
              }
              onClose={() => {
                setActiveModal(null);
                setEditingEntry(null);
              }}
            />
          )}

          {activeModal === 'officeHours' && (
            <EditOfficeHoursModal
              open
              officeHours={activeProfile?.officeHours}
              isSaving={updateProfileMutation.isPending}
              onSave={(data) => updateProfileMutation.mutate(data)}
              onClose={() => setActiveModal(null)}
            />
          )}

          {activeModal === 'photo' && (
            <PhotoUploadModal
              open
              hasPhoto={Boolean(activeProfile?.photoUrl)}
              isUploading={uploadPhotoMutation.isPending || removePhotoMutation.isPending}
              onUpload={(formData) => uploadPhotoMutation.mutate(formData)}
              onRemove={() => removePhotoMutation.mutate()}
              onClose={() => setActiveModal(null)}
            />
          )}
        </>
      )}
    </RoleShell>
  );
}
