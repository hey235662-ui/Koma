import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Star } from 'lucide-react';
import type { RecommendedPick } from '../../utils/libraryHelpers';

interface RecommendedTabProps {
  spotlight: RecommendedPick[];
  grid: RecommendedPick[];
  searchQuery: string;
  onSelectSeries: (mangaId: string) => void;
  onClearSearch: () => void;
}

export function RecommendedTab({
  spotlight,
  grid,
  searchQuery,
  onSelectSeries,
  onClearSearch,
}: RecommendedTabProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const scrollCarousel = (direction: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 460, behavior: 'smooth' });
  };

  if (spotlight.length === 0 && grid.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-[20px] px-6 py-14 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <Sparkles
          size={24}
          strokeWidth={1.75}
          style={{ color: '#C88A55' }}
          aria-hidden="true"
        />
        <p
          className="mt-3 text-[15px] font-bold"
          style={{ color: 'var(--text-primary)' }}
        >
          No matching picks
        </p>
        <p
          className="mt-1 text-[13px]"
          style={{ color: 'var(--text-secondary)' }}
        >
          No recommendations match “{searchQuery}”.
        </p>
        <button
          type="button"
          onClick={onClearSearch}
          className="mt-4 inline-flex h-[36px] items-center rounded-full border-none px-4 text-[12.5px] font-bold"
          style={{ backgroundColor: '#C88A55', color: '#141413' }}
        >
          Clear search
        </button>
      </div>
    );
  }

  return (
    <div className="koma-tab-settle">
      {/* ================= HORIZONTAL SWIPEABLE SPOTLIGHT CAROUSEL ================= */}
      {spotlight.length > 0 && (
        <section aria-label="Spotlight recommendations" className="relative">
          {/* Desktop floating left/right carousel controls */}
          {spotlight.length > 2 && (
            <>
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll recommendations left"
                className="hidden lg:inline-flex absolute left-[-16px] top-1/2 -translate-y-1/2 z-[10] h-[38px] w-[38px] items-center justify-center rounded-full transition-colors hover:!border-[#C88A55] active:scale-[0.94]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll recommendations right"
                className="hidden lg:inline-flex absolute right-[-16px] top-1/2 -translate-y-1/2 z-[10] h-[38px] w-[38px] items-center justify-center rounded-full transition-colors hover:!border-[#C88A55] active:scale-[0.94]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </>
          )}

          <div
            ref={carouselRef}
            className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pr-6 sm:-mx-6 sm:px-6 lg:mx-0 lg:gap-4 lg:px-0 lg:pr-0"
          >
            {spotlight.map((pick, idx) => (
              <article
                key={pick.series.id}
                onClick={() => onSelectSeries(pick.series.id)}
                className="group relative flex min-h-[186px] lg:min-h-[204px] w-[86%] sm:w-[70%] lg:w-[440px] shrink-0 cursor-pointer snap-start overflow-hidden rounded-[20px]"
                style={{
                  backgroundColor: '#141413',
                  border: '1px solid var(--border-subtle)',
                  animationDelay: `${idx * 40}ms`,
                }}
              >
                {/* Artwork positioned on RIGHT (~62% width) */}
                <img
                  src={pick.series.cover}
                  alt={pick.series.title}
                  loading={idx < 2 ? 'eager' : 'lazy'}
                  className="koma-update-img absolute top-0 right-0 bottom-0 h-full w-[62%] object-cover object-[center_18%]"
                />

                {/* Smooth right-to-left directional gradient into solid #141413 */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(to right, #141413 0%, #141413 42%, rgba(20, 20, 19, 0.92) 56%, rgba(20, 20, 19, 0.44) 74%, rgba(20, 20, 19, 0.08) 100%)',
                  }}
                />

                {/* Left Content Stack (ZERO percentage match badges!) */}
                <div className="relative z-[2] flex w-[62%] flex-col justify-center p-4 lg:p-5">
                  <p
                    className="truncate text-[10px] font-bold uppercase tracking-[0.11em]"
                    style={{ color: '#E5B486' }}
                  >
                    {pick.eyebrow}
                  </p>

                  <h3 className="mt-1.5 text-[18px] lg:text-[19.5px] font-extrabold leading-[1.18] tracking-[-0.02em] text-[#F7F6F3] line-clamp-2">
                    {pick.series.title}
                  </h3>

                  <p className="mt-1.5 text-[12px] leading-[1.42] text-[rgba(247,246,243,0.74)] line-clamp-2">
                    {pick.reason}
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSeries(pick.series.id);
                    }}
                    className="mt-[11px] self-start inline-flex h-[32px] items-center justify-center rounded-full border-none px-[13px] text-[12px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.96]"
                    style={{ backgroundColor: '#C88A55', color: '#141413' }}
                  >
                    Read →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ================= PERSONALIZED 2-COLUMN DISCOVERY GRID ================= */}
      {grid.length > 0 && (
        <section aria-labelledby="library-taste-heading" className="mt-5 lg:mt-7">
          <h2
            id="library-taste-heading"
            className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.14em]"
            style={{ color: '#C88A55' }}
          >
            For Your Taste
          </h2>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-4">
            {grid.map((pick) => (
              <div key={pick.series.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectSeries(pick.series.id)}
                  aria-label={`${pick.series.title}, rated ${pick.series.rating.toFixed(1)}, ${pick.series.latestChapter}`}
                  className="group relative block aspect-[3/4] w-full overflow-hidden rounded-[16px] p-0 text-left active:scale-[0.98] transition-transform"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <img
                    src={pick.series.cover}
                    alt={pick.series.title}
                    loading="lazy"
                    className="koma-card-img h-full w-full object-cover object-[center_18%]"
                  />
                  <span
                    aria-hidden="true"
                    className="koma-card-scrim pointer-events-none absolute inset-0"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 block p-3">
                    <span className="block text-[14px] sm:text-[15px] font-bold leading-[1.2] tracking-[-0.015em] text-white line-clamp-2">
                      {pick.series.title}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-[11px] font-medium leading-none text-[#DCDAD5] tabular-nums">
                      <span className="inline-flex items-center gap-0.5 text-white">
                        <Star
                          size={10}
                          fill="#C88A55"
                          stroke="#C88A55"
                          aria-hidden="true"
                        />
                        {pick.series.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true" className="text-white/45">
                        ·
                      </span>
                      <span>{pick.series.latestChapter}</span>
                    </span>
                  </span>
                </button>
                <p
                  className="mt-1.5 truncate px-0.5 text-[11.5px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {pick.reason}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
