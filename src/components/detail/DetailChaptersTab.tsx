import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Calendar,
  Check,
  Download,
  FileText,
  Play,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { MangaChapter, ReadingProgressEntry } from '../../types/manga';
import { filterAndSortChapters } from '../../utils/detailHelpers';
import {
  getChapterRatingKey,
  isChapterMarkedRead,
  resolveDisplayedChapterRating,
} from '../../utils/readerHelpers';

export interface ChapterDownloadItemState {
  status: 'downloading' | 'done';
  progress: number;
}

interface DetailChaptersTabProps {
  mangaId: string;
  chapters: MangaChapter[];
  lastReadChapter: number | null;
  progress?: ReadingProgressEntry;
  chapterRatings?: Record<string, number>;
  downloadStates?: Record<number, ChapterDownloadItemState>;
  onSelectChapter: (chapter: MangaChapter) => void;
  onDownloadChapter?: (chapter: MangaChapter) => void;
}

const CHAPTERS_PAGE_SIZE = 12;

export function DetailChaptersTab({
  mangaId,
  chapters,
  lastReadChapter,
  progress,
  chapterRatings,
  downloadStates,
  onSelectChapter,
  onDownloadChapter,
}: DetailChaptersTabProps) {
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(CHAPTERS_PAGE_SIZE);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isSearchOpen) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isSearchOpen]);

  const filtered = useMemo(
    () => filterAndSortChapters(chapters, query, sortOrder),
    [chapters, query, sortOrder]
  );

  const visibleChapters = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - visibleChapters.length);

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
  };

  const handleCloseSearch = () => {
    setQuery('');
    setIsSearchOpen(false);
  };

  return (
    <div className="w-full">
      {/* Header Controls Row */}
      <div className="flex items-center justify-between gap-3">
        <p
          className="text-[13.5px] font-bold tracking-[-0.01em] tabular-nums"
          style={{ color: 'var(--text-primary)' }}
        >
          {chapters.length} Chapters
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSort}
            aria-label={`Sort chapters, currently ${sortOrder}`}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold whitespace-nowrap active:scale-[0.96]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
              transition:
                'background-color 180ms ease, border-color 180ms ease, transform 140ms ease',
            }}
          >
            <span>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
            <ArrowDown
              size={13}
              strokeWidth={2.2}
              style={{
                color: 'var(--accent)',
                transform: sortOrder === 'oldest' ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => (isSearchOpen ? handleCloseSearch() : setIsSearchOpen(true))}
            aria-expanded={isSearchOpen}
            aria-label={isSearchOpen ? 'Close chapter search' : 'Search chapters'}
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full active:scale-[0.94]"
            style={{
              backgroundColor: isSearchOpen ? 'var(--accent)' : 'var(--bg-surface)',
              color: isSearchOpen ? '#141413' : 'var(--text-primary)',
              border: isSearchOpen
                ? '1px solid transparent'
                : '1px solid var(--border-subtle)',
              transition:
                'background-color 180ms ease, color 180ms ease, border-color 180ms ease, transform 140ms ease',
            }}
          >
            {isSearchOpen ? (
              <X size={15} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Search size={15} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Inline Animated Chapter Search Bar */}
      {isSearchOpen && (
        <div className="koma-chapter-search-enter mt-3">
          <div
            className="flex h-[42px] items-center rounded-full px-3.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <Search
              size={15}
              strokeWidth={1.9}
              className="shrink-0"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(CHAPTERS_PAGE_SIZE);
              }}
              placeholder="Find chapter number or title…"
              aria-label="Search chapters by number or title"
              className="ml-2.5 w-full bg-transparent text-[13px] font-medium outline-none placeholder:text-[var(--text-muted)]"
              style={{ color: 'var(--text-primary)' }}
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear chapter search"
                className="ml-1 inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-transparent border-none hover:opacity-75"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X size={14} strokeWidth={2.2} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Chapter Cards List (1-col mobile / 2-col xl desktop) */}
      {visibleChapters.length > 0 ? (
        <div className="mt-3.5 grid grid-cols-1 gap-2.5 xl:grid-cols-2 xl:gap-3">
          {visibleChapters.map((chapter) => {
            const isRead = isChapterMarkedRead(
              chapter.number,
              lastReadChapter,
              progress
            );
            const showUnreadDot = !isRead && Boolean(chapter.isNew);
            const userRating = chapterRatings?.[getChapterRatingKey(mangaId, chapter.number)];
            const displayRating = resolveDisplayedChapterRating(chapter.rating, userRating);

            const dlState = downloadStates?.[chapter.number];
            const isDlBusy = dlState?.status === 'downloading';
            const isDlDone = dlState?.status === 'done';
            const ringRadius = 13;
            const ringCirc = 2 * Math.PI * ringRadius;
            const ringOffset =
              ringCirc - ((dlState?.progress ?? 0) / 100) * ringCirc;

            return (
              <div
                key={chapter.id}
                className="koma-chapter-card group flex w-full items-center gap-2.5 rounded-[16px] px-[12px] py-[10px]"
              >
                <button
                  type="button"
                  onClick={() => onSelectChapter(chapter)}
                  className="flex min-w-0 flex-1 items-center gap-3 border-none bg-transparent p-0 text-left active:scale-[0.985]"
                >
                  {/* Left: Landscape Thumbnail with Frosted Mini Rating Pill */}
                  <div
                    className="relative h-[58px] w-[92px] lg:h-[66px] lg:w-[108px] shrink-0 overflow-hidden rounded-[11px]"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <img
                      src={chapter.thumbnail}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                    <span
                      aria-label={`Rated ${displayRating.toFixed(1)} out of 5`}
                      className="absolute bottom-[5px] left-[5px] inline-flex items-center gap-[3px] rounded-[6px] px-[6px] py-[2px] text-[10px] font-bold leading-none text-white tabular-nums"
                      style={{
                        backgroundColor: 'rgba(14, 14, 13, 0.74)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)',
                      }}
                    >
                      <Star
                        size={9.5}
                        fill="#C88A55"
                        stroke="#C88A55"
                        aria-hidden="true"
                      />
                      <span>{displayRating.toFixed(1)}</span>
                    </span>
                  </div>

                  {/* Center: Title-First 3-Line Editorial Hierarchy */}
                  <div className="min-w-0 flex-1 overflow-visible">
                    <p
                      className="truncate py-[1px] text-[15px] font-bold leading-[1.35] tracking-[-0.015em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {chapter.title}
                    </p>

                    <div className="mt-[3px] flex min-w-0 items-center gap-[6px]">
                      <span
                        className="whitespace-nowrap text-[10.5px] font-bold uppercase leading-[1.3] tracking-[0.06em] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Chapter {chapter.number}
                      </span>
                      {isRead ? (
                        <span
                          className="inline-flex h-[18px] shrink-0 items-center rounded-full px-[7px] text-[10px] font-semibold leading-none"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          Read
                        </span>
                      ) : showUnreadDot ? (
                        <span
                          className="inline-block h-[6px] w-[6px] shrink-0 rounded-full"
                          style={{ backgroundColor: '#C88A55' }}
                          aria-label="New unread chapter"
                        />
                      ) : null}
                    </div>

                    <div
                      className="mt-[5px] flex items-center gap-2 overflow-visible pt-[1px] pb-[2px] text-[11.5px] font-medium leading-[1.45] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span className="inline-flex shrink-0 items-center gap-1 overflow-visible whitespace-nowrap leading-[1.45]">
                        <Calendar size={12.5} strokeWidth={1.85} className="shrink-0" aria-hidden="true" />
                        <span className="overflow-visible leading-[1.45]">{chapter.releaseDate}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[11px] w-px shrink-0"
                        style={{
                          backgroundColor: 'var(--border-strong)',
                          opacity: 0.7,
                        }}
                      />
                      <span className="inline-flex shrink-0 items-center gap-1 overflow-visible whitespace-nowrap leading-[1.45]">
                        <FileText size={12.5} strokeWidth={1.85} className="shrink-0" aria-hidden="true" />
                        <span className="overflow-visible leading-[1.45]">{chapter.pageCount} pages</span>
                      </span>
                    </div>
                  </div>
                </button>

                {/* Right: Single-Chapter Download + Play Actions */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {onDownloadChapter && (
                    <button
                      type="button"
                      onClick={() => onDownloadChapter(chapter)}
                      disabled={isDlBusy}
                      aria-label={
                        isDlBusy
                          ? `Downloading Chapter ${chapter.number}, ${dlState?.progress ?? 0}%`
                          : `Download Chapter ${chapter.number}`
                      }
                      className="relative inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-none transition-colors active:scale-[0.92] disabled:cursor-wait"
                      style={{
                        backgroundColor: isDlDone
                          ? 'rgba(200, 138, 85, 0.2)'
                          : 'var(--bg-subtle)',
                        color: isDlDone || isDlBusy ? '#C88A55' : 'var(--text-secondary)',
                      }}
                    >
                      {isDlBusy ? (
                        <svg
                          width="34"
                          height="34"
                          viewBox="0 0 34 34"
                          className="-rotate-90"
                          aria-hidden="true"
                        >
                          <circle
                            cx="17"
                            cy="17"
                            r={ringRadius}
                            fill="none"
                            stroke="var(--border-strong)"
                            strokeWidth="2.5"
                          />
                          <circle
                            cx="17"
                            cy="17"
                            r={ringRadius}
                            fill="none"
                            stroke="#C88A55"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeDasharray={ringCirc}
                            strokeDashoffset={ringOffset}
                          />
                        </svg>
                      ) : isDlDone ? (
                        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                      ) : (
                        <Download size={14} strokeWidth={2} aria-hidden="true" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectChapter(chapter)}
                    aria-label={`Read Chapter ${chapter.number}`}
                    className="koma-chapter-play inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-none active:scale-[0.92]"
                  >
                    <Play
                      size={13}
                      fill="#C88A55"
                      stroke="#C88A55"
                      strokeWidth={1.8}
                      className="translate-x-[1px]"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="mt-5 rounded-[18px] px-5 py-10 text-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <p
            className="text-[14px] font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            No matching chapters
          </p>
          <p
            className="mt-1 text-[12.5px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Try another chapter number or keyword.
          </p>
        </div>
      )}

      {/* Load More Chapters Pagination */}
      {remaining > 0 && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + CHAPTERS_PAGE_SIZE)}
            className="inline-flex h-[44px] items-center justify-center gap-2 rounded-full px-6 text-[13px] font-semibold active:scale-[0.97]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-card)',
              transition:
                'background-color 180ms ease, border-color 180ms ease, transform 140ms ease',
            }}
          >
            <Plus size={15} strokeWidth={2.2} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span>Load More Chapters</span>
          </button>
        </div>
      )}
    </div>
  );
}
