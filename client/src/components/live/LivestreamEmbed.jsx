import { ExternalLink, Radio, Video } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@/components/ui';

export function LivestreamEmbed({ livestream }) {
  if (!livestream) {
    return (
      <Card>
        <CardContent className="py-6">
          <EmptyState
            icon={Radio}
            title="No livestream scheduled"
            description="Your trainer has not scheduled a live session for this course yet."
          />
        </CardContent>
      </Card>
    );
  }

  const badgeVariant =
    livestream.status === 'live'
      ? 'active'
      : livestream.status === 'ended'
        ? 'neutral'
        : 'primary';

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{livestream.title}</CardTitle>
            {livestream.scheduledAt && (
              <p className="text-xs text-ink-secondary">Scheduled: {livestream.scheduledAt}</p>
            )}
          </div>
          <Badge variant={badgeVariant}>{livestream.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {livestream.embedUrl ? (
          <div className="aspect-video w-full overflow-hidden rounded-[8px] border border-slate-200 bg-slate-950">
            <iframe
              src={livestream.embedUrl}
              title={livestream.title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-[8px] border border-slate-200 bg-surface p-4 text-sm text-ink-secondary">
            <Video className="h-5 w-5 shrink-0 text-primary-600" strokeWidth={1.75} aria-hidden="true" />
            <span>This live session is hosted externally via Google Meet.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {livestream.youtubeUrl && (
            <a
              href={livestream.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              <span>Open stream on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </a>
          )}
          {livestream.meetUrl && (
            <a
              href={livestream.meetUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="secondary" size="sm" type="button">
                <span>Join Google Meet</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
