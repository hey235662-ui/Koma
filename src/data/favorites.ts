export const FAVORITES_MANGA_STORAGE_KEY = 'koma_favorites_manga';

/**
 * Parses persisted favorited manga IDs.
 * Returns null ONLY when raw is null (first visit trigger).
 */
export function parseFavoriteMangaIds(raw: string | null): string[] | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const result: string[] = [];
    for (const id of parsed) {
      if (typeof id === 'string' && id.trim().length > 0 && !seen.has(id)) {
        seen.add(id);
        result.push(id);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function toggleFavoriteMangaId(
  ids: string[],
  mangaId: string
): { next: string[]; added: boolean } {
  if (!mangaId) {
    return { next: ids, added: false };
  }
  if (ids.includes(mangaId)) {
    return {
      next: ids.filter((id) => id !== mangaId),
      added: false,
    };
  }
  return {
    next: [mangaId, ...ids],
    added: true,
  };
}

export function removeFavoriteMangaId(ids: string[], mangaId: string): string[] {
  return ids.filter((id) => id !== mangaId);
}

export function restoreFavoriteMangaId(
  ids: string[],
  mangaId: string,
  originalIndex = 0
): string[] {
  if (!mangaId || ids.includes(mangaId)) {
    return ids;
  }
  const next = [...ids];
  const safeIndex = Math.max(0, Math.min(next.length, originalIndex));
  next.splice(safeIndex, 0, mangaId);
  return next;
}
