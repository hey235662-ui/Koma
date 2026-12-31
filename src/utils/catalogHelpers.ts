import type {
  CatalogSeries,
  ExploreFilterState,
  ExploreGenre,
  ExploreShelfConfig,
  GenreFilter,
  MangaCardItem,
  SeriesStatus,
} from '../types/manga';

export interface LoadMoreSeed {
  title: string;
  author: string;
  genre: string[];
  displayGenre: string;
  chapter: number;
  rating: number;
  status: SeriesStatus;
}

/**
 * Matches a manga series against the selected Trending genre tab.
 */
export function matchesGenreFilter(
  item: Pick<MangaCardItem, 'genre' | 'displayGenre'>,
  filter: GenreFilter
): boolean {
  if (filter === 'All') {
    return true;
  }

  const normalizedFilter = filter.toLowerCase();
  const haystacks = [...item.genre, item.displayGenre].map((g) => g.toLowerCase());

  if (normalizedFilter === 'action') {
    return haystacks.some(
      (g) => g.includes('action') || g.includes('martial arts')
    );
  }
  if (normalizedFilter === 'fantasy') {
    return haystacks.some(
      (g) =>
        g.includes('fantasy') ||
        g.includes('academy magic') ||
        g.includes('dungeon')
    );
  }
  if (normalizedFilter === 'seinen') {
    return haystacks.some((g) => g.includes('seinen'));
  }
  if (normalizedFilter === 'slice of life') {
    return haystacks.some((g) => g.includes('slice of life'));
  }
  if (normalizedFilter === 'mystery') {
    return haystacks.some(
      (g) => g.includes('mystery') || g.includes('thriller')
    );
  }
  if (normalizedFilter === 'sci-fi') {
    return haystacks.some((g) => g.includes('sci-fi') || g.includes('mecha'));
  }
  if (normalizedFilter === 'romance') {
    return haystacks.some((g) => g.includes('romance'));
  }
  if (normalizedFilter === 'supernatural') {
    return haystacks.some((g) => g.includes('supernatural'));
  }

  return haystacks.some((g) => g.includes(normalizedFilter));
}

export function filterTrendingItems(
  items: MangaCardItem[],
  filter: GenreFilter
): MangaCardItem[] {
  return items.filter((item) => matchesGenreFilter(item, filter));
}

export function countByGenreFilter(
  items: MangaCardItem[],
  filters: GenreFilter[]
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const filter of filters) {
    counts[filter] = filterTrendingItems(items, filter).length;
  }
  return counts;
}

/**
 * Generates a deterministic batch of additional manga cards cycling smoothly
 * through provided base trending covers & seeds. Returns [] safely if empty.
 */
export function buildLoadMoreBatch(
  batchIndex: number,
  baseTrendingItems: MangaCardItem[] = [],
  seeds: LoadMoreSeed[] = [],
  batchSuffixes: string[] = ['Vol. II']
): MangaCardItem[] {
  const covers = baseTrendingItems.map((item) => item.cover).filter(Boolean);
  if (covers.length === 0 || seeds.length === 0) {
    return [];
  }
  const safeBatch = Math.max(1, Math.floor(batchIndex));
  const suffixes = batchSuffixes.length > 0 ? batchSuffixes : ['Vol. II'];

  return seeds.map((seed, idx) => {
    const cover = covers[(idx + (safeBatch - 1) * 3) % covers.length];
    const suffix =
      safeBatch === 1
        ? ''
        : `: ${suffixes[(safeBatch - 2 + idx) % suffixes.length]}`;
    const fullTitle = `${seed.title}${suffix}`;
    const slugBase = seed.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const chapterNum = seed.chapter + (safeBatch - 1) * 6 + (idx % 3);
    const ratingRaw = Math.min(
      4.9,
      Math.max(4.5, seed.rating + (((safeBatch + idx) % 3) - 1) * 0.1)
    );

    return {
      id: `trend-extra-b${safeBatch}-${String(idx + 1).padStart(2, '0')}`,
      slug: `${slugBase}-b${safeBatch}`,
      title: fullTitle,
      author: seed.author,
      genre: seed.genre,
      displayGenre: seed.displayGenre,
      latestChapter: `Ch. ${chapterNum}`,
      rating: Number(ratingRaw.toFixed(1)),
      status: seed.status,
      cover,
      section: 'trending',
    };
  });
}

export function countActiveExploreFilters(filters: ExploreFilterState): number {
  let count = 0;
  if (filters.format !== 'All') {
    count += 1;
  }
  if (filters.status !== 'All') {
    count += 1;
  }
  count += filters.genres.length;
  if (filters.sortBy !== 'popular') {
    count += 1;
  }
  if (filters.minRating > 0) {
    count += 1;
  }
  return count;
}

export function hasActiveExploreSearch(
  query: string,
  filters: ExploreFilterState
): boolean {
  return query.trim().length > 0 || countActiveExploreFilters(filters) > 0;
}

export function filterAndSortCatalog(
  catalog: CatalogSeries[],
  query: string,
  filters: ExploreFilterState
): CatalogSeries[] {
  const q = query.trim().toLowerCase();

  const filtered = catalog.filter((item) => {
    if (filters.format !== 'All' && item.format !== filters.format) {
      return false;
    }
    if (filters.status !== 'All' && item.status !== filters.status) {
      return false;
    }
    if (
      filters.genres.length > 0 &&
      !filters.genres.some((g) => item.genres.includes(g))
    ) {
      return false;
    }
    if (filters.minRating > 0 && item.rating < filters.minRating) {
      return false;
    }
    if (q.length > 0) {
      const hay = [
        item.title,
        item.author,
        item.format,
        item.displayGenre,
        ...item.genres,
        ...item.genreTags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const sorted = [...filtered];
  if (filters.sortBy === 'top_rated') {
    sorted.sort((a, b) => b.rating - a.rating || b.popularity - a.popularity);
  } else if (filters.sortBy === 'latest') {
    sorted.sort(
      (a, b) => a.updatedHoursAgo - b.updatedHoursAgo || b.popularity - a.popularity
    );
  } else if (filters.sortBy === 'az') {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    sorted.sort((a, b) => b.popularity - a.popularity || b.rating - a.rating);
  }

  return sorted;
}

export function resolveShelfItems(
  shelf: ExploreShelfConfig,
  catalogMap: Map<string, CatalogSeries>
): CatalogSeries[] {
  const seenCovers = new Set<string>();
  const resolved: CatalogSeries[] = [];

  for (const id of shelf.itemIds) {
    const item = catalogMap.get(id);
    if (!item || seenCovers.has(item.cover)) {
      continue;
    }
    seenCovers.add(item.cover);
    resolved.push(item);
  }
  return resolved;
}

const ADJACENT_GENRE_FALLBACK: Record<ExploreGenre, ExploreGenre[]> = {
  Action: ['Seinen', 'Fantasy'],
  Fantasy: ['Supernatural', 'Action'],
  Seinen: ['Action', 'Mystery'],
  'Slice of Life': ['Romance', 'Mystery'],
  Mystery: ['Supernatural', 'Seinen'],
  'Sci-Fi': ['Action', 'Mystery'],
  Romance: ['Slice of Life', 'Fantasy'],
  Supernatural: ['Fantasy', 'Mystery'],
};

/**
 * Expands any Explore shelf into a rich focused-grid list (preserving curated
 * shelf items first, then appending matching catalog items up to 16-24 series
 * so Load More always offers crisp pagination).
 */
export function buildExpandedShelfItems(
  shelf: ExploreShelfConfig,
  catalog: CatalogSeries[],
  catalogMap: Map<string, CatalogSeries>
): CatalogSeries[] {
  const seenIds = new Set<string>();
  const list: CatalogSeries[] = [];

  const pushUnique = (item: CatalogSeries | undefined) => {
    if (!item || seenIds.has(item.id)) return;
    seenIds.add(item.id);
    list.push(item);
  };

  for (const id of shelf.itemIds) {
    pushUnique(catalogMap.get(id));
  }

  let extras: CatalogSeries[] = [];
  if (shelf.genreTag) {
    const exact = catalog
      .filter((item) => item.genres.includes(shelf.genreTag!))
      .sort((a, b) => b.popularity - a.popularity || b.rating - a.rating);
    const adjacent = catalog
      .filter((item) =>
        ADJACENT_GENRE_FALLBACK[shelf.genreTag!].some((g) => item.genres.includes(g))
      )
      .sort((a, b) => b.popularity - a.popularity);
    extras = [...exact, ...adjacent].slice(0, 18);
  } else if (shelf.id === 'shelf-trending') {
    extras = [...catalog].sort((a, b) => b.popularity - a.popularity);
  } else if (shelf.id === 'shelf-recent') {
    extras = [...catalog].sort((a, b) => a.updatedHoursAgo - b.updatedHoursAgo);
  } else if (shelf.id === 'shelf-top-rated') {
    extras = [...catalog].sort(
      (a, b) => b.rating - a.rating || b.popularity - a.popularity
    );
  } else if (shelf.id === 'shelf-hidden-gems') {
    extras = [
      ...catalog.filter((item) => item.isHiddenGem),
      ...catalog.filter((item) => item.rating >= 4.7 && item.popularity <= 85),
    ];
  } else if (shelf.id === 'shelf-new-releases') {
    extras = [...catalog].sort((a, b) => a.releaseOrder - b.releaseOrder);
  } else if (shelf.id === 'shelf-completed') {
    extras = [
      ...catalog.filter((item) => item.status === 'Completed'),
      ...catalog.filter((item) => item.chapterNumber <= 60),
    ];
  } else if (shelf.id === 'shelf-dark-atmospheric') {
    extras = [
      ...catalog.filter((item) => item.isDarkMood),
      ...catalog.filter(
        (item) => item.genres.includes('Seinen') || item.genres.includes('Mystery')
      ),
    ];
  } else if (shelf.id === 'shelf-short-complete') {
    extras = [
      ...catalog.filter((item) => item.isShortComplete || item.status === 'Completed'),
      ...catalog.filter((item) => item.chapterNumber <= 55),
    ];
  }

  for (const item of extras) {
    if (list.length >= 20) break;
    pushUnique(item);
  }

  if (list.length < 14) {
    const rest = [...catalog].sort((a, b) => b.popularity - a.popularity);
    for (const item of rest) {
      if (list.length >= 16) break;
      pushUnique(item);
    }
  }

  return list;
}

export function buildGenreConceptItems(
  genre: ExploreGenre,
  catalog: CatalogSeries[]
): CatalogSeries[] {
  const exact = catalog
    .filter((item) => item.genres.includes(genre))
    .sort((a, b) => b.popularity - a.popularity || b.rating - a.rating);
  const adjacent = catalog
    .filter(
      (item) =>
        !item.genres.includes(genre) &&
        ADJACENT_GENRE_FALLBACK[genre].some((g) => item.genres.includes(g))
    )
    .sort((a, b) => b.popularity - a.popularity);
  const combined = [...exact, ...adjacent];
  const seen = new Set<string>();
  const result: CatalogSeries[] = [];
  for (const item of combined) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
    if (result.length >= 16) break;
  }
  return result;
}

export function toggleBookmarkId(savedIds: string[], targetId: string): string[] {
  if (savedIds.includes(targetId)) {
    return savedIds.filter((id) => id !== targetId);
  }
  return [...savedIds, targetId];
}

export function computeProgressPercent(readPages: number, totalPages: number): number {
  if (!Number.isFinite(readPages) || !Number.isFinite(totalPages) || totalPages <= 0) {
    return 0;
  }
  const pct = (readPages / totalPages) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function wrapSlideIndex(index: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return ((index % total) + total) % total;
}

export function parseSavedIds(raw: string | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}
