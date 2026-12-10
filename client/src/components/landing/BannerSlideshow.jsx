import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Logo, Skeleton } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';
import { QUERY_KEYS } from '@/config/queryKeys.js';
import { ROUTES } from '@/config/routes.js';

const SLIDE_INTERVAL_MS = 3500;

function BannerSlideContent({ banner }) {
  const imageNode = (
    <div className="relative aspect-[21/9] w-full overflow-hidden rounded-2xl bg-[#0F254A]">
      <img
        src={banner.imageUrl}
        alt={banner.altText || banner.title || 'Homepage banner'}
        loading="eager"
        decoding="async"
        className="h-full w-full object-cover object-center"
      />
      {banner.title && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F254A]/90 via-[#0F254A]/50 to-transparent px-5 py-4 sm:px-8 sm:py-5">
          <p className="text-base font-bold text-white sm:text-xl">{banner.title}</p>
        </div>
      )}
    </div>
  );

  const linkUrl = String(banner.linkUrl || '').trim() || ROUTES.TRAINEE_EXPLORE;
  if (linkUrl.startsWith('/') && !linkUrl.startsWith('//')) {
    return (
      <Link to={linkUrl} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-2xl">
        {imageNode}
      </Link>
    );
  }
  if (linkUrl.startsWith('https://')) {
    return (
      <a
        href={linkUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-2xl"
      >
        {imageNode}
      </a>
    );
  }

  return (
    <Link to={ROUTES.TRAINEE_EXPLORE} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded-2xl">
      {imageNode}
    </Link>
  );
}

export function BannerSlideshow() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const { data: banners = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.publicBanners,
    queryFn: async () => {
      const res = await apiClient.get('/banners');
      return res.data?.data?.banners || [];
    },
    staleTime: 60 * 1000,
  });

  const slideCount = banners.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;

  useEffect(() => {
    if (slideCount <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [slideCount, paused]);

  const goPrev = () => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goNext = () => {
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  return (
    <section
      aria-label="Homepage highlights"
      className="border-t border-slate-200 bg-white py-12 lg:py-16"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {isLoading ? (
          <Skeleton className="aspect-[21/9] w-full rounded-2xl" />
        ) : slideCount === 0 ? (
          <div className="flex flex-col justify-between gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F254A] to-[#1D3E75] p-6 text-white sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl space-y-2 text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                Featured Learning
              </p>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Upskill with structured competency pathways
              </h2>
              <p className="text-sm text-blue-100">
                Explore trainer-led courses, benchmark your skills, and earn verified certificates.
              </p>
            </div>
            <div className="shrink-0">
              <Logo variant="full" height={42} padded to={ROUTES.HOME} />
            </div>
          </div>
        ) : (
          <div className="relative">
            <BannerSlideContent banner={banners[safeIndex]} />

            {slideCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous banner"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next banner"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="mt-4 flex justify-center gap-2">
                  {banners.map((banner, idx) => (
                    <button
                      key={banner.id || idx}
                      type="button"
                      aria-label={`Go to slide ${idx + 1}`}
                      aria-current={idx === safeIndex ? 'true' : undefined}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        idx === safeIndex
                          ? 'w-6 bg-primary-600'
                          : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
