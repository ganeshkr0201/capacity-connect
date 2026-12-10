import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Eye, EyeOff, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell.jsx';
import { Badge, Button, Card, CardContent, EmptyState, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useDocumentTitle } from '@/hooks/useDocumentTitle.js';
import { useAuth } from '@/context/AuthContext.jsx';

export function AdminBannersPage() {
  useDocumentTitle('Homepage Banners');

  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [order, setOrder] = useState('0');
  const [dragActive, setDragActive] = useState(false);
  const [formError, setFormError] = useState('');

  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : ''),
    [selectedFile]
  );

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const {
    data: banners = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.adminBanners(user?.id),
    queryFn: async () => {
      const res = await apiClient.get('/admin/banners');
      return res.data?.data?.banners || [];
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData) => {
      const res = await apiClient.post('/admin/banners', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data?.data?.banner;
    },
    onSuccess: () => {
      toast.success('Homepage banner uploaded.');
      setSelectedFile(null);
      setTitle('');
      setAltText('');
      setLinkUrl('');
      setOrder('0');
      setFormError('');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminBanners(user?.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.publicBanners });
    },
    onError: (err) => {
      const message =
        err?.response?.data?.error?.message || 'Unable to upload banner image. Please try again.';
      setFormError(message);
      toast.error(message);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => apiClient.patch(`/admin/banners/${id}`, { isActive }),
    onSuccess: (_res, vars) => {
      toast.success(vars.isActive ? 'Banner is now visible on homepage.' : 'Banner hidden.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminBanners(user?.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.publicBanners });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to update banner.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiClient.delete(`/admin/banners/${id}`),
    onSuccess: () => {
      toast.success('Banner deleted.');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminBanners(user?.id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.publicBanners });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.error?.message || 'Unable to delete banner.');
    },
  });

  const handleFilePicked = (file) => {
    setFormError('');
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setFormError('Banner image must be 7 MB or smaller.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer?.files?.[0];
    handleFilePicked(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError('');

    if (!selectedFile) {
      setFormError('Please choose a banner image to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('title', title.trim());
    formData.append('altText', altText.trim() || title.trim());
    formData.append('linkUrl', linkUrl.trim());
    formData.append('order', String(Number(order) || 0));
    formData.append('isActive', 'true');

    uploadMutation.mutate(formData);
  };

  return (
    <AppShell
      title="Homepage Banners"
      subtitle="Upload and manage promotional or announcement banners shown on the homepage slideshow."
    >
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <h2 className="text-lg font-semibold text-ink">Upload New Banner</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Recommended wide landscape image (PNG, JPG, or WebP, up to 7 MB).
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`rounded-[12px] border-2 border-dashed p-6 text-center transition-colors ${
                  dragActive
                    ? 'border-primary-600 bg-primary-50/40'
                    : 'border-slate-300 bg-surface'
                }`}
              >
                <UploadCloud className="mx-auto h-8 w-8 text-primary-600" aria-hidden="true" />
                <label
                  htmlFor="banner-image-input"
                  className="mt-2 block cursor-pointer text-sm font-semibold text-primary-600 hover:underline"
                >
                  Choose banner image (or drag and drop here)
                </label>
                <input
                  id="banner-image-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFilePicked(e.target.files?.[0])}
                  className="sr-only"
                />
                {selectedFile && (
                  <p className="mt-2 text-xs font-medium text-ink">{selectedFile.name}</p>
                )}
              </div>

              {previewUrl && (
                <div className="overflow-hidden rounded-[12px] border border-slate-200 bg-white">
                  <img
                    src={previewUrl}
                    alt="Selected banner preview"
                    className="h-44 w-full object-cover"
                  />
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="banner-title"
                  label="Banner title (optional)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. New Cloud Engineering Cohort"
                />
                <Input
                  id="banner-alt"
                  label="Alt text (optional)"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Accessible description of the banner"
                />
                <Input
                  id="banner-link"
                  label="Click link (optional)"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="/trainee/explore or https://..."
                />
                <Input
                  id="banner-order"
                  label="Display order"
                  type="number"
                  min={0}
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                />
              </div>

              {formError && (
                <p role="alert" className="text-sm font-medium text-red-600">
                  {formError}
                </p>
              )}

              <div className="flex justify-end">
                <Button type="submit" isLoading={uploadMutation.isPending}>
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  Upload Banner
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-ink">Uploaded Banners</h2>
              <span className="text-xs font-medium text-ink-secondary">
                {banners.length} {banners.length === 1 ? 'banner' : 'banners'}
              </span>
            </div>

            {isLoading ? (
              <div className="mt-4 space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : isError ? (
              <div className="mt-4 rounded-[10px] border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p>Unable to load homepage banners.</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-2"
                  onClick={() => refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : banners.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No homepage banners uploaded yet"
                  description="Upload a banner image above to display it in the homepage slideshow."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {banners.map((banner) => (
                  <div
                    key={banner.id}
                    className="flex flex-col gap-4 rounded-[12px] border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={banner.imageUrl}
                        alt={banner.altText || banner.title || 'Homepage banner'}
                        className="h-20 w-36 shrink-0 rounded-[8px] border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-ink">
                            {banner.title || 'Untitled Banner'}
                          </p>
                          <Badge variant={banner.isActive ? 'success' : 'neutral'}>
                            {banner.isActive ? 'Active' : 'Hidden'}
                          </Badge>
                        </div>
                        {banner.linkUrl && (
                          <p className="truncate text-xs text-ink-secondary">
                            Link: {banner.linkUrl}
                          </p>
                        )}
                        <p className="text-xs text-ink-secondary">Order: {banner.order ?? 0}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={toggleMutation.isPending}
                        onClick={() =>
                          toggleMutation.mutate({
                            id: banner.id,
                            isActive: !banner.isActive,
                          })
                        }
                      >
                        {banner.isActive ? (
                          <>
                            <EyeOff className="h-4 w-4" aria-hidden="true" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            Show
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(banner.id)}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

export default AdminBannersPage;
