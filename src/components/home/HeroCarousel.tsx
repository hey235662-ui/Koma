import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import type { HeroSlide } from '../../types/manga';
import { wrapSlideIndex } from '../../utils/catalogHelpers';

interface HeroCarouselProps {
  slides: HeroSlide[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onExploreClick: (slideId: string) => void;
}

const AUTO_ADVANCE_MS = 6500;
const SWIPE_THRESHOLD_PX = 42;

export function HeroCarousel({
  slides,
  savedIds,
  onToggleSave,
  onExploreClick,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const [popKey, setPopKey] = useState(0);

  const pointerStartX = useRef<number | null>(null);
  const pointerDeltaX = useRef(0);
  const pauseTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const remainingRef = useRef(AUTO_ADVANCE_MS);
  const startedAtRef = useRef(Date.now());

  const total = slides.length;
  const activeSlide = total > 0 ? slides[wrapSlideIndex(activeIndex, total)] : undefined;
  const isSaved = activeSlide ? savedIds.includes(activeSlide.id) : false;

  const clearTimers = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  const scheduleResume = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
    }
    pauseTimerRef.current = window.setTimeout(() => {
      setIsPaused(false);
    }, 3500);
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number, pauseTemporarily = true) => {
      clearTimers();
      remainingRef.current = AUTO_ADVANCE_MS;
      startedAtRef.current = Date.now();
      setHasInteracted(true);
      setActiveIndex(wrapSlideIndex(nextIndex, total));
      setCycleKey((k) => k + 1);
      if (pauseTemporarily) {
        setIsPaused(true);
        scheduleResume();
      }
    },
    [clearTimers, scheduleResume, total]
  );

  // Synced auto-advance timer honoring pause/resume seamlessly
  useEffect(() => {
    if (total <= 1) {
      return;
    }
    if (isPaused) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(400, remainingRef.current - elapsed);
      clearTimers();
      return;
    }

    startedAtRef.current = Date.now();
    advanceTimerRef.current = window.setTimeout(() => {
      remainingRef.current = AUTO_ADVANCE_MS;
      setHasInteracted(true);
      setActiveIndex((prev) => wrapSlideIndex(prev + 1, total));
      setCycleKey((k) => k + 1);
    }, remainingRef.current);

    return clearTimers;
  }, [activeIndex, cycleKey, isPaused, total, clearTimers]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (pauseTimerRef.current !== null) {
        window.clearTimeout(pauseTimerRef.current);
      }
    };
  }, [clearTimers]);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    pointerStartX.current = e.touches[0].clientX;
    pointerDeltaX.current = 0;
    setIsPaused(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (pointerStartX.current === null) {
      return;
    }
    pointerDeltaX.current = e.touches[0].clientX - pointerStartX.current;
  };

  const handleTouchEnd = () => {
    if (pointerStartX.current === null) {
      return;
    }
    const dx = pointerDeltaX.current;
    pointerStartX.current = null;
    pointerDeltaX.current = 0;

    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      if (dx < 0) {
        goToSlide(activeIndex + 1, true);
      } else {
        goToSlide(activeIndex - 1, true);
      }
    } else {
      scheduleResume();
    }
  };

  const handleToggleSaveClick = () => {
    if (!activeSlide) return;
    if (!isSaved) {
      setPopKey((k) => k + 1);
    }
    onToggleSave(activeSlide.id);
  };

  const markLoaded = (id: string) => {
    setLoadedMap((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  if (!activeSlide) {
    return (
      <section
        aria-label="Featured spotlight"
        className="relative flex w-full h-[clamp(300px,42svh,380px)] items-end rounded-b-[28px] lg:rounded-b-[32px] overflow-hidden bg-[#111110]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 24% 28%, rgba(200, 138, 85, 0.22), transparent 58%)',
          }}
        />
        <div className="relative z-[1] mx-auto w-full max-w-[1380px] px-4 pb-8 sm:px-6 lg:px-8">
          <p
            className="text-[11px] font-bold uppercase tracking-[0.14em]"
            style={{ color: 'var(--accent)' }}
          >
            KOMA ARCHIVE
          </p>
          <h1 className="mt-2 text-[28px] lg:text-[42px] font-extrabold tracking-[-0.03em] text-white">
            Quiet Focus. Curated Manga.
          </h1>
          <p className="mt-2 max-w-[46ch] text-[13.5px] text-white/70">
            No featured spotlight series are loaded yet.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Featured spotlight"
      className="relative w-full h-[clamp(430px,58svh,510px)] lg:h-[clamp(480px,60vh,580px)] rounded-b-[28px] lg:rounded-b-[32px] overflow-hidden select-none bg-[#111110]"
      onMouseEnter={() => {
        if (pauseTimerRef.current !== null) {
          window.clearTimeout(pauseTimerRef.current);
        }
        setIsPaused(true);
      }}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Dual Responsive Artwork Slides with 550ms Crossfade & Gentle Ken Burns */}
      {slides.map((slide, idx) => {
        const isActive = idx === activeIndex;
        const isLoaded = Boolean(loadedMap[slide.id]);

        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className="absolute inset-0 overflow-hidden"
            style={{
              opacity: isActive ? 1 : 0,
              pointerEvents: isActive ? 'auto' : 'none',
              zIndex: isActive ? 1 : 0,
              transition: 'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {!isLoaded && (
              <div
                className="absolute inset-0 koma-skeleton"
                aria-hidden="true"
              />
            )}
            <picture
              key={isActive ? `active-${slide.id}-${cycleKey}` : slide.id}
              className={`block w-full h-full ${
                isActive ? 'koma-ken-burns-active' : ''
              }`}
            >
              <source
                media="(min-width: 768px)"
                srcSet={slide.desktopBanner}
              />
              <img
                src={slide.mobileBanner}
                alt={slide.title}
                referrerPolicy="no-referrer"
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding={idx === 0 ? 'sync' : 'async'}
                onLoad={() => markLoaded(slide.id)}
                className="w-full h-full object-cover object-[center_20%] lg:object-[center_24%] transition-opacity duration-500"
                style={{ opacity: isLoaded ? 1 : 0 }}
              />
            </picture>
          </div>
        );
      })}

      {/* Atmospheric Scrims */}
      <div
        className="pointer-events-none absolute inset-0 z-[2] koma-hero-scrim-top"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-[2] koma-hero-scrim-left"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-[2] koma-hero-scrim-bottom"
        aria-hidden="true"
      />

      {/* Foreground Content — Tightly Anchored Near Bottom Edge */}
      <div className="relative z-[3] flex h-full w-full flex-col justify-end">
        <div className="mx-auto flex w-full max-w-[1380px] items-end justify-between gap-6 px-4 pb-[20px] sm:px-6 lg:px-8 lg:pb-[36px]">
          <div className="max-w-[560px]">
            {/* Staggered slide foreground copy (no delay on initial first paint) */}
            <div key={`${activeSlide.id}-${cycleKey}`}>
              <p
                className={`text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] leading-none mb-2 ${
                  hasInteracted ? 'koma-hero-stagger' : ''
                }`}
                style={{
                  color: 'var(--accent)',
                  animationDelay: hasInteracted ? '0ms' : undefined,
                }}
              >
                {activeSlide.eyebrow}
              </p>

              <h1
                className={`font-extrabold text-white tracking-[-0.035em] leading-[1.08] text-balance ${
                  hasInteracted ? 'koma-hero-stagger' : ''
                }`}
                style={{
                  fontSize: 'clamp(26px, 7vw, 48px)',
                  animationDelay: hasInteracted ? '45ms' : undefined,
                }}
              >
                {activeSlide.title}
              </h1>

              <p
                className={`mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] sm:text-[13px] font-medium text-[#E4E1DC] tabular-nums ${
                  hasInteracted ? 'koma-hero-stagger' : ''
                }`}
                style={{ animationDelay: hasInteracted ? '90ms' : undefined }}
              >
                <span>{activeSlide.author}</span>
                <span aria-hidden="true" className="text-white/45">
                  ·
                </span>
                <span>{activeSlide.latestChapter}</span>
                <span aria-hidden="true" className="text-white/45">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star
                    size={12}
                    strokeWidth={2}
                    fill="#C88A55"
                    stroke="#C88A55"
                    aria-hidden="true"
                  />
                  {activeSlide.rating.toFixed(1)}
                </span>
              </p>
            </div>

            {/* Exact Two Hero Buttons — Kept OUTSIDE transformed ancestors so backdrop-filter blur always renders */}
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onExploreClick(activeSlide.id)}
                className="group inline-flex h-[46px] items-center gap-3.5 rounded-full pl-[22px] pr-[6px] text-[13.5px] font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 ease-out active:scale-[0.97]"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: '#141413',
                }}
              >
                <span>Explore</span>
                <span
                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#141413] text-white"
                  aria-hidden="true"
                >
                  <ArrowRight
                    size={16}
                    strokeWidth={2.2}
                    className="transition-transform duration-200 ease-out group-hover:translate-x-[2px]"
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleSaveClick}
                aria-pressed={isSaved}
                aria-label={
                  isSaved
                    ? `Remove ${activeSlide.title} from saved`
                    : `Save ${activeSlide.title}`
                }
                className="koma-hero-save-btn inline-flex h-[46px] items-center gap-2 rounded-full px-[20px] text-[13.5px] font-semibold text-white whitespace-nowrap shrink-0 active:scale-[0.97]"
              >
                <span
                  key={`hero-bm-${popKey}`}
                  className={`inline-flex items-center justify-center ${
                    isSaved && popKey > 0 ? 'koma-bookmark-pop' : ''
                  }`}
                >
                  <Bookmark
                    size={18}
                    strokeWidth={1.8}
                    stroke={isSaved ? '#C88A55' : '#FFFFFF'}
                    fill={isSaved ? '#C88A55' : 'none'}
                    className="transition-colors duration-200"
                    aria-hidden="true"
                  />
                </span>
                <span>Save</span>
              </button>
            </div>

            {/* Pagination Dots with Live Caramel Progress Sweep */}
            <div
              className="mt-4 flex items-center gap-1"
              role="tablist"
              aria-label="Featured slides"
            >
              {slides.map((slide, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                    onClick={() => goToSlide(idx)}
                    className="inline-flex items-center justify-center h-[20px] px-[3px] bg-transparent border-none"
                  >
                    {active ? (
                      <span
                        className="relative block h-[4px] w-[22px] overflow-hidden rounded-full"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.28)' }}
                      >
                        <span
                          key={`dot-prog-${activeIndex}-${cycleKey}`}
                          data-paused={isPaused ? 'true' : 'false'}
                          className="koma-dot-progress-fill absolute inset-0 block rounded-full"
                          style={{ backgroundColor: 'var(--accent)' }}
                        />
                      </span>
                    ) : (
                      <span
                        className="block h-[4px] w-[6px] rounded-full transition-colors duration-200 hover:bg-white/60"
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 0.36)',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Prev / Next Frosted Controls — Bottom-Right Corner */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0 pb-0.5">
            <button
              type="button"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="Previous featured slide"
              className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full text-white koma-glass-btn active:scale-95"
            >
              <ChevronLeft size={20} strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next featured slide"
              className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full text-white koma-glass-btn active:scale-95"
            >
              <ChevronRight size={20} strokeWidth={1.85} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
