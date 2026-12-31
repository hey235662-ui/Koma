import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  ChevronDown,
  Clock,
  FileText,
  ListFilter,
  Search,
  X,
} from 'lucide-react';
import { useDraggableSheet } from '../../hooks/useDraggableSheet';
import type {
  MangaChapter,
  ReaderCanvas,
  ReadingProgressEntry,
} from '../../types/manga';
import { filterAndSortChapters } from '../../utils/detailHelpers';
import {
  READER_CANVAS_TOKENS,
  isChapterMarkedRead,
  isRelativeReleaseDate,
} from '../../utils/readerHelpers';

interface ReaderChapterSheetProps {
  isOpen: boolean;
  chapters: MangaChapter[];
  currentChapterNumber: number;
  currentPage: number;
  totalPages: number;
  fallbackLastReadChapter: number | null;
  progress?: ReadingProgressEntry;
  canvas: ReaderCanvas;
  onSelectChapter: (chapter: MangaChapter) => void;
  onClose: () => void;
}

export function ReaderChapterSheet({
  isOpen,
  chapters,
  currentChapterNumber,
  currentPage,
  totalPages,
  fallbackLastReadChapter,
  progress,
  canvas,
  onSelectChapter,
  onClose,
}: ReaderChapterSheetProps) {
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const activeRowRef = useRef<HTMLButtonElement | null>(null);

  const {
    isMounted,
    sheetState,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    handleChromePointerDown,
    handleChromePointerMove,
    handleChromePointerUp,
  } = useDraggableSheet(isOpen, onClose);

  // Reset filter when reopened and immediately center the current active chapter row
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setQuery('');
    const timer = window.setTimeout(() => {
      activeRowRef.current?.scrollIntoView({
        block: 'center',
        behavior: 'auto',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, currentChapterNumber]);

  const filtered = useMemo(
    () => filterAndSortChapters(chapters, query, sortOrder),
    [chapters, query, sortOrder]
  );

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  const tokens = READER_CANVAS_TOKENS[canvas];

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6"
      role="presentation"
    >
      <div
        ref={backdropRef}
        data-state={sheetState}
        onClick={onClose}
        aria-hidden="true"
        className="koma-reader-sheet-backdrop fixed inset-0 z-[60]"
      />

      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="koma-reader-chapters-title"
        data-state={sheetState}
        className="koma-reader-sheet koma-reader-chapters-sheet relative z-[61] flex flex-col overflow-hidden"
        style={{
          backgroundColor: tokens.bg,
          borderColor: tokens.borderStrong,
          color: tokens.text,
        }}
      >
        {/* Drag Handle + Header */}
        <div
          onPointerDown={handleChromePointerDown}
          onPointerMove={handleChromePointerMove}
          onPointerUp={handleChromePointerUp}
          onPointerCancel={handleChromePointerUp}
          className="shrink-0 select-none touch-none"
        >
          <div className="flex justify-center pt-2.5 pb-1 md:hidden">
            <span
              aria-hidden="true"
              className="block h-[4px] w-[38px] rounded-full"
              style={{
                backgroundColor: tokens.isLight
                  ? 'rgba(20, 20, 19, 0.2)'
                  : 'rgba(247, 246, 243, 0.22)',
              }}
            />
          </div>

          <div
            className="flex items-center justify-between px-5 pt-2 pb-3 md:px-6 md:pt-5 md:pb-3.5"
            style={{ borderBottom: `1px solid ${tokens.border}` }}
          >
            <div className="flex items-center gap-2.5">
              <h2
                id="koma-reader-chapters-title"
                className="text-[20px] font-extrabold leading-none tracking-[-0.025em]"
                style={{ color: tokens.text }}
              >
                Chapters
              </h2>
              <span
                className="inline-flex h-[22px] items-center rounded-full px-2 text-[11px] font-bold tabular-nums"
                style={{
                  backgroundColor: tokens.surfaceMuted,
                  color: tokens.textSecondary,
                }}
              >
                {chapters.length}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close chapters"
              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-transparent border-none hover:opacity-75 active:scale-[0.92] transition-all"
              style={{ color: tokens.textSecondary }}
            >
              <X size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Upgraded Toolbar: Quick-Jump Search + List-Sort Toggle */}
        <div
          className="flex shrink-0 items-center gap-[10px] px-4 pt-3 pb-[14px] md:px-5"
          style={{ borderBottom: `1px solid ${tokens.border}` }}
        >
          <div
            className="flex h-[42px] flex-1 items-center rounded-full px-3.5"
            style={{
              backgroundColor: tokens.surfaceMuted,
              border: `1px solid ${tokens.border}`,
            }}
          >
            <Search
              size={14.5}
              strokeWidth={2}
              className="shrink-0"
              style={{ color: tokens.textMuted }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to chapter..."
              aria-label="Filter chapters"
              className="ml-2 w-full bg-transparent text-[13px] font-medium outline-none"
              style={{ color: tokens.text }}
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="ml-1 inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-transparent border-none hover:opacity-75"
                style={{ color: tokens.textSecondary }}
              >
                <X size={13.5} strokeWidth={2.2} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            aria-label={`Sort chapters, currently ${sortOrder}`}
            className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full px-[14px] text-[12.5px] font-semibold whitespace-nowrap active:scale-[0.96]"
            style={{
              backgroundColor: tokens.surfaceMuted,
              border: `1px solid ${tokens.border}`,
              color: tokens.text,
            }}
          >
            <ListFilter
              size={14}
              strokeWidth={1.9}
              className="shrink-0"
              style={{ color: '#C88A55' }}
              aria-hidden="true"
            />
            <span>{sortOrder === 'newest' ? 'Newest' : 'Oldest'}</span>
            <ChevronDown
              size={14}
              strokeWidth={2.1}
              className="shrink-0"
              style={{
                color: tokens.textMuted,
                transform:
                  sortOrder === 'oldest' ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Scrollable 3-Zone Chapter Switcher Cards */}
        <div
          ref={scrollBodyRef}
          className="no-scrollbar flex flex-1 flex-col gap-[9px] overflow-y-auto overscroll-contain px-4 py-3 md:px-5"
          style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
        >
          {filtered.length > 0 ? (
            filtered.map((ch) => {
              const isCurrent = ch.number === currentChapterNumber;
              const isRead =
                !isCurrent &&
                isChapterMarkedRead(ch.number, fallbackLastReadChapter, progress);
              const isRelative = isRelativeReleaseDate(ch.releaseDate);
              const DateIcon = isRelative ? Clock : Calendar;
              const liveProgressPct =
                isCurrent && totalPages > 0
                  ? Math.max(0, Math.min(100, (currentPage / totalPages) * 100))
                  : 0;

              return (
                <button
                  key={ch.id}
                  ref={isCurrent ? activeRowRef : null}
                  type="button"
                  onClick={() => {
                    onSelectChapter(ch);
                    onClose();
                  }}
                  className={`koma-switcher-card group relative flex w-full shrink-0 items-center gap-[9px] sm:gap-[11px] overflow-hidden rounded-[15px] px-[10px] sm:px-[12px] py-[9px] text-left active:scale-[0.985] ${
                    isCurrent ? 'koma-switcher-card-active' : ''
                  }`}
                  style={{
                    backgroundColor: isCurrent
                      ? tokens.isLight
                        ? 'rgba(200, 138, 85, 0.09)'
                        : 'rgba(200, 138, 85, 0.08)'
                      : tokens.surface,
                    border: isCurrent
                      ? '1px solid rgba(200, 138, 85, 0.55)'
                      : `1px solid ${tokens.border}`,
                    opacity: isRead ? 0.78 : 1,
                    transition:
                      'border-color 180ms ease, transform 150ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
                  }}
                >
                  {/* Zone 1: Clean Landscape Thumbnail (zero overlay clutter) */}
                  <div
                    className="h-[42px] w-[62px] sm:h-[46px] sm:w-[74px] shrink-0 overflow-hidden rounded-[9px]"
                    style={{ backgroundColor: tokens.surfaceMuted }}
                  >
                    <img
                      src={ch.thumbnail}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  </div>

                  {/* Zone 2: Center Title-First Chapter Identity */}
                  <div className="min-w-0 flex-1 overflow-visible">
                    <p
                      className="truncate pt-[1px] pb-[1px] text-[14.5px] sm:text-[15px] font-bold leading-[1.35] tracking-[-0.015em]"
                      style={{ color: tokens.text }}
                    >
                      {ch.title}
                    </p>
                    <div className="mt-[3px] flex flex-nowrap items-center gap-[6px]">
                      <span
                        className="whitespace-nowrap text-[10.5px] font-bold uppercase leading-[1.3] tracking-[0.06em] tabular-nums"
                        style={{ color: tokens.textMuted }}
                      >
                        Chapter {ch.number}
                      </span>
                      {isCurrent ? (
                        <span
                          className="inline-flex shrink-0 items-center rounded-full px-[6px] sm:px-2 py-[2px] text-[8.5px] sm:text-[9.5px] font-extrabold uppercase leading-none tracking-[0.05em] whitespace-nowrap"
                          style={{
                            backgroundColor: '#C88A55',
                            color: '#141413',
                          }}
                        >
                          Reading
                        </span>
                      ) : isRead ? (
                        <span
                          className="inline-flex shrink-0 items-center rounded-full px-[6px] py-[2px] text-[8.5px] sm:text-[9.5px] font-bold uppercase leading-none tracking-[0.05em] whitespace-nowrap"
                          style={{
                            backgroundColor: tokens.surfaceMuted,
                            color: tokens.textMuted,
                          }}
                        >
                          Read
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Subtle Vertical Hairline Divider */}
                  <span
                    aria-hidden="true"
                    className="h-[32px] w-px shrink-0"
                    style={{ backgroundColor: tokens.border }}
                  />

                  {/* Zone 3: Right Stacked Icon Metadata */}
                  <div className="flex w-[88px] sm:w-[98px] shrink-0 flex-col gap-[3px] overflow-visible py-[1px] text-[10.5px] sm:text-[11.5px] leading-[1.4] tabular-nums">
                    <span
                      className="inline-flex items-center gap-1 sm:gap-1.5 overflow-visible whitespace-nowrap leading-[1.4]"
                      style={{ color: tokens.textMuted }}
                    >
                      <FileText size={11.5} strokeWidth={1.85} className="shrink-0" aria-hidden="true" />
                      <span
                        className="overflow-visible font-medium leading-[1.4]"
                        style={{ color: tokens.textSecondary }}
                      >
                        {ch.pageCount}p
                      </span>
                    </span>
                    <span
                      className="inline-flex min-w-0 items-center gap-1 sm:gap-1.5 overflow-visible whitespace-nowrap leading-[1.4]"
                      style={{ color: tokens.textMuted }}
                    >
                      <DateIcon size={11.5} strokeWidth={1.85} className="shrink-0" aria-hidden="true" />
                      <span className="truncate py-[1px] leading-[1.4]">{ch.releaseDate}</span>
                    </span>
                  </div>

                  {/* Active READING Card Live Bottom Progress Line */}
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      data-testid="switcher-live-progress-track"
                      className="pointer-events-none absolute right-0 bottom-0 left-0 h-[3px]"
                      style={{ backgroundColor: 'rgba(200, 138, 85, 0.14)' }}
                    >
                      <span
                        data-testid="switcher-live-progress-fill"
                        className="block h-full rounded-r-full"
                        style={{
                          width: `${liveProgressPct.toFixed(1)}%`,
                          backgroundColor: '#C88A55',
                          transition: 'width 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                    </span>
                  )}
                </button>
              );
            })
          ) : (
            <div className="py-10 text-center">
              <p
                className="text-[13.5px] font-semibold"
                style={{ color: tokens.text }}
              >
                No matching chapters
              </p>
              <p
                className="mt-1 text-[12px]"
                style={{ color: tokens.textSecondary }}
              >
                Try a different chapter number or title.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
