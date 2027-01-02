import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KOMA_SETTINGS,
  buildBackupPayload,
  computeReadingTaste,
  formatBackupFilename,
  getCustomAvatarOption,
  parseBackupPayload,
  parseKomaSettings,
  parsePinnedFavorites,
  resolveEditProfileTabOnError,
} from '../data/settings';
import {
  getJoinedYear,
  sanitizeUsernameInput,
  toPublicUser,
  updateUserAccount,
} from '../data/auth';
import {
  DEMO_EXPLORE_CATALOG as EXPLORE_CATALOG,
  createDemoSeededAccounts as createSeededAccounts,
} from '../demo';

test('parseKomaSettings recovers safely and applies fallback theme', () => {
  assert.deepEqual(parseKomaSettings(null, 'light'), {
    ...DEFAULT_KOMA_SETTINGS,
    theme: 'light',
  });
  assert.equal(DEFAULT_KOMA_SETTINGS.downloadFormat, 'pdf');
  assert.deepEqual(parseKomaSettings('bad-json', 'dark'), DEFAULT_KOMA_SETTINGS);

  const parsed = parseKomaSettings(
    JSON.stringify({
      theme: 'light',
      autoHideDock: false,
      reducedMotion: true,
      defaultReadingMode: 'paged',
      articleFontSize: 'lg',
      showUpdateBadges: false,
      downloadFormat: 'cbz',
    })
  );
  assert.deepEqual(parsed, {
    theme: 'light',
    autoHideDock: false,
    reducedMotion: true,
    defaultReadingMode: 'paged',
    articleFontSize: 'lg',
    showUpdateBadges: false,
    downloadFormat: 'cbz',
  });

  const invalidFmt = parseKomaSettings(
    JSON.stringify({ downloadFormat: 'epub' })
  );
  assert.equal(invalidFmt.downloadFormat, 'pdf');
});

test('parsePinnedFavorites deduplicates, caps at 3, and preserves null on first visit', () => {
  assert.equal(parsePinnedFavorites(null), null);
  assert.deepEqual(parsePinnedFavorites('not-json'), []);
  assert.deepEqual(
    parsePinnedFavorites(JSON.stringify(['a', 'a', 'b', 'c', 'd'])),
    ['a', 'b', 'c']
  );
});

test('computeReadingTaste normalizes top 3 genres to sum to 100%', () => {
  const catalogMap = new Map(EXPLORE_CATALOG.map((item) => [item.id, item]));
  assert.deepEqual(computeReadingTaste(catalogMap, []), []);

  const taste = computeReadingTaste(catalogMap, [
    'hero-01',
    'hero-03',
    'trend-01',
    'trend-02',
    'trend-09',
    'rec-01',
  ]);
  assert.ok(taste.length > 0 && taste.length <= 3);
  const sum = taste.reduce((acc, item) => acc + item.percent, 0);
  assert.equal(sum, 100);
});

test('backup payload round-trips cleanly for signed-in and guest states', () => {
  const seeded = createSeededAccounts();
  const user = toPublicUser(seeded[0]);
  const payload = buildBackupPayload({
    user,
    saved: [{ mangaId: 'hero-01', savedAt: 100 }],
    shelves: [
      {
        id: 's1',
        name: 'Night Reads',
        description: '',
        coverMode: 'auto',
        mangaIds: ['hero-01'],
        createdAt: 1,
        updatedAt: 2,
      },
    ],
    history: [
      {
        mangaId: 'hero-01',
        chapterNumber: 12,
        chapterTitle: 'Ash Gate',
        page: 4,
        totalPages: 24,
        readAt: 500,
      },
    ],
    pinnedFavorites: ['hero-01', 'hero-03'],
    favoritesManga: ['hero-01', 'hero-03', 'rec-01'],
    engagement: {
      manga: { 'hero-01': { visits: 4, timeSpentSec: 120, lastVisitedAt: 1000 } },
      shelves: { s1: { visits: 2, timeSpentSec: 45, lastVisitedAt: 900 } },
    },
    settings: { ...DEFAULT_KOMA_SETTINGS, autoHideDock: false, downloadFormat: 'zip' },
    nowIso: '2026-12-30T19:00:00.000Z',
  });

  const parsed = parseBackupPayload(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.payload.saved.length, 1);
    assert.equal(parsed.payload.shelves.length, 1);
    assert.equal(parsed.payload.history[0].chapterNumber, 12);
    assert.deepEqual(parsed.payload.pinnedFavorites, ['hero-01', 'hero-03']);
    assert.deepEqual(parsed.payload.favoritesManga, ['hero-01', 'hero-03', 'rec-01']);
    assert.equal(parsed.payload.engagement?.manga['hero-01']?.visits, 4);
    assert.equal(parsed.payload.settings.autoHideDock, false);
    assert.equal(parsed.payload.settings.downloadFormat, 'zip');
  }

  // Guest backup (user === null) also round-trips cleanly
  const guestPayload = buildBackupPayload({
    user: null,
    saved: [],
    shelves: [],
    history: [],
    pinnedFavorites: [],
    settings: { ...DEFAULT_KOMA_SETTINGS, theme: 'light', downloadFormat: 'cbz' },
    nowIso: '2026-12-31T00:00:00.000Z',
  });
  const parsedGuest = parseBackupPayload(JSON.stringify(guestPayload));
  assert.equal(parsedGuest.ok, true);
  if (parsedGuest.ok) {
    assert.equal(parsedGuest.payload.user, null);
    assert.equal(parsedGuest.payload.settings.theme, 'light');
    assert.equal(parsedGuest.payload.settings.downloadFormat, 'cbz');
  }

  assert.equal(parseBackupPayload('{}').ok, false);
  assert.equal(parseBackupPayload('broken').ok, false);
  assert.equal(
    formatBackupFilename(new Date(2026, 11, 30)),
    'koma-backup-2026-12-30.json'
  );
});

test('updateUserAccount sanitizes handle, prevents conflicts, and updates banner/avatar', () => {
  const seeded = createSeededAccounts();
  const current = toPublicUser(seeded[0]);
  assert.equal(sanitizeUsernameInput('@Renji Sato!!'), 'renjisato');
  assert.equal(getJoinedYear('2025-11-12T08:00:00.000Z'), '2025');

  const updated = updateUserAccount(seeded, current, {
    name: 'Renji S.',
    username: '@renji_ink',
    bio: 'Collecting quiet seinen stories.',
    avatar: '/demo/covers/card-trending-01-abyss-breaker.webp',
    banner: '/demo/banners/banner-desktop-03-kurogane-blade.webp',
  });
  assert.equal(updated.ok, true);
  if (updated.ok) {
    assert.equal(updated.user.username, 'renjiink');
    assert.equal(updated.nextAccounts[0].name, 'Renji S.');
    assert.ok(updated.nextAccounts[0].avatar);
    assert.ok(updated.nextAccounts[0].banner);
  }
});

test('EditProfileSheet tab and custom avatar helpers work cleanly', () => {
  assert.equal(resolveEditProfileTabOnError('appearance', 'name'), 'info');
  assert.equal(resolveEditProfileTabOnError('appearance', 'username'), 'info');
  assert.equal(resolveEditProfileTabOnError('appearance', null), 'appearance');
  assert.equal(resolveEditProfileTabOnError('info', null), 'info');

  const presets = [{ src: '/demo/covers/p1.webp' }, { src: '/demo/covers/p2.webp' }];
  assert.equal(getCustomAvatarOption(undefined, presets), undefined);
  assert.equal(getCustomAvatarOption('   ', presets), undefined);
  assert.equal(getCustomAvatarOption('/demo/covers/p1.webp', presets), undefined);
  assert.equal(
    getCustomAvatarOption('data:image/jpeg;base64,/9j/custom', presets),
    'data:image/jpeg;base64,/9j/custom'
  );
});

