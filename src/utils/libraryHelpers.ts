import type {
  CatalogSeries,
  ExploreGenre,
  ReadingHistoryEntry,
  SavedBookmarkEntry,
} from '../types/manga';
import type { Shelf } from '../data/shelves';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface RecommendedPick {
  series: CatalogSeries;
  reason: string;
  eyebrow: string;
}

export interface HistoryDateGroup {
  label: 'TODAY' | 'YESTERDAY' | 'EARLIER THIS WEEK';
  items: ReadingHistoryEntry[];
}

/**
 * Parses saved bookmarks supporting both new chronological SavedBookmarkEntry[]
 * and legacy string[]. Returns null ONLY when raw is null (first visit).
 */
export function parseSavedBookmarks(
  raw: string | null,
  fallbackNow = Date.now()
): SavedBookmarkEntry[] | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const entries: SavedBookmarkEntry[] = [];
    parsed.forEach((item, idx) => {
      if (typeof item === 'string' && item.trim().length > 0) {
        if (!seen.has(item)) {
          seen.add(item);
          entries.push({ mangaId: item, savedAt: fallbackNow - idx * 1000 });
        }
      } else if (item && typeof item === 'object' && !Array.isArray(item)) {
        const obj = item as Record<string, unknown>;
        if (typeof obj.mangaId === 'string' && obj.mangaId.trim().length > 0 && !seen.has(obj.mangaId)) {
          seen.add(obj.mangaId);
          const ts =
            typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt)
              ? obj.savedAt
              : fallbackNow - idx * 1000;
          entries.push({ mangaId: obj.mangaId, savedAt: ts });
        }
      }
    });
    return entries.sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export function toggleSavedBookmarkEntry(
  entries: SavedBookmarkEntry[],
  mangaId: string,
  now = Date.now()
): SavedBookmarkEntry[] {
  const exists = entries.some((entry) => entry.mangaId === mangaId);
  if (exists) {
    return entries.filter((entry) => entry.mangaId !== mangaId);
  }
  return [{ mangaId, savedAt: now }, ...entries];
}

export function removeSavedBookmarkEntry(
  entries: SavedBookmarkEntry[],
  mangaId: string
): SavedBookmarkEntry[] {
  return entries.filter((entry) => entry.mangaId !== mangaId);
}

/**
 * Restores a previously removed bookmark entry using its original savedAt
 * timestamp, re-sorting newest-first so it returns to its exact original slot.
 */
export function restoreSavedBookmarkEntry(
  entries: SavedBookmarkEntry[],
  entry: SavedBookmarkEntry
): SavedBookmarkEntry[] {
  if (entries.some((item) => item.mangaId === entry.mangaId)) {
    return entries;
  }
  return [...entries, entry].sort((a, b) => b.savedAt - a.savedAt);
}

/**
 * Parses reading history entries from localStorage.
 * Returns null ONLY when raw is null (first visit).
 */
export function parseReadingHistory(raw: string | null): ReadingHistoryEntry[] | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const valid: ReadingHistoryEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        continue;
      }
      const obj = item as Record<string, unknown>;
      if (
        typeof obj.mangaId === 'string' &&
        typeof obj.chapterNumber === 'number' &&
        typeof obj.chapterTitle === 'string' &&
        typeof obj.page === 'number' &&
        typeof obj.totalPages === 'number' &&
        typeof obj.readAt === 'number'
      ) {
        const totalPages = Math.max(1, Math.round(obj.totalPages));
        const page = Math.max(1, Math.min(totalPages, Math.round(obj.page)));
        valid.push({
          mangaId: obj.mangaId,
          chapterNumber: obj.chapterNumber,
          chapterTitle: obj.chapterTitle,
          page,
          totalPages,
          readAt: obj.readAt,
        });
      }
    }
    return valid.sort((a, b) => b.readAt - a.readAt);
  } catch {
    return [];
  }
}

export function upsertReadingHistoryEntry(
  entries: ReadingHistoryEntry[],
  next: ReadingHistoryEntry,
  maxEntries = 30
): ReadingHistoryEntry[] {
  const safeTotal = Math.max(1, Math.round(next.totalPages));
  const safePage = Math.max(1, Math.min(safeTotal, Math.round(next.page)));
  const normalized: ReadingHistoryEntry = {
    ...next,
    page: safePage,
    totalPages: safeTotal,
  };
  const filtered = entries.filter(
    (entry) =>
      !(
        entry.mangaId === normalized.mangaId &&
        entry.chapterNumber === normalized.chapterNumber
      )
  );
  return [normalized, ...filtered].slice(0, maxEntries);
}

export function formatHistoryRelativeTime(readAt: number, now = Date.now()): string {
  const diffMs = Math.max(0, now - readAt);
  const mins = Math.floor(diffMs / MINUTE_MS);
  if (mins < 1) {
    return 'Just now';
  }
  if (mins < 60) {
    return `${mins}m ago`;
  }
  const hours = Math.floor(diffMs / HOUR_MS);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(diffMs / DAY_MS);
  if (days === 1) {
    return '1d ago';
  }
  return `${days}d ago`;
}

function getLocalDayStart(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function groupHistoryByDate(
  entries: ReadingHistoryEntry[],
  now = Date.now()
): HistoryDateGroup[] {
  const todayStart = getLocalDayStart(now);
  const yesterdayStart = todayStart - DAY_MS;

  const today: ReadingHistoryEntry[] = [];
  const yesterday: ReadingHistoryEntry[] = [];
  const earlier: ReadingHistoryEntry[] = [];

  for (const entry of [...entries].sort((a, b) => b.readAt - a.readAt)) {
    if (entry.readAt >= todayStart) {
      today.push(entry);
    } else if (entry.readAt >= yesterdayStart) {
      yesterday.push(entry);
    } else {
      earlier.push(entry);
    }
  }

  const groups: HistoryDateGroup[] = [];
  if (today.length > 0) {
    groups.push({ label: 'TODAY', items: today });
  }
  if (yesterday.length > 0) {
    groups.push({ label: 'YESTERDAY', items: yesterday });
  }
  if (earlier.length > 0) {
    groups.push({ label: 'EARLIER THIS WEEK', items: earlier });
  }
  return groups;
}

/**
 * Live taste-matching recommendation engine (strictly ZERO percentage match numbers).
 */
export function buildRecommendedPicks(
  catalog: CatalogSeries[],
  savedEntries: SavedBookmarkEntry[],
  historyEntries: ReadingHistoryEntry[],
  maxSpotlight = 5,
  maxGrid = 10,
  shelves: Shelf[] = [],
  favoriteMangaIds: string[] = []
): { spotlight: RecommendedPick[]; grid: RecommendedPick[] } {
  const catalogMap = new Map(catalog.map((s) => [s.id, s]));
  const excludedIds = new Set<string>([
    ...favoriteMangaIds,
    ...savedEntries.map((e) => e.mangaId),
    ...historyEntries.map((e) => e.mangaId),
  ]);

  const genreWeights = new Map<ExploreGenre, number>();
  const seedSources: Array<{
    series: CatalogSeries;
    source: 'favorite' | 'history' | 'saved' | 'shelf';
    shelfName?: string;
  }> = [];

  for (const favId of favoriteMangaIds) {
    const s = catalogMap.get(favId);
    if (!s) continue;
    seedSources.push({ series: s, source: 'favorite' });
    for (const g of s.genres) {
      genreWeights.set(g, (genreWeights.get(g) ?? 0) + 5);
    }
  }

  for (const h of historyEntries) {
    const s = catalogMap.get(h.mangaId);
    if (!s) continue;
    seedSources.push({ series: s, source: 'history' });
    for (const g of s.genres) {
      genreWeights.set(g, (genreWeights.get(g) ?? 0) + 3);
    }
  }

  for (const shelf of shelves) {
    for (const mangaId of shelf.mangaIds) {
      const s = catalogMap.get(mangaId);
      if (!s) continue;
      seedSources.push({ series: s, source: 'shelf', shelfName: shelf.name });
      for (const g of s.genres) {
        genreWeights.set(g, (genreWeights.get(g) ?? 0) + 2);
      }
    }
  }

  for (const b of savedEntries) {
    const s = catalogMap.get(b.mangaId);
    if (!s) continue;
    if (!seedSources.some((src) => src.series.id === s.id)) {
      seedSources.push({ series: s, source: 'saved' });
    }
    for (const g of s.genres) {
      genreWeights.set(g, (genreWeights.get(g) ?? 0) + 2);
    }
  }

  const hasSignals = seedSources.length > 0;
  const candidates = catalog.filter((s) => !excludedIds.has(s.id));
  const pool = candidates.length >= maxSpotlight + 4 ? candidates : catalog;

  const scored = pool.map((series) => {
    let score = series.rating * 4 + series.popularity * 0.08;
    let bestGenre: ExploreGenre | null = null;
    let bestGenreWeight = 0;

    for (const g of series.genres) {
      const w = genreWeights.get(g) ?? 0;
      score += w * 2.5;
      if (w > bestGenreWeight) {
        bestGenreWeight = w;
        bestGenre = g;
      }
    }

    const matchingShelfSeed = seedSources.find(
      (src) =>
        src.source === 'shelf' &&
        src.shelfName &&
        src.series.genres.some((g) => series.genres.includes(g))
    );
    const matchingSeed = seedSources.find((src) =>
      src.series.genres.some((g) => series.genres.includes(g))
    );

    let reason = "Editor's Pick";
    if (
      hasSignals &&
      matchingSeed &&
      matchingSeed.source === 'favorite'
    ) {
      reason = `Because you favorited ${matchingSeed.series.title}`;
    } else if (hasSignals && matchingShelfSeed?.shelfName && (!matchingSeed || matchingSeed.source !== 'history')) {
      reason = `Matches your ${matchingShelfSeed.shelfName} shelf`;
    } else if (hasSignals && matchingSeed) {
      if (matchingSeed.source === 'history') {
        reason = `Because you read ${matchingSeed.series.title}`;
      } else if (matchingShelfSeed?.shelfName) {
        reason = `Matches your ${matchingShelfSeed.shelfName} shelf`;
      } else if (bestGenre) {
        reason = `Matches your ${bestGenre} shelf`;
      } else {
        reason = `Similar to ${matchingSeed.series.title}`;
      }
    } else if (hasSignals) {
      reason = 'Based on your saved shelf';
    } else if (series.isHiddenGem) {
      reason = "Editor's hidden gem";
    }

    const primaryTag = (series.genreTags[0] ?? series.displayGenre).toUpperCase();
    const eyebrow = `${primaryTag} · ${series.status.toUpperCase()}`;

    return { series, reason, eyebrow, score };
  });

  scored.sort((a, b) => b.score - a.score || b.series.popularity - a.series.popularity);

  // Deduplicate cover artwork across the 5 Spotlight cards for crisp variety
  const spotlight: RecommendedPick[] = [];
  const usedSpotlightCovers = new Set<string>();
  const usedIds = new Set<string>();

  for (const item of scored) {
    if (spotlight.length >= maxSpotlight) break;
    if (usedSpotlightCovers.has(item.series.cover)) continue;
    usedSpotlightCovers.add(item.series.cover);
    usedIds.add(item.series.id);
    spotlight.push({
      series: item.series,
      reason: item.reason,
      eyebrow: item.eyebrow,
    });
  }

  const grid: RecommendedPick[] = [];
  const usedGridCovers = new Set<string>();
  for (const item of scored) {
    if (grid.length >= maxGrid) break;
    if (usedIds.has(item.series.id)) continue;
    if (usedGridCovers.has(item.series.cover)) continue;
    usedGridCovers.add(item.series.cover);
    grid.push({
      series: item.series,
      reason: item.reason,
      eyebrow: item.eyebrow,
    });
  }

  return { spotlight, grid };
}

export function filterRecommendedPicks(
  picks: RecommendedPick[],
  query: string
): RecommendedPick[] {
  const q = query.trim().toLowerCase();
  if (!q) return picks;
  return picks.filter(
    (p) =>
      p.series.title.toLowerCase().includes(q) ||
      p.series.author.toLowerCase().includes(q) ||
      p.series.displayGenre.toLowerCase().includes(q) ||
      p.reason.toLowerCase().includes(q)
  );
}

export function filterSavedSeries(
  entries: SavedBookmarkEntry[],
  catalogMap: Map<string, CatalogSeries>,
  query: string,
  sortOrder: 'newest' | 'oldest' = 'newest'
): Array<{ entry: SavedBookmarkEntry; series: CatalogSeries }> {
  const q = query.trim().toLowerCase();
  const ordered = [...entries].sort((a, b) =>
    sortOrder === 'oldest' ? a.savedAt - b.savedAt : b.savedAt - a.savedAt
  );
  const resolved: Array<{ entry: SavedBookmarkEntry; series: CatalogSeries }> = [];
  for (const entry of ordered) {
    const series = catalogMap.get(entry.mangaId);
    if (!series) continue;
    if (
      !q ||
      series.title.toLowerCase().includes(q) ||
      series.author.toLowerCase().includes(q) ||
      series.displayGenre.toLowerCase().includes(q)
    ) {
      resolved.push({ entry, series });
    }
  }
  return resolved;
}

export function filterFavoriteSeries(
  favoriteIds: string[],
  catalogMap: Map<string, CatalogSeries>,
  query: string
): CatalogSeries[] {
  const q = query.trim().toLowerCase();
  const resolved: CatalogSeries[] = [];
  for (const id of favoriteIds) {
    const series = catalogMap.get(id);
    if (!series) continue;
    if (
      !q ||
      series.title.toLowerCase().includes(q) ||
      series.author.toLowerCase().includes(q) ||
      series.displayGenre.toLowerCase().includes(q) ||
      series.genres.some((g) => g.toLowerCase().includes(q))
    ) {
      resolved.push(series);
    }
  }
  return resolved;
}

export function filterHistoryEntries(
  entries: ReadingHistoryEntry[],
  catalogMap: Map<string, CatalogSeries>,
  query: string
): ReadingHistoryEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((entry) => {
    const series = catalogMap.get(entry.mangaId);
    return (
      entry.chapterTitle.toLowerCase().includes(q) ||
      `ch ${entry.chapterNumber}`.includes(q) ||
      `ch. ${entry.chapterNumber}`.includes(q) ||
      String(entry.chapterNumber).includes(q) ||
      Boolean(series && series.title.toLowerCase().includes(q)) ||
      Boolean(series && series.author.toLowerCase().includes(q))
    );
  });
}
