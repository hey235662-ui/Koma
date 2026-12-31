import { Star } from 'lucide-react';
import type { CatalogSeries } from '../../types/manga';
import { EmptyState } from '../common/EmptyState';

interface FavoritesTabProps {
  items: CatalogSeries[];
  searchQuery: string;
  onOpenSeries: (mangaId: string) => void;
  onRemoveFavorite: (mangaId: string, idx: number, title: string) => void;
  onExplore: () => void;
  onClearSearch: () => void;
}

export function FavoritesTab({
  items,
  searchQuery,
  onOpenSeries,
  onRemoveFavorite,
  onExplore,
  onClearSearch,
}: FavoritesTabProps) {
  if (items.length === 0) {
    const isFiltering = searchQuery.trim().length > 0;
    return (
      <EmptyState
        icon={<Star size={22} strokeWidth={1.85} />}
        title={isFiltering ? 'No favorite matches' : 'No favorites yet'}
        description={
          isFiltering
            ? `No favorited series match “${searchQuery}”.`
            : 'Favorite any series from its details menu to feature it here and sharpen your recommendations.'
        }
        actionLabel={isFiltering ? 'Clear search' : 'Explore Series'}
        onAction={isFiltering ? onClearSearch : onExplore}
      />
    );
  }

  return (
    <div className="koma-tab-settle grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-4">
      {items.map((series, idx) => (
        <article
          key={series.id}
          className="group relative aspect-[3/4] w-full overflow-hidden rounded-[16px] active:scale-[0.98] transition-transform"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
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

          {/* Circular frosted Warm Caramel Star remove toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveFavorite(series.id, idx, series.title);
            }}
            aria-pressed={true}
            aria-label={`Remove ${series.title} from Favorites`}
            className="absolute top-[3px] right-[3px] z-[4] inline-flex h-[44px] w-[44px] items-center justify-center bg-transparent border-none p-0 transition-transform duration-150 hover:scale-105 active:scale-[0.9]"
          >
            <span
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full"
              style={{
                backgroundColor: 'rgba(14, 14, 13, 0.58)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <Star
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
