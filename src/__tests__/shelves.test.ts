import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMangaToShelf,
  createShelf,
  deleteShelf,
  filterShelves,
  formatShelfCountLabel,
  formatShelfRelativeTime,
  getShelfIdsForManga,
  parseShelves,
  removeMangaFromShelf,
  restoreMangaToShelf,
  setMangaShelves,
  toggleMangaInShelf,
  toggleShelfFavorite,
  updateShelf,
} from '../data/shelves';
import { createDemoSeededShelves as createSeededShelves } from '../demo';

const BASE_NOW = 1_760_000_000_000;

test('createSeededShelves creates 3 showcase shelves covering all visual states', () => {
  const seeded = createSeededShelves(BASE_NOW);
  assert.equal(seeded.length, 3);
  assert.equal(seeded[0].name, 'Late Night Dark Fantasy');
  assert.equal(seeded[0].coverMode, 'auto');
  assert.equal(seeded[0].mangaIds.length, 6);
  assert.equal(seeded[0].isFavorite, true);

  assert.equal(seeded[1].name, 'Cyberpunk & Noir');
  assert.equal(seeded[1].coverMode, 'preset');
  assert.ok(seeded[1].customCover);
  assert.equal(seeded[1].mangaIds.length, 4);
  assert.equal(seeded[1].isFavorite, true);

  assert.equal(seeded[2].name, 'Weekend Plan');
  assert.equal(seeded[2].mangaIds.length, 0);
  assert.equal(seeded[2].isFavorite, false);
});

test('parseShelves returns null only when raw is null and recovers safely otherwise', () => {
  assert.equal(parseShelves(null), null);
  assert.deepEqual(parseShelves('not-json'), []);
  assert.deepEqual(parseShelves('{}'), []);

  const valid = JSON.stringify([
    {
      id: 's1',
      name: ' Favorites ',
      description: 'Best reads',
      coverMode: 'auto',
      mangaIds: ['hero-01', 'hero-01', 'hero-02'],
      isFavorite: true,
      createdAt: BASE_NOW,
      updatedAt: BASE_NOW,
    },
    {
      id: 's2',
      name: 'Fallback Auto',
      description: '',
      coverMode: 'upload',
      mangaIds: [],
    },
  ]);
  const parsed = parseShelves(valid);
  assert.ok(parsed);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].name, 'Favorites');
  assert.equal(parsed[0].isFavorite, true);
  assert.deepEqual(parsed[0].mangaIds, ['hero-01', 'hero-02']);
  assert.equal(parsed[1].coverMode, 'auto');
  assert.equal(parsed[1].isFavorite, false);
});

test('CRUD operations preserve newest-added order and support undo restore', () => {
  const initial = createSeededShelves(BASE_NOW);
  const { next: withNew, created } = createShelf(
    initial,
    { name: 'Cozy Sunday', description: 'Warm stories', coverMode: 'auto', mangaIds: [] },
    BASE_NOW + 1000,
    'shelf-cozy'
  );
  assert.equal(withNew[0].id, 'shelf-cozy');
  assert.equal(created.mangaIds.length, 0);

  const added1 = addMangaToShelf(withNew, 'shelf-cozy', 'hero-02', BASE_NOW + 2000);
  const added2 = addMangaToShelf(added1, 'shelf-cozy', 'rec-02', BASE_NOW + 3000);
  const cozy = added2.find((s) => s.id === 'shelf-cozy')!;
  assert.deepEqual(cozy.mangaIds, ['rec-02', 'hero-02']);

  const { next: afterRemove, removedIndex, prevUpdatedAt } = removeMangaFromShelf(
    added2,
    'shelf-cozy',
    'hero-02',
    BASE_NOW + 4000
  );
  assert.equal(removedIndex, 1);
  assert.deepEqual(afterRemove.find((s) => s.id === 'shelf-cozy')!.mangaIds, ['rec-02']);

  const restored = restoreMangaToShelf(
    afterRemove,
    'shelf-cozy',
    'hero-02',
    removedIndex,
    prevUpdatedAt
  );
  assert.deepEqual(restored.find((s) => s.id === 'shelf-cozy')!.mangaIds, ['rec-02', 'hero-02']);
  assert.equal(restored.find((s) => s.id === 'shelf-cozy')!.updatedAt, BASE_NOW + 3000);

  const edited = updateShelf(
    restored,
    'shelf-cozy',
    { name: 'Rainy Sunday', description: 'Tea & manga', coverMode: 'preset', customCover: '/x.webp' },
    BASE_NOW + 5000
  );
  assert.equal(edited.find((s) => s.id === 'shelf-cozy')!.name, 'Rainy Sunday');
  assert.equal(edited.find((s) => s.id === 'shelf-cozy')!.coverMode, 'preset');

  const deleted = deleteShelf(edited, 'shelf-cozy');
  assert.equal(deleted.length, initial.length);
});

test('toggleMangaInShelf, setMangaShelves, filterShelves, and clean formatters work', () => {
  const seeded = createSeededShelves(BASE_NOW);
  const toggledOn = toggleMangaInShelf(seeded, 'shelf-weekend-plan', 'hero-05', BASE_NOW + 100);
  assert.equal(toggledOn.added, true);
  assert.deepEqual(getShelfIdsForManga(toggledOn.next, 'hero-05'), ['shelf-weekend-plan']);

  const toggledOff = toggleMangaInShelf(toggledOn.next, 'shelf-weekend-plan', 'hero-05', BASE_NOW + 200);
  assert.equal(toggledOff.added, false);

  const applied = setMangaShelves(
    seeded,
    'rec-04',
    ['shelf-dark-fantasy', 'shelf-weekend-plan'],
    BASE_NOW + 300
  );
  assert.equal(applied.addedCount, 2);
  assert.equal(applied.removedCount, 0);
  assert.deepEqual(applied.addedShelfNames, ['Late Night Dark Fantasy', 'Weekend Plan']);

  assert.equal(filterShelves(seeded, 'cyber').length, 1);
  assert.equal(filterShelves(seeded, 'shadowy').length, 1);

  assert.equal(formatShelfCountLabel(0), 'Empty');
  assert.equal(formatShelfCountLabel(1), '1 Series');
  assert.equal(formatShelfCountLabel(6), '6 Series');

  assert.equal(formatShelfRelativeTime(BASE_NOW, BASE_NOW), 'Just now');
  assert.equal(formatShelfRelativeTime(BASE_NOW - 5 * 3_600_000, BASE_NOW), '5h ago');
  assert.equal(formatShelfRelativeTime(BASE_NOW - 2 * 86_400_000, BASE_NOW), '2d ago');

  const favOn = toggleShelfFavorite(seeded, 'shelf-weekend-plan');
  assert.equal(favOn.isFavorite, true);
  assert.equal(favOn.next.find((s) => s.id === 'shelf-weekend-plan')?.isFavorite, true);
  const favOff = toggleShelfFavorite(favOn.next, 'shelf-weekend-plan');
  assert.equal(favOff.isFavorite, false);
});
