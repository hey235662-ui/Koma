import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFavoriteMangaIds,
  removeFavoriteMangaId,
  restoreFavoriteMangaId,
  toggleFavoriteMangaId,
} from '../data/favorites';
import { DEMO_FAVORITE_MANGA_IDS as DEFAULT_FAVORITE_MANGA_IDS } from '../demo';

test('parseFavoriteMangaIds returns null ONLY when raw is null and deduplicates cleanly', () => {
  assert.equal(parseFavoriteMangaIds(null), null);
  assert.deepEqual(parseFavoriteMangaIds('bad-json'), []);
  assert.deepEqual(parseFavoriteMangaIds('{}'), []);
  assert.deepEqual(
    parseFavoriteMangaIds(JSON.stringify(['hero-01', 'hero-01', '', 'rec-01'])),
    ['hero-01', 'rec-01']
  );
  assert.equal(DEFAULT_FAVORITE_MANGA_IDS.length, 4);
});

test('toggle, remove, and restore favorite manga preserve position safely', () => {
  const initial = ['hero-01', 'hero-03', 'trend-01'];

  const added = toggleFavoriteMangaId(initial, 'rec-02');
  assert.equal(added.added, true);
  assert.deepEqual(added.next, ['rec-02', 'hero-01', 'hero-03', 'trend-01']);

  const toggledOff = toggleFavoriteMangaId(added.next, 'hero-03');
  assert.equal(toggledOff.added, false);
  assert.deepEqual(toggledOff.next, ['rec-02', 'hero-01', 'trend-01']);

  const removed = removeFavoriteMangaId(initial, 'hero-03');
  assert.deepEqual(removed, ['hero-01', 'trend-01']);

  const restored = restoreFavoriteMangaId(removed, 'hero-03', 1);
  assert.deepEqual(restored, initial);
});
