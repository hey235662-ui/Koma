import type { GoogleDemoAccount, StoredAccount } from '../data/auth';
import type { IssueReportEntry, MangaRequestEntry } from '../data/editorialPages';
import type { EngagementStore } from '../data/engagement';
import { type NotificationItem, getDefaultReadNotificationIds } from '../data/notifications';
import type { Shelf } from '../data/shelves';
import type { NewsUpdateItem } from '../data/updates';
import {
  DEMO_BATCH_SUFFIXES,
  DEMO_CONTINUE_READING_ITEMS,
  DEMO_EXPLORE_CATALOG,
  DEMO_EXPLORE_SHELVES,
  DEMO_FAVORITE_MANGA_IDS,
  DEMO_GOOGLE_ACCOUNTS,
  DEMO_HERO_SLIDES,
  DEMO_INITIAL_TRENDING_ITEMS,
  DEMO_LOAD_MORE_SEEDS,
  DEMO_NEWS_UPDATES,
  DEMO_PINNED_FAVORITES,
  DEMO_PROFILE_AVATAR_PRESETS,
  DEMO_PROFILE_BANNER_PRESETS,
  DEMO_QUICK_SEARCH_CHIPS,
  DEMO_RECOMMENDED_ITEMS,
  DEMO_SEEDED_NOTIFICATIONS,
  DEMO_SHELF_PRESET_COVERS,
  createDemoSeededAccounts,
  createDemoSeededBookmarks,
  createDemoSeededEngagementStore,
  createDemoSeededHistory,
  createDemoSeededShelves,
} from '../demo';
import type {
  CatalogSeries,
  ContinueReadingItem,
  ExploreShelfConfig,
  HeroSlide,
  MangaCardItem,
  ReadingHistoryEntry,
  SavedBookmarkEntry,
} from '../types/manga';
import { buildLoadMoreBatch } from '../utils/catalogHelpers';

export type KomaDataMode = 'demo' | 'api';

export interface MediaPresetOption {
  id: string;
  label: string;
  src: string;
}

export type QuickSearchChip =
  | { label: string; kind: 'query'; value: string }
  | { label: string; kind: 'status'; value: 'All' | 'Ongoing' | 'Completed' };

type EnvRecord = Record<string, string | undefined>;

function readRuntimeEnv(): EnvRecord {
  const meta = import.meta as unknown as { env?: EnvRecord };
  if (meta && meta.env) {
    return meta.env;
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env;
  }
  return {};
}

export function resolveDataMode(rawMode?: string): KomaDataMode {
  const normalized = (rawMode ?? readRuntimeEnv().VITE_DATA_MODE ?? 'demo')
    .trim()
    .toLowerCase();
  return normalized === 'api' ? 'api' : 'demo';
}

export function getApiBaseUrl(rawBaseUrl?: string): string {
  return (rawBaseUrl ?? readRuntimeEnv().VITE_API_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
}

export function isDemoMode(modeOverride?: KomaDataMode): boolean {
  return (modeOverride ?? resolveDataMode()) === 'demo';
}

export function getHeroSlides(modeOverride?: KomaDataMode): HeroSlide[] {
  return isDemoMode(modeOverride) ? DEMO_HERO_SLIDES : [];
}

export function getContinueReadingSeed(
  modeOverride?: KomaDataMode
): ContinueReadingItem[] {
  return isDemoMode(modeOverride) ? DEMO_CONTINUE_READING_ITEMS : [];
}

export function getRecommendedItems(modeOverride?: KomaDataMode): MangaCardItem[] {
  return isDemoMode(modeOverride) ? DEMO_RECOMMENDED_ITEMS : [];
}

export function getInitialTrendingItems(
  modeOverride?: KomaDataMode
): MangaCardItem[] {
  return isDemoMode(modeOverride) ? DEMO_INITIAL_TRENDING_ITEMS : [];
}

export function getExploreCatalog(modeOverride?: KomaDataMode): CatalogSeries[] {
  return isDemoMode(modeOverride) ? DEMO_EXPLORE_CATALOG : [];
}

export function getExploreShelves(
  modeOverride?: KomaDataMode
): ExploreShelfConfig[] {
  return isDemoMode(modeOverride) ? DEMO_EXPLORE_SHELVES : [];
}

export function getQuickSearchChips(
  modeOverride?: KomaDataMode
): QuickSearchChip[] {
  return isDemoMode(modeOverride) ? DEMO_QUICK_SEARCH_CHIPS : [];
}

export function getLoadMoreBatch(
  batchIndex: number,
  modeOverride?: KomaDataMode
): MangaCardItem[] {
  if (!isDemoMode(modeOverride)) {
    return [];
  }
  return buildLoadMoreBatch(
    batchIndex,
    DEMO_INITIAL_TRENDING_ITEMS,
    DEMO_LOAD_MORE_SEEDS,
    DEMO_BATCH_SUFFIXES
  );
}

export function getUpdates(modeOverride?: KomaDataMode): NewsUpdateItem[] {
  return isDemoMode(modeOverride) ? DEMO_NEWS_UPDATES : [];
}

export function getNotifications(modeOverride?: KomaDataMode): NotificationItem[] {
  return isDemoMode(modeOverride) ? DEMO_SEEDED_NOTIFICATIONS : [];
}

export function getDefaultReadNotificationIdsForMode(
  modeOverride?: KomaDataMode
): string[] {
  return getDefaultReadNotificationIds(getNotifications(modeOverride));
}

export function getSeededAccounts(modeOverride?: KomaDataMode): StoredAccount[] {
  return isDemoMode(modeOverride) ? createDemoSeededAccounts() : [];
}

export function getGoogleDemoAccounts(
  modeOverride?: KomaDataMode
): GoogleDemoAccount[] {
  return isDemoMode(modeOverride) ? DEMO_GOOGLE_ACCOUNTS : [];
}

export function getSeededShelves(
  now = Date.now(),
  modeOverride?: KomaDataMode
): Shelf[] {
  return isDemoMode(modeOverride) ? createDemoSeededShelves(now) : [];
}

export function getSeededBookmarks(
  now = Date.now(),
  modeOverride?: KomaDataMode
): SavedBookmarkEntry[] {
  return isDemoMode(modeOverride) ? createDemoSeededBookmarks(now) : [];
}

export function getSeededHistory(
  now = Date.now(),
  modeOverride?: KomaDataMode
): ReadingHistoryEntry[] {
  return isDemoMode(modeOverride) ? createDemoSeededHistory(now) : [];
}

export function getSeededFavoriteMangaIds(
  modeOverride?: KomaDataMode
): string[] {
  return isDemoMode(modeOverride) ? [...DEMO_FAVORITE_MANGA_IDS] : [];
}

export function getSeededPinnedFavorites(modeOverride?: KomaDataMode): string[] {
  return isDemoMode(modeOverride) ? [...DEMO_PINNED_FAVORITES] : [];
}

export function getSeededEngagementStore(
  now = Date.now(),
  modeOverride?: KomaDataMode
): EngagementStore {
  return isDemoMode(modeOverride)
    ? createDemoSeededEngagementStore(now)
    : { manga: {}, shelves: {} };
}

export function getShelfPresetCovers(
  modeOverride?: KomaDataMode
): MediaPresetOption[] {
  return isDemoMode(modeOverride) ? DEMO_SHELF_PRESET_COVERS : [];
}

export function getProfileBannerPresets(
  modeOverride?: KomaDataMode
): MediaPresetOption[] {
  return isDemoMode(modeOverride) ? DEMO_PROFILE_BANNER_PRESETS : [];
}

export function getProfileAvatarPresets(
  modeOverride?: KomaDataMode
): MediaPresetOption[] {
  return isDemoMode(modeOverride) ? DEMO_PROFILE_AVATAR_PRESETS : [];
}

export function getDefaultProfileBanner(modeOverride?: KomaDataMode): string {
  return getProfileBannerPresets(modeOverride)[0]?.src ?? '';
}

/**
 * Optional backend sync hooks for `VITE_DATA_MODE=api` integrations.
 * Fails gracefully so local-first submissions never crash offline or without a server.
 */
export async function syncRemoteJson<T>(
  path: string,
  init?: RequestInit,
  modeOverride?: KomaDataMode
): Promise<T | null> {
  const baseUrl = getApiBaseUrl();
  if (isDemoMode(modeOverride) || !baseUrl) {
    return null;
  }
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function submitMangaRequestRemote(
  entry: MangaRequestEntry,
  modeOverride?: KomaDataMode
): Promise<boolean> {
  const res = await syncRemoteJson<{ ok?: boolean }>(
    '/requests',
    { method: 'POST', body: JSON.stringify(entry) },
    modeOverride
  );
  return Boolean(res?.ok ?? true);
}

export async function submitIssueReportRemote(
  entry: IssueReportEntry,
  modeOverride?: KomaDataMode
): Promise<boolean> {
  const res = await syncRemoteJson<{ ok?: boolean }>(
    '/reports',
    { method: 'POST', body: JSON.stringify(entry) },
    modeOverride
  );
  return Boolean(res?.ok ?? true);
}

export const komaApi = {
  resolveDataMode,
  getApiBaseUrl,
  isDemoMode,
  getHeroSlides,
  getContinueReadingSeed,
  getRecommendedItems,
  getInitialTrendingItems,
  getExploreCatalog,
  getExploreShelves,
  getQuickSearchChips,
  getLoadMoreBatch,
  getUpdates,
  getNotifications,
  getDefaultReadNotificationIdsForMode,
  getSeededAccounts,
  getGoogleDemoAccounts,
  getSeededShelves,
  getSeededBookmarks,
  getSeededHistory,
  getSeededFavoriteMangaIds,
  getSeededPinnedFavorites,
  getSeededEngagementStore,
  getShelfPresetCovers,
  getProfileBannerPresets,
  getProfileAvatarPresets,
  getDefaultProfileBanner,
  submitMangaRequestRemote,
  submitIssueReportRemote,
};
