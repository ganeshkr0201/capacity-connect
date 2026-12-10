import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ROLES } from '@shared/constants/roles';
import { apiClient } from '@/lib/api-client.js';
import * as AuthContextModule from '@/context/AuthContext.jsx';
import { LivestreamEmbed } from '../LivestreamEmbed.jsx';
import { LectureCommentsPanel } from '../LectureCommentsPanel.jsx';
import { LiveChatPanel } from '../LiveChatPanel.jsx';

const { mockSocket, mockIo } = vi.hoisted(() => {
  const handlers = {};
  const sock = {
    connected: true,
    on: vi.fn((event, cb) => {
      handlers[event] = cb;
    }),
    off: vi.fn((event) => {
      delete handlers[event];
    }),
    emit: vi.fn((event, payload, ack) => {
      if (event === 'chat:send' && typeof ack === 'function') {
        ack({
          ok: true,
          message: {
            id: 'm-live-1',
            authorName: 'Asha Rao',
            authorRole: 'trainee',
            body: payload.body,
            createdAt: new Date().toISOString(),
          },
        });
      } else if (typeof ack === 'function') {
        ack({ ok: true });
      }
    }),
    disconnect: vi.fn(),
    __trigger: (event, data) => handlers[event]?.(data),
  };
  return { mockSocket: sock, mockIo: vi.fn(() => sock) };
});

vi.mock('socket.io-client', () => ({
  io: mockIo,
}));

vi.mock('@/lib/api-client.js', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

function renderWithQuery(ui) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Live Portal Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u1', firstName: 'Asha', lastName: 'Rao', role: ROLES.TRAINEE },
      getAccessToken: () => 'test-access-token',
    });
  });

  describe('LivestreamEmbed', () => {
    it('renders responsive YouTube iframe and external Google Meet link when configured', () => {
      render(
        <LivestreamEmbed
          livestream={{
            title: 'Live Safety Briefing',
            embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            meetUrl: 'https://meet.google.com/abc-defg-hij',
            status: 'live',
          }}
        />
      );

      const iframe = screen.getByTitle('Live Safety Briefing');
      expect(iframe.tagName).toBe('IFRAME');
      expect(iframe).toHaveAttribute('src', 'https://www.youtube.com/embed/dQw4w9WgXcQ');
      expect(iframe).toHaveAttribute('referrerPolicy', 'strict-origin-when-cross-origin');

      const meetLink = screen.getByRole('link', { name: /join google meet/i });
      expect(meetLink).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
      expect(meetLink).toHaveAttribute('target', '_blank');
      expect(meetLink).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('renders empty state when no livestream is configured', () => {
      render(<LivestreamEmbed livestream={null} />);
      expect(screen.getByText(/no livestream scheduled/i)).toBeInTheDocument();
    });
  });

  describe('LectureCommentsPanel', () => {
    it('loads and posts persistent lecture comments', async () => {
      const user = userEvent.setup();
      apiClient.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            comments: [
              {
                id: 'c1',
                authorName: 'Vikram Sen',
                authorRole: ROLES.TRAINER,
                body: 'Welcome to Lecture 1!',
                createdAt: new Date().toISOString(),
              },
            ],
          },
        },
      });
      apiClient.post.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            comment: {
              id: 'c2',
              authorName: 'Asha Rao',
              authorRole: ROLES.TRAINEE,
              body: 'Very helpful!',
              createdAt: new Date().toISOString(),
            },
          },
        },
      });

      renderWithQuery(<LectureCommentsPanel courseId="course-1" lessonId="lesson-1" />);

      expect(await screen.findByText('Welcome to Lecture 1!')).toBeInTheDocument();

      const input = screen.getByLabelText(/add a comment/i);
      await user.type(input, 'Very helpful!');
      await user.click(screen.getByRole('button', { name: /post comment/i }));

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/courses/course-1/lectures/lesson-1/comments', {
          body: 'Very helpful!',
        });
      });
    });

    it('shows error state when comments fail to load', async () => {
      apiClient.get.mockRejectedValueOnce(new Error('Network error'));
      renderWithQuery(<LectureCommentsPanel courseId="course-1" lessonId="lesson-1" />);
      expect(await screen.findByRole('alert')).toHaveTextContent(/unable to load comments/i);
    });
  });

  describe('LiveChatPanel', () => {
    it('loads chat history, joins room, sends via socket, and renders incoming real-time messages', async () => {
      const user = userEvent.setup();
      apiClient.get.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            messages: [
              {
                id: 'm0',
                authorName: 'Vikram Sen',
                authorRole: ROLES.TRAINER,
                body: 'Stream starting shortly',
                createdAt: new Date().toISOString(),
              },
            ],
          },
        },
      });

      renderWithQuery(<LiveChatPanel courseId="course-1" />);

      expect(await screen.findByText('Stream starting shortly')).toBeInTheDocument();
      expect(mockIo).toHaveBeenCalled();

      mockSocket.__trigger('connect');
      expect(mockSocket.emit).toHaveBeenCalledWith(
        'chat:join',
        { courseId: 'course-1' },
        expect.any(Function)
      );

      mockSocket.__trigger('chat:message', {
        id: 'm1',
        authorName: 'Priya Nair',
        authorRole: ROLES.TRAINEE,
        body: 'Loud and clear!',
        createdAt: new Date().toISOString(),
      });
      expect(await screen.findByText('Loud and clear!')).toBeInTheDocument();

      await user.type(screen.getByLabelText(/chat message/i), 'Thanks!');
      await user.click(screen.getByRole('button', { name: /send/i }));

      await waitFor(() => {
        expect(mockSocket.emit).toHaveBeenCalledWith(
          'chat:send',
          { courseId: 'course-1', body: 'Thanks!' },
          expect.any(Function)
        );
      });
      expect(await screen.findByText('Thanks!')).toBeInTheDocument();
    });
  });
});
