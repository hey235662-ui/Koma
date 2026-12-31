import { ChevronRight, Library, Star } from 'lucide-react';
import {
  type Shelf,
  formatShelfCountLabel,
  formatShelfRelativeTime,
} from '../../data/shelves';
import type { CatalogSeries } from '../../types/manga';
import { EmptyState } from '../common/EmptyState';
import { ShelfCoverVisual } from './ShelfCoverVisual';

interface ShelvesTabProps {
  shelves: Shelf[];
  catalogMap: Map<string, CatalogSeries>;
  searchQuery: string;
  onSelectShelf: (shelfId: string) => void;
  onCreateShelf: () => void;
  onClearSearch: () => void;
}

/**
 * Box-free, hairline-free open-canvas Shelves tab.
 * ZERO card boxes, ZERO border-b/divide-y/<hr>, ZERO three-dot buttons on rows.
 */
export function ShelvesTab({
  shelves,
  catalogMap,
  searchQuery,
  onSelectShelf,
  onCreateShelf,
  onClearSearch,
}: ShelvesTabProps) {
  const hasQuery = searchQuery.trim().length > 0;

  if (shelves.length === 0) {
    return (
      <EmptyState
        icon={<Library size={22} strokeWidth={1.8} />}
        title={hasQuery ? 'No matching shelves' : 'No shelves yet'}
        description={
          hasQuery
            ? `Nothing matched “${searchQuery.trim()}”. Try another keyword.`
            : 'Organize your favorite manga into custom shelves with unique covers.'
        }
        actionLabel={hasQuery ? 'Clear Search' : '+ Create Shelf'}
        onAction={hasQuery ? onClearSearch : onCreateShelf}
      />
    );
  }

  return (
    <div className="koma-tab-settle pt-1 pb-6">
      <div className="flex flex-col gap-[22px] lg:grid lg:grid-cols-2 lg:gap-x-[36px] lg:gap-y-[28px]">
        {shelves.map((shelf) => {
          const countLabel = formatShelfCountLabel(shelf.mangaIds.length);
          const relTime = formatShelfRelativeTime(shelf.updatedAt);
          const isFav = Boolean(shelf.isFavorite);

          return (
            <button
              key={shelf.id}
              type="button"
              onClick={() => onSelectShelf(shelf.id)}
              className={`group flex items-center gap-4 border-none text-left transition-opacity active:opacity-80 ${
                isFav
                  ? 'koma-shelf-fav-wash -mx-[10px] -my-[4px] w-[calc(100%+20px)] rounded-[18px] px-[10px] py-[8px]'
                  : 'w-full bg-transparent p-0'
              }`}
            >
              <span className={isFav ? 'koma-shelf-fav-cover shrink-0' : 'shrink-0'}>
                <ShelfCoverVisual shelf={shelf} catalogMap={catalogMap} size="md" />
              </span>

              <div className="min-w-0 flex-1 py-0.5">
                {/* Line 1 (TOP) — Bold Shelf Name + Glowing Star when favorited */}
                <div className="flex items-center gap-1.5">
                  <h3
                    className="truncate text-[16.5px] font-bold leading-[1.3] tracking-[-0.015em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {shelf.name}
                  </h3>
                  {isFav && (
                    <Star
                      size={13}
                      strokeWidth={2}
                      fill="#C88A55"
                      stroke="#C88A55"
                      className="shrink-0"
                      style={{ filter: 'drop-shadow(0 0 6px rgba(200, 138, 85, 0.55))' }}
                      aria-label="Favorited shelf"
                    />
                  )}
                </div>

                {/* Line 2 (MIDDLE) — Description (omitted gracefully when empty) */}
                {shelf.description.length > 0 && (
                  <p
                    className="mt-1 line-clamp-2 text-[13px] leading-[1.45]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {shelf.description}
                  </p>
                )}

                {/* Line 3 (BOTTOM) — Series Count & Relative Time ONLY (ZERO "Updated" word) */}
                <p
                  className="mt-1.5 text-[12px] leading-[1.45] tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span style={{ color: '#C88A55', fontWeight: 600 }}>
                    {countLabel}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{relTime}</span>
                </p>
              </div>

              <ChevronRight
                size={18}
                strokeWidth={2}
                className="shrink-0 transition-all duration-200 ease-out group-hover:translate-x-[3px] group-hover:text-[#C88A55]"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
