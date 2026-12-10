import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { Button, Skeleton } from '@/components/ui';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { getTrainerProfileRoute } from '@/config/routes.js';
import { apiClient } from '@/lib/api-client.js';

const SWIPE_THRESHOLD_PX = 40;
const VISIBLE_COUNT = 3;

function getSafeAvatarUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return trimmed;
  } catch {
    return null;
  }
  return null;
}

function getInitials(trainer) {
  const first = String(trainer?.firstName || '').trim().charAt(0);
  const last = String(trainer?.lastName || '').trim().charAt(0);
  const combined = `${first}${last}`.toUpperCase();
  if (combined) return combined;
  const parts = String(trainer?.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }
  return (parts[0]?.charAt(0) || 'T').toUpperCase();
}

function TrainerCard({ trainer }) {
  const [imgFailed, setImgFailed] = useState(false);
  const fullName =
    trainer.name ||
    [trainer.firstName, trainer.lastName].filter(Boolean).join(' ').trim() ||
    'Trainer';
  const safeAvatarSrc = getSafeAvatarUrl(
    trainer.avatarUrl || trainer.profilePicture || trainer.photoUrl
  );
  const showFallback = !safeAvatarSrc || imgFailed;

  return (
    <Link
      to={getTrainerProfileRoute(trainer.id || trainer._id)}
      className="group flex w-full max-w-[320px] flex-col items-center rounded-[16px] border border-slate-200 bg-white p-6 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#233A8C]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
    >
      <div className="mb-4 h-24 w-24 overflow-hidden rounded-full border-2 border-[#233A8C]/15 bg-slate-100">
        {showFallback ? (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F254A] to-[#233A8C] text-lg font-bold text-white"
          >
            {getInitials(trainer)}
          </div>
        ) : (
          <img
            src={safeAvatarSrc}
            alt={fullName}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top"
            loading="lazy"
          />
        )}
      </div>

      <h3 className="text-base font-bold text-ink transition-colors group-hover:text-[#233A8C]">
        {fullName}
      </h3>
      {trainer.headline && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
          {trainer.headline}
        </p>
      )}
    </Link>
  );
}

export function OurTrainers() {
  const [startIndex, setStartIndex] = useState(0);
  const dragStartXRef = useRef(null);
  const dragCurrentXRef = useRef(null);

  const {
    data: trainers = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.publicTrainers,
    queryFn: async () => {
      const res = await apiClient.get('/public/trainers');
      return res.data?.data?.trainers || [];
    },
    staleTime: 10 * 1000,
    refetchOnWindowFocus: true,
  });

  const isCarousel = trainers.length > VISIBLE_COUNT;
  const maxStart = Math.max(0, trainers.length - VISIBLE_COUNT);
  const safeStart = Math.min(startIndex, maxStart);
  const visibleTrainers = isCarousel
    ? trainers.slice(safeStart, safeStart + VISIBLE_COUNT)
    : trainers;

  const goPrev = () => setStartIndex((prev) => Math.max(0, Math.min(prev, maxStart) - 1));
  const goNext = () => setStartIndex((prev) => Math.min(maxStart, prev + 1));

  const handleSwipeStart = (clientX) => {
    dragStartXRef.current = clientX;
    dragCurrentXRef.current = clientX;
  };

  const handleSwipeMove = (clientX) => {
    if (dragStartXRef.current === null) return;
    dragCurrentXRef.current = clientX;
  };

  const handleSwipeEnd = () => {
    if (dragStartXRef.current === null || dragCurrentXRef.current === null) {
      dragStartXRef.current = null;
      dragCurrentXRef.current = null;
      return;
    }
    const delta = dragCurrentXRef.current - dragStartXRef.current;
    if (delta <= -SWIPE_THRESHOLD_PX) {
      goNext();
    } else if (delta >= SWIPE_THRESHOLD_PX) {
      goPrev();
    }
    dragStartXRef.current = null;
    dragCurrentXRef.current = null;
  };

  return (
    <section
      id="our-trainers"
      aria-label="Meet Our Trainers"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
    >
      <div className="mb-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#233A8C]">
          Mentors &amp; Educators
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Meet Our Trainers
        </h2>
        <p className="mt-2 text-sm text-ink-secondary">
          Learn directly from verified practitioners. Select any trainer to view their public
          profile and published courses.
        </p>
      </div>

      {isLoading ? (
        <div
          aria-label="Loading trainers"
          className="flex flex-wrap justify-center gap-6"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="w-full max-w-[320px] rounded-[16px] border border-slate-200 bg-white p-6"
            >
              <Skeleton className="mx-auto h-24 w-24 rounded-full" />
              <Skeleton className="mx-auto mt-4 h-4 w-36" />
              <Skeleton className="mx-auto mt-2 h-3 w-48" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="mx-auto max-w-md rounded-[12px] border border-red-200 bg-red-50/70 p-6 text-center">
          <p className="text-sm text-red-700">Unable to load trainers right now.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : trainers.length === 0 ? (
        <div className="mx-auto max-w-md rounded-[12px] border border-dashed border-slate-300 bg-white p-8 text-center">
          <Users className="mx-auto h-7 w-7 text-ink-secondary" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium text-ink">No active trainers listed yet.</p>
          <p className="mt-1 text-xs text-ink-secondary">
            Approved trainers will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="relative">
          <div
            data-testid={isCarousel ? 'our-trainers-carousel' : 'our-trainers-grid'}
            onTouchStart={
              isCarousel ? (e) => handleSwipeStart(e.touches[0]?.clientX ?? null) : undefined
            }
            onTouchMove={
              isCarousel ? (e) => handleSwipeMove(e.touches[0]?.clientX ?? null) : undefined
            }
            onTouchEnd={isCarousel ? handleSwipeEnd : undefined}
            onPointerDown={isCarousel ? (e) => handleSwipeStart(e.clientX) : undefined}
            onPointerMove={isCarousel ? (e) => handleSwipeMove(e.clientX) : undefined}
            onPointerUp={isCarousel ? handleSwipeEnd : undefined}
            className={`flex flex-wrap justify-center gap-6 ${isCarousel ? 'touch-pan-y select-none' : ''}`}
          >
            {visibleTrainers.map((trainer) => (
              <TrainerCard key={trainer.id || trainer._id} trainer={trainer} />
            ))}
          </div>

          {isCarousel && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Previous trainers"
                onClick={goPrev}
                disabled={safeStart === 0}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink shadow-2xs transition-colors hover:border-[#233A8C] hover:text-[#233A8C] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: maxStart + 1 }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to trainer slide ${idx + 1}`}
                    aria-current={idx === safeStart ? 'true' : undefined}
                    onClick={() => setStartIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeStart ? 'w-5 bg-[#233A8C]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                aria-label="Next trainers"
                onClick={goNext}
                disabled={safeStart >= maxStart}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-ink shadow-2xs transition-colors hover:border-[#233A8C] hover:text-[#233A8C] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
