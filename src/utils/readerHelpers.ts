import type {
  CatalogSeries,
  ContinueReadingItem,
  HeroSlide,
  MangaCardItem,
  MangaChapter,
  MangaSeriesDetail,
  ReaderCanvas,
  ReaderMode,
  ReaderPageItem,
  ReaderSettings,
  ReadingProgressEntry,
} from '../types/manga';

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  mode: 'vertical',
  canvas: 'obsidian',
  brightness: 100,
  warmSepia: false,
  fitMode: 'width',
  desktopWidth: 760,
  seamlessScroll: true,
  miniIndicator: true,
};

export const READER_CANVAS_TOKENS: Record<
  ReaderCanvas,
  {
    bg: string;
    surface: string;
    surfaceMuted: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    borderStrong: string;
    hudBg: string;
    hudBorder: string;
    hudText: string;
    hudMuted: string;
    hudTrack: string;
    hudShadow: string;
    isLight: boolean;
  }
> = {
  amoled: {
    bg: '#000000',
    surface: '#111110',
    surfaceMuted: '#1B1B1A',
    text: '#F7F6F3',
    textSecondary: 'rgba(247, 246, 243, 0.72)',
    textMuted: 'rgba(247, 246, 243, 0.48)',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.16)',
    hudBg: 'rgba(16, 16, 15, 0.86)',
    hudBorder: 'rgba(255, 255, 255, 0.11)',
    hudText: '#F7F6F3',
    hudMuted: 'rgba(247, 246, 243, 0.65)',
    hudTrack: 'rgba(255, 255, 255, 0.18)',
    hudShadow: '0 12px 30px rgba(0, 0, 0, 0.65)',
    isLight: false,
  },
  obsidian: {
    bg: '#0E0E0D',
    surface: '#171716',
    surfaceMuted: '#212120',
    text: '#F7F6F3',
    textSecondary: 'rgba(247, 246, 243, 0.72)',
    textMuted: 'rgba(247, 246, 243, 0.48)',
    border: 'rgba(255, 255, 255, 0.08)',
    borderStrong: 'rgba(255, 255, 255, 0.15)',
    hudBg: 'rgba(20, 20, 19, 0.84)',
    hudBorder: 'rgba(255, 255, 255, 0.11)',
    hudText: '#F7F6F3',
    hudMuted: 'rgba(247, 246, 243, 0.68)',
    hudTrack: 'rgba(255, 255, 255, 0.16)',
    hudShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
    isLight: false,
  },
  paper: {
    bg: '#F7F4EF',
    surface: '#FFFFFF',
    surfaceMuted: '#EDE8DF',
    text: '#141413',
    textSecondary: 'rgba(20, 20, 19, 0.7)',
    textMuted: 'rgba(20, 20, 19, 0.48)',
    border: 'rgba(20, 20, 19, 0.09)',
    borderStrong: 'rgba(20, 20, 19, 0.18)',
    hudBg: 'rgba(255, 252, 247, 0.88)',
    hudBorder: 'rgba(20, 20, 19, 0.11)',
    hudText: '#141413',
    hudMuted: 'rgba(20, 20, 19, 0.62)',
    hudTrack: 'rgba(20, 20, 19, 0.15)',
    hudShadow: '0 12px 30px rgba(20, 20, 19, 0.14)',
    isLight: true,
  },
};

const READER_MODES: ReaderMode[] = ['vertical', 'rtl', 'ltr'];
const READER_CANVASES: ReaderCanvas[] = ['amoled', 'obsidian', 'paper'];
const READER_FIT_MODES = ['width', 'screen'] as const;

const OBJECT_POSITIONS = [
  'center 18%',
  'center 35%',
  'center 12%',
  'center 48%',
  'left 24%',
  'right 24%',
  'center 28%',
];

const PANEL_LAYOUTS: Array<ReaderPageItem['aspectClass']> = [
  'aspect-[3/4]',
  'aspect-[4/5]',
  'aspect-[2/3]',
  'aspect-[4/5]',
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Resolves chapter pages into a unified ReaderPageItem[] list.
 * When real manga scan URLs are populated in `chapter.pages`, those render directly
 * with zero UI modifications. Otherwise deterministic local `.webp` pages render cleanly
 * using the supplied catalog/hero pools (or falling back safely to the series artwork).
 */
export function getChapterPages(
  series: Pick<
    MangaSeriesDetail,
    'id' | 'title' | 'cover' | 'bannerMobile' | 'bannerDesktop' | 'format'
  >,
  chapter: MangaChapter,
  catalogContext?: { heroSlides?: HeroSlide[]; catalog?: CatalogSeries[] }
): ReaderPageItem[] {
  if (chapter.pages && chapter.pages.length > 0) {
    return chapter.pages.map((src, i) => ({
      index: i + 1,
      src,
      alt: `${series.title} ${chapter.label} — Page ${i + 1}`,
      objectPosition: 'center center',
      aspectClass: 'aspect-[3/4]',
      isSpread: false,
      isMonochrome: false,
    }));
  }

  const heroSlides = catalogContext?.heroSlides ?? [];
  const catalog = catalogContext?.catalog ?? [];

  const artworkPoolRaw = Array.from(
    new Set(
      [
        series.cover,
        series.bannerMobile,
        ...heroSlides.map((s) => s.mobileBanner),
        ...catalog.map((item) => item.cover),
      ].filter(Boolean)
    )
  );
  const artworkPool = artworkPoolRaw.length > 0 ? artworkPoolRaw : [series.cover];

  const wideBannersRaw = Array.from(
    new Set([series.bannerDesktop, ...heroSlides.map((s) => s.desktopBanner)].filter(Boolean))
  );
  const wideBanners = wideBannersRaw.length > 0 ? wideBannersRaw : [series.bannerDesktop || series.cover];

  const total = Math.max(16, Math.min(24, chapter.pageCount || 20));
  const seed = hashSeed(`${series.id}-${chapter.number}`);
  const isClassicManga = series.format === 'Manga';
  const pages: ReaderPageItem[] = [];

  for (let i = 0; i < total; i += 1) {
    const pageNum = i + 1;
    let src: string;
    let aspectClass: ReaderPageItem['aspectClass'] =
      PANEL_LAYOUTS[(seed + i) % PANEL_LAYOUTS.length];
    let isSpread = false;

    if (i === 0) {
      src = series.cover;
      aspectClass = 'aspect-[3/4]';
    } else if (i === 1) {
      src = series.bannerMobile;
      aspectClass = 'aspect-[3/4]';
    } else if (i === total - 1) {
      src = wideBanners[(seed + i) % wideBanners.length];
      aspectClass = 'aspect-[16/10]';
      isSpread = true;
    } else if (i % 6 === 0) {
      src = wideBanners[(seed + i * 3) % wideBanners.length];
      aspectClass = 'aspect-[16/10]';
      isSpread = true;
    } else {
      const idx = (seed + i * 5) % artworkPool.length;
      src = artworkPool[idx];
    }

    // Keep classic Japanese Manga feeling authentic with crisp monochrome ink rhythm
    // on interior pages (opening cover + closing spread stay in rich full color).
    const isMonochrome =
      isClassicManga && i >= 2 && i < total - 1 && i % 5 !== 0;

    pages.push({
      index: pageNum,
      src,
      alt: `${series.title} ${chapter.label} — Page ${pageNum}`,
      objectPosition: OBJECT_POSITIONS[(seed + i * 2) % OBJECT_POSITIONS.length],
      aspectClass,
      isSpread,
      isMonochrome,
    });
  }

  return pages;
}

export function clampBrightness(value: number): number {
  if (!Number.isFinite(value)) {
    return 100;
  }
  return Math.max(55, Math.min(100, Math.round(value)));
}

export function clampDesktopWidth(value: number): number {
  if (!Number.isFinite(value)) {
    return 760;
  }
  return Math.max(600, Math.min(1000, Math.round(value / 20) * 20));
}

export function parseReaderSettings(raw: string | null): ReaderSettings {
  if (!raw) {
    return { ...DEFAULT_READER_SETTINGS };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_READER_SETTINGS };
    }
    const mode = READER_MODES.includes(parsed.mode)
      ? (parsed.mode as ReaderMode)
      : DEFAULT_READER_SETTINGS.mode;
    const canvas = READER_CANVASES.includes(parsed.canvas)
      ? (parsed.canvas as ReaderCanvas)
      : DEFAULT_READER_SETTINGS.canvas;
    const fitMode = READER_FIT_MODES.includes(parsed.fitMode)
      ? parsed.fitMode
      : DEFAULT_READER_SETTINGS.fitMode;
    return {
      mode,
      canvas,
      brightness: clampBrightness(Number(parsed.brightness)),
      warmSepia:
        typeof parsed.warmSepia === 'boolean'
          ? parsed.warmSepia
          : DEFAULT_READER_SETTINGS.warmSepia,
      fitMode,
      desktopWidth: clampDesktopWidth(Number(parsed.desktopWidth)),
      seamlessScroll:
        typeof parsed.seamlessScroll === 'boolean'
          ? parsed.seamlessScroll
          : DEFAULT_READER_SETTINGS.seamlessScroll,
      miniIndicator:
        typeof parsed.miniIndicator === 'boolean'
          ? parsed.miniIndicator
          : DEFAULT_READER_SETTINGS.miniIndicator,
    };
  } catch {
    return { ...DEFAULT_READER_SETTINGS };
  }
}

export function parseReadingProgress(
  raw: string | null
): Record<string, ReadingProgressEntry> {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, ReadingProgressEntry> = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        continue;
      }
      const rec = entry as Partial<ReadingProgressEntry>;
      if (
        typeof rec.lastReadChapter !== 'number' ||
        typeof rec.lastReadPage !== 'number' ||
        typeof rec.totalPages !== 'number'
      ) {
        continue;
      }
      const readList = Array.isArray(rec.readChapterNumbers)
        ? rec.readChapterNumbers.filter((n): n is number => typeof n === 'number')
        : [];
      result[id] = {
        lastReadChapter: Math.max(1, Math.round(rec.lastReadChapter)),
        lastReadPage: Math.max(1, Math.round(rec.lastReadPage)),
        totalPages: Math.max(1, Math.round(rec.totalPages)),
        readChapterNumbers: Array.from(new Set(readList)).sort((a, b) => a - b),
        updatedAt: typeof rec.updatedAt === 'number' ? rec.updatedAt : 0,
      };
    }
    return result;
  } catch {
    return {};
  }
}

export function parseChapterRatings(raw: string | null): Record<string, number> {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && value >= 1 && value <= 5) {
        result[key] = Math.round(value);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function upsertReadingProgress(
  map: Record<string, ReadingProgressEntry>,
  mangaId: string,
  chapterNumber: number,
  page: number,
  totalPages: number,
  forceMarkRead = false,
  now = Date.now()
): Record<string, ReadingProgressEntry> {
  const safeTotal = Math.max(1, Math.round(totalPages));
  const safePage = Math.max(1, Math.min(safeTotal, Math.round(page)));
  const prev = map[mangaId];
  const prevRead = prev?.readChapterNumbers ?? [];
  const shouldMarkRead = forceMarkRead || safePage / safeTotal >= 0.8 || safePage >= 1;
  const readSet = new Set(prevRead);
  if (shouldMarkRead) {
    readSet.add(chapterNumber);
  }
  return {
    ...map,
    [mangaId]: {
      lastReadChapter: chapterNumber,
      lastReadPage: safePage,
      totalPages: safeTotal,
      readChapterNumbers: Array.from(readSet).sort((a, b) => a - b),
      updatedAt: now,
    },
  };
}

export function getAdjacentChapters(
  chapters: MangaChapter[],
  currentNumber: number
): { prev: MangaChapter | null; next: MangaChapter | null } {
  const ordered = [...chapters].sort((a, b) => a.number - b.number);
  const idx = ordered.findIndex((c) => c.number === currentNumber);
  if (idx === -1) {
    return { prev: null, next: null };
  }
  return {
    prev: idx > 0 ? ordered[idx - 1] : null,
    next: idx < ordered.length - 1 ? ordered[idx + 1] : null,
  };
}

export function cycleReaderMode(current: ReaderMode): ReaderMode {
  if (current === 'vertical') {
    return 'rtl';
  }
  if (current === 'rtl') {
    return 'ltr';
  }
  return 'vertical';
}

export function getReaderModeLabel(mode: ReaderMode): string {
  if (mode === 'rtl') {
    return 'RTL Manga';
  }
  if (mode === 'ltr') {
    return 'LTR Paged';
  }
  return 'Vertical Scroll';
}

export function getChapterRatingKey(mangaId: string, chapterNumber: number): string {
  return `${mangaId}:${chapterNumber}`;
}

export function resolveDisplayedChapterRating(
  baseRating: number,
  userRating?: number
): number {
  const safeBase = Number.isFinite(baseRating)
    ? Math.max(1, Math.min(5, baseRating))
    : 4.8;
  if (
    typeof userRating === 'number' &&
    Number.isFinite(userRating) &&
    userRating >= 1 &&
    userRating <= 5
  ) {
    const blended = (safeBase * 4 + userRating) / 5;
    return Number(Math.max(1, Math.min(5, blended)).toFixed(1));
  }
  return Number(safeBase.toFixed(1));
}

export function isRelativeReleaseDate(label: string): boolean {
  const normalized = label.trim().toLowerCase();
  return (
    normalized.endsWith('ago') ||
    normalized === 'just now' ||
    normalized === 'today' ||
    normalized === 'yesterday'
  );
}

export function formatRelativeTimeShort(updatedAt: number, now = Date.now()): string {
  if (!updatedAt || updatedAt <= 0) {
    return 'Recently';
  }
  const diffSec = Math.max(0, Math.floor((now - updatedAt) / 1000));
  if (diffSec < 60) {
    return 'Just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return `${diffHr}h ago`;
  }
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) {
    return 'Yesterday';
  }
  return `${diffDays}d ago`;
}

export function isChapterMarkedRead(
  chapterNumber: number,
  fallbackLastReadChapter: number | null,
  progress?: ReadingProgressEntry
): boolean {
  if (progress) {
    if (progress.readChapterNumbers.includes(chapterNumber)) {
      return true;
    }
    if (chapterNumber === progress.lastReadChapter) {
      return true;
    }
  }
  return fallbackLastReadChapter !== null && chapterNumber <= fallbackLastReadChapter;
}

/**
 * Merges live persisted reading progress into Homepage's Continue Reading shelf
 * so resuming any chapter immediately updates the card & brings recently read titles forward.
 */
export function buildSyncedContinueReading(
  baseItems: ContinueReadingItem[],
  progressMap: Record<string, ReadingProgressEntry>,
  catalogMap: Map<string, CatalogSeries>,
  fallbackCards: Record<string, MangaCardItem>,
  now = Date.now(),
  heroSlides: HeroSlide[] = []
): ContinueReadingItem[] {
  const baseById = new Map(baseItems.map((item) => [item.id, item]));
  const updatedEntries = Object.entries(progressMap)
    .filter(([, entry]) => entry.updatedAt > 0)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt);

  const synced: ContinueReadingItem[] = [];
  const usedIds = new Set<string>();

  for (const [id, entry] of updatedEntries) {
    if (synced.length >= 3) {
      break;
    }
    const base = baseById.get(id);
    const catalogItem = catalogMap.get(id);
    const fallback = fallbackCards[id];
    const title = base?.title ?? catalogItem?.title ?? fallback?.title;
    const slug = base?.slug ?? catalogItem?.slug ?? fallback?.slug ?? id;
    const cover =
      base?.cover ??
      heroSlides.find((h) => h.id === id)?.desktopBanner ??
      catalogItem?.cover ??
      fallback?.cover;
    if (!title || !cover) {
      continue;
    }
    const latestNum = catalogItem?.chapterNumber ?? entry.lastReadChapter;
    const statusNote =
      entry.lastReadPage >= entry.totalPages && entry.lastReadChapter < latestNum
        ? `Ch. ${entry.lastReadChapter + 1} ready`
        : entry.lastReadChapter < latestNum
          ? `Ch. ${entry.lastReadChapter + 1} ready`
          : 'Up to date';

    synced.push({
      id,
      slug,
      title,
      chapterLabel: `Ch. ${entry.lastReadChapter}`,
      readPages: entry.lastReadPage,
      totalPages: entry.totalPages,
      lastReadLabel: formatRelativeTimeShort(entry.updatedAt, now),
      statusNote,
      cover,
    });
    usedIds.add(id);
  }

  for (const item of baseItems) {
    if (synced.length >= 3) {
      break;
    }
    if (!usedIds.has(item.id)) {
      synced.push(item);
      usedIds.add(item.id);
    }
  }

  return synced;
}
