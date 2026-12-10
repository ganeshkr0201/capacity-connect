import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { parseYouTubeUrl } from '@shared/utils/url';
import { Button } from '@/components/ui';

function formatTime(secs) {
  const s = Math.max(0, Math.floor(secs || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function VideoLessonPlayer({
  src,
  videoUrl,
  title,
  initialPositionSeconds = 0,
  durationSeconds = 0,
  isCompleted = false,
  isSaving = false,
  onProgress,
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const lastReportedRef = useRef(0);
  const watchedAccumulatorRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialPositionSeconds);
  const [duration, setDuration] = useState(durationSeconds);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);

  const yt = videoUrl ? parseYouTubeUrl(videoUrl) : null;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || initialPositionSeconds <= 0) return;
    if (Number.isFinite(vid.duration) && initialPositionSeconds < vid.duration) {
      vid.currentTime = initialPositionSeconds;
    }
  }, [initialPositionSeconds, src]);

  const flushProgress = (pos, dur) => {
    const delta = Math.round(watchedAccumulatorRef.current);
    watchedAccumulatorRef.current = 0;
    if (typeof onProgress === 'function') {
      onProgress({
        positionSeconds: Math.round(pos || 0),
        watchedSecondsDelta: delta,
        durationSeconds: Math.round(dur || duration || 0),
      });
    }
  };

  const togglePlay = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      try {
        await vid.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      vid.pause();
      setPlaying(false);
      flushProgress(vid.currentTime, vid.duration);
    }
  };

  const seekBy = (delta) => {
    const vid = videoRef.current;
    if (!vid) return;
    const next = Math.max(0, Math.min(vid.duration || duration || 0, vid.currentTime + delta));
    vid.currentTime = next;
    setCurrentTime(next);
  };

  const handleSeek = (e) => {
    const val = Number(e.target.value);
    const vid = videoRef.current;
    if (vid) vid.currentTime = val;
    setCurrentTime(val);
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (vid) vid.muted = !muted;
    setMuted(!muted);
  };

  const changeSpeed = (rate) => {
    const vid = videoRef.current;
    if (vid) vid.playbackRate = rate;
    setPlaybackRate(rate);
    setSpeedMenuOpen(false);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      el.requestFullscreen?.();
    }
  };

  const handleMarkWatched = () => {
    const effectiveDur = Math.round(duration || durationSeconds || 60);
    onProgress?.({
      positionSeconds: effectiveDur,
      watchedSecondsDelta: effectiveDur,
      durationSeconds: effectiveDur,
      completed: true,
    });
  };

  if (yt) {
    return (
      <div className="space-y-3">
        <div className="aspect-video w-full overflow-hidden rounded-[12px] border border-trainee-border bg-slate-950">
          <iframe
            src={yt.embedUrl}
            title={title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-trainee-muted">
            {isCompleted ? 'Lecture completed' : 'Watch lecture or mark completed when finished'}
          </span>
          <Button
            type="button"
            size="sm"
            variant={isCompleted ? 'secondary' : 'primary'}
            disabled={isCompleted || isSaving}
            isLoading={isSaving}
            onClick={handleMarkWatched}
          >
            {isCompleted ? 'Completed' : 'Mark lecture watched'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="overflow-hidden rounded-[12px] border border-trainee-border bg-slate-950"
      >
      <div className="aspect-video w-full bg-slate-950">
        <video
          ref={videoRef}
          src={src}
          aria-label={title}
          className="h-full w-full"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration || durationSeconds;
            setDuration(dur);
            if (initialPositionSeconds > 0 && initialPositionSeconds < dur) {
              e.currentTarget.currentTime = initialPositionSeconds;
            }
          }}
          onTimeUpdate={(e) => {
            const now = e.currentTarget.currentTime;
            const diff = Math.max(0, now - lastReportedRef.current);
            if (diff > 0 && diff < 3) {
              watchedAccumulatorRef.current += diff;
            }
            lastReportedRef.current = now;
            setCurrentTime(now);
            if (watchedAccumulatorRef.current >= 5) {
              flushProgress(now, e.currentTarget.duration || duration);
            }
          }}
          onEnded={(e) => {
            setPlaying(false);
            const dur = Math.round(e.currentTarget.duration || duration || durationSeconds || 60);
            const delta = Math.max(0, Math.round(watchedAccumulatorRef.current));
            watchedAccumulatorRef.current = 0;
            onProgress?.({
              positionSeconds: dur,
              watchedSecondsDelta: delta,
              durationSeconds: dur,
              completed: true,
            });
          }}
        />
      </div>

      {/* Custom accessible controls */}
      <div className="space-y-2 bg-trainee-ink px-4 py-3 text-white">
        <input
          type="range"
          aria-label="Seek video"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={handleSeek}
          className="h-1.5 w-full cursor-pointer accent-trainee-primary"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={playing ? 'Pause' : 'Play'}
              onClick={togglePlay}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label="Back 10s"
              onClick={() => seekBy(-10)}
              className="inline-flex h-8 items-center gap-1 rounded-[6px] px-2 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>10s</span>
            </button>
            <button
              type="button"
              aria-label="Forward 10s"
              onClick={() => seekBy(10)}
              className="inline-flex h-8 items-center gap-1 rounded-[6px] px-2 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>10s</span>
            </button>
            <span className="ml-2 font-mono text-[11px] text-white/80">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              aria-label={muted ? 'Unmute' : 'Mute'}
              onClick={toggleMute}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] hover:bg-white/10"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Playback speed"
                onClick={() => setSpeedMenuOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] px-2 hover:bg-white/10"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>{playbackRate}x</span>
              </button>
              {speedMenuOpen && (
                <div className="absolute bottom-full right-0 mb-1 rounded-[8px] border border-white/15 bg-trainee-ink p-1 shadow-lg">
                  {[1, 1.25, 1.5, 2].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => changeSpeed(rate)}
                      className="block w-full rounded-[4px] px-3 py-1 text-left text-xs hover:bg-white/10"
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Fullscreen"
              onClick={toggleFullscreen}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] hover:bg-white/10"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-trainee-muted">
          {isCompleted ? 'Lecture completed' : 'Finish watching or mark lecture watched'}
        </span>
        <Button
          type="button"
          size="sm"
          variant={isCompleted ? 'secondary' : 'primary'}
          disabled={isCompleted || isSaving}
          isLoading={isSaving}
          onClick={handleMarkWatched}
        >
          {isCompleted ? 'Completed' : 'Mark lecture watched'}
        </Button>
      </div>
    </div>
  );
}
