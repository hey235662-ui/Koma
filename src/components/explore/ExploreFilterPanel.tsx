import { useEffect, useState } from 'react';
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
import { SmartBottomSheet } from '../common/SmartBottomSheet';

interface ExploreFilterPanelProps {
  isOpen: boolean;
  appliedFilters: ExploreFilterState;
  onApply: (next: ExploreFilterState) => void;
  onClose: () => void;
}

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

export function ExploreFilterPanel({
  isOpen,
  appliedFilters,
  onApply,
  onClose,
}: ExploreFilterPanelProps) {
  const [draft, setDraft] = useState<ExploreFilterState>(appliedFilters);

  useEffect(() => {
    if (isOpen) {
      setDraft(appliedFilters);
    }
  }, [isOpen, appliedFilters]);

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

  return (
    <SmartBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      initialSnap="tall"
      title="Filters"
      ariaLabelledBy="koma-filter-sheet-title"
      closeAriaLabel="Close filters"
      dragHandleTestId="filter-sheet-drag-handle"
      zIndexClassName="z-[60]"
      maxWidthClassName="md:max-w-[480px]"
      headerStyle={{ borderBottom: '1px solid var(--border-subtle)' }}
      bodyClassName="flex flex-col gap-5 px-5 py-5 md:px-6"
      footerClassName="px-5 pt-3.5 md:px-6 md:pt-4 md:pb-5"
      footerStyle={{ borderTop: '1px solid var(--border-subtle)' }}
      footer={
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-[44px] items-center justify-center rounded-full border-none bg-transparent px-2 text-[14px] font-semibold transition-transform hover:opacity-75 active:scale-[0.96]"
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
      }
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
                className="relative z-[1] inline-flex h-[36px] items-center justify-center rounded-full border-none bg-transparent text-[13px] whitespace-nowrap active:scale-[0.96]"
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
                onClick={() => setDraft((prev) => ({ ...prev, sortBy: value }))}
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
                onClick={() => setDraft((prev) => ({ ...prev, status: st }))}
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
                      transform: active
                        ? 'scale(0.5) rotate(-25deg)'
                        : 'scale(1) rotate(0deg)',
                    }}
                  />
                  <Check
                    size={14}
                    strokeWidth={2.5}
                    className="absolute inset-0 transition-all duration-200"
                    style={{
                      color: 'var(--accent)',
                      opacity: active ? 1 : 0,
                      transform: active
                        ? 'scale(1) rotate(0deg)'
                        : 'scale(0.5) rotate(25deg)',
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
    </SmartBottomSheet>
  );
}
