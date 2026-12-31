import type { Shelf } from './shelves';

export interface EngagementRecord {
  visits: number;
  timeSpentSec: number;
  lastVisitedAt: number;
}

export interface EngagementStore {
  manga: Record<string, EngagementRecord>;
  shelves: Record<string, EngagementRecord>;
}

export const ENGAGEMENT_STORAGE_KEY = 'koma_engagement';


function sanitizeRecordMap(raw: unknown): Record<string, EngagementRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, EngagementRecord> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!id || !value || typeof value !== 'object' || Array.isArray(value)) {
      continue;
    }
    const obj = value as Record<string, unknown>;
    const visits =
      typeof obj.visits === 'number' && Number.isFinite(obj.visits) && obj.visits >= 0
        ? Math.floor(obj.visits)
        : 0;
    const timeSpentSec =
      typeof obj.timeSpentSec === 'number' &&
      Number.isFinite(obj.timeSpentSec) &&
      obj.timeSpentSec >= 0
        ? Math.floor(obj.timeSpentSec)
        : 0;
    const lastVisitedAt =
      typeof obj.lastVisitedAt === 'number' &&
      Number.isFinite(obj.lastVisitedAt) &&
      obj.lastVisitedAt >= 0
        ? obj.lastVisitedAt
        : 0;
    clean[id] = { visits, timeSpentSec, lastVisitedAt };
  }
  return clean;
}

/**
 * Returns null ONLY when raw is null (first visit trigger).
 */
export function parseEngagementStore(raw: string | null): EngagementStore | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { manga: {}, shelves: {} };
    }
    const obj = parsed as Record<string, unknown>;
    return {
      manga: sanitizeRecordMap(obj.manga),
      shelves: sanitizeRecordMap(obj.shelves),
    };
  } catch {
    return { manga: {}, shelves: {} };
  }
}

export function computeEngagementScore(record?: EngagementRecord): number {
  if (!record) return 0;
  return record.visits * 30 + record.timeSpentSec;
}

export function recordEntityVisit(
  store: EngagementStore,
  kind: 'manga' | 'shelves',
  id: string,
  now = Date.now()
): EngagementStore {
  if (!id) return store;
  const bucket = store[kind];
  const current = bucket[id] ?? { visits: 0, timeSpentSec: 0, lastVisitedAt: 0 };
  return {
    ...store,
    [kind]: {
      ...bucket,
      [id]: {
        visits: current.visits + 1,
        timeSpentSec: current.timeSpentSec,
        lastVisitedAt: Math.max(current.lastVisitedAt, now),
      },
    },
  };
}

export function recordEntityTime(
  store: EngagementStore,
  kind: 'manga' | 'shelves',
  id: string,
  deltaSec: number,
  now = Date.now()
): EngagementStore {
  const safeDelta = Math.max(0, Math.floor(deltaSec));
  if (!id || safeDelta <= 0) return store;
  const bucket = store[kind];
  const current = bucket[id] ?? { visits: 0, timeSpentSec: 0, lastVisitedAt: 0 };
  return {
    ...store,
    [kind]: {
      ...bucket,
      [id]: {
        visits: current.visits,
        timeSpentSec: current.timeSpentSec + safeDelta,
        lastVisitedAt: Math.max(current.lastVisitedAt, now),
      },
    },
  };
}

export function rankMangaIdsByEngagement(
  favoriteIds: string[],
  engagement: EngagementStore
): string[] {
  return [...favoriteIds].sort((a, b) => {
    const recA = engagement.manga[a];
    const recB = engagement.manga[b];
    const scoreDiff = computeEngagementScore(recB) - computeEngagementScore(recA);
    if (scoreDiff !== 0) return scoreDiff;
    const visitDiff = (recB?.lastVisitedAt ?? 0) - (recA?.lastVisitedAt ?? 0);
    if (visitDiff !== 0) return visitDiff;
    return favoriteIds.indexOf(a) - favoriteIds.indexOf(b);
  });
}

export function rankFavoriteShelvesByEngagement(
  shelves: Shelf[],
  engagement: EngagementStore
): Shelf[] {
  const favorited = shelves.filter((s) => Boolean(s.isFavorite));
  return [...favorited].sort((a, b) => {
    const recA = engagement.shelves[a.id];
    const recB = engagement.shelves[b.id];
    const scoreDiff = computeEngagementScore(recB) - computeEngagementScore(recA);
    if (scoreDiff !== 0) return scoreDiff;
    const visitDiff = (recB?.lastVisitedAt ?? 0) - (recA?.lastVisitedAt ?? 0);
    if (visitDiff !== 0) return visitDiff;
    return b.updatedAt - a.updatedAt;
  });
}
