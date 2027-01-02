import type { KomaUser } from './auth';
import { type EngagementStore, parseEngagementStore } from './engagement';
import { parseFavoriteMangaIds } from './favorites';
import type { Shelf } from './shelves';
import type {
  CatalogSeries,
  ReadingHistoryEntry,
  SavedBookmarkEntry,
} from '../types/manga';

export type ArticleFontScale = 'sm' | 'md' | 'lg';
export type DefaultReadingMode = 'vertical' | 'paged';
export type DownloadFormat = 'pdf' | 'cbz' | 'zip';

export interface KomaSettings {
  theme: 'light' | 'dark';
  autoHideDock: boolean;
  reducedMotion: boolean;
  defaultReadingMode: DefaultReadingMode;
  articleFontSize: ArticleFontScale;
  showUpdateBadges: boolean;
  downloadFormat: DownloadFormat;
}

export interface GenreTasteSegment {
  genre: string;
  percent: number;
  count: number;
}

export interface KomaBackupPayload {
  format: 'koma_backup_v1';
  exportedAt: string;
  user: KomaUser | null;
  saved: SavedBookmarkEntry[];
  shelves: Shelf[];
  history: ReadingHistoryEntry[];
  pinnedFavorites: string[];
  favoritesManga?: string[];
  engagement?: EngagementStore;
  settings: KomaSettings;
}

export const DEFAULT_KOMA_SETTINGS: KomaSettings = {
  theme: 'dark',
  autoHideDock: true,
  reducedMotion: false,
  defaultReadingMode: 'vertical',
  articleFontSize: 'md',
  showUpdateBadges: true,
  downloadFormat: 'pdf',
};

export function parseKomaSettings(
  raw: string | null,
  fallbackTheme: 'light' | 'dark' = 'dark'
): KomaSettings {
  const base: KomaSettings = { ...DEFAULT_KOMA_SETTINGS, theme: fallbackTheme };
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return base;
    }
    const obj = parsed as Record<string, unknown>;
    return {
      theme: obj.theme === 'light' || obj.theme === 'dark' ? obj.theme : fallbackTheme,
      autoHideDock:
        typeof obj.autoHideDock === 'boolean' ? obj.autoHideDock : base.autoHideDock,
      reducedMotion:
        typeof obj.reducedMotion === 'boolean' ? obj.reducedMotion : base.reducedMotion,
      defaultReadingMode:
        obj.defaultReadingMode === 'vertical' || obj.defaultReadingMode === 'paged'
          ? obj.defaultReadingMode
          : base.defaultReadingMode,
      articleFontSize:
        obj.articleFontSize === 'sm' ||
        obj.articleFontSize === 'md' ||
        obj.articleFontSize === 'lg'
          ? obj.articleFontSize
          : base.articleFontSize,
      showUpdateBadges:
        typeof obj.showUpdateBadges === 'boolean'
          ? obj.showUpdateBadges
          : base.showUpdateBadges,
      downloadFormat:
        obj.downloadFormat === 'pdf' ||
        obj.downloadFormat === 'cbz' ||
        obj.downloadFormat === 'zip'
          ? obj.downloadFormat
          : base.downloadFormat,
    };
  } catch {
    return base;
  }
}

/**
 * Returns null ONLY when raw is null (first visit, trigger pre-seeding).
 */
export function parsePinnedFavorites(raw: string | null): string[] | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const id of parsed) {
      if (typeof id !== 'string' || !id || seen.has(id)) continue;
      seen.add(id);
      result.push(id);
      if (result.length >= 3) break;
    }
    return result;
  } catch {
    return [];
  }
}

/**
 * Dynamically computes the reader's top 3 genre percentages from real
 * Saved, Shelves, Top Favorites, and History series, normalized to sum to 100%.
 */
export function computeReadingTaste(
  catalogMap: Map<string, CatalogSeries>,
  seriesIds: string[]
): GenreTasteSegment[] {
  const counts = new Map<string, number>();
  for (const id of seriesIds) {
    const series = catalogMap.get(id);
    if (!series) continue;
    const primary = series.displayGenre || series.genres[0];
    if (!primary) continue;
    counts.set(primary, (counts.get(primary) ?? 0) + 1);
  }

  const top3 = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3);

  const total = top3.reduce((sum, [, c]) => sum + c, 0);
  if (total === 0) return [];

  const exact = top3.map(([genre, count]) => {
    const rawPct = (count / total) * 100;
    return {
      genre,
      count,
      floor: Math.floor(rawPct),
      remainder: rawPct - Math.floor(rawPct),
    };
  });

  let remainderPoints = 100 - exact.reduce((sum, item) => sum + item.floor, 0);
  const byRemainder = exact
    .map((item, index) => ({ index, remainder: item.remainder }))
    .sort((a, b) => b.remainder - a.remainder);

  const finalPercents = exact.map((item) => item.floor);
  for (let i = 0; i < remainderPoints; i += 1) {
    const target = byRemainder[i % byRemainder.length];
    finalPercents[target.index] += 1;
  }

  return exact.map((item, idx) => ({
    genre: item.genre,
    count: item.count,
    percent: finalPercents[idx],
  }));
}

export function buildBackupPayload(input: {
  user: KomaUser | null;
  saved: SavedBookmarkEntry[];
  shelves: Shelf[];
  history: ReadingHistoryEntry[];
  pinnedFavorites: string[];
  favoritesManga?: string[];
  engagement?: EngagementStore;
  settings: KomaSettings;
  nowIso?: string;
}): KomaBackupPayload {
  return {
    format: 'koma_backup_v1',
    exportedAt: input.nowIso ?? new Date().toISOString(),
    user: input.user,
    saved: input.saved,
    shelves: input.shelves,
    history: input.history,
    pinnedFavorites: input.pinnedFavorites.slice(0, 3),
    ...(input.favoritesManga ? { favoritesManga: [...input.favoritesManga] } : {}),
    ...(input.engagement ? { engagement: input.engagement } : {}),
    settings: input.settings,
  };
}

export function parseBackupPayload(
  raw: string
): { ok: true; payload: KomaBackupPayload } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Backup file must be a valid JSON object.' };
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.format !== 'koma_backup_v1') {
      return { ok: false, error: 'Unrecognized backup format.' };
    }
    const saved = Array.isArray(obj.saved)
      ? obj.saved.filter(
          (entry): entry is SavedBookmarkEntry =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            typeof (entry as Record<string, unknown>).mangaId === 'string' &&
            typeof (entry as Record<string, unknown>).savedAt === 'number'
        )
      : [];
    const shelves = Array.isArray(obj.shelves)
      ? (obj.shelves.filter(
          (entry) =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            typeof (entry as Record<string, unknown>).id === 'string' &&
            typeof (entry as Record<string, unknown>).name === 'string' &&
            Array.isArray((entry as Record<string, unknown>).mangaIds)
        ) as Shelf[])
      : [];
    const history = Array.isArray(obj.history)
      ? obj.history.filter(
          (entry): entry is ReadingHistoryEntry =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            typeof (entry as Record<string, unknown>).mangaId === 'string' &&
            typeof (entry as Record<string, unknown>).chapterNumber === 'number'
        )
      : [];
    const pinnedFavorites =
      parsePinnedFavorites(JSON.stringify(obj.pinnedFavorites ?? [])) ?? [];
    const favoritesManga =
      obj.favoritesManga !== undefined
        ? parseFavoriteMangaIds(JSON.stringify(obj.favoritesManga)) ?? []
        : undefined;
    const engagement =
      obj.engagement !== undefined
        ? parseEngagementStore(JSON.stringify(obj.engagement)) ?? undefined
        : undefined;
    const settings = parseKomaSettings(
      obj.settings ? JSON.stringify(obj.settings) : null
    );
    const user =
      obj.user && typeof obj.user === 'object' ? (obj.user as KomaUser) : null;

    return {
      ok: true,
      payload: {
        format: 'koma_backup_v1',
        exportedAt:
          typeof obj.exportedAt === 'string'
            ? obj.exportedAt
            : new Date().toISOString(),
        user,
        saved,
        shelves,
        history,
        pinnedFavorites,
        ...(favoritesManga !== undefined ? { favoritesManga } : {}),
        ...(engagement !== undefined ? { engagement } : {}),
        settings,
      },
    };
  } catch {
    return { ok: false, error: 'Could not read that JSON backup file.' };
  }
}

export function formatBackupFilename(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `koma-backup-${year}-${month}-${day}.json`;
}

/**
 * Compresses user-uploaded Banner (max 800px wide, JPEG 0.8) or Avatar
 * (square-cropped 320x320, JPEG 0.82) cleanly for cloud profile payloads.
 */
export async function compressProfileImageFile(
  file: File,
  options:
    | { kind: 'banner' }
    | { kind: 'avatar' }
): Promise<string> {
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
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }

        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;

        if (options.kind === 'avatar') {
          const size = 320;
          canvas.width = size;
          canvas.height = size;
          const side = Math.min(natW, natH);
          const sx = Math.max(0, (natW - side) / 2);
          const sy = Math.max(0, (natH - side) / 2);
          ctx.fillStyle = '#171716';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
          return;
        }

        const maxW = 800;
        let width = natW;
        let height = natH;
        if (width > maxW) {
          height = Math.round((height / width) * maxW);
          width = maxW;
        }
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        ctx.fillStyle = '#0E0E0D';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export type EditProfileTab = 'info' | 'appearance';

export function resolveEditProfileTabOnError(
  currentTab: EditProfileTab,
  errorField: 'name' | 'username' | null
): EditProfileTab {
  if (errorField === 'name' || errorField === 'username') {
    return 'info';
  }
  return currentTab;
}

export function getCustomAvatarOption(
  avatar: string | undefined,
  presets: ReadonlyArray<{ src: string }>
): string | undefined {
  const trimmed = avatar?.trim();
  if (!trimmed) return undefined;
  return presets.some((preset) => preset.src === trimmed) ? undefined : trimmed;
}

