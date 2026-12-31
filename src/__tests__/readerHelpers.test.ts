import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_CONTINUE_READING_ITEMS as CONTINUE_READING_ITEMS,
  DEMO_EXPLORE_CATALOG as EXPLORE_CATALOG,
  DEMO_HERO_SLIDES,
} from '../demo';
import { buildMangaDetail } from '../utils/detailHelpers';
import {
  DEFAULT_READER_SETTINGS,
  buildSyncedContinueReading,
  cycleReaderMode,
  getAdjacentChapters,
  getChapterPages,
  isChapterMarkedRead,
  isRelativeReleaseDate,
  parseChapterRatings,
  parseReaderSettings,
  parseReadingProgress,
  resolveDisplayedChapterRating,
  upsertReadingProgress,
} from '../utils/readerHelpers';

test('getChapterPages generates 16–24 deterministic local .webp pages and honors custom pages[]', () => {
  for (const series of EXPLORE_CATALOG.slice(0, 10)) {
    const detail = buildMangaDetail(series, EXPLORE_CATALOG, { heroSlides: DEMO_HERO_SLIDES });
    const ch = detail.chapters[0];
    const pages = getChapterPages(detail, ch, {
      heroSlides: DEMO_HERO_SLIDES,
      catalog: EXPLORE_CATALOG,
    });
    assert.ok(pages.length >= 16 && pages.length <= 24);
    for (let i = 0; i < pages.length; i += 1) {
      assert.equal(pages[i].index, i + 1);
      assert.ok(pages[i].src.startsWith('/demo/') && pages[i].src.endsWith('.webp'));
    }
    const pagesAgain = getChapterPages(detail, ch, {
      heroSlides: DEMO_HERO_SLIDES,
      catalog: EXPLORE_CATALOG,
    });
    assert.deepEqual(pages, pagesAgain);
  }

  const detail = buildMangaDetail(EXPLORE_CATALOG[0], EXPLORE_CATALOG, { heroSlides: DEMO_HERO_SLIDES });
  const customChapter = {
    ...detail.chapters[0],
    pages: ['/assets/custom/page-1.webp', '/assets/custom/page-2.webp'],
  };
  const customPages = getChapterPages(detail, customChapter, {
    heroSlides: DEMO_HERO_SLIDES,
    catalog: EXPLORE_CATALOG,
  });
  assert.equal(customPages.length, 2);
  assert.equal(customPages[0].src, '/assets/custom/page-1.webp');
  assert.equal(customPages[1].isMonochrome, false);
});

test('parseReaderSettings validates enums, clamps numbers, and rejects malformed JSON', () => {
  assert.deepEqual(parseReaderSettings('broken'), DEFAULT_READER_SETTINGS);
  assert.deepEqual(parseReaderSettings('[]'), DEFAULT_READER_SETTINGS);

  const parsed = parseReaderSettings(
    JSON.stringify({
      mode: 'rtl',
      canvas: 'paper',
      brightness: 12,
      warmSepia: true,
      fitMode: 'screen',
      desktopWidth: 1400,
      seamlessScroll: false,
      miniIndicator: false,
    })
  );
  assert.equal(parsed.mode, 'rtl');
  assert.equal(parsed.canvas, 'paper');
  assert.equal(parsed.brightness, 55);
  assert.equal(parsed.warmSepia, true);
  assert.equal(parsed.fitMode, 'screen');
  assert.equal(parsed.desktopWidth, 1000);
  assert.equal(parsed.seamlessScroll, false);
  assert.equal(parsed.miniIndicator, false);
});

test('reading progress persists, marks read chapters, and syncs Continue Reading', () => {
  const catalogMap = new Map(EXPLORE_CATALOG.map((item) => [item.id, item]));
  const start = {};
  const now = 1_700_000_000_000;
  const updated = upsertReadingProgress(start, 'trend-01', 120, 14, 20, false, now);
  assert.equal(updated['trend-01'].lastReadChapter, 120);
  assert.equal(updated['trend-01'].lastReadPage, 14);
  assert.equal(updated['trend-01'].totalPages, 20);
  assert.ok(updated['trend-01'].readChapterNumbers.includes(120));

  const parsed = parseReadingProgress(JSON.stringify(updated));
  assert.deepEqual(parsed, updated);

  assert.equal(isChapterMarkedRead(120, null, updated['trend-01']), true);
  assert.equal(isChapterMarkedRead(121, null, updated['trend-01']), false);

  const synced = buildSyncedContinueReading(
    CONTINUE_READING_ITEMS,
    updated,
    catalogMap,
    {},
    now + 30_000,
    DEMO_HERO_SLIDES
  );
  assert.equal(synced.length, 3);
  assert.equal(synced[0].id, 'trend-01');
  assert.equal(synced[0].chapterLabel, 'Ch. 120');
  assert.equal(synced[0].readPages, 14);
  assert.equal(synced[0].totalPages, 20);
  assert.equal(synced[0].lastReadLabel, 'Just now');
});

test('chapter navigation, mode cycling, and chapter ratings helpers behave cleanly', () => {
  const detail = buildMangaDetail(EXPLORE_CATALOG[0], EXPLORE_CATALOG);
  const ordered = [...detail.chapters].sort((a, b) => a.number - b.number);
  const firstAdj = getAdjacentChapters(detail.chapters, ordered[0].number);
  assert.equal(firstAdj.prev, null);
  assert.equal(firstAdj.next?.number, ordered[1].number);

  const lastAdj = getAdjacentChapters(
    detail.chapters,
    ordered[ordered.length - 1].number
  );
  assert.equal(lastAdj.next, null);
  assert.equal(lastAdj.prev?.number, ordered[ordered.length - 2].number);

  assert.equal(cycleReaderMode('vertical'), 'rtl');
  assert.equal(cycleReaderMode('rtl'), 'ltr');
  assert.equal(cycleReaderMode('ltr'), 'vertical');

  assert.deepEqual(parseChapterRatings('bad'), {});
  assert.deepEqual(
    parseChapterRatings(JSON.stringify({ 'hero-01:114': 5, 'bad': 9 })),
    { 'hero-01:114': 5 }
  );

  for (const ch of detail.chapters) {
    assert.ok(ch.rating >= 4.7 && ch.rating <= 5.0);
    assert.equal(Number(ch.rating.toFixed(1)), ch.rating);
  }
  assert.equal(resolveDisplayedChapterRating(4.9), 4.9);
  assert.equal(resolveDisplayedChapterRating(4.9, 5), 4.9);
  assert.equal(resolveDisplayedChapterRating(4.8, 3), 4.4);
  assert.equal(isRelativeReleaseDate('4d ago'), true);
  assert.equal(isRelativeReleaseDate('1h ago'), true);
  assert.equal(isRelativeReleaseDate('Nov 27, 2026'), false);
});
