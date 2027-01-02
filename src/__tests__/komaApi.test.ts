import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveHeroDurationMs,
  shouldShowHeroSaveButton,
} from '../components/home/HeroCarousel';
import { CloudApiError } from '../services/cloudClient';
import { komaApi } from '../services/komaApi';
import type { HeroSlide } from '../types/manga';
import { buildLoadMoreBatch, filterAndSortCatalog } from '../utils/catalogHelpers';
import { buildMangaDetail, resolveDetailById } from '../utils/detailHelpers';
import { buildRecommendedPicks } from '../utils/libraryHelpers';
import { buildSyncedContinueReading, getChapterPages } from '../utils/readerHelpers';

test('komaApi demo mode hydrates home, explore, CMS pages, footer, presets, and app release asynchronously', async () => {
  const siteControls = await komaApi.getSiteControls({ useDemoOverride: true });
  assert.equal(siteControls.maintenanceMode, false);
  assert.equal(siteControls.allowSignUps, true);
  assert.equal(siteControls.allowDownloads, true);
  assert.equal(siteControls.allowPublicReviews, true);

  const home = await komaApi.getHomeFeed({ useDemoOverride: true });
  assert.ok(home.heroSlides.length > 0);
  assert.ok(home.recommendedItems.length > 0);
  assert.ok(home.initialTrendingItems.length > 0);
  assert.ok(home.continueReadingSeed.length > 0);

  const explore = await komaApi.getExploreCatalog({ useDemoOverride: true });
  assert.equal(explore.catalog.length, 40);
  assert.equal(explore.exploreShelves.length, 16);
  assert.ok(explore.quickSearchChips.length > 0);

  const batch = await komaApi.loadMoreTrending(1, { useDemoOverride: true });
  assert.equal(batch.length, 10);

  const detail = await komaApi.getSeriesDetail(explore.catalog[0].id, { useDemoOverride: true });
  assert.ok(detail);
  assert.equal(detail.id, explore.catalog[0].id);

  const updates = await komaApi.getUpdates({ useDemoOverride: true });
  assert.ok(updates.length >= 18);

  const notifications = await komaApi.getNotifications({ useDemoOverride: true });
  assert.ok(notifications.length > 0);

  const aboutPage = await komaApi.getCmsPage('about', { useDemoOverride: true });
  assert.equal(aboutPage.meta.id, 'about');
  assert.ok(aboutPage.sections.length > 0);

  const footer = await komaApi.getFooterData({ useDemoOverride: true });
  assert.ok(footer.legalLinks.some((l) => l.pageId === 'about'));
  assert.ok(footer.supportLinks.some((l) => l.pageId === 'contact'));

  const presets = await komaApi.getPresets({ useDemoOverride: true });
  assert.ok(presets.profileAvatars.length > 0);
  assert.ok(presets.profileBanners.length > 0);
  assert.ok(presets.shelfCovers.length > 0);
  assert.ok(presets.googleDemoAccounts.length > 0);

  const appBundle = await komaApi.getAppRelease({ useDemoOverride: true });
  assert.equal(appBundle.release.appName, 'Koma Reader');
  assert.ok(appBundle.seededReviews.length >= 3);
});

test('komaApi cloud mode throws CloudApiError cleanly and NEVER falls back to demo fixtures', async () => {
  await assert.rejects(
    () =>
      komaApi.getHomeFeed({
        useDemoOverride: false,
        request: { baseUrlOverride: '' },
      }),
    (err: unknown) =>
      err instanceof CloudApiError && err.code === 'NO_API_BASE_URL'
  );

  const originalNavDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: false },
  });
  try {
    await assert.rejects(
      () =>
        komaApi.getSiteControls({
          useDemoOverride: false,
          request: { baseUrlOverride: 'https://api.koma.invalid' },
        }),
      (err: unknown) =>
        err instanceof CloudApiError && err.code === 'OFFLINE' && err.isOffline === true
    );
  } finally {
    if (originalNavDescriptor) {
      Object.defineProperty(globalThis, 'navigator', originalNavDescriptor);
    }
  }

  const originalFetch = globalThis.fetch;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: true },
  });
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ message: 'Service Unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        komaApi.getCmsPage('privacy', {
          useDemoOverride: false,
          request: { baseUrlOverride: 'https://api.koma.example' },
        }),
      (err: unknown) =>
        err instanceof CloudApiError && err.code === 'HTTP_503' && err.status === 503
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalNavDescriptor) {
      Object.defineProperty(globalThis, 'navigator', originalNavDescriptor);
    }
  }
});

test('HeroCarousel helpers honor sourceType Save visibility and autoSlideSeconds bounds', () => {
  const baseSlide: HeroSlide = {
    id: 'slide-1',
    slug: 'ashen-grimoire',
    eyebrow: 'FEATURED',
    title: 'Ashen Grimoire',
    author: 'Kenji Mori',
    genre: ['Dark Fantasy'],
    primaryGenreLabel: 'Dark Fantasy',
    rating: 4.9,
    latestChapter: 'Ch. 44',
    status: 'Ongoing',
    desktopBanner: '/demo/banners/banner-desktop-01-ashen-grimoire.webp',
    mobileBanner: '/demo/banners/banner-mobile-01-ashen-grimoire.webp',
    sourceType: 'manga',
  };

  assert.equal(shouldShowHeroSaveButton(undefined), false);
  assert.equal(shouldShowHeroSaveButton({ ...baseSlide, sourceType: 'manga' }), true);
  assert.equal(shouldShowHeroSaveButton({ ...baseSlide, sourceType: 'news' }), true);
  assert.equal(shouldShowHeroSaveButton({ ...baseSlide, sourceType: 'custom' }), false);

  assert.equal(resolveHeroDurationMs(undefined), 6500);
  assert.equal(resolveHeroDurationMs({ ...baseSlide, autoSlideSeconds: 0.5 }), 2000);
  assert.equal(resolveHeroDurationMs({ ...baseSlide, autoSlideSeconds: 8 }), 8000);
  assert.equal(resolveHeroDurationMs({ ...baseSlide, autoSlideSeconds: 120 }), 30000);
});

test('helpers remain crash-safe when catalog, slides, or seeds are completely empty', () => {
  const emptyCatalog: never[] = [];
  const emptyMap = new Map();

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
  assert.deepEqual(buildRecommendedPicks(emptyCatalog, [], []), { spotlight: [], grid: [] });
  assert.deepEqual(buildSyncedContinueReading([], {}, emptyMap, {}), []);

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
