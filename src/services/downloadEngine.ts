import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import type { DownloadFormat } from '../data/settings';
import type {
  CatalogSeries,
  HeroSlide,
  MangaChapter,
  MangaSeriesDetail,
  ReaderPageItem,
} from '../types/manga';
import { getChapterPages } from '../utils/readerHelpers';

export interface DownloadProgressInfo {
  percent: number;
  completedChapters: number;
  totalChapters: number;
  currentLabel: string;
}

export interface RenderedDownloadPage {
  dataUrl: string;
  bytes: Uint8Array;
  width: number;
  height: number;
  isSpread: boolean;
}

export interface DownloadChapterOptions {
  heroSlides?: HeroSlide[];
  catalog?: CatalogSeries[];
  triggerSave?: boolean;
}

export function sanitizeDownloadSlug(raw: string): string {
  const ascii = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'Koma-Manga';
}

export function formatChapterNumberPad(chapterNumber: number): string {
  const safe = Math.max(1, Math.floor(chapterNumber));
  return String(safe).padStart(3, '0');
}

export function formatChapterFileName(
  mangaTitleOrSlug: string,
  chapterNumber: number,
  ext: string
): string {
  const slug = sanitizeDownloadSlug(mangaTitleOrSlug);
  const pad = formatChapterNumberPad(chapterNumber);
  const cleanExt = ext.replace(/^\.+/, '').trim().toLowerCase();
  return cleanExt ? `${slug}-Ch-${pad}.${cleanExt}` : `${slug}-Ch-${pad}`;
}

export function formatChapterDownloadFilename(
  mangaTitle: string,
  chapterNumber: number,
  format: DownloadFormat
): string {
  return formatChapterFileName(mangaTitle, chapterNumber, format);
}

export function formatBatchArchiveEntryName(
  mangaTitleOrSlug: string,
  chapterNumber: number,
  format: DownloadFormat
): string {
  if (format === 'zip') {
    return formatChapterFileName(mangaTitleOrSlug, chapterNumber, '');
  }
  return formatChapterFileName(mangaTitleOrSlug, chapterNumber, format);
}

export function formatBatchZipFilename(
  mangaTitle: string,
  chapterCount: number
): string {
  const slug = sanitizeDownloadSlug(mangaTitle);
  const safeCount = Math.max(1, Math.floor(chapterCount));
  return `${slug}-Chapters-${safeCount}.zip`;
}

export function estimateChapterSizeMb(
  pageCount: number,
  format: DownloadFormat = 'pdf'
): number {
  const pages = Math.max(1, pageCount);
  const perPageMb = format === 'pdf' ? 0.32 : 0.28;
  return Number((pages * perPageMb).toFixed(1));
}

export function formatEstimatedSizeLabel(
  pageCount: number,
  format: DownloadFormat = 'pdf'
): string {
  return `~${estimateChapterSizeMb(pageCount, format).toFixed(1)} MB`;
}

/**
 * Saves any Blob locally via a hidden `<a download>` click (never opens a new tab).
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  if (typeof atob === 'function') {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }
  // Fallback for Node environments without global atob
  return Uint8Array.from(Buffer.from(base64, 'base64'));
}

function createSyntheticMangaCanvasPage(
  seriesTitle: string,
  chapterLabel: string,
  pageIndex: number,
  totalPages: number,
  isSpread: boolean,
  isMonochrome: boolean
): RenderedDownloadPage | null {
  if (typeof document === 'undefined') return null;
  const width = isSpread ? 1200 : 800;
  const height = isSpread ? 750 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = isMonochrome ? '#F6F5F1' : '#141413';
  ctx.fillRect(0, 0, width, height);

  // Subtle editorial border frame
  ctx.strokeStyle = isMonochrome ? '#181817' : '#C88A55';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Inner comic gutters
  ctx.strokeStyle = isMonochrome ? 'rgba(20,20,19,0.22)' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 96, width - 96, height - 180);

  // Title header inside panel
  ctx.fillStyle = isMonochrome ? '#141413' : '#F7F6F3';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(seriesTitle.slice(0, 42), width / 2, 72);

  ctx.fillStyle = '#C88A55';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`${chapterLabel} · Page ${pageIndex} of ${totalPages}`, width / 2, height / 2 - 12);

  ctx.fillStyle = isMonochrome ? '#625E58' : '#A4A19B';
  ctx.font = '16px sans-serif';
  ctx.fillText('Koma Offline Reader Archive', width / 2, height - 50);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  return {
    dataUrl,
    bytes: dataUrlToUint8Array(dataUrl),
    width,
    height,
    isSpread,
  };
}

async function loadSourceImageCached(
  src: string,
  cache: Map<string, Promise<HTMLImageElement | null>>
): Promise<HTMLImageElement | null> {
  const existing = cache.get(src);
  if (existing) return existing;

  const promise = (async (): Promise<HTMLImageElement | null> => {
    try {
      const res = await fetch(src);
      if (!res.ok) return null;
      const srcBlob = await res.blob();
      const objUrl = URL.createObjectURL(srcBlob);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = 'anonymous';
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image load failed'));
          el.src = objUrl;
        });
        return img;
      } catch {
        URL.revokeObjectURL(objUrl);
        return null;
      }
    } catch {
      return null;
    }
  })();

  cache.set(src, promise);
  return promise;
}

async function renderPageToJpeg(
  page: ReaderPageItem,
  seriesTitle: string,
  chapterLabel: string,
  totalPages: number,
  imageCache: Map<string, Promise<HTMLImageElement | null>>
): Promise<RenderedDownloadPage | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  try {
    const img = await loadSourceImageCached(page.src, imageCache);
    if (img) {
      const maxDim = 960;
      const natW = img.naturalWidth || 800;
      const natH = img.naturalHeight || 1080;
      const scale = Math.min(1, maxDim / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('2D context unavailable');
      }

      if (page.isMonochrome) {
        ctx.filter = 'grayscale(100%) contrast(108%)';
      }
      ctx.fillStyle = '#0E0E0D';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      // Subtle corner page stamp for clean reading order
      ctx.filter = 'none';
      ctx.fillStyle = 'rgba(14, 14, 13, 0.72)';
      ctx.fillRect(w - 72, h - 34, 58, 22);
      ctx.fillStyle = '#F7F6F3';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${page.index}/${totalPages}`, w - 43, h - 19);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      if (dataUrl.startsWith('data:image/jpeg')) {
        return {
          dataUrl,
          bytes: dataUrlToUint8Array(dataUrl),
          width: w,
          height: h,
          isSpread: page.isSpread,
        };
      }
    }
  } catch {
    // Fall back to deterministic clean canvas panel below
  }

  return createSyntheticMangaCanvasPage(
    seriesTitle,
    chapterLabel,
    page.index,
    totalPages,
    page.isSpread,
    page.isMonochrome
  );
}

export interface PdfPageSpec {
  width: number;
  height: number;
  orientation: 'landscape' | 'portrait';
}

export function getPdfPageSpec(width: number, height: number): PdfPageSpec {
  const safeW = Math.max(1, Math.round(Number.isFinite(width) ? width : 800));
  const safeH = Math.max(1, Math.round(Number.isFinite(height) ? height : 1080));
  return {
    width: safeW,
    height: safeH,
    orientation: safeW > safeH ? 'landscape' : 'portrait',
  };
}

/**
 * Pure archive builder: packages page image buffers into a `.zip` or `.cbz` Blob.
 * Uses `application/octet-stream` by default for `.cbz` so Android Chrome saves
 * strictly as `.cbz` (never appending `.cbz.zip`).
 */
export async function buildPageArchiveBlob(
  pages: Array<{ filename: string; bytes: Uint8Array }>,
  mimeType: 'application/octet-stream' | 'application/zip' = 'application/octet-stream'
): Promise<Blob> {
  const zip = new JSZip();
  for (const page of pages) {
    zip.file(page.filename, page.bytes);
  }
  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'STORE',
  });
  return new Blob([bytes.slice()], { type: mimeType });
}

export function buildChapterPdfBlob(
  pages: Array<Pick<RenderedDownloadPage, 'dataUrl' | 'width' | 'height'>>,
  mangaTitle: string,
  chapterLabel: string
): Blob {
  const firstSpec = pages[0]
    ? getPdfPageSpec(pages[0].width, pages[0].height)
    : getPdfPageSpec(800, 1080);

  const doc = new jsPDF({
    orientation: firstSpec.orientation,
    unit: 'px',
    format: [firstSpec.width, firstSpec.height],
    hotfixes: ['px_scaling'],
    compress: true,
  });
  doc.setProperties({
    title: `${mangaTitle} — ${chapterLabel}`,
    creator: 'Koma Manga Reader',
  });

  pages.forEach((page, idx) => {
    const spec = getPdfPageSpec(page.width, page.height);
    if (idx > 0) {
      doc.addPage([spec.width, spec.height], spec.orientation);
    }
    doc.addImage(page.dataUrl, 'JPEG', 0, 0, spec.width, spec.height, undefined, 'FAST');
  });

  return doc.output('blob');
}

async function packageSingleChapterPages(
  manga: Pick<
    MangaSeriesDetail,
    'id' | 'title' | 'cover' | 'bannerMobile' | 'bannerDesktop' | 'format'
  >,
  chapter: MangaChapter,
  options: DownloadChapterOptions | undefined,
  imageCache: Map<string, Promise<HTMLImageElement | null>>,
  onPageProgress?: (fraction: number) => void
): Promise<RenderedDownloadPage[]> {
  const rawPages = getChapterPages(manga, chapter, {
    heroSlides: options?.heroSlides,
    catalog: options?.catalog,
  });
  const rendered: RenderedDownloadPage[] = [];
  for (let i = 0; i < rawPages.length; i += 1) {
    const p = rawPages[i];
    const item = await renderPageToJpeg(
      p,
      manga.title,
      chapter.label,
      rawPages.length,
      imageCache
    );
    if (item) {
      rendered.push(item);
    }
    onPageProgress?.((i + 1) / rawPages.length);
  }
  return rendered;
}

export async function downloadSingleChapter(
  manga: Pick<
    MangaSeriesDetail,
    'id' | 'title' | 'cover' | 'bannerMobile' | 'bannerDesktop' | 'format'
  >,
  chapter: MangaChapter,
  format: DownloadFormat,
  onProgress?: (info: DownloadProgressInfo) => void,
  options?: DownloadChapterOptions
): Promise<{ blob: Blob; filename: string }> {
  const filename = formatChapterDownloadFilename(manga.title, chapter.number, format);
  const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
  onProgress?.({
    percent: 4,
    completedChapters: 0,
    totalChapters: 1,
    currentLabel: `Preparing ${chapter.label}…`,
  });

  const pages = await packageSingleChapterPages(
    manga,
    chapter,
    options,
    imageCache,
    (fraction) => {
      const pct = Math.min(88, Math.max(8, Math.round(fraction * 82)));
      onProgress?.({
        percent: pct,
        completedChapters: 0,
        totalChapters: 1,
        currentLabel: `Packaging ${chapter.label}…`,
      });
    }
  );

  onProgress?.({
    percent: 92,
    completedChapters: 0,
    totalChapters: 1,
    currentLabel: `Finalizing ${format.toUpperCase()}…`,
  });

  let blob: Blob;
  if (format === 'pdf') {
    blob = buildChapterPdfBlob(pages, manga.title, chapter.label);
  } else {
    const entries = pages.map((page, index) => ({
      filename: `${String(index + 1).padStart(3, '0')}.jpg`,
      bytes: page.bytes,
    }));
    const mimeType =
      format === 'cbz' ? 'application/octet-stream' : 'application/zip';
    blob = await buildPageArchiveBlob(entries, mimeType);
  }

  if (options?.triggerSave !== false) {
    triggerBlobDownload(blob, filename);
  }

  onProgress?.({
    percent: 100,
    completedChapters: 1,
    totalChapters: 1,
    currentLabel: `Downloaded ${chapter.label}`,
  });

  return { blob, filename };
}

export async function downloadBatchChapters(
  manga: Pick<
    MangaSeriesDetail,
    'id' | 'title' | 'cover' | 'bannerMobile' | 'bannerDesktop' | 'format'
  >,
  chapters: MangaChapter[],
  format: DownloadFormat,
  onProgress?: (info: DownloadProgressInfo) => void,
  options?: DownloadChapterOptions
): Promise<{ blob: Blob; filename: string; count: number }> {
  const ordered = [...chapters].sort((a, b) => a.number - b.number);
  const total = ordered.length;
  const filename = formatBatchZipFilename(manga.title, total);
  const rootZip = new JSZip();
  const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

  onProgress?.({
    percent: 2,
    completedChapters: 0,
    totalChapters: total,
    currentLabel: `Preparing ${total} chapters…`,
  });

  for (let idx = 0; idx < total; idx += 1) {
    const chapter = ordered[idx];
    const pages = await packageSingleChapterPages(
      manga,
      chapter,
      options,
      imageCache,
      (fraction) => {
        const overall = ((idx + fraction * 0.85) / total) * 86;
        onProgress?.({
          percent: Math.min(88, Math.max(4, Math.round(overall))),
          completedChapters: idx,
          totalChapters: total,
          currentLabel: `Packaging Ch. ${chapter.number} (${idx + 1}/${total})…`,
        });
      }
    );

    const entryName = formatBatchArchiveEntryName(manga.title, chapter.number, format);
    if (format === 'pdf') {
      const pdfBlob = buildChapterPdfBlob(pages, manga.title, chapter.label);
      const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
      rootZip.file(entryName, pdfBytes);
    } else if (format === 'cbz') {
      const cbzBlob = await buildPageArchiveBlob(
        pages.map((page, pageIdx) => ({
          filename: `${String(pageIdx + 1).padStart(3, '0')}.jpg`,
          bytes: page.bytes,
        })),
        'application/octet-stream'
      );
      const cbzBytes = new Uint8Array(await cbzBlob.arrayBuffer());
      rootZip.file(entryName, cbzBytes);
    } else {
      const folder = rootZip.folder(entryName);
      if (folder) {
        pages.forEach((page, pageIdx) => {
          folder.file(`${String(pageIdx + 1).padStart(3, '0')}.jpg`, page.bytes);
        });
      }
    }

    onProgress?.({
      percent: Math.min(90, Math.round(((idx + 1) / total) * 88)),
      completedChapters: idx + 1,
      totalChapters: total,
      currentLabel: `Bundled Ch. ${chapter.number} (${idx + 1}/${total})`,
    });
  }

  onProgress?.({
    percent: 94,
    completedChapters: total,
    totalChapters: total,
    currentLabel: 'Compressing archive…',
  });

  const zipBytes = await rootZip.generateAsync({
    type: 'uint8array',
    compression: 'STORE',
  });
  const blob = new Blob([zipBytes.slice()], { type: 'application/zip' });

  if (options?.triggerSave !== false) {
    triggerBlobDownload(blob, filename);
  }

  onProgress?.({
    percent: 100,
    completedChapters: total,
    totalChapters: total,
    currentLabel: `Downloaded ${total} chapters`,
  });

  return { blob, filename, count: total };
}
