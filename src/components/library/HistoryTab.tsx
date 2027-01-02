import { useMemo } from 'react';
import { Clock, FileText, Play, Star } from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import type { CatalogSeries, ReadingHistoryEntry } from '../../types/manga';
import { buildMangaDetail } from '../../utils/detailHelpers';
import {
  formatHistoryRelativeTime,
  groupHistoryByDate,
} from '../../utils/libraryHelpers';
import {
  getChapterRatingKey,
  resolveDisplayedChapterRating,
} from '../../utils/readerHelpers';
import { EmptyState } from '../common/EmptyState';

interface HistoryTabProps {
  entries: ReadingHistoryEntry[];
  catalogMap: Map<string, CatalogSeries>;
  chapterRatings?: Record<string, number>;
  searchQuery: string;
  onResumeEntry: (entry: ReadingHistoryEntry) => void;
  onExplore: () => void;
  onClearSearch: () => void;
}

export function HistoryTab({
  entries,
  catalogMap,
  chapterRatings,
  searchQuery,
  onResumeEntry,
  onExplore,
  onClearSearch,
}: HistoryTabProps) {
  const { heroSlides } = useKoma();
  const groups = groupHistoryByDate(entries);

  // Resolve real chapter thumbnails & ratings matching Detail Page Chapter Cards 1:1
  const chapterMetaMap = useMemo(() => {
    const map = new Map<string, { thumbnail: string; rating: number }>();
    const seenManga = new Set<string>();
    const catalogList = Array.from(catalogMap.values());
    for (const entry of entries) {
      if (seenManga.has(entry.mangaId)) continue;
      seenManga.add(entry.mangaId);
      const series = catalogMap.get(entry.mangaId);
      if (!series) continue;
      const detail = buildMangaDetail(series, catalogList, { heroSlides });
      for (const ch of detail.chapters) {
        map.set(`${series.id}:${ch.number}`, {
          thumbnail: ch.thumbnail,
          rating: ch.rating,
        });
      }
    }
    return map;
  }, [entries, catalogMap, heroSlides]);

  if (groups.length === 0) {
    const isFiltering = searchQuery.trim().length > 0;
    return (
      <EmptyState
        icon={<Clock size={22} strokeWidth={1.85} />}
        title={isFiltering ? 'No matching history' : 'No reading history yet'}
        description={
          isFiltering
            ? `No chapters match “${searchQuery}”.`
            : 'Open any chapter in the Reader and your progress trail will appear here.'
        }
        actionLabel={isFiltering ? 'Clear search' : 'Explore Series'}
        onAction={isFiltering ? onClearSearch : onExplore}
      />
    );
  }

  return (
    <div className="koma-tab-settle space-y-6">
      {groups.map((group) => (
        <section key={group.label} aria-label={group.label}>
          <h2
            className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
            style={{ color: '#C88A55' }}
          >
            {group.label}
          </h2>

          <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2 xl:gap-3">
            {group.items.map((entry) => {
              const series = catalogMap.get(entry.mangaId);
              if (!series) {
                return null;
              }
              const meta = chapterMetaMap.get(`${entry.mangaId}:${entry.chapterNumber}`);
              const thumbSrc = meta?.thumbnail ?? series.cover;
              const baseRating = meta?.rating ?? series.rating;
              const userRating =
                chapterRatings?.[getChapterRatingKey(entry.mangaId, entry.chapterNumber)];
              const displayRating = resolveDisplayedChapterRating(baseRating, userRating);

              const isDone = entry.page >= entry.totalPages;
              const pct = Math.max(
                4,
                Math.min(100, (entry.page / Math.max(1, entry.totalPages)) * 100)
              );

              return (
                <button
                  key={`${entry.mangaId}-${entry.chapterNumber}`}
                  type="button"
                  onClick={() => onResumeEntry(entry)}
                  className="koma-chapter-card group flex w-full items-center gap-3 rounded-[16px] px-[12px] py-[10px] text-left active:scale-[0.985]"
                >
                  {/* Zone 1: Left Landscape Thumbnail with frosted ★ rating pill & slim 2.5px caramel bar */}
                  <div
                    className="relative h-[58px] w-[92px] lg:h-[66px] lg:w-[108px] shrink-0 overflow-hidden rounded-[11px]"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    {thumbSrc && (
                      <img
                        src={thumbSrc}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-[center_22%] transition-transform duration-300 ease-out group-hover:scale-105"
                      />
                    )}
                    <span
                      aria-label={`Rated ${displayRating.toFixed(1)} out of 5`}
                      className="absolute bottom-[6px] left-[5px] inline-flex items-center gap-[3px] rounded-[6px] px-[6px] py-[2px] text-[10px] font-bold leading-none text-white tabular-nums"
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
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2.5px]"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.16)' }}
                    >
                      <div
                        className="h-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: '#C88A55',
                        }}
                      />
                    </div>
                  </div>

                  {/* Zone 2: Center Title-First 3-Line Editorial Hierarchy matching Detail Page Chapter Cards */}
                  <div className="min-w-0 flex-1 overflow-visible">
                    <p
                      className="truncate py-[1px] text-[15px] font-bold leading-[1.35] tracking-[-0.015em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {entry.chapterTitle}
                    </p>

                    <div className="mt-[3px] flex min-w-0 items-center gap-[6px]">
                      <span
                        className="flex min-w-0 items-center text-[10.5px] font-bold uppercase leading-[1.3] tracking-[0.04em] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span className="truncate">{series.title}</span>
                        <span className="shrink-0 whitespace-nowrap">
                          &nbsp;· CH. {entry.chapterNumber}
                        </span>
                      </span>
                      {isDone ? (
                        <span
                          className="inline-flex h-[18px] shrink-0 items-center rounded-full px-[7px] text-[10px] font-semibold leading-none"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          Read
                        </span>
                      ) : (
                        <span
                          className="inline-flex h-[18px] shrink-0 items-center rounded-full px-[7px] text-[10px] font-semibold leading-none"
                          style={{
                            backgroundColor: 'rgba(200, 138, 85, 0.14)',
                            color: '#C88A55',
                          }}
                        >
                          Reading
                        </span>
                      )}
                    </div>

                    <div
                      className="mt-[5px] flex items-center gap-2 overflow-visible pt-[1px] pb-[2px] text-[11.5px] font-medium leading-[1.45] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span className="inline-flex shrink-0 items-center gap-1 overflow-visible whitespace-nowrap leading-[1.45]">
                        <Clock
                          size={12.5}
                          strokeWidth={1.85}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                        <span className="overflow-visible leading-[1.45]">
                          {formatHistoryRelativeTime(entry.readAt)}
                        </span>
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
                        <FileText
                          size={12.5}
                          strokeWidth={1.85}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                        <span className="overflow-visible leading-[1.45]">
                          {entry.page}/{entry.totalPages} pages
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Zone 3: Right Refined Caramel-Tinted Play Circle */}
                  <span
                    aria-hidden="true"
                    className="koma-chapter-play inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full"
                  >
                    <Play
                      size={13}
                      fill="#C88A55"
                      stroke="#C88A55"
                      strokeWidth={1.8}
                      className="translate-x-[1px]"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
