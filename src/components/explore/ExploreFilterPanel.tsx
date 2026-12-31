import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Coffee,
  Eye,
  Flame,
  Heart,
  Moon,
  Orbit,
  Sparkles,
  Star,
  Swords,
  X,
  type LucideIcon,
} from 'lucide-react';
import { EXPLORE_FORMATS, EXPLORE_GENRES } from '../../data/catalog';
import type {
  ExploreFilterState,
  ExploreGenre,
  ExploreSort,
  MangaFormat,
  SeriesStatus,
} from '../../types/manga';

interface ExploreFilterPanelProps {
  isOpen: boolean;
  appliedFilters: ExploreFilterState;
  onApply: (next: ExploreFilterState) => void;
  onClose: () => void;
}

type SheetState = 'entering' | 'open' | 'closing' | 'springback';

const EXIT_DURATION_MS = 260;
const DISMISS_DISTANCE_PX = 110;
const DISMISS_VELOCITY = 0.5; // px/ms

const STATUS_OPTIONS: Array<'All' | SeriesStatus> = [
  'All',
  'Ongoing',
  'Completed',
];

const SORT_OPTIONS: Array<{ value: ExploreSort; label: string }> = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'top_rated', label: 'Top Rated' },
  { value: 'latest', label: 'Latest Updated' },
  { value: 'az', label: 'Alphabetical A–Z' },
];

const RATING_OPTIONS: Array<{ value: number; label: string; hasStar: boolean }> = [
  { value: 0, label: 'Any', hasStar: false },
  { value: 4.5, label: '4.5+', hasStar: true },
  { value: 4.8, label: '4.8+', hasStar: true },
];

const GENRE_ICONS: Record<ExploreGenre, LucideIcon> = {
  Action: Flame,
  Fantasy: Sparkles,
  Seinen: Swords,
  'Slice of Life': Coffee,
  Mystery: Eye,
  'Sci-Fi': Orbit,
  Romance: Heart,
  Supernatural: Moon,
};

const EMPTY_FILTERS: ExploreFilterState = {
  format: 'All',
  genres: [],
  status: 'All',
  sortBy: 'popular',
  minRating: 0,
};

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

export function ExploreFilterPanel({
  isOpen,
  appliedFilters,
  onApply,
  onClose,
}: ExploreFilterPanelProps) {
  const [draft, setDraft] = useState<ExploreFilterState>(appliedFilters);
  const [isMounted, setIsMounted] = useState(isOpen);
  const [sheetState, setSheetState] = useState<SheetState>('entering');

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const springTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const closingViaDragRef = useRef(false);

  const dragRef = useRef<{
    active: boolean;
    decided: boolean;
    startY: number;
    startX: number;
    currentY: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    pointerId: number | null;
    fromBody: boolean;
  }>({
    active: false,
    decided: false,
    startY: 0,
    startX: 0,
    currentY: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0,
    pointerId: null,
    fromBody: false,
  });

  const clearInlineDragStyles = useCallback(() => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.transform = '';
      sheet.style.transition = '';
      sheet.removeAttribute('data-dragging');
    }
    if (backdrop) {
      backdrop.style.opacity = '';
      backdrop.style.transition = '';
      backdrop.removeAttribute('data-dragging');
    }
  }, []);

  const isMountedRef = useRef(isOpen);

  // Sync draft state when opening
  useEffect(() => {
    if (isOpen) {
      setDraft(appliedFilters);
    }
  }, [isOpen, appliedFilters]);

  // Mount & animate entrance / exit cleanly without abrupt unmounting
  useEffect(() => {
    if (isOpen) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      closingViaDragRef.current = false;
      isMountedRef.current = true;
      setIsMounted(true);
      setSheetState('entering');

      const frame1 = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          clearInlineDragStyles();
          setSheetState('open');
        });
      });
      return () => {
        window.cancelAnimationFrame(frame1);
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    if (isMountedRef.current) {
      setSheetState('closing');
      if (!closingViaDragRef.current) {
        clearInlineDragStyles();
      }
      exitTimerRef.current = window.setTimeout(() => {
        closingViaDragRef.current = false;
        isMountedRef.current = false;
        clearInlineDragStyles();
        setIsMounted(false);
        exitTimerRef.current = null;
      }, EXIT_DURATION_MS);
    }
    return undefined;
  }, [isOpen, clearInlineDragStyles]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (springTimerRef.current !== null) {
        window.clearTimeout(springTimerRef.current);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Lock background body scrolling while sheet is open
  useEffect(() => {
    if (!isMounted) {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [isMounted]);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const applyDragTransform = useCallback((rawDeltaY: number) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (!sheet) {
      return;
    }
    const visualY = rawDeltaY >= 0 ? rawDeltaY : rawDeltaY * 0.14;
    sheet.setAttribute('data-dragging', 'true');
    sheet.style.transition = 'none';
    sheet.style.transform = `translateY(${visualY}px)`;

    if (backdrop) {
      backdrop.setAttribute('data-dragging', 'true');
      backdrop.style.transition = 'none';
      const progress = Math.max(0, Math.min(1, rawDeltaY / 360));
      backdrop.style.opacity = String(Math.max(0.05, 1 - progress * 0.92));
    }
  }, []);

  const beginDrag = useCallback(
    (clientY: number, clientX: number, fromBody: boolean, pointerId: number | null) => {
      if (!isMobileViewport() || sheetState === 'closing') {
        return;
      }
      if (fromBody && scrollBodyRef.current && scrollBodyRef.current.scrollTop > 0) {
        return;
      }
      if (springTimerRef.current !== null) {
        window.clearTimeout(springTimerRef.current);
        springTimerRef.current = null;
      }
      const now = performance.now();
      dragRef.current = {
        active: true,
        decided: !fromBody,
        startY: clientY,
        startX: clientX,
        currentY: 0,
        lastY: clientY,
        lastTime: now,
        velocity: 0,
        pointerId,
        fromBody,
      };
    },
    [sheetState]
  );

  const updateDrag = useCallback(
    (clientY: number, clientX: number, preventDefault?: () => void) => {
      const state = dragRef.current;
      if (!state.active) {
        return;
      }
      const deltaY = clientY - state.startY;
      const deltaX = clientX - state.startX;

      if (!state.decided) {
        if (Math.abs(deltaY) < 6 && Math.abs(deltaX) < 6) {
          return;
        }
        // Only engage drag-to-dismiss if dragging vertically downward while scrolled to top
        const atTop = !scrollBodyRef.current || scrollBodyRef.current.scrollTop <= 0;
        if (atTop && deltaY > Math.abs(deltaX) && deltaY > 0) {
          state.decided = true;
        } else {
          state.active = false;
          return;
        }
      }

      if (preventDefault && (deltaY > 0 || !state.fromBody)) {
        preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(1, now - state.lastTime);
      const instantVelocity = (clientY - state.lastY) / dt;
      state.velocity = state.velocity * 0.4 + instantVelocity * 0.6;
      state.lastY = clientY;
      state.lastTime = now;
      state.currentY = deltaY;

      applyDragTransform(deltaY);
    },
    [applyDragTransform]
  );

  const finishDrag = useCallback(() => {
    const state = dragRef.current;
    if (!state.active) {
      return;
    }
    const deltaY = state.currentY;
    const velocity = state.velocity;
    const wasDecided = state.decided;
    state.active = false;
    state.decided = false;
    state.pointerId = null;

    if (!wasDecided || (deltaY === 0 && Math.abs(velocity) < 0.05)) {
      return;
    }

    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    const timeSinceLastMove = performance.now() - state.lastTime;
    const effectiveVelocity = timeSinceLastMove > 90 ? 0 : velocity;

    if (
      deltaY > DISMISS_DISTANCE_PX ||
      (deltaY > 56 && effectiveVelocity > DISMISS_VELOCITY)
    ) {
      closingViaDragRef.current = true;
      if (sheet) {
        sheet.removeAttribute('data-dragging');
        sheet.style.transition = 'transform 240ms cubic-bezier(0.32, 0.72, 0, 1)';
        sheet.style.transform = 'translateY(100%)';
      }
      if (backdrop) {
        backdrop.removeAttribute('data-dragging');
        backdrop.style.transition = 'opacity 240ms ease';
        backdrop.style.opacity = '0';
      }
      onClose();
      return;
    }

    // Spring back cleanly to translateY(0)
    if (sheet) {
      sheet.removeAttribute('data-dragging');
      sheet.style.transition = 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
      sheet.style.transform = 'translateY(0)';
    }
    if (backdrop) {
      backdrop.removeAttribute('data-dragging');
      backdrop.style.transition = 'opacity 260ms ease';
      backdrop.style.opacity = '1';
    }
    setSheetState('springback');
    springTimerRef.current = window.setTimeout(() => {
      clearInlineDragStyles();
      setSheetState('open');
      springTimerRef.current = null;
    }, 320);
  }, [clearInlineDragStyles, onClose]);

  // Attach native non-passive touch listeners so vertical pull-down doesn't fight scroll
  useEffect(() => {
    if (!isMounted) {
      return;
    }
    const bodyEl = scrollBodyRef.current;
    if (!bodyEl) {
      return;
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        return;
      }
      const touch = e.touches[0];
      beginDrag(touch.clientY, touch.clientX, true, null);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        return;
      }
      const touch = e.touches[0];
      updateDrag(touch.clientY, touch.clientX, () => {
        if (e.cancelable) {
          e.preventDefault();
        }
      });
    };

    const onTouchEnd = () => finishDrag();

    bodyEl.addEventListener('touchstart', onTouchStart, { passive: true });
    bodyEl.addEventListener('touchmove', onTouchMove, { passive: false });
    bodyEl.addEventListener('touchend', onTouchEnd, { passive: true });
    bodyEl.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      bodyEl.removeEventListener('touchstart', onTouchStart);
      bodyEl.removeEventListener('touchmove', onTouchMove);
      bodyEl.removeEventListener('touchend', onTouchEnd);
      bodyEl.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isMounted, beginDrag, updateDrag, finishDrag]);

  // Mouse/pen/touch pointer handlers for the top drag handle + header bar
  const handleChromePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) {
      return;
    }
    if (!isMobileViewport()) {
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported for this synthetic event
    }
    beginDrag(e.clientY, e.clientX, false, e.pointerId);
  };

  const handleChromePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) {
      return;
    }
    updateDrag(e.clientY, e.clientX);
  };

  const handleChromePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) {
      return;
    }
    finishDrag();
  };

  if (!isMounted) {
    return null;
  }

  const toggleGenre = (genre: ExploreGenre) => {
    setDraft((prev) => ({
      ...prev,
      genres: prev.genres.includes(genre)
        ? prev.genres.filter((g) => g !== genre)
        : [...prev.genres, genre],
    }));
  };

  const handleReset = () => {
    setDraft(EMPTY_FILTERS);
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const activeFormatIndex = Math.max(
    0,
    EXPLORE_FORMATS.indexOf(draft.format)
  );

  const outlinedPillStyle = (selected: boolean) => ({
    backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
    color: 'var(--text-primary)',
  });

  const modalNode = (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6"
      role="presentation"
    >
      {/* Frosted Backdrop */}
      <div
        ref={backdropRef}
        data-state={sheetState}
        onClick={onClose}
        aria-hidden="true"
        className="koma-filter-backdrop fixed inset-0 z-[60]"
      />

      {/* Mobile Bottom Sheet / Desktop Centered Modal */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="koma-filter-sheet-title"
        data-state={sheetState}
        className="koma-filter-sheet relative z-[61] flex flex-col overflow-hidden"
      >
        {/* Top Drag Handle + Fixed Header (swipe-down target on mobile) */}
        <div
          data-testid="filter-sheet-drag-handle"
          onPointerDown={handleChromePointerDown}
          onPointerMove={handleChromePointerMove}
          onPointerUp={handleChromePointerUp}
          onPointerCancel={handleChromePointerUp}
          className="shrink-0 select-none touch-none"
        >
          {/* Mobile Drag Handle Pill */}
          <div className="flex justify-center pt-2.5 pb-1 md:hidden">
            <span
              aria-hidden="true"
              className="block h-[4px] w-[38px] rounded-full"
              style={{ backgroundColor: 'var(--filter-handle)' }}
            />
          </div>

          {/* Fixed Header: "Filters" + ONLY × close icon */}
          <div
            className="flex items-center justify-between px-5 pt-2 pb-3.5 md:px-6 md:pt-5 md:pb-4"
            style={{ borderBottom: '1px solid var(--border-subtle)' }}
          >
            <h2
              id="koma-filter-sheet-title"
              className="text-[20px] font-extrabold leading-none tracking-[-0.025em]"
              style={{ color: 'var(--text-primary)' }}
            >
              Filters
            </h2>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close filters"
              className="koma-filter-close-btn inline-flex h-[36px] w-[36px] items-center justify-center rounded-full border-none active:scale-[0.92]"
            >
              <X size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Filter Body */}
        <div
          ref={scrollBodyRef}
          className="no-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5 md:px-6"
        >
          {/* 1. FORMAT — Sliding Segmented Control */}
          <section aria-labelledby="filter-section-format">
            <p
              id="filter-section-format"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              Format
            </p>
            <div
              role="group"
              aria-label="Format"
              className="relative grid grid-cols-4 rounded-full p-1"
              style={{
                backgroundColor: 'var(--filter-track-bg)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {/* Gliding Caramel Active Pill */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-full"
                style={{
                  backgroundColor: 'var(--accent)',
                  transform: `translateX(${activeFormatIndex * 100}%)`,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {EXPLORE_FORMATS.map((fmt) => {
                const active = draft.format === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        format: fmt as 'All' | MangaFormat,
                      }))
                    }
                    className="relative z-[1] inline-flex h-[36px] items-center justify-center rounded-full bg-transparent border-none text-[13px] whitespace-nowrap active:scale-[0.96]"
                    style={{
                      color: active ? '#141413' : 'var(--text-secondary)',
                      fontWeight: active ? 700 : 600,
                      transition: 'color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. SORT BY — 2x2 Tactile Pill Grid */}
          <section aria-labelledby="filter-section-sort">
            <p
              id="filter-section-sort"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              Sort By
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {SORT_OPTIONS.map(({ value, label }) => {
                const active = draft.sortBy === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, sortBy: value }))
                    }
                    className="koma-filter-pill inline-flex h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap active:scale-[0.97]"
                    style={outlinedPillStyle(active)}
                  >
                    <span className="truncate">{label}</span>
                    {active && (
                      <Check
                        size={14}
                        strokeWidth={2.5}
                        className="shrink-0"
                        style={{
                          color: 'var(--accent)',
                          animation: 'koma-bookmark-pop 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. STATUS — Single-Row Pill Selector */}
          <section aria-labelledby="filter-section-status">
            <p
              id="filter-section-status"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              Status
            </p>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((st) => {
                const active = draft.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, status: st }))
                    }
                    className="koma-filter-pill inline-flex h-[38px] items-center justify-center rounded-full px-4 text-[13px] font-semibold active:scale-[0.96]"
                    style={outlinedPillStyle(active)}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. GENRES — Multi-Select Tactile Chips */}
          <section aria-labelledby="filter-section-genres">
            <p
              id="filter-section-genres"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              Genres
            </p>
            <div className="flex flex-wrap gap-2">
              {EXPLORE_GENRES.map((genre) => {
                const active = draft.genres.includes(genre);
                const Icon = GENRE_ICONS[genre];
                return (
                  <button
                    key={genre}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleGenre(genre)}
                    className="koma-filter-pill inline-flex h-[38px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold active:scale-[0.96]"
                    style={outlinedPillStyle(active)}
                  >
                    <span
                      className="relative inline-flex h-[14px] w-[14px] shrink-0 items-center justify-center"
                      aria-hidden="true"
                    >
                      <Icon
                        size={14}
                        strokeWidth={1.9}
                        className="absolute inset-0 transition-all duration-200"
                        style={{
                          color: 'var(--text-muted)',
                          opacity: active ? 0 : 1,
                          transform: active ? 'scale(0.5) rotate(-25deg)' : 'scale(1) rotate(0deg)',
                        }}
                      />
                      <Check
                        size={14}
                        strokeWidth={2.5}
                        className="absolute inset-0 transition-all duration-200"
                        style={{
                          color: 'var(--accent)',
                          opacity: active ? 1 : 0,
                          transform: active ? 'scale(1) rotate(0deg)' : 'scale(0.5) rotate(25deg)',
                        }}
                      />
                    </span>
                    <span>{genre}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. MINIMUM RATING — Clean Rating Pills */}
          <section aria-labelledby="filter-section-rating">
            <p
              id="filter-section-rating"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              Minimum Rating
            </p>
            <div className="flex flex-wrap gap-2">
              {RATING_OPTIONS.map(({ value, label, hasStar }) => {
                const active = draft.minRating === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, minRating: value }))
                    }
                    className="koma-filter-pill inline-flex h-[38px] items-center justify-center gap-1 rounded-full px-4 text-[13px] font-semibold tabular-nums active:scale-[0.96]"
                    style={outlinedPillStyle(active)}
                  >
                    <span>{label}</span>
                    {hasStar && (
                      <Star
                        size={12.5}
                        fill="currentColor"
                        strokeWidth={1.8}
                        style={{ color: 'var(--accent)' }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Bottom Action Bar: strictly "Reset" + strictly "Apply" */}
        <div
          className="flex shrink-0 items-center justify-between gap-4 px-5 pt-3.5 md:px-6 md:pt-4 md:pb-5"
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-[44px] items-center justify-center rounded-full bg-transparent border-none px-2 text-[14px] font-semibold hover:opacity-75 active:scale-[0.96] transition-transform"
            style={{ color: 'var(--text-secondary)' }}
          >
            Reset
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="koma-filter-apply-btn inline-flex h-[46px] min-w-[132px] items-center justify-center rounded-full border-none px-8 text-[14px] font-bold active:scale-[0.97]"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
}
