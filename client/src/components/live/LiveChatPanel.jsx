import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { io } from 'socket.io-client';
import { Send } from 'lucide-react';
import { liveChatMessageSchema } from '@shared/schemas/live.schemas';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { useAuth } from '@/context/AuthContext.jsx';

function resolveSocketOrigin() {
  const apiUrl = import.meta.env.VITE_API_URL || '/api/v1';
  if (/^https?:\/\//i.test(apiUrl)) {
    return new URL(apiUrl).origin;
  }
  return undefined;
}

export function LiveChatPanel({ courseId, title = 'Live Chat' }) {
  const { getAccessToken } = useAuth();
  const [realtimeMessages, setRealtimeMessages] = useState([]);
  const [body, setBody] = useState('');
  const [chatError, setChatError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  const { data: initialMessages, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.courseChat(courseId),
    queryFn: async () => {
      const res = await apiClient.get(`/courses/${courseId}/chat`);
      return res.data?.data?.messages || [];
    },
    enabled: Boolean(courseId),
  });

  const messages = useMemo(() => {
    const base = Array.isArray(initialMessages) ? initialMessages : [];
    const merged = [...base];
    for (const msg of realtimeMessages) {
      if (!merged.some((m) => m.id === msg.id)) {
        merged.push(msg);
      }
    }
    return merged;
  }, [initialMessages, realtimeMessages]);

  useEffect(() => {
    if (!courseId) return undefined;
    const token = typeof getAccessToken === 'function' ? getAccessToken() : null;
    if (!token) return undefined;

    const socket = io(resolveSocketOrigin(), {
      auth: { token },
      withCredentials: true,
    });
    socketRef.current = socket;

    const handleConnect = () => {
      setIsConnected(true);
      socket.emit('chat:join', { courseId }, (ack) => {
        if (ack && !ack.ok) {
          setChatError(ack.message || 'Unable to join live chat.');
        }
      });
    };

    const handleMessage = (incoming) => {
      if (!incoming) return;
      setRealtimeMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
    };

    const handleDisconnect = () => setIsConnected(false);

    socket.on('connect', handleConnect);
    socket.on('chat:message', handleMessage);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('chat:message', handleMessage);
      socket.off('disconnect', handleDisconnect);
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [courseId, getAccessToken]);

  const appendMessage = (msg) => {
    if (!msg) return;
    setRealtimeMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const parsed = liveChatMessageSchema.safeParse({ body });
    if (!parsed.success) {
      setChatError(parsed.error.issues[0]?.message || 'Message cannot be empty.');
      return;
    }

    setChatError('');
    setIsSending(true);
    const socket = socketRef.current;

    if (socket?.connected) {
      socket.emit('chat:send', { courseId, body: parsed.data.body }, (ack) => {
        setIsSending(false);
        if (ack?.ok) {
          appendMessage(ack.message);
          setBody('');
        } else {
          setChatError(ack?.message || 'Unable to send message.');
        }
      });
      return;
    }

    try {
      const res = await apiClient.post(`/courses/${courseId}/chat`, { body: parsed.data.body });
      appendMessage(res.data?.data?.message);
      setBody('');
    } catch (err) {
      setChatError(err?.response?.data?.error?.message || 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{title}</CardTitle>
          <Badge variant={isConnected ? 'active' : 'neutral'}>
            {isConnected ? 'Live' : 'Connecting'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col space-y-4">
        {isLoading ? (
          <Skeleton className="h-48 w-full rounded-[8px]" />
        ) : isError ? (
          <div role="alert" className="rounded-[8px] border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <p>Unable to load live chat history.</p>
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <div className="max-h-64 min-h-[160px] space-y-2 overflow-y-auto rounded-[8px] border border-slate-200 bg-surface p-3">
            {messages.length === 0 ? (
              <p className="text-sm text-ink-secondary">
                No chat messages yet. Say hello to start the live conversation.
              </p>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="rounded-[6px] bg-white px-3 py-2 text-left shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-ink">{msg.authorName}</span>
                    <Badge variant={msg.authorRole === 'trainer' ? 'primary' : 'neutral'}>
                      {msg.authorRole}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-ink">{msg.body}</p>
                </div>
              ))
            )}
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-2">
          {chatError && (
            <p role="alert" className="text-sm text-red-700">
              {chatError}
            </p>
          )}
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                id={`chat-input-${courseId}`}
                label="Chat message"
                value={body}
                onChange={(e) => {
                  setChatError('');
                  setBody(e.target.value);
                }}
                placeholder="Send a message to the live session..."
              />
            </div>
            <Button type="submit" size="sm" isLoading={isSending} disabled={isSending}>
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Send</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
