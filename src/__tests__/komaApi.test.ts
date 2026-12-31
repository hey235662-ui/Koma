import test from 'node:test';
import assert from 'node:assert/strict';
import { komaApi } from '../services/komaApi';
import { buildLoadMoreBatch, filterAndSortCatalog } from '../utils/catalogHelpers';
import { buildMangaDetail, resolveDetailById } from '../utils/detailHelpers';
import { buildRecommendedPicks } from '../utils/libraryHelpers';
import { buildSyncedContinueReading, getChapterPages } from '../utils/readerHelpers';

test('komaApi mode resolution defaults to demo and supports api cleanly', () => {
  assert.equal(komaApi.resolveDataMode(undefined), 'demo');
  assert.equal(komaApi.resolveDataMode('DEMO'), 'demo');
  assert.equal(komaApi.resolveDataMode('api'), 'api');
  assert.equal(komaApi.resolveDataMode('  API '), 'api');
  assert.equal(komaApi.isDemoMode('demo'), true);
  assert.equal(komaApi.isDemoMode('api'), false);
  assert.equal(komaApi.getApiBaseUrl('https://api.koma.example///'), 'https://api.koma.example');
});

test('komaApi demo mode returns populated showcase datasets', () => {
  assert.ok(komaApi.getHeroSlides('demo').length > 0);
  assert.ok(komaApi.getContinueReadingSeed('demo').length > 0);
  assert.ok(komaApi.getRecommendedItems('demo').length > 0);
  assert.ok(komaApi.getInitialTrendingItems('demo').length > 0);
  assert.equal(komaApi.getExploreCatalog('demo').length, 40);
  assert.equal(komaApi.getExploreShelves('demo').length, 16);
  assert.ok(komaApi.getQuickSearchChips('demo').length > 0);
  assert.equal(komaApi.getLoadMoreBatch(1, 'demo').length, 10);
  assert.ok(komaApi.getUpdates('demo').length >= 18);
  assert.ok(komaApi.getNotifications('demo').length > 0);
  assert.ok(komaApi.getGoogleDemoAccounts('demo').length > 0);
  assert.ok(komaApi.getProfileAvatarPresets('demo').length > 0);
  assert.ok(komaApi.getProfileBannerPresets('demo').length > 0);
  assert.ok(komaApi.getShelfPresetCovers('demo').length > 0);
  assert.ok(komaApi.getSeededAccounts('demo').length > 0);
  assert.ok(komaApi.getSeededShelves(undefined, 'demo').length > 0);
});

test('komaApi api mode strips demo fixtures and returns clean empty fallbacks', () => {
  assert.deepEqual(komaApi.getHeroSlides('api'), []);
  assert.deepEqual(komaApi.getContinueReadingSeed('api'), []);
  assert.deepEqual(komaApi.getRecommendedItems('api'), []);
  assert.deepEqual(komaApi.getInitialTrendingItems('api'), []);
  assert.deepEqual(komaApi.getExploreCatalog('api'), []);
  assert.deepEqual(komaApi.getExploreShelves('api'), []);
  assert.deepEqual(komaApi.getQuickSearchChips('api'), []);
  assert.deepEqual(komaApi.getLoadMoreBatch(1, 'api'), []);
  assert.deepEqual(komaApi.getUpdates('api'), []);
  assert.deepEqual(komaApi.getNotifications('api'), []);
  assert.deepEqual(komaApi.getGoogleDemoAccounts('api'), []);
  assert.deepEqual(komaApi.getProfileAvatarPresets('api'), []);
  assert.deepEqual(komaApi.getProfileBannerPresets('api'), []);
  assert.deepEqual(komaApi.getShelfPresetCovers('api'), []);
  assert.deepEqual(komaApi.getSeededAccounts('api'), []);
  assert.deepEqual(komaApi.getSeededBookmarks(undefined, 'api'), []);
  assert.deepEqual(komaApi.getSeededHistory(undefined, 'api'), []);
  assert.deepEqual(komaApi.getSeededShelves(undefined, 'api'), []);
  assert.deepEqual(komaApi.getSeededFavoriteMangaIds('api'), []);
  assert.deepEqual(komaApi.getSeededPinnedFavorites('api'), []);
  assert.deepEqual(komaApi.getDefaultReadNotificationIdsForMode('api'), []);
  assert.equal(komaApi.getDefaultProfileBanner('api'), '');
  assert.deepEqual(komaApi.getSeededEngagementStore(undefined, 'api'), { manga: {}, shelves: {} });
});

test('helpers remain crash-safe when catalog, slides, or seeds are completely empty', () => {
  const emptyCatalog = komaApi.getExploreCatalog('api');
  const emptyMap = new Map(emptyCatalog.map((s) => [s.id, s]));

  assert.deepEqual(buildLoadMoreBatch(1, [], [], []), []);
  assert.deepEqual(
    filterAndSortCatalog(emptyCatalog, 'eclipse', {
      format: 'All',
      genres: [],
      status: 'All',
      sortBy: 'popular',
      minRating: 0,
    }),
    []
  );
  assert.equal(resolveDetailById('missing-id', emptyMap, null, emptyCatalog), null);
  assert.deepEqual(
    buildRecommendedPicks(emptyCatalog, [], []),
    { spotlight: [], grid: [] }
  );
  assert.deepEqual(
    buildSyncedContinueReading([], {}, emptyMap, {}),
    []
  );

  // Even a minimal API series builds cleanly with zero catalog neighbors or hero slides
  const detail = buildMangaDetail(
    {
      id: 'api-series-01',
      slug: 'api-series-01',
      title: 'Minimal Series',
      author: 'Studio Test',
      format: 'Manga',
      genres: ['Action'],
      genreTags: ['Action'],
      displayGenre: 'Action',
      rating: 4.5,
      latestChapter: 'Ch. 1',
      chapterNumber: 1,
      popularity: 10,
      updatedHoursAgo: 1,
      releaseOrder: 1,
      status: 'Ongoing',
      cover: '/demo/covers/card-trending-01-abyss-breaker.webp',
    },
    [],
    { heroSlides: [] }
  );
  assert.equal(detail.id, 'api-series-01');
  assert.ok(detail.chapters.length >= 1);
  assert.ok(getChapterPages(detail, detail.chapters[0], { heroSlides: [], catalog: [] }).length >= 1);
});
