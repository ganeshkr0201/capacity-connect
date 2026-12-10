import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BannerSlideshow } from '../BannerSlideshow.jsx';
import { apiClient } from '@/lib/api-client.js';

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

function renderSlideshow() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <BannerSlideshow />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('BannerSlideshow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('cycles through admin-uploaded banners every 3.5 seconds, pauses on hover, and supports manual controls', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          banners: [
            {
              id: 'b1',
              title: 'First Announcement',
              altText: 'First banner',
              imageUrl: '/api/v1/banners/images/b1.webp',
              linkUrl: '/trainee/explore',
            },
            {
              id: 'b2',
              title: 'Second Announcement',
              altText: 'Second banner',
              imageUrl: '/api/v1/banners/images/b2.webp',
              linkUrl: 'https://capacityconnect.in/events',
            },
          ],
        },
      },
    });

    renderSlideshow();

    const firstImg = await screen.findByAltText('First banner');
    expect(firstImg).toBeInTheDocument();
    expect(firstImg).toHaveClass('h-full', 'w-full', 'object-cover', 'object-center');
    expect(firstImg).toHaveAttribute('loading', 'eager');
    expect(firstImg).toHaveAttribute('decoding', 'async');
    expect(firstImg.parentElement).toHaveClass('aspect-[21/9]');
    expect(firstImg.parentElement.className).not.toMatch(/\bh-\[/);

    // Auto-advances at 3500ms
    act(() => {
      vi.advanceTimersByTime(3500);
    });
    expect(screen.getByAltText('Second banner')).toBeInTheDocument();

    // Pause on hover prevents advancing
    const region = screen.getByRole('region', { name: /homepage highlights/i });
    fireEvent.mouseEnter(region);
    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.getByAltText('Second banner')).toBeInTheDocument();

    // Resume on mouseLeave
    fireEvent.mouseLeave(region);
    act(() => {
      vi.advanceTimersByTime(3500);
    });
    expect(screen.getByAltText('First banner')).toBeInTheDocument();

    // Manual next button & indicator dot
    fireEvent.click(screen.getByRole('button', { name: /next banner/i }));
    expect(screen.getByAltText('Second banner')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /go to slide 1/i }));
    expect(screen.getByAltText('First banner')).toBeInTheDocument();
  });

  it('renders a clean branded fallback slide when zero custom banners are uploaded', async () => {
    apiClient.get.mockResolvedValue({
      data: { success: true, data: { banners: [] } },
    });

    renderSlideshow();

    expect(
      await screen.findByText(/upskill with structured competency pathways/i)
    ).toBeInTheDocument();
  });

  it('redirects to the course page (/trainee/explore) when clicking a banner without a custom linkUrl', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          banners: [
            {
              id: 'b-default-link',
              title: 'Featured Course Banner',
              altText: 'Featured Course Banner',
              imageUrl: '/api/v1/banners/images/b-default.png',
              linkUrl: null,
            },
          ],
        },
      },
    });

    renderSlideshow();

    const img = await screen.findByAltText('Featured Course Banner');
    const link = img.closest('a');
    expect(link).not.toBeNull();
    expect(link).toHaveAttribute('href', '/trainee/explore');
  });
});
