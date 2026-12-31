import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRevealOnce } from '../../hooks/useRevealOnce';
import type { MangaCardItem } from '../../types/manga';
import { MangaCard } from '../common/MangaCard';

interface RecommendedSectionProps {
  items: MangaCardItem[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectSeries: (item: MangaCardItem) => void;
  onSeeAll?: () => void;
}

export function RecommendedSection({
  items,
  savedIds,
  onToggleSave,
  onSelectSeries,
  onSeeAll,
}: RecommendedSectionProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const { ref, isVisible } = useRevealOnce<HTMLElement>(0.12);

  const scrollRail = (direction: 'prev' | 'next') => {
    if (!railRef.current) {
      return;
    }
    const distance = direction === 'next' ? 420 : -420;
    railRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      ref={ref}
      id="recommended-section"
      aria-labelledby="recommended-heading"
      data-visible={isVisible ? 'true' : 'false'}
      className="koma-reveal mx-auto w-full max-w-[1380px] pt-9 sm:pt-11 lg:pt-14"
    >
      {/* Header Row */}
      <div className="flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p
            className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] leading-none"
            style={{ color: 'var(--accent)' }}
          >
            FOR YOU
          </p>
          <h2
            id="recommended-heading"
            className="mt-1.5 text-[22px] lg:text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em]"
            style={{ color: 'var(--text-primary)' }}
          >
            Recommended
          </h2>
          <p
            className="mt-1 text-[13px] font-normal leading-[1.45]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Curated from your reading pace and recent searches.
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

      {/* Single Horizontal Swipeable Row (5 cards) */}
      <div className="relative mt-4">
        <div
          ref={railRef}
          className="no-scrollbar flex gap-3 overflow-x-auto snap-x snap-proximity px-4 pb-1 sm:gap-3.5 sm:px-6 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible lg:px-8"
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="snap-start w-[44vw] max-w-[196px] shrink-0 sm:w-[205px] sm:max-w-none lg:w-full"
            >
              <MangaCard
                item={item}
                isSaved={savedIds.includes(item.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectSeries}
              />
            </div>
          ))}
        </div>

        {/* Subtle frosted scroll controls on medium tablet horizontal rail */}
        <button
          type="button"
          aria-label="Scroll recommended left"
          onClick={() => scrollRail('prev')}
          className="hidden md:inline-flex lg:hidden absolute left-2 top-1/2 -translate-y-1/2 z-10 h-[38px] w-[38px] items-center justify-center rounded-full text-white koma-glass-btn active:scale-95"
        >
          <ChevronLeft size={18} strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label="Scroll recommended right"
          onClick={() => scrollRail('next')}
          className="hidden md:inline-flex lg:hidden absolute right-2 top-1/2 -translate-y-1/2 z-10 h-[38px] w-[38px] items-center justify-center rounded-full text-white koma-glass-btn active:scale-95"
        >
          <ChevronRight size={18} strokeWidth={2} />
        </button>
      </div>
    </section>
  );
}
