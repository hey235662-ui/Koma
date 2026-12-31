import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_EXPLORE_CATALOG as EXPLORE_CATALOG,
  createDemoSeededBookmarks as createSeededBookmarks,
  createDemoSeededHistory as createSeededHistory,
} from '../demo';
import {
  buildRecommendedPicks,
  filterHistoryEntries,
  filterSavedSeries,
  formatHistoryRelativeTime,
  groupHistoryByDate,
  parseReadingHistory,
  parseSavedBookmarks,
  removeSavedBookmarkEntry,
  restoreSavedBookmarkEntry,
  toggleSavedBookmarkEntry,
  upsertReadingHistoryEntry,
} from '../utils/libraryHelpers';

test('saved bookmark parsing migrates legacy string arrays and preserves empty state', () => {
  assert.equal(parseSavedBookmarks(null), null);
  assert.deepEqual(parseSavedBookmarks('[]'), []);
  assert.deepEqual(parseSavedBookmarks('invalid-json'), []);

  const migrated = parseSavedBookmarks('["hero-01","trend-01","hero-01"]', 10_000);
  assert.ok(migrated);
  assert.equal(migrated.length, 2);
  assert.equal(migrated[0].mangaId, 'hero-01');
  assert.equal(migrated[1].mangaId, 'trend-01');

  const added = toggleSavedBookmarkEntry(migrated, 'rec-01', 20_000);
  assert.equal(added[0].mangaId, 'rec-01');
  assert.equal(added[0].savedAt, 20_000);

  const removed = toggleSavedBookmarkEntry(added, 'rec-01', 25_000);
  assert.ok(!removed.some((e) => e.mangaId === 'rec-01'));

  const middleTarget = added[1];
  const withoutMiddle = removeSavedBookmarkEntry(added, middleTarget.mangaId);
  assert.equal(withoutMiddle.length, added.length - 1);
  const restored = restoreSavedBookmarkEntry(withoutMiddle, middleTarget);
  assert.deepEqual(
    restored.map((e) => e.mangaId),
    added.map((e) => e.mangaId)
  );
  assert.equal(restored[1].savedAt, middleTarget.savedAt);
  const restoredAgain = restoreSavedBookmarkEntry(restored, middleTarget);
  assert.equal(restoredAgain.length, restored.length);
});

test('seeded bookmarks and history resolve cleanly to real catalog series', () => {
  const catalogMap = new Map(EXPLORE_CATALOG.map((s) => [s.id, s]));
  const bookmarks = createSeededBookmarks(1_700_000_000_000);
  assert.ok(bookmarks.length >= 6 && bookmarks.length <= 8);
  assert.ok(bookmarks[0].savedAt > bookmarks[bookmarks.length - 1].savedAt);
  for (const b of bookmarks) {
    assert.ok(catalogMap.has(b.mangaId));
  }

  const history = createSeededHistory(1_700_000_000_000);
  assert.equal(history.length, 5);
  assert.ok(history.some((h) => h.page < h.totalPages), 'Should include partial reads');
  assert.ok(history.some((h) => h.page === h.totalPages), 'Should include completed reads');
  for (const h of history) {
    assert.ok(catalogMap.has(h.mangaId));
    assert.ok(h.chapterTitle.length > 0);
  }
});

test('reading history upsert, grouping, relative time, and search work cleanly', () => {
  assert.equal(parseReadingHistory(null), null);
  assert.deepEqual(parseReadingHistory('[]'), []);

  const now = new Date(2026, 11, 30, 15, 0, 0).getTime();
  const base = createSeededHistory(now);
  const upserted = upsertReadingHistoryEntry(base, {
    mangaId: 'hero-02',
    chapterNumber: 62,
    chapterTitle: 'Rain Over Bridge',
    page: 14,
    totalPages: 22,
    readAt: now - 2 * 60_000,
  });
  assert.equal(upserted[0].mangaId, 'hero-02');
  assert.equal(upserted[0].chapterNumber, 62);
  assert.equal(formatHistoryRelativeTime(upserted[0].readAt, now), '2m ago');

  const groups = groupHistoryByDate(upserted, now);
  assert.ok(groups.some((g) => g.label === 'TODAY'));
  assert.ok(groups.some((g) => g.label === 'YESTERDAY'));

  const catalogMap = new Map(EXPLORE_CATALOG.map((s) => [s.id, s]));
  assert.equal(filterHistoryEntries(upserted, catalogMap, 'Rain Over').length, 1);
  const seededBookmarks = createSeededBookmarks(now);
  assert.equal(filterSavedSeries(seededBookmarks, catalogMap, 'Eclipse').length, 1);
  const newestFirst = filterSavedSeries(seededBookmarks, catalogMap, '', 'newest');
  const oldestFirst = filterSavedSeries(seededBookmarks, catalogMap, '', 'oldest');
  assert.equal(newestFirst[0].entry.mangaId, oldestFirst[oldestFirst.length - 1].entry.mangaId);
});

test('buildRecommendedPicks returns 5 distinct spotlight cards with zero percentage badges', () => {
  const saved = createSeededBookmarks(1_700_000_000_000);
  const history = createSeededHistory(1_700_000_000_000);
  const { spotlight, grid } = buildRecommendedPicks(EXPLORE_CATALOG, saved, history);

  assert.equal(spotlight.length, 5);
  assert.ok(grid.length >= 6);

  const spotlightCovers = new Set(spotlight.map((p) => p.series.cover));
  assert.equal(spotlightCovers.size, 5, 'Spotlight covers must be unique');

  for (const pick of [...spotlight, ...grid]) {
    assert.ok(!pick.reason.includes('%'), `Reason must not include percentage: ${pick.reason}`);
    assert.ok(!pick.eyebrow.includes('%'), `Eyebrow must not include percentage: ${pick.eyebrow}`);
  }
});
