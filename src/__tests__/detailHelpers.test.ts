import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_BATCH_SUFFIXES,
  DEMO_EXPLORE_CATALOG as EXPLORE_CATALOG,
  DEMO_HERO_SLIDES,
  DEMO_INITIAL_TRENDING_ITEMS,
  DEMO_LOAD_MORE_SEEDS,
} from '../demo';
import { buildLoadMoreBatch } from '../utils/catalogHelpers';
import {
  buildMangaDetail,
  coerceCardToCatalogSeries,
  computeAverageRating,
  detectAltTitleLang,
  filterAndSortChapters,
  formatCompactSchedule,
  formatThemeTag,
  parseUserReviews,
  popNavEntry,
  pushNavEntry,
  resolveDetailById,
  sortReviews,
} from '../utils/detailHelpers';
import type { NavEntry } from '../types/manga';

test('every catalog series builds a complete valid Detail record', () => {
  const catalogMap = new Map(EXPLORE_CATALOG.map((item) => [item.id, item]));

  for (const series of EXPLORE_CATALOG) {
    const detail = buildMangaDetail(series, EXPLORE_CATALOG, { heroSlides: DEMO_HERO_SLIDES });

    assert.ok(detail.bannerDesktop.startsWith('/demo/') && detail.bannerDesktop.endsWith('.webp'));
    assert.ok(detail.bannerMobile.startsWith('/demo/') && detail.bannerMobile.endsWith('.webp'));
    assert.ok(detail.shortSynopsis.length > 20);
    assert.ok(detail.fullSynopsis.length >= 2);
    assert.ok(detail.chapters.length >= 24 && detail.chapters.length <= 30, `Unexpected chapter count ${detail.chapters.length} for ${series.id}`);
    assert.ok(detail.reviews.length >= 3 && detail.reviews.length <= 5, `Unexpected review count ${detail.reviews.length} for ${series.id}`);
    assert.ok(detail.reviews.some((r) => r.hasSpoiler), `Series ${series.id} should include at least one spoiler review`);
    assert.ok(detail.relatedIds.length >= 6 && detail.relatedIds.length <= 8, `Unexpected related count ${detail.relatedIds.length} for ${series.id}`);
    assert.ok(!detail.relatedIds.includes(series.id), `Series ${series.id} should never relate to itself`);

    // Zero duplicate covers in Related
    const relatedCovers = new Set(
      detail.relatedIds.map((id) => catalogMap.get(id)?.cover).filter(Boolean)
    );
    assert.equal(relatedCovers.size, detail.relatedIds.length, `Duplicate cover in relatedIds for ${series.id}`);

    // All chapter thumbnails are local .webp assets
    for (const ch of detail.chapters) {
      assert.ok(ch.thumbnail.startsWith('/demo/') && ch.thumbnail.endsWith('.webp'));
    }

    // Breakdown percentages sum to 100
    const sumPct = detail.ratingBreakdown.reduce((acc, b) => acc + b.percent, 0);
    assert.equal(sumPct, 100);
  }
});

test('Load More generated cards resolve cleanly into Detail records', () => {
  const catalogMap = new Map(EXPLORE_CATALOG.map((item) => [item.id, item]));
  const batch = buildLoadMoreBatch(
    1,
    DEMO_INITIAL_TRENDING_ITEMS,
    DEMO_LOAD_MORE_SEEDS,
    DEMO_BATCH_SUFFIXES
  );
  const coerced = coerceCardToCatalogSeries(batch[0]);
  assert.equal(coerced.id, batch[0].id);

  const detail = resolveDetailById(batch[0].id, catalogMap, batch[0], EXPLORE_CATALOG, {
    heroSlides: DEMO_HERO_SLIDES,
  });
  assert.ok(detail !== null);
  assert.equal(detail.title, batch[0].title);
  assert.ok(detail.chapters.length >= 24);
});

test('navigation stack pushes with scroll capture and pops with restoration', () => {
  const start: NavEntry[] = [{ type: 'home', scrollY: 0 }];
  const s1 = pushNavEntry(start, { type: 'detail', mangaId: 'hero-01', scrollY: 0 }, 540);
  assert.equal(s1.length, 2);
  assert.equal(s1[0].scrollY, 540);

  const s2 = pushNavEntry(s1, { type: 'detail', mangaId: 'trend-01', scrollY: 0 }, 280);
  assert.equal(s2.length, 3);
  assert.equal(s2[1].scrollY, 280);

  const p1 = popNavEntry(s2);
  assert.equal(p1.nextStack.length, 2);
  assert.equal(p1.restoreScrollY, 280);

  const p2 = popNavEntry(p1.nextStack);
  assert.equal(p2.nextStack.length, 1);
  assert.equal(p2.nextStack[0].type, 'home');
  assert.equal(p2.restoreScrollY, 540);

  const p3 = popNavEntry(p2.nextStack);
  assert.equal(p3.nextStack.length, 1);
  assert.equal(p3.restoreScrollY, 0);
});

test('filterAndSortChapters searches by number or title and toggles newest/oldest', () => {
  const detail = buildMangaDetail(EXPLORE_CATALOG[0], EXPLORE_CATALOG);
  const newest = filterAndSortChapters(detail.chapters, '', 'newest');
  const oldest = filterAndSortChapters(detail.chapters, '', 'oldest');
  assert.ok(newest[0].number > newest[newest.length - 1].number);
  assert.ok(oldest[0].number < oldest[oldest.length - 1].number);

  const target = detail.chapters[3];
  const hitByNum = filterAndSortChapters(detail.chapters, String(target.number), 'newest');
  assert.ok(hitByNum.some((c) => c.id === target.id));
});

test('sortReviews honors helpful toggles and parseUserReviews rejects malformed data', () => {
  const detail = buildMangaDetail(EXPLORE_CATALOG[0], EXPLORE_CATALOG);
  const sortedByHelpful = sortReviews(detail.reviews, [detail.reviews[2].id], 'helpful');
  assert.ok(sortedByHelpful.length === detail.reviews.length);

  const sortedByNewest = sortReviews(detail.reviews, [], 'newest');
  assert.ok(sortedByNewest[0].timestamp >= sortedByNewest[sortedByNewest.length - 1].timestamp);

  const avg = computeAverageRating(4.8, 1000, [
    {
      id: 'u1',
      mangaId: 'hero-01',
      author: 'You',
      rating: 5,
      dateLabel: 'Just now',
      timestamp: Date.now(),
      body: 'Great read',
      helpfulCount: 0,
      hasSpoiler: false,
      isUserReview: true,
    },
  ]);
  assert.equal(avg.totalCount, 1001);
  assert.deepEqual(parseUserReviews('not-json'), {});
  assert.deepEqual(parseUserReviews('[]'), {});
});

test('details bento helpers classify scripts, prefix theme hashtags, and shorten schedules', () => {
  assert.equal(detectAltTitleLang('月蝕の覇王'), 'JP');
  assert.equal(detectAltTitleLang('아카이브 에디션'), 'KO');
  assert.equal(detectAltTitleLang('Kurogane no Yaiba'), 'RO');
  assert.equal(detectAltTitleLang('Sovereign of the Eclipse'), 'EN');

  assert.equal(formatThemeTag('Noir'), '#Noir');
  assert.equal(formatThemeTag('#Whodunit'), '#Whodunit');

  assert.equal(formatCompactSchedule('Bi-weekly · Thursdays', true), 'Bi-weekly · Thu');
  assert.equal(formatCompactSchedule('Weekly · Sundays', true), 'Weekly · Sun');
  assert.equal(formatCompactSchedule('Completed', false), 'Finished');
});
