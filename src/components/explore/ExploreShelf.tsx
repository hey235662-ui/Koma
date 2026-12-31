import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatalogSeries } from '../../types/manga';
import { ExploreCard } from './ExploreCard';

interface ShelfAddContext {
  shelfName: string;
  mangaIds: string[];
  onToggleShelf: (mangaId: string) => void;
}

interface ExploreShelfProps {
  id: string;
  eyebrow: string;
  title: string;
  items: CatalogSeries[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectSeries: (id: string) => void;
  onSeeAll?: () => void;
  highlighted?: boolean;
  highlightKey?: number;
  shelfAddContext?: ShelfAddContext;
}

export function ExploreShelf({
  id,
  eyebrow,
  title,
  items,
  savedIds,
  onToggleSave,
  onSelectSeries,
  onSeeAll,
  highlighted = false,
  highlightKey = 0,
  shelfAddContext,
}: ExploreShelfProps) {
  const railRef = useRef<HTMLDivElement | null>(null);

  const scrollRail = (direction: -1 | 1) => {
    const el = railRef.current;
    if (!el) {
      return;
    }
    const delta = Math.max(320, el.clientWidth * 0.72) * direction;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="group/shelf relative mx-auto w-full max-w-[1380px] pt-7 sm:pt-8 lg:pt-10 scroll-mt-[96px] lg:scroll-mt-[156px]"
    >
      {/* Header row */}
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p
            className="text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
            style={{ color: 'var(--accent)' }}
          >
            {eyebrow}
          </p>
          <h2
            id={`${id}-heading`}
            key={highlighted ? `hl-${highlightKey}` : id}
            className={`mt-1 text-[19px] sm:text-[20px] lg:text-[24px] font-extrabold leading-[1.16] tracking-[-0.025em] ${
              highlighted ? 'koma-shelf-highlight' : ''
            }`}
            style={{ color: 'var(--text-primary)' }}
          >
            {title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onSeeAll}
          aria-label={`See all ${title}`}
          className="group inline-flex items-center gap-1 min-h-[36px] px-1 text-[12.5px] font-semibold whitespace-nowrap shrink-0 bg-transparent border-none transition-opacity hover:opacity-75 active:scale-[0.97]"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>See all</span>
          <ArrowRight
            size={13.5}
            strokeWidth={2}
            className="transition-transform duration-200 ease-out group-hover:translate-x-[2px]"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Horizontal Rail + Desktop Hover Prev/Next Frosted Arrows */}
      <div className="relative mt-3.5">
        <button
          type="button"
          onClick={() => scrollRail(-1)}
          aria-label={`Scroll ${title} left`}
          className="hidden lg:inline-flex items-center justify-center h-[38px] w-[38px] rounded-full text-white koma-glass-btn absolute left-3 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover/shelf:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 active:scale-95"
        >
          <ChevronLeft size={18} strokeWidth={2} />
        </button>

        <div
          ref={railRef}
          className="no-scrollbar flex gap-2.5 sm:gap-3 lg:gap-3.5 overflow-x-auto snap-x snap-proximity px-4 pb-1 sm:px-6 lg:px-8"
        >
          {items.map((item) => (
            <ExploreCard
              key={`${id}-${item.id}`}
              item={item}
              isSaved={savedIds.includes(item.id)}
              onToggleSave={onToggleSave}
              onSelect={onSelectSeries}
              variant="shelf"
              shelfAddMode={
                shelfAddContext
                  ? {
                      shelfName: shelfAddContext.shelfName,
                      isInShelf: shelfAddContext.mangaIds.includes(item.id),
                      onToggleShelf: shelfAddContext.onToggleShelf,
                    }
                  : undefined
              }
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollRail(1)}
          aria-label={`Scroll ${title} right`}
          className="hidden lg:inline-flex items-center justify-center h-[38px] w-[38px] rounded-full text-white koma-glass-btn absolute right-3 top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover/shelf:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 active:scale-95"
        >
          <ChevronRight size={18} strokeWidth={2} />
        </button>
      </div>
    </section>
  );
}
