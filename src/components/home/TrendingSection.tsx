import { useRef, useState } from 'react';
import { ArrowRight, Compass, Loader2, Plus } from 'lucide-react';
import { useRevealOnce } from '../../hooks/useRevealOnce';
import type { GenreFilter, MangaCardItem } from '../../types/manga';
import { EmptyState } from '../common/EmptyState';
import { MangaCard } from '../common/MangaCard';

interface TrendingSectionProps {
  items: MangaCardItem[];
  filters: GenreFilter[];
  activeFilter: GenreFilter;
  onSelectFilter: (filter: GenreFilter) => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectSeries: (item: MangaCardItem) => void;
  isLoadingMore: boolean;
  hasMoreCatalog?: boolean;
  onLoadMore: () => void;
  onSeeAll?: () => void;
}

const MAX_STAGGER_DELAY_MS = 252; // 9 * 28ms cap so batches feel snappy

export function TrendingSection({
  items,
  filters,
  activeFilter,
  onSelectFilter,
  savedIds,
  onToggleSave,
  onSelectSeries,
  isLoadingMore,
  hasMoreCatalog = true,
  onLoadMore,
  onSeeAll,
}: TrendingSectionProps) {
  const { ref, isVisible } = useRevealOnce<HTMLElement>(0.08);
  const [filterEpoch, setFilterEpoch] = useState(0);
  const initialCountRef = useRef(items.length);
  const hasFilteredRef = useRef(false);

  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleFilterClick = (filter: GenreFilter) => {
    if (filter === activeFilter) {
      return;
    }
    hasFilteredRef.current = true;
    setFilterEpoch((e) => e + 1);
    onSelectFilter(filter);

    const btn = tabRefs.current[filter];
    const container = tablistRef.current;
    if (btn && container) {
      const targetLeft = btn.offsetLeft - container.clientWidth / 2 + btn.offsetWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={ref}
      id="trending-section"
      aria-labelledby="trending-heading"
      data-visible={isVisible ? 'true' : 'false'}
      className="koma-reveal mx-auto w-full max-w-[1380px] pt-9 pb-12 sm:pt-11 sm:pb-14 lg:pt-14 lg:pb-16"
    >
      {/* Header Row */}
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p
            className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] leading-none"
            style={{ color: 'var(--accent)' }}
          >
            MOST POPULAR
          </p>
          <h2
            id="trending-heading"
            className="mt-1.5 text-[22px] lg:text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em]"
            style={{ color: 'var(--text-primary)' }}
          >
            Trending
          </h2>
          <p
            className="mt-1 text-[13px] font-normal leading-[1.45]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Top titles read across Koma this week.
          </p>
        </div>

        <button
          type="button"
          onClick={onSeeAll}
          className="group inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap bg-transparent border-none px-1 text-[13px] font-semibold text-[var(--text-secondary)] transition-colors duration-180 hover:text-[#C88A55] active:scale-[0.97]"
        >
          <span>See all</span>
          <ArrowRight
            size={14}
            strokeWidth={2}
            className="transition-transform duration-200 ease-out group-hover:translate-x-[2px]"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Genre Filter Capsule Pill Row — zero underlines, dividers, or counts */}
      <div className="mt-[14px] mb-[18px] px-4 sm:px-6 lg:px-8">
        <div
          ref={tablistRef}
          role="tablist"
          aria-label="Filter trending manga by genre"
          className="no-scrollbar flex items-center gap-[8px] overflow-x-auto py-[2px]"
        >
          {filters.map((filter) => {
            const isActive = filter === activeFilter;

            return (
              <button
                key={filter}
                ref={(el) => {
                  tabRefs.current[filter] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleFilterClick(filter)}
                className="koma-trending-pill inline-flex h-[36px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-[18px] text-[13px] active:scale-[0.97]"
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vertical Grid: 2 cols mobile, 3 cols tablet, 5 cols desktop */}
      {items.length > 0 ? (
        <div
          key={`grid-${activeFilter}-${filterEpoch}`}
          data-testid="trending-grid"
          className="grid grid-cols-2 gap-3 px-4 sm:px-6 md:grid-cols-3 md:gap-3.5 lg:grid-cols-5 lg:gap-4 lg:px-8"
        >
          {items.map((item, idx) => {
            const isExtraBatch = item.id.startsWith('trend-extra-');
            let enterDelayMs: number | undefined;
            if (hasFilteredRef.current) {
              enterDelayMs = Math.min(idx * 28, MAX_STAGGER_DELAY_MS);
            } else if (isExtraBatch) {
              const offsetWithinBatch = (idx - initialCountRef.current) % 10;
              enterDelayMs = Math.min(
                Math.max(0, offsetWithinBatch) * 28,
                MAX_STAGGER_DELAY_MS
              );
            }

            return (
              <MangaCard
                key={item.id}
                item={item}
                isSaved={savedIds.includes(item.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectSeries}
                enterDelayMs={enterDelayMs}
              />
            );
          })}
        </div>
      ) : (
        <div className="px-4 sm:px-6 lg:px-8">
          <EmptyState
            compact
            icon={<Compass size={22} strokeWidth={1.85} />}
            title={
              activeFilter === 'All'
                ? 'No trending series yet'
                : `No series found for ${activeFilter}`
            }
            description={
              activeFilter === 'All'
                ? 'Connect an API source or enable demo data to browse featured manga.'
                : 'Try switching genre filters or explore all available titles.'
            }
            actionLabel={activeFilter === 'All' ? undefined : 'Show all titles'}
            onAction={
              activeFilter === 'All' ? undefined : () => handleFilterClick('All')
            }
          />
        </div>
      )}

      {/* Centered Load More Button — Repeatable 10-card pagination */}
      {items.length > 0 && hasMoreCatalog && (
        <div className="mt-[24px] mb-[12px] flex justify-center px-4">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="inline-flex h-[46px] min-w-[168px] items-center justify-center gap-2 rounded-full px-[28px] text-[13.5px] font-semibold border border-[var(--border-strong)] hover:border-[#C88A55] active:scale-[0.97] disabled:opacity-75"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-card)',
              transition:
                'background-color 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), color 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {isLoadingMore ? (
              <>
                <Loader2
                  size={16}
                  strokeWidth={2.2}
                  className="animate-spin"
                  style={{ color: 'var(--accent)' }}
                  aria-hidden="true"
                />
                <span>Loading…</span>
              </>
            ) : (
              <>
                <Plus
                  size={16}
                  strokeWidth={2.2}
                  style={{ color: 'var(--accent)' }}
                  aria-hidden="true"
                />
                <span>Load More</span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
