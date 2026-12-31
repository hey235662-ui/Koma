export type ShelfCoverMode = 'auto' | 'upload' | 'preset';

export interface Shelf {
  id: string;
  name: string;
  description: string;
  coverMode: ShelfCoverMode;
  customCover?: string;
  mangaIds: string[];
  isFavorite?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CreateShelfInput {
  name: string;
  description?: string;
  coverMode: ShelfCoverMode;
  customCover?: string;
  mangaIds?: string[];
}

export interface UpdateShelfPatch {
  name?: string;
  description?: string;
  coverMode?: ShelfCoverMode;
  customCover?: string;
}

export const SHELVES_STORAGE_KEY = 'koma_shelves';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;


function isValidCoverMode(value: unknown): value is ShelfCoverMode {
  return value === 'auto' || value === 'upload' || value === 'preset';
}

/**
 * Parses persisted shelves from localStorage.
 * Returns null ONLY when raw is null (first visit, trigger pre-seeding).
 */
export function parseShelves(raw: string | null): Shelf[] | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seenIds = new Set<string>();
    const shelves: Shelf[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        continue;
      }
      const obj = item as Record<string, unknown>;
      if (typeof obj.id !== 'string' || !obj.id.trim() || seenIds.has(obj.id)) {
        continue;
      }
      if (typeof obj.name !== 'string' || !obj.name.trim()) {
        continue;
      }
      seenIds.add(obj.id);
      const coverMode: ShelfCoverMode = isValidCoverMode(obj.coverMode)
        ? obj.coverMode
        : 'auto';
      const customCover =
        typeof obj.customCover === 'string' && obj.customCover.trim().length > 0
          ? obj.customCover
          : undefined;
      const rawMangaIds = Array.isArray(obj.mangaIds) ? obj.mangaIds : [];
      const uniqueMangaIds: string[] = [];
      const seenManga = new Set<string>();
      for (const mId of rawMangaIds) {
        if (typeof mId === 'string' && mId.trim() && !seenManga.has(mId)) {
          seenManga.add(mId);
          uniqueMangaIds.push(mId);
        }
      }
      const createdAt =
        typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
          ? obj.createdAt
          : Date.now();
      const updatedAt =
        typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
          ? obj.updatedAt
          : createdAt;

      shelves.push({
        id: obj.id,
        name: obj.name.trim().slice(0, 40),
        description:
          typeof obj.description === 'string' ? obj.description.trim().slice(0, 160) : '',
        coverMode: coverMode !== 'auto' && !customCover ? 'auto' : coverMode,
        customCover,
        mangaIds: uniqueMangaIds,
        isFavorite: Boolean(obj.isFavorite),
        createdAt,
        updatedAt,
      });
    }
    return shelves;
  } catch {
    return [];
  }
}

export function createShelf(
  shelves: Shelf[],
  input: CreateShelfInput,
  now = Date.now(),
  customId?: string
): { next: Shelf[]; created: Shelf } {
  const name = input.name.trim().slice(0, 40);
  const description = (input.description ?? '').trim().slice(0, 160);
  const seen = new Set<string>();
  const mangaIds: string[] = [];
  for (const id of input.mangaIds ?? []) {
    if (id && !seen.has(id)) {
      seen.add(id);
      mangaIds.push(id);
    }
  }
  const hasCustom = Boolean(input.customCover && input.customCover.trim().length > 0);
  const coverMode: ShelfCoverMode =
    input.coverMode !== 'auto' && hasCustom ? input.coverMode : 'auto';

  const created: Shelf = {
    id: customId ?? `shelf-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    description,
    coverMode,
    customCover: hasCustom ? input.customCover : undefined,
    mangaIds,
    createdAt: now,
    updatedAt: now,
  };
  return {
    next: [created, ...shelves],
    created,
  };
}

export function updateShelf(
  shelves: Shelf[],
  shelfId: string,
  patch: UpdateShelfPatch,
  now = Date.now()
): Shelf[] {
  return shelves.map((shelf) => {
    if (shelf.id !== shelfId) return shelf;
    const nextName =
      patch.name !== undefined ? patch.name.trim().slice(0, 40) || shelf.name : shelf.name;
    const nextDescription =
      patch.description !== undefined
        ? patch.description.trim().slice(0, 160)
        : shelf.description;
    const nextMode = patch.coverMode ?? shelf.coverMode;
    const nextCustomCover =
      nextMode === 'auto'
        ? undefined
        : patch.customCover !== undefined
          ? patch.customCover || undefined
          : shelf.customCover;

    return {
      ...shelf,
      name: nextName,
      description: nextDescription,
      coverMode: nextMode !== 'auto' && !nextCustomCover ? 'auto' : nextMode,
      customCover: nextCustomCover,
      updatedAt: now,
    };
  });
}

export function deleteShelf(shelves: Shelf[], shelfId: string): Shelf[] {
  return shelves.filter((shelf) => shelf.id !== shelfId);
}

export function toggleShelfFavorite(
  shelves: Shelf[],
  shelfId: string
): { next: Shelf[]; isFavorite: boolean } {
  let nextFavorite = false;
  const next = shelves.map((shelf) => {
    if (shelf.id !== shelfId) return shelf;
    nextFavorite = !Boolean(shelf.isFavorite);
    return {
      ...shelf,
      isFavorite: nextFavorite,
    };
  });
  return { next, isFavorite: nextFavorite };
}

/**
 * Prepends mangaId (newest added first) and updates timestamp.
 */
export function addMangaToShelf(
  shelves: Shelf[],
  shelfId: string,
  mangaId: string,
  now = Date.now()
): Shelf[] {
  return shelves.map((shelf) => {
    if (shelf.id !== shelfId) return shelf;
    if (shelf.mangaIds.includes(mangaId)) return shelf;
    return {
      ...shelf,
      mangaIds: [mangaId, ...shelf.mangaIds],
      updatedAt: now,
    };
  });
}

export function removeMangaFromShelf(
  shelves: Shelf[],
  shelfId: string,
  mangaId: string,
  now = Date.now()
): { next: Shelf[]; removedIndex: number; prevUpdatedAt: number } {
  let removedIndex = -1;
  let prevUpdatedAt = now;
  const next = shelves.map((shelf) => {
    if (shelf.id !== shelfId) return shelf;
    const idx = shelf.mangaIds.indexOf(mangaId);
    if (idx === -1) return shelf;
    removedIndex = idx;
    prevUpdatedAt = shelf.updatedAt;
    return {
      ...shelf,
      mangaIds: shelf.mangaIds.filter((id) => id !== mangaId),
      updatedAt: now,
    };
  });
  return { next, removedIndex, prevUpdatedAt };
}

export function restoreMangaToShelf(
  shelves: Shelf[],
  shelfId: string,
  mangaId: string,
  originalIndex: number,
  prevUpdatedAt?: number
): Shelf[] {
  return shelves.map((shelf) => {
    if (shelf.id !== shelfId) return shelf;
    if (shelf.mangaIds.includes(mangaId)) return shelf;
    const nextIds = [...shelf.mangaIds];
    const safeIdx = Math.max(0, Math.min(nextIds.length, originalIndex));
    nextIds.splice(safeIdx, 0, mangaId);
    return {
      ...shelf,
      mangaIds: nextIds,
      updatedAt: prevUpdatedAt ?? Date.now(),
    };
  });
}

export function toggleMangaInShelf(
  shelves: Shelf[],
  shelfId: string,
  mangaId: string,
  now = Date.now()
): { next: Shelf[]; added: boolean } {
  const target = shelves.find((s) => s.id === shelfId);
  if (!target) {
    return { next: shelves, added: false };
  }
  if (target.mangaIds.includes(mangaId)) {
    return {
      next: removeMangaFromShelf(shelves, shelfId, mangaId, now).next,
      added: false,
    };
  }
  return {
    next: addMangaToShelf(shelves, shelfId, mangaId, now),
    added: true,
  };
}

/**
 * Commits multi-select membership for a manga across all shelves.
 */
export function setMangaShelves(
  shelves: Shelf[],
  mangaId: string,
  targetShelfIds: string[],
  now = Date.now()
): {
  next: Shelf[];
  addedCount: number;
  removedCount: number;
  addedShelfNames: string[];
} {
  const targetSet = new Set(targetShelfIds);
  let addedCount = 0;
  let removedCount = 0;
  const addedShelfNames: string[] = [];

  const next = shelves.map((shelf) => {
    const currentlyIn = shelf.mangaIds.includes(mangaId);
    const shouldBeIn = targetSet.has(shelf.id);
    if (currentlyIn === shouldBeIn) {
      return shelf;
    }
    if (shouldBeIn) {
      addedCount += 1;
      addedShelfNames.push(shelf.name);
      return {
        ...shelf,
        mangaIds: [mangaId, ...shelf.mangaIds],
        updatedAt: now,
      };
    }
    removedCount += 1;
    return {
      ...shelf,
      mangaIds: shelf.mangaIds.filter((id) => id !== mangaId),
      updatedAt: now,
    };
  });

  return { next, addedCount, removedCount, addedShelfNames };
}

export function getShelfIdsForManga(shelves: Shelf[], mangaId: string): string[] {
  return shelves.filter((s) => s.mangaIds.includes(mangaId)).map((s) => s.id);
}

export function filterShelves(shelves: Shelf[], query: string): Shelf[] {
  const q = query.trim().toLowerCase();
  if (!q) return shelves;
  return shelves.filter(
    (shelf) =>
      shelf.name.toLowerCase().includes(q) ||
      shelf.description.toLowerCase().includes(q)
  );
}

export function formatShelfCountLabel(count: number): string {
  if (count <= 0) return 'Empty';
  return `${count} Series`;
}

/**
 * Clean relative time with strictly ZERO "Updated" prefix.
 */
export function formatShelfRelativeTime(updatedAt: number, now = Date.now()): string {
  const diffMs = Math.max(0, now - updatedAt);
  const mins = Math.floor(diffMs / MINUTE_MS);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(diffMs / HOUR_MS);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(diffMs / DAY_MS);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  return `${Math.max(1, months)}mo ago`;
}

/**
 * Safely downscales & compresses a user-uploaded cover photo to max 480px JPEG
 * (quality 0.82) so it never overflows localStorage.
 */
export async function compressCoverImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxDim = 480;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height / width) * maxDim);
            width = maxDim;
          } else {
            width = Math.round((width / height) * maxDim);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.fillStyle = '#0E0E0D';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch (err) {
          reject(err);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
