import type { CatalogSeries } from '../../types/manga';
import { ExploreCard } from '../explore/ExploreCard';

interface DetailRelatedTabProps {
  items: CatalogSeries[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectSeries: (id: string) => void;
}

export function DetailRelatedTab({
  items,
  savedIds,
  onToggleSave,
  onSelectSeries,
}: DetailRelatedTabProps) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-3">
        <h3
          className="text-[14px] font-bold tracking-[-0.015em]"
          style={{ color: 'var(--text-primary)' }}
        >
          Similar Series
        </h3>
        <span
          className="text-[12px] font-semibold tabular-nums"
          style={{ color: 'var(--text-muted)' }}
        >
          {items.length} Titles
        </span>
      </div>

      {items.length > 0 ? (
        <div className="mt-3.5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 lg:gap-4">
          {items.map((item) => (
            <ExploreCard
              key={`rel-${item.id}`}
              item={item}
              isSaved={savedIds.includes(item.id)}
              onToggleSave={onToggleSave}
              onSelect={() => onSelectSeries(item.id)}
              variant="grid"
            />
          ))}
        </div>
      ) : (
        <p
          className="mt-4 text-[13px] leading-[1.5]"
          style={{ color: 'var(--text-muted)' }}
        >
          No related titles are linked in this catalog yet.
        </p>
      )}
    </div>
  );
}
