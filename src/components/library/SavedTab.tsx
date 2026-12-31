import { Bookmark, Star } from 'lucide-react';
import type { CatalogSeries, SavedBookmarkEntry } from '../../types/manga';
import { EmptyState } from '../common/EmptyState';

interface SavedTabProps {
  items: Array<{ entry: SavedBookmarkEntry; series: CatalogSeries }>;
  searchQuery: string;
  onOpenSeries: (mangaId: string) => void;
  onRemoveSaved: (entry: SavedBookmarkEntry, title: string) => void;
  onExplore: () => void;
  onClearSearch: () => void;
}

export function SavedTab({
  items,
  searchQuery,
  onOpenSeries,
  onRemoveSaved,
  onExplore,
  onClearSearch,
}: SavedTabProps) {
  if (items.length === 0) {
    const isFiltering = searchQuery.trim().length > 0;
    return (
      <EmptyState
        icon={<Bookmark size={22} strokeWidth={1.85} />}
        title={isFiltering ? 'No saved matches' : 'Your saved shelf is empty'}
        description={
          isFiltering
            ? `No saved series match “${searchQuery}”.`
            : 'Bookmark any series across Home, Explore, or Reader to collect it here.'
        }
        actionLabel={isFiltering ? 'Clear search' : 'Explore Series'}
        onAction={isFiltering ? onClearSearch : onExplore}
      />
    );
  }

  return (
    <div className="koma-tab-settle grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-4">
      {items.map(({ entry, series }) => (
        <article
          key={series.id}
          className="group relative aspect-[3/4] w-full overflow-hidden rounded-[16px] active:scale-[0.98] transition-transform"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {/* Full-bleed tap area opening Manga Detail Page */}
          <button
            type="button"
            onClick={() => onOpenSeries(series.id)}
            aria-label={`Open ${series.title}, rated ${series.rating.toFixed(1)}, ${series.latestChapter}`}
            className="relative block h-full w-full bg-transparent border-none p-0 text-left"
          >
            <img
              src={series.cover}
              alt={series.title}
              loading="lazy"
              className="koma-card-img h-full w-full object-cover object-[center_18%]"
            />
            <span
              aria-hidden="true"
              className="koma-card-scrim pointer-events-none absolute inset-0"
            />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 block p-[12px]">
              <span className="block text-[14.5px] font-bold leading-[1.22] tracking-[-0.015em] text-white line-clamp-2">
                {series.title}
              </span>
              <span className="mt-1 flex items-center gap-1.5 text-[11.5px] font-medium leading-none text-[#DCDAD5] tabular-nums">
                <span className="inline-flex items-center gap-0.5 text-white">
                  <Star
                    size={10.5}
                    fill="#C88A55"
                    stroke="#C88A55"
                    aria-hidden="true"
                  />
                  {series.rating.toFixed(1)}
                </span>
                <span aria-hidden="true" className="text-white/45">
                  ·
                </span>
                <span>{series.latestChapter}</span>
              </span>
            </span>
          </button>

          {/* Homepage-style frosted rounded-square Bookmark toggle — one-tap unsave */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveSaved(entry, series.title);
            }}
            aria-pressed={true}
            aria-label={`Remove ${series.title} from Saved`}
            className="absolute top-[3px] right-[3px] z-[4] inline-flex h-[44px] w-[44px] items-center justify-center bg-transparent border-none p-0 transition-transform duration-150 hover:scale-105 active:scale-[0.9]"
          >
            <span
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px]"
              style={{
                backgroundColor: 'rgba(14, 14, 13, 0.58)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <Bookmark
                size={16}
                strokeWidth={1.85}
                stroke="#C88A55"
                fill="#C88A55"
                aria-hidden="true"
              />
            </span>
          </button>
        </article>
      ))}
    </div>
  );
}
