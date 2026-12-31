import { type GoogleDemoAccount, type StoredAccount, hashPassword } from '../data/auth';
import type { EngagementStore } from '../data/engagement';
import type { Shelf } from '../data/shelves';
import type { ReadingHistoryEntry, SavedBookmarkEntry } from '../types/manga';
import { buildMangaDetail } from '../utils/detailHelpers';
import {
  DEMO_COVERS,
  DEMO_DESKTOP_BANNERS,
  DEMO_EXPLORE_CATALOG,
  DEMO_HERO_SLIDES,
} from './demoCatalog';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const DEMO_ACCOUNT_EMAIL = 'demo@koma.app';
export const DEMO_ACCOUNT_NAME = 'Renji Sato';
export const DEMO_ACCOUNT_JOINED = '2025-11-12T08:00:00.000Z';
export const DEMO_DEFAULT_USER_BANNER = DEMO_DESKTOP_BANNERS.banner01;

export const DEMO_GOOGLE_ACCOUNTS: GoogleDemoAccount[] = [
  {
    name: 'Renji Sato',
    email: 'renji.sato@gmail.com',
    initials: 'RS',
    subtitle: 'Personal archive',
  },
  {
    name: 'Sora Minato',
    email: 'sora.minato@gmail.com',
    initials: 'SM',
    subtitle: 'Google Workspace',
  },
];

export const DEMO_PROFILE_BANNER_PRESETS: Array<{
  id: string;
  label: string;
  src: string;
}> = DEMO_HERO_SLIDES.map((slide) => ({
  id: slide.id,
  label: slide.title,
  src: slide.desktopBanner,
}));

export const DEMO_PROFILE_AVATAR_PRESETS: Array<{
  id: string;
  label: string;
  src: string;
}> = (() => {
  const seen = new Set<string>();
  const list: Array<{ id: string; label: string; src: string }> = [];
  for (const item of DEMO_EXPLORE_CATALOG) {
    if (seen.has(item.cover)) continue;
    seen.add(item.cover);
    list.push({ id: item.id, label: item.title, src: item.cover });
    if (list.length >= 8) break;
  }
  return list;
})();

export const DEMO_SHELF_PRESET_COVERS: Array<{
  id: string;
  label: string;
  src: string;
}> = (() => {
  const seen = new Set<string>();
  const presets: Array<{ id: string; label: string; src: string }> = [];
  for (const item of DEMO_EXPLORE_CATALOG) {
    if (seen.has(item.cover)) continue;
    seen.add(item.cover);
    presets.push({ id: item.id, label: item.title, src: item.cover });
    if (presets.length >= 16) break;
  }
  return presets;
})();

export const DEMO_FAVORITE_MANGA_IDS: string[] = [
  'hero-01',
  'hero-03',
  'trend-01',
  'rec-01',
];

export const DEMO_PINNED_FAVORITES: string[] = ['hero-01', 'hero-03', 'trend-01'];

export function createDemoSeededAccounts(): StoredAccount[] {
  return [
    {
      id: 'usr_demo_renji',
      name: DEMO_ACCOUNT_NAME,
      username: 'renji_sato',
      email: DEMO_ACCOUNT_EMAIL,
      banner: DEMO_DEFAULT_USER_BANNER,
      bio: 'Quietly collecting dark fantasy, seinen inkwork, and rain-soaked Kyoto stories.',
      provider: 'email',
      joinedAt: DEMO_ACCOUNT_JOINED,
      passwordHash: hashPassword('koma1234', DEMO_ACCOUNT_EMAIL),
    },
  ];
}

export function createDemoSeededShelves(now = Date.now()): Shelf[] {
  return [
    {
      id: 'shelf-dark-fantasy',
      name: 'Late Night Dark Fantasy',
      description: 'Gritty dungeons, shadowy realms, and high-stakes survival tales.',
      coverMode: 'auto',
      mangaIds: ['hero-01', 'trend-09', 'trend-01', 'hero-03', 'rec-03', 'trend-07'],
      isFavorite: true,
      createdAt: now - 14 * DAY_MS,
      updatedAt: now - 2 * DAY_MS,
    },
    {
      id: 'shelf-cyberpunk-noir',
      name: 'Cyberpunk & Noir',
      description: 'Midnight mysteries and futuristic city thrillers.',
      coverMode: 'preset',
      customCover: DEMO_COVERS.banner04,
      mangaIds: ['hero-04', 'trend-05', 'trend-10', 'rec-01'],
      isFavorite: true,
      createdAt: now - 9 * DAY_MS,
      updatedAt: now - 5 * HOUR_MS,
    },
    {
      id: 'shelf-weekend-plan',
      name: 'Weekend Plan',
      description: 'Tap to add your first series.',
      coverMode: 'auto',
      mangaIds: [],
      isFavorite: false,
      createdAt: now - MINUTE_MS,
      updatedAt: now,
    },
  ];
}

export function createDemoSeededEngagementStore(now = Date.now()): EngagementStore {
  return {
    manga: {
      'hero-01': {
        visits: 8,
        timeSpentSec: 540,
        lastVisitedAt: now - 20 * MINUTE_MS,
      },
      'hero-03': {
        visits: 6,
        timeSpentSec: 410,
        lastVisitedAt: now - 2 * HOUR_MS,
      },
      'trend-01': {
        visits: 5,
        timeSpentSec: 320,
        lastVisitedAt: now - 5 * HOUR_MS,
      },
      'rec-01': {
        visits: 2,
        timeSpentSec: 90,
        lastVisitedAt: now - 24 * HOUR_MS,
      },
    },
    shelves: {
      'shelf-dark-fantasy': {
        visits: 7,
        timeSpentSec: 210,
        lastVisitedAt: now - 30 * MINUTE_MS,
      },
      'shelf-cyberpunk-noir': {
        visits: 5,
        timeSpentSec: 160,
        lastVisitedAt: now - 4 * HOUR_MS,
      },
    },
  };
}

export function createDemoSeededBookmarks(now = Date.now()): SavedBookmarkEntry[] {
  const seedIds = [
    'hero-01',
    'trend-01',
    'hero-03',
    'rec-01',
    'hero-02',
    'hero-05',
    'trend-09',
  ];
  return seedIds.map((mangaId, idx) => ({
    mangaId,
    savedAt: now - (idx + 1) * 3 * HOUR_MS,
  }));
}

export function createDemoSeededHistory(now = Date.now()): ReadingHistoryEntry[] {
  const catalogMap = new Map(DEMO_EXPLORE_CATALOG.map((s) => [s.id, s]));
  const specs: Array<{
    mangaId: string;
    offsetMs: number;
    chapterIndex: number;
    pageRatio: number;
  }> = [
    { mangaId: 'hero-01', offsetMs: 14 * MINUTE_MS, chapterIndex: 0, pageRatio: 0.5 },
    { mangaId: 'trend-01', offsetMs: 2 * HOUR_MS, chapterIndex: 1, pageRatio: 1 },
    { mangaId: 'hero-03', offsetMs: 5 * HOUR_MS, chapterIndex: 0, pageRatio: 0.65 },
    { mangaId: 'rec-01', offsetMs: DAY_MS + 2 * HOUR_MS, chapterIndex: 2, pageRatio: 0.35 },
    { mangaId: 'hero-02', offsetMs: DAY_MS + 7 * HOUR_MS, chapterIndex: 0, pageRatio: 1 },
  ];

  const entries: ReadingHistoryEntry[] = [];
  for (const spec of specs) {
    const series = catalogMap.get(spec.mangaId);
    if (!series) {
      continue;
    }
    const detail = buildMangaDetail(series, DEMO_EXPLORE_CATALOG, {
      heroSlides: DEMO_HERO_SLIDES,
    });
    const ch = detail.chapters[spec.chapterIndex] ?? detail.chapters[0];
    if (!ch) {
      continue;
    }
    const totalPages = Math.max(1, ch.pageCount);
    const page =
      spec.pageRatio >= 1
        ? totalPages
        : Math.max(1, Math.min(totalPages - 1, Math.round(totalPages * spec.pageRatio)));
    entries.push({
      mangaId: series.id,
      chapterNumber: ch.number,
      chapterTitle: ch.title,
      page,
      totalPages,
      readAt: now - spec.offsetMs,
    });
  }
  return entries;
}
