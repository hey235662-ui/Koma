import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEngagementScore,
  parseEngagementStore,
  rankFavoriteShelvesByEngagement,
  rankMangaIdsByEngagement,
  recordEntityTime,
  recordEntityVisit,
} from '../data/engagement';
import { toggleShelfFavorite } from '../data/shelves';
import {
  createDemoSeededEngagementStore as createSeededEngagementStore,
  createDemoSeededShelves as createSeededShelves,
} from '../demo';

const BASE_NOW = 1_760_000_000_000;

test('parseEngagementStore returns null ONLY when raw is null and validates entries', () => {
  assert.equal(parseEngagementStore(null), null);
  assert.deepEqual(parseEngagementStore('not-json'), { manga: {}, shelves: {} });

  const seeded = createSeededEngagementStore(BASE_NOW);
  const roundTrip = parseEngagementStore(JSON.stringify(seeded));
  assert.deepEqual(roundTrip, seeded);
});

test('visit and time tracking re-rank favorited manga dynamically', () => {
  let store = createSeededEngagementStore(BASE_NOW);
  const favs = ['hero-01', 'hero-03', 'trend-01', 'rec-01'];

  // Initially rec-01 is 4th (visits: 2, time: 90 => 150)
  const initialRanked = rankMangaIdsByEngagement(favs, store);
  assert.deepEqual(initialRanked.slice(0, 3), ['hero-01', 'hero-03', 'trend-01']);

  // Simulate heavy reading + multiple visits on rec-01
  store = recordEntityVisit(store, 'manga', 'rec-01', BASE_NOW + 1000);
  store = recordEntityVisit(store, 'manga', 'rec-01', BASE_NOW + 2000);
  store = recordEntityTime(store, 'manga', 'rec-01', 700, BASE_NOW + 3000);

  assert.equal(computeEngagementScore(store.manga['rec-01']), 4 * 30 + 790);

  const updatedRanked = rankMangaIdsByEngagement(favs, store);
  assert.equal(updatedRanked[0], 'rec-01');
});

test('favorite shelves rank by shelf engagement score and toggleShelfFavorite flips cleanly', () => {
  let shelves = createSeededShelves(BASE_NOW);
  let store = createSeededEngagementStore(BASE_NOW);

  let ranked = rankFavoriteShelvesByEngagement(shelves, store);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].id, 'shelf-dark-fantasy');

  // Make shelf-cyberpunk-noir higher engagement than dark fantasy
  store = recordEntityVisit(store, 'shelves', 'shelf-cyberpunk-noir', BASE_NOW + 1000);
  store = recordEntityTime(store, 'shelves', 'shelf-cyberpunk-noir', 400, BASE_NOW + 2000);
  ranked = rankFavoriteShelvesByEngagement(shelves, store);
  assert.equal(ranked[0].id, 'shelf-cyberpunk-noir');

  // Unfavorite shelf-cyberpunk-noir
  const toggled = toggleShelfFavorite(shelves, 'shelf-cyberpunk-noir');
  assert.equal(toggled.isFavorite, false);
  shelves = toggled.next;
  ranked = rankFavoriteShelvesByEngagement(shelves, store);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].id, 'shelf-dark-fantasy');
});
