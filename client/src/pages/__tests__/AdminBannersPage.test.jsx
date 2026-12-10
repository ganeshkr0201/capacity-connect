import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { AdminBannersPage } from '../AdminBannersPage.jsx';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/admin/banners']}>
        <AdminBannersPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('AdminBannersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.URL.createObjectURL = vi.fn(() => 'blob:preview-url');
    global.URL.revokeObjectURL = vi.fn();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: {
        id: 'admin-1',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
  });

  it('lists existing banners, toggles visibility, and deletes a banner', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          banners: [
            {
              id: 'b1',
              title: 'Summer Bootcamp',
              altText: 'Summer Bootcamp banner',
              imageUrl: '/api/v1/banners/images/b1.webp',
              linkUrl: '/trainee/explore',
              order: 1,
              isActive: true,
            },
          ],
        },
      },
    });
    apiClient.patch.mockResolvedValueOnce({
      data: { success: true, data: { banner: { id: 'b1', isActive: false } } },
    });
    apiClient.delete.mockResolvedValueOnce({
      data: { success: true, data: { deleted: true, id: 'b1' } },
    });

    renderPage();

    expect(await screen.findByText('Summer Bootcamp')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /hide/i }));
    await waitFor(() =>
      expect(apiClient.patch).toHaveBeenCalledWith('/admin/banners/b1', { isActive: false })
    );

    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith('/admin/banners/b1'));
  });

  it('uploads a new banner image with title and optional click link', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValue({
      data: { success: true, data: { banners: [] } },
    });
    apiClient.post.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          banner: {
            id: 'b2',
            title: 'AI Cohort',
            imageUrl: '/api/v1/banners/images/b2.webp',
            linkUrl: '/trainee/explore',
            isActive: true,
          },
        },
      },
    });

    renderPage();

    expect(await screen.findByText(/no homepage banners uploaded yet/i)).toBeInTheDocument();
    expect(screen.getByText(/up to 7 MB/i)).toBeInTheDocument();

    // Rejects > 7 MB file
    const hugeFile = new File([new Uint8Array(8 * 1024 * 1024)], 'huge.png', { type: 'image/png' });
    const fileInput = screen.getByLabelText(/banner image/i);
    await user.upload(fileInput, hugeFile);
    expect(await screen.findByText(/Banner image must be 7 MB or smaller/i)).toBeInTheDocument();

    // Accepts <= 7 MB (e.g. 6 MB) file
    const sixMbFile = new File([new Uint8Array(6 * 1024 * 1024)], 'cohort.png', {
      type: 'image/png',
    });
    await user.upload(fileInput, sixMbFile);
    expect(screen.queryByText(/Banner image must be 7 MB or smaller/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/banner title/i), 'AI Cohort');
    await user.type(screen.getByLabelText(/click link/i), '/trainee/explore');
    await user.click(screen.getByRole('button', { name: /upload banner/i }));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/admin/banners',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      );
    });
  });
});
