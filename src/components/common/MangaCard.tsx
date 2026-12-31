import { useState } from 'react';
import { Bookmark, Star } from 'lucide-react';
import type { MangaCardItem } from '../../types/manga';

interface MangaCardProps {
  item: MangaCardItem;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelect?: (item: MangaCardItem) => void;
  enterDelayMs?: number;
}

export function MangaCard({
  item,
  isSaved,
  onToggleSave,
  onSelect,
  enterDelayMs,
}: MangaCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [popKey, setPopKey] = useState(0);

  const shouldAnimateEnter = typeof enterDelayMs === 'number';

  const handleBookmarkClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isSaved) {
      setPopKey((k) => k + 1);
    }
    onToggleSave(item.id);
  };

  return (
    <article
      className={`group relative aspect-[3/4] w-full overflow-hidden rounded-[18px] active:scale-[0.98] ${
        shouldAnimateEnter ? 'koma-card-enter' : ''
      }`}
      style={{
        border: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-subtle)',
        boxShadow: 'var(--shadow-card)',
        animationDelay: shouldAnimateEnter ? `${enterDelayMs}ms` : undefined,
        transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Full-card tap area opening Manga Detail Page */}
      <button
        type="button"
        onClick={() => onSelect?.(item)}
        aria-label={`${item.title}, ${item.displayGenre}, ${item.latestChapter}, rated ${item.rating.toFixed(1)}`}
        className="relative block h-full w-full bg-transparent border-none p-0 text-left"
      >
        {!isLoaded && (
          <span
            className="absolute inset-0 koma-skeleton"
            aria-hidden="true"
          />
        )}
        <img
          src={item.cover}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          className="koma-card-img h-full w-full object-cover object-[center_18%]"
          style={{ opacity: isLoaded ? 1 : 0 }}
        />

        {/* Soft bottom-to-top dark scrim */}
        <span
          className="pointer-events-none absolute inset-0 koma-card-scrim"
          aria-hidden="true"
        />

        {/* Internal Bottom Overlay Copy — Zero text below card */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 block p-[12px] sm:p-[14px]">
          <span className="block text-[14.5px] sm:text-[15.5px] font-bold leading-[1.22] tracking-[-0.015em] text-white line-clamp-2">
            {item.title}
          </span>
          <span className="mt-1.5 flex items-center gap-1.5 text-[11.5px] font-medium leading-none text-[#DCDAD5] tabular-nums whitespace-nowrap overflow-hidden">
            <span className="truncate">{item.displayGenre}</span>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span className="shrink-0">{item.latestChapter}</span>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span className="inline-flex items-center gap-0.5 shrink-0">
              <Star
                size={10.5}
                strokeWidth={2}
                fill="#C88A55"
                stroke="#C88A55"
                aria-hidden="true"
              />
              {item.rating.toFixed(1)}
            </span>
          </span>
        </span>
      </button>

      {/* Top-Right Frosted Glass Bookmark Toggle ONLY — Top-Left stays completely clean */}
      <button
        type="button"
        onClick={handleBookmarkClick}
        aria-pressed={isSaved}
        aria-label={
          isSaved
            ? `Remove ${item.title} from bookmarks`
            : `Bookmark ${item.title}`
        }
        className="absolute top-[5px] right-[5px] z-[2] inline-flex h-[44px] w-[44px] items-center justify-center bg-transparent border-none p-0 active:scale-[0.9] transition-transform duration-150"
      >
        <span className="koma-card-bookmark inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px]">
          <span
            key={`card-bm-${popKey}`}
            className={`inline-flex items-center justify-center ${
              isSaved && popKey > 0 ? 'koma-bookmark-pop' : ''
            }`}
          >
            <Bookmark
              size={16}
              strokeWidth={1.85}
              stroke={isSaved ? '#C88A55' : '#FFFFFF'}
              fill={isSaved ? '#C88A55' : 'none'}
              className="transition-colors duration-200"
              aria-hidden="true"
            />
          </span>
        </span>
      </button>
    </article>
  );
}
