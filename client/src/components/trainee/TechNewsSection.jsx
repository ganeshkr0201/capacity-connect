import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Newspaper, RefreshCw } from 'lucide-react';
import { Button, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import fallbackThumb from '@/assets/samples/course-modules.svg';

function isEnglishTitle(title) {
  if (!title || typeof title !== 'string') return false;
  return !/[^\u0020-\u007E\u2010-\u2026\u00A0\u20AC\u20B9£]/.test(title.trim());
}

function formatRelativeTime(isoDate) {
  if (!isoDate) return '';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function NewsThumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const effectiveSrc = !failed && src ? src : fallbackThumb;

  return (
    <img
      data-testid="news-thumbnail"
      src={effectiveSrc}
      alt={alt}
      width={64}
      height={48}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-12 w-16 shrink-0 rounded-[8px] border border-trainee-border bg-trainee-primary-tint object-cover"
    />
  );
}

export function TechNewsSection() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: QUERY_KEYS.techNews,
    queryFn: async () => {
      const res = await apiClient.get('/news/tech');
      return res.data?.data?.items || [];
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await apiClient.get('/news/tech?refresh=true');
      const items = res.data?.data?.items || [];
      queryClient.setQueryData(QUERY_KEYS.techNews, items);
    } finally {
      setRefreshing(false);
    }
  };

  const items = Array.isArray(data)
    ? data.filter((item) => isEnglishTitle(item?.title)).slice(0, 4)
    : [];

  return (
    <section className="rounded-[12px] border border-trainee-border bg-trainee-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-trainee-ink">News Section</h2>

        <button
          type="button"
          aria-label="Refresh tech news"
          onClick={handleManualRefresh}
          disabled={refreshing}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-trainee-border bg-page text-trainee-muted hover:bg-trainee-primary-tint hover:text-trainee-primary disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-14 w-full rounded-[8px]" />
          <Skeleton className="h-14 w-full rounded-[8px]" />
          <Skeleton className="h-14 w-full rounded-[8px]" />
        </div>
      ) : isError ? (
        <div className="mt-4 rounded-[8px] border border-red-200 bg-red-50 p-4 text-center">
          <p className="text-xs text-red-800">Unable to load tech updates.</p>
          <Button type="button" variant="secondary" size="sm" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-[8px] border border-dashed border-trainee-border bg-page p-6 text-center">
          <Newspaper className="h-8 w-8 text-trainee-muted" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-trainee-muted">No new Blogs / News</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="border-b border-trainee-border pb-3 last:border-b-0 last:pb-0"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3"
              >
                <NewsThumbnail src={item.thumbnailUrl} alt={item.title} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1.5 text-sm font-semibold text-trainee-ink group-hover:text-trainee-primary">
                    <span className="line-clamp-2">{item.title}</span>
                    <ExternalLink
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-trainee-muted group-hover:text-trainee-primary"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                  {item.publishedAt && (
                    <p className="mt-1.5 text-[11px] text-trainee-muted">
                      {formatRelativeTime(item.publishedAt)}
                    </p>
                  )}
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
