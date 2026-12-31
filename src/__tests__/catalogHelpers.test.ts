import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPLORE_GENRES,
  EXPLORE_GENRE_CAPSULES,
  EXPLORE_HEADER_CHARACTER,
  GENRE_FILTERS,
  HOME_ART_CAPSULES,
} from '../data/catalog';
import {
  DEMO_BATCH_SUFFIXES,
  DEMO_EXPLORE_CATALOG as EXPLORE_CATALOG,
  DEMO_EXPLORE_SHELVES as EXPLORE_SHELVES,
  DEMO_INITIAL_TRENDING_ITEMS as INITIAL_TRENDING_ITEMS,
  DEMO_LOAD_MORE_SEEDS,
} from '../demo';
import {
  buildLoadMoreBatch,
  computeProgressPercent,
  countActiveExploreFilters,
  countByGenreFilter,
  filterAndSortCatalog,
  filterTrendingItems,
  parseSavedIds,
  resolveShelfItems,
  toggleBookmarkId,
  wrapSlideIndex,
} from '../utils/catalogHelpers';

const DEFAULT_EXPLORE_FILTERS = {
  format: 'All' as const,
  genres: [],
  status: 'All' as const,
  sortBy: 'popular' as const,
  minRating: 0,
};

test('every genre filter returns at least one matching initial trending item', () => {
  for (const filter of GENRE_FILTERS) {
    const matched = filterTrendingItems(INITIAL_TRENDING_ITEMS, filter);
    assert.ok(
      matched.length >= 1,
      `Expected genre filter "${filter}" to match at least 1 trending series`
    );
  }
});

test('countByGenreFilter reports accurate superscript counts', () => {
  const counts = countByGenreFilter(INITIAL_TRENDING_ITEMS, GENRE_FILTERS);
  assert.equal(counts.All, 10);
  assert.ok(counts.Action >= 3);
  assert.ok(counts.Mystery >= 3);
});

test('filterTrendingItems returns all 10 items for All', () => {
  const result = filterTrendingItems(INITIAL_TRENDING_ITEMS, 'All');
  assert.equal(result.length, 10);
});

test('buildLoadMoreBatch produces 10 unique items per batch with valid local covers', () => {
  const b1 = buildLoadMoreBatch(1, INITIAL_TRENDING_ITEMS, DEMO_LOAD_MORE_SEEDS, DEMO_BATCH_SUFFIXES);
  const b2 = buildLoadMoreBatch(2, INITIAL_TRENDING_ITEMS, DEMO_LOAD_MORE_SEEDS, DEMO_BATCH_SUFFIXES);

  assert.equal(b1.length, 10);
  assert.equal(b2.length, 10);

  const ids = new Set([...b1, ...b2].map((item) => item.id));
  assert.equal(ids.size, 20);

  for (const item of [...b1, ...b2]) {
    assert.ok(item.cover.startsWith('/demo/covers/card-trending-'));
    assert.ok(item.cover.endsWith('.webp'));
    assert.ok(item.title.length > 0);
  }
});

test('explore catalog has 40 unique series across all 3 formats using 20 unique local covers', () => {
  assert.equal(EXPLORE_CATALOG.length, 40);
  const ids = new Set(EXPLORE_CATALOG.map((s) => s.id));
  assert.equal(ids.size, 40);

  const formats = new Set(EXPLORE_CATALOG.map((s) => s.format));
  assert.deepEqual([...formats].sort(), ['Manga', 'Manhua', 'Manhwa']);

  const covers = new Set(EXPLORE_CATALOG.map((s) => s.cover));
  assert.equal(covers.size, 20);
  assert.ok(EXPLORE_HEADER_CHARACTER.endsWith('.webp'));
  assert.equal(HOME_ART_CAPSULES.length, 10);
  assert.equal(EXPLORE_GENRE_CAPSULES.length, 8);
});

test('all 16 explore shelves resolve cleanly with zero duplicate covers per shelf and varied openings', () => {
  assert.equal(EXPLORE_SHELVES.length, 16);
  const map = new Map(EXPLORE_CATALOG.map((item) => [item.id, item]));

  let prevOpening = '';
  for (const shelf of EXPLORE_SHELVES) {
    const items = resolveShelfItems(shelf, map);
    assert.equal(items.length, shelf.itemIds.length, `Shelf ${shelf.id} lost items due to missing id or duplicate cover`);
    const covers = new Set(items.map((i) => i.cover));
    assert.equal(covers.size, items.length, `Shelf ${shelf.id} has duplicate cover`);

    const openingSig = items
      .slice(0, 3)
      .map((i) => i.cover)
      .join('|');
    assert.notEqual(
      openingSig,
      prevOpening,
      `Shelf ${shelf.id} repeats previous shelf opening 3 covers`
    );
    prevOpening = openingSig;
  }

  for (const genre of EXPLORE_GENRES) {
    const targetId = `genre-${genre.toLowerCase().replace(/\s+/g, '-')}`;
    assert.ok(
      EXPLORE_SHELVES.some((s) => s.id === targetId),
      `Missing genre shelf ${targetId}`
    );
  }
});

test('filterAndSortCatalog filters by query, format, multi-select genres, status, and sorts cleanly', () => {
  const queryHit = filterAndSortCatalog(EXPLORE_CATALOG, 'kurosawa', DEFAULT_EXPLORE_FILTERS);
  assert.equal(queryHit.length, 1);
  assert.equal(queryHit[0].title, 'Eclipse Monarch');

  const manhwaCompleted = filterAndSortCatalog(EXPLORE_CATALOG, '', {
    format: 'Manhwa',
    genres: [],
    status: 'Completed',
    sortBy: 'az',
    minRating: 0,
  });
  assert.ok(manhwaCompleted.length >= 1);
  assert.ok(manhwaCompleted.every((s) => s.format === 'Manhwa' && s.status === 'Completed'));

  const multiGenre = filterAndSortCatalog(EXPLORE_CATALOG, '', {
    format: 'All',
    genres: ['Sci-Fi', 'Romance'],
    status: 'All',
    sortBy: 'top_rated',
    minRating: 0,
  });
  assert.ok(multiGenre.length >= 5);
  assert.ok(multiGenre[0].rating >= multiGenre[multiGenre.length - 1].rating);

  const highRated = filterAndSortCatalog(EXPLORE_CATALOG, '', {
    ...DEFAULT_EXPLORE_FILTERS,
    minRating: 4.8,
  });
  assert.ok(highRated.length >= 1 && highRated.length < EXPLORE_CATALOG.length);
  assert.ok(highRated.every((s) => s.rating >= 4.8));

  const rated45 = filterAndSortCatalog(EXPLORE_CATALOG, '', {
    ...DEFAULT_EXPLORE_FILTERS,
    minRating: 4.5,
  });
  assert.ok(rated45.every((s) => s.rating >= 4.5));
  assert.ok(rated45.length >= highRated.length);

  const az = filterAndSortCatalog(EXPLORE_CATALOG, '', {
    ...DEFAULT_EXPLORE_FILTERS,
    sortBy: 'az',
  });
  assert.ok(az[0].title.localeCompare(az[1].title) <= 0);

  assert.equal(
    countActiveExploreFilters({
      format: 'Manga',
      genres: ['Action', 'Seinen'],
      status: 'Ongoing',
      sortBy: 'latest',
      minRating: 4.8,
    }),
    6
  );
  assert.equal(countActiveExploreFilters(DEFAULT_EXPLORE_FILTERS), 0);
});

test('toggleBookmarkId adds and removes cleanly without mutating original array', () => {
  const initial = ['hero-01'];
  const added = toggleBookmarkId(initial, 'trend-03');
  assert.deepEqual(initial, ['hero-01']);
  assert.deepEqual(added, ['hero-01', 'trend-03']);

  const removed = toggleBookmarkId(added, 'hero-01');
  assert.deepEqual(removed, ['trend-03']);
});

test('computeProgressPercent clamps safely', () => {
  assert.equal(computeProgressPercent(18, 26), 69);
  assert.equal(computeProgressPercent(0, 26), 0);
  assert.equal(computeProgressPercent(40, 20), 100);
  assert.equal(computeProgressPercent(5, 0), 0);
});

test('wrapSlideIndex wraps forward and backward across slides', () => {
  assert.equal(wrapSlideIndex(0, 5), 0);
  assert.equal(wrapSlideIndex(5, 5), 0);
  assert.equal(wrapSlideIndex(-1, 5), 4);
  assert.equal(wrapSlideIndex(7, 5), 2);
});

test('parseSavedIds gracefully handles malformed JSON', () => {
  assert.deepEqual(parseSavedIds(null), []);
  assert.deepEqual(parseSavedIds('{bad json'), []);
  assert.deepEqual(parseSavedIds('["hero-01", 42, "rec-02"]'), ['hero-01', 'rec-02']);
});
