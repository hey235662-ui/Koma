import test from 'node:test';
import assert from 'node:assert/strict';
import { UPDATE_CATEGORIES } from '../data/updates';
import {
  DEMO_EXPLORE_CATALOG as EXPLORE_CATALOG,
  DEMO_NEWS_UPDATES as NEWS_UPDATES,
} from '../demo';
import {
  computeReadingProgress,
  filterUpdates,
  filterUpdatesByCategory,
  getNextArticles,
  getUpdatesGridSpan,
  hasRenderableCta,
  parseArticleFontSize,
  parseArticleReactions,
  parseSavedArticles,
  toggleArticleReactionState,
} from '../utils/updatesHelpers';

test('NEWS_UPDATES contains 18–20 valid anime/manga items tied to real assets and catalog IDs', () => {
  const catalogIds = new Set(EXPLORE_CATALOG.map((item) => item.id));
  assert.ok(NEWS_UPDATES.length >= 18 && NEWS_UPDATES.length <= 20);

  const ids = new Set<string>();
  const layouts = new Set<string>();
  const ctaKinds = new Set<string>();

  for (const item of NEWS_UPDATES) {
    assert.ok(!ids.has(item.id), `Duplicate update ID ${item.id}`);
    ids.add(item.id);
    layouts.add(item.cardLayout);
    ctaKinds.add(item.cta?.type ?? 'null');

    assert.ok(
      item.image.startsWith('/demo/') && item.image.endsWith('.webp'),
      `Invalid local asset for ${item.id}: ${item.image}`
    );
    assert.ok(UPDATE_CATEGORIES.includes(item.category));

    if (item.relatedMangaId) {
      assert.ok(
        catalogIds.has(item.relatedMangaId),
        `Unknown relatedMangaId ${item.relatedMangaId} on ${item.id}`
      );
    }

    if (item.cta?.type === 'article') {
      assert.ok(item.article, `Missing article content for ${item.id}`);
      assert.ok(item.article.quickFacts.length === 4);
      assert.ok(item.article.sections.length >= 1);
      if (item.article.inlineVisual) {
        assert.ok(
          item.article.inlineVisual.image.startsWith('/demo/') &&
            item.article.inlineVisual.image.endsWith('.webp')
        );
      }
    }

    if (item.cta?.type === 'manga') {
      assert.ok(
        catalogIds.has(item.cta.mangaId),
        `Unknown cta mangaId ${item.cta.mangaId} on ${item.id}`
      );
    }

    if (item.cta?.type === 'external') {
      assert.ok(item.cta.url.startsWith('https://'));
    }
  }

  // Verify every layout and CTA possibility is showcased
  assert.ok(layouts.has('hero-bottom'));
  assert.ok(layouts.has('split-left'));
  assert.ok(layouts.has('split-right'));
  assert.ok(layouts.has('compact'));
  assert.ok(ctaKinds.has('article'));
  assert.ok(ctaKinds.has('manga'));
  assert.ok(ctaKinds.has('external'));
  assert.ok(ctaKinds.has('null'));

  // Desktop Bento & 4-col grid symmetry check: 5 Bento + 6 initial + 9 Load More = 20
  assert.equal(NEWS_UPDATES[0].cardLayout, 'hero-bottom');
  for (let i = 1; i <= 4; i += 1) {
    assert.equal(NEWS_UPDATES[i].cardLayout, 'compact');
  }
  const initialCols = NEWS_UPDATES.slice(5, 11).reduce(
    (sum, item) => sum + getUpdatesGridSpan(item.cardLayout),
    0
  );
  const restCols = NEWS_UPDATES.slice(11).reduce(
    (sum, item) => sum + getUpdatesGridSpan(item.cardLayout),
    0
  );
  assert.equal(initialCols % 4, 0, `Initial feed cols (${initialCols}) must fill 4-col rows`);
  assert.equal(restCols % 4, 0, `Remaining feed cols (${restCols}) must fill 4-col rows`);
});

test('filterUpdatesByCategory, hasRenderableCta, and getNextArticles behave cleanly', () => {
  assert.equal(filterUpdatesByCategory(NEWS_UPDATES, 'All').length, NEWS_UPDATES.length);
  const anime = filterUpdatesByCategory(NEWS_UPDATES, 'Anime');
  assert.ok(anime.length >= 3);
  assert.ok(anime.every((item) => item.category === 'Anime'));

  const nullItem = NEWS_UPDATES.find((i) => i.cta === null)!;
  const articleItem = NEWS_UPDATES.find((i) => i.cta?.type === 'article')!;
  assert.equal(hasRenderableCta(nullItem), false);
  assert.equal(hasRenderableCta(articleItem), true);

  const next = getNextArticles(NEWS_UPDATES, articleItem.id, 2);
  assert.equal(next.length, 2);
  assert.ok(next.every((i) => i.id !== articleItem.id && i.cta?.type === 'article' && i.article));

  const searched = filterUpdates(NEWS_UPDATES, 'All', NEWS_UPDATES[0].title.split(' ')[0]);
  assert.ok(searched.length >= 1);
  assert.equal(filterUpdates(NEWS_UPDATES, 'All', 'xyznonexistent999').length, 0);
  const savedFiltered = filterUpdates(NEWS_UPDATES, 'All', '', true, [articleItem.id]);
  assert.deepEqual(savedFiltered.map((i) => i.id), [articleItem.id]);
});

test('reading progress and localStorage parsers handle edge cases safely', () => {
  assert.equal(computeReadingProgress(0, 1000, 1000), 0);
  assert.equal(computeReadingProgress(-50, 2000, 800), 0);
  assert.equal(computeReadingProgress(600, 2000, 800), 0.5);
  assert.equal(computeReadingProgress(5000, 2000, 800), 1);

  assert.equal(parseArticleFontSize('large'), 'lg');
  assert.equal(parseArticleFontSize('lg'), 'lg');
  assert.equal(parseArticleFontSize('sm'), 'sm');
  assert.equal(parseArticleFontSize('normal'), 'md');
  assert.equal(parseArticleFontSize('weird'), 'md');

  assert.deepEqual(parseSavedArticles('["upd-01", 42, "upd-03"]'), ['upd-01', 'upd-03']);
  assert.deepEqual(parseSavedArticles('broken'), []);

  const parsed = parseArticleReactions('{"upd-01":{"hype":true,"love":false}}');
  assert.deepEqual(parsed, { 'upd-01': { hype: true, love: false } });
  assert.deepEqual(parseArticleReactions('[]'), {});

  const toggled = toggleArticleReactionState(parsed, 'upd-01', 'love');
  assert.deepEqual(toggled['upd-01'], { hype: true, love: true });
  const toggledNew = toggleArticleReactionState({}, 'upd-02', 'hype');
  assert.deepEqual(toggledNew['upd-02'], { hype: true, love: false });
});
