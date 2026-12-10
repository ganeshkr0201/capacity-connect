import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { OurTrainers } from '../OurTrainers.jsx';
import { apiClient } from '@/lib/api-client.js';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

function renderOurTrainers() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<OurTrainers />} />
          <Route path="/trainers/:id" element={<div>Public Trainer Profile Route</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function makeTrainer(index, overrides = {}) {
  return {
    id: `tr-${index}`,
    name: `Trainer ${index}`,
    firstName: 'Trainer',
    lastName: `${index}`,
    avatarUrl: `https://cdn.example.com/trainer-${index}.jpg`,
    headline: `Specialty ${index}`,
    publishedCoursesCount: index,
    ...overrides,
  };
}

describe('OurTrainers homepage section', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders clean centered trainer cards (<=3) without FrostedFolderLookbook or slide controls, with object-top portrait framing and /trainers/:id navigation', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          trainers: [
            makeTrainer(1, { name: 'Hitesh Choudhary', headline: 'I write Code' }),
            makeTrainer(2, { name: 'Harry Singh', headline: 'Full Stack Educator' }),
          ],
        },
      },
    });

    const { container } = renderOurTrainers();

    expect(await screen.findByText('Hitesh Choudhary')).toBeInTheDocument();
    expect(screen.getByText('Harry Singh')).toBeInTheDocument();
    expect(container.querySelector('.ffl-root')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /previous trainers/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /next trainers/i })).not.toBeInTheDocument();

    const img = screen.getByAltText('Hitesh Choudhary');
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/trainer-1.jpg');
    expect(img).toHaveClass('object-cover', 'object-top');

    await user.click(screen.getByRole('link', { name: /hitesh choudhary/i }));
    expect(await screen.findByText('Public Trainer Profile Route')).toBeInTheDocument();
  });

  it('renders 3 visible cards when >3 trainers exist and supports Previous/Next slide controls and touch swipe', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          trainers: [
            makeTrainer(1),
            makeTrainer(2),
            makeTrainer(3),
            makeTrainer(4),
            makeTrainer(5),
          ],
        },
      },
    });

    renderOurTrainers();

    expect(await screen.findByText('Trainer 1')).toBeInTheDocument();
    expect(screen.getByText('Trainer 2')).toBeInTheDocument();
    expect(screen.getByText('Trainer 3')).toBeInTheDocument();
    expect(screen.queryByText('Trainer 4')).not.toBeInTheDocument();

    const track = screen.getByTestId('our-trainers-carousel');

    // Touch swipe left -> advances to Trainer 2, 3, 4
    fireEvent.touchStart(track, { touches: [{ clientX: 300 }] });
    fireEvent.touchMove(track, { touches: [{ clientX: 180 }] });
    fireEvent.touchEnd(track);

    expect(screen.queryByText('Trainer 1')).not.toBeInTheDocument();
    expect(screen.getByText('Trainer 2')).toBeInTheDocument();
    expect(screen.getByText('Trainer 3')).toBeInTheDocument();
    expect(screen.getByText('Trainer 4')).toBeInTheDocument();

    // Next button -> advances to Trainer 3, 4, 5
    await user.click(screen.getByRole('button', { name: /next trainers/i }));
    expect(screen.getByText('Trainer 5')).toBeInTheDocument();
    expect(screen.queryByText('Trainer 2')).not.toBeInTheDocument();

    // Previous button -> moves back to Trainer 2, 3, 4
    await user.click(screen.getByRole('button', { name: /previous trainers/i }));
    expect(screen.getByText('Trainer 2')).toBeInTheDocument();
    expect(screen.queryByText('Trainer 5')).not.toBeInTheDocument();
  });

  it('uses initials fallback for unsafe or missing avatar URLs and renders empty/retryable error states', async () => {
    const user = userEvent.setup();
    apiClient.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          trainers: [makeTrainer(1, { name: 'Riya Singh', avatarUrl: 'javascript:alert(1)' })],
        },
      },
    });

    const { unmount } = renderOurTrainers();
    expect(await screen.findByText('Riya Singh')).toBeInTheDocument();
    expect(screen.queryByAltText('Riya Singh')).not.toBeInTheDocument();
    unmount();

    apiClient.get.mockRejectedValueOnce(new Error('Network error'));
    renderOurTrainers();
    expect(await screen.findByText(/unable to load trainers/i)).toBeInTheDocument();

    apiClient.get.mockResolvedValueOnce({
      data: { success: true, data: { trainers: [] } },
    });
    await user.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => {
      expect(screen.getByText(/no active trainers listed yet/i)).toBeInTheDocument();
    });
  });
});
