import { useState } from 'react';
import { Bookmark, Check, Plus, Star } from 'lucide-react';
import type { CatalogSeries } from '../../types/manga';

export interface ShelfAddModeProps {
  shelfName: string;
  isInShelf: boolean;
  onToggleShelf: (id: string) => void;
}

interface ExploreCardProps {
  item: CatalogSeries;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelect?: (id: string) => void;
  variant?: 'shelf' | 'grid';
  shelfAddMode?: ShelfAddModeProps;
}

export function ExploreCard({
  item,
  isSaved,
  onToggleSave,
  onSelect,
  variant = 'shelf',
  shelfAddMode,
}: ExploreCardProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [popKey, setPopKey] = useState(0);

  const handleBookmarkClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isSaved) {
      setPopKey((k) => k + 1);
    }
    onToggleSave(item.id);
  };

  const handleShelfAddClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (shelfAddMode && !shelfAddMode.isInShelf) {
      setPopKey((k) => k + 1);
    }
    shelfAddMode?.onToggleShelf(item.id);
  };

  const widthClass =
    variant === 'shelf'
      ? 'w-[148px] sm:w-[154px] lg:w-[162px] shrink-0 snap-start'
      : 'w-full';

  return (
    <article
      className={`group relative aspect-[3/4] overflow-hidden rounded-[15px] active:scale-[0.98] ${widthClass}`}
      style={{
        border: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-subtle)',
        boxShadow: 'var(--shadow-card)',
        transition:
          'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Full-card tap target opening Manga Detail Page */}
      <button
        type="button"
        onClick={() => onSelect?.(item.id)}
        aria-label={`${item.title}, ${item.format}, ${item.displayGenre}, ${item.latestChapter}, rated ${item.rating.toFixed(1)}`}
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

        {/* Internal compact overlay copy — zero rank numbers, zero text below card */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 block p-[9px] sm:p-[10px]">
          <span className="block text-[12.5px] sm:text-[13px] font-bold leading-[1.2] tracking-[-0.015em] text-white line-clamp-2">
            {item.title}
          </span>
          <span className="mt-1 flex items-center gap-[3px] text-[10px] font-medium leading-none text-[#DCDAD5] tabular-nums whitespace-nowrap overflow-hidden">
            <span className="truncate">{item.displayGenre}</span>
            <span aria-hidden="true" className="text-white/45 shrink-0">
              ·
            </span>
            <span className="shrink-0">{item.latestChapter}</span>
            <span aria-hidden="true" className="text-white/45 shrink-0">
              ·
            </span>
            <span className="inline-flex items-center gap-0.5 shrink-0">
              <Star
                size={9}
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

      {/* Top-Right Action: Shelf Add '+' / '✓' when adding to a shelf, otherwise Bookmark */}
      {shelfAddMode ? (
        <button
          type="button"
          onClick={handleShelfAddClick}
          aria-pressed={shelfAddMode.isInShelf}
          aria-label={
            shelfAddMode.isInShelf
              ? `Remove ${item.title} from ${shelfAddMode.shelfName}`
              : `Add ${item.title} to ${shelfAddMode.shelfName}`
          }
          className="absolute top-[2px] right-[2px] z-[2] inline-flex h-[40px] w-[40px] items-center justify-center bg-transparent border-none p-0 active:scale-[0.88] transition-transform duration-150"
        >
          <span
            key={`exp-shelf-${popKey}-${shelfAddMode.isInShelf ? 'in' : 'out'}`}
            className={`inline-flex h-[28px] w-[28px] items-center justify-center rounded-full transition-colors duration-150 ${
              shelfAddMode.isInShelf && popKey > 0 ? 'koma-bookmark-pop' : ''
            }`}
            style={{
              backgroundColor: shelfAddMode.isInShelf
                ? '#C88A55'
                : 'rgba(14, 14, 13, 0.68)',
              border: shelfAddMode.isInShelf
                ? '1px solid #C88A55'
                : '1px solid rgba(255, 255, 255, 0.28)',
              backdropFilter: shelfAddMode.isInShelf ? undefined : 'blur(8px)',
              WebkitBackdropFilter: shelfAddMode.isInShelf ? undefined : 'blur(8px)',
              color: shelfAddMode.isInShelf ? '#141413' : '#FFFFFF',
            }}
          >
            {shelfAddMode.isInShelf ? (
              <Check size={15} strokeWidth={2.8} aria-hidden="true" />
            ) : (
              <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            )}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleBookmarkClick}
          aria-pressed={isSaved}
          aria-label={
            isSaved
              ? `Remove ${item.title} from bookmarks`
              : `Bookmark ${item.title}`
          }
          className="absolute top-[2px] right-[2px] z-[2] inline-flex h-[40px] w-[40px] items-center justify-center bg-transparent border-none p-0 active:scale-[0.9] transition-transform duration-150"
        >
          <span className="koma-card-bookmark inline-flex h-[28px] w-[28px] items-center justify-center rounded-[8px]">
            <span
              key={`exp-bm-${popKey}`}
              className={`inline-flex items-center justify-center ${
                isSaved && popKey > 0 ? 'koma-bookmark-pop' : ''
              }`}
            >
              <Bookmark
                size={14}
                strokeWidth={1.9}
                stroke={isSaved ? '#C88A55' : '#FFFFFF'}
                fill={isSaved ? '#C88A55' : 'none'}
                className="transition-colors duration-200"
                aria-hidden="true"
              />
            </span>
          </span>
        </button>
      )}
    </article>
  );
}
