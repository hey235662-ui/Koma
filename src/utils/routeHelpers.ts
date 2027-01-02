import type { LegalSupportPageId, NavEntry } from '../types/manga';

const DIRECT_LEGAL_ROUTES = new Set<LegalSupportPageId>([
  'about',
  'faq',
  'terms',
  'privacy',
  'dmca',
  'contact',
  'help',
  'request',
  'report',
]);

export function resolveInitialNavStackFromUrl(
  pathname: string,
  search: string
): NavEntry[] {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search || '');

  if (cleanPath === '/' || cleanPath === '/index.html') {
    const mangaId = params.get('manga')?.trim();
    const chapterRaw = params.get('chapter')?.trim();
    if (mangaId && chapterRaw) {
      const chNum = Number(chapterRaw);
      if (Number.isFinite(chNum) && chNum > 0) {
        return [
          { type: 'home', scrollY: 0 },
          { type: 'reader', mangaId, chapterNumber: Math.floor(chNum), initialPage: 1, scrollY: 0 },
        ];
      }
      return [
        { type: 'home', scrollY: 0 },
        { type: 'not-found', missingPath: `${cleanPath}${search}`, scrollY: 0 },
      ];
    }
    if (mangaId) {
      return [
        { type: 'home', scrollY: 0 },
        { type: 'detail', mangaId, scrollY: 0 },
      ];
    }
    if (params.get('notifications') === '1') {
      return [
        { type: 'home', scrollY: 0 },
        { type: 'notifications', scrollY: 0 },
      ];
    }
    return [{ type: 'home', scrollY: 0 }];
  }

  if (cleanPath === '/explore') {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'explore', scrollY: 0 },
    ];
  }
  if (cleanPath === '/library') {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'library', scrollY: 0 },
    ];
  }
  if (cleanPath === '/updates') {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'updates', scrollY: 0 },
    ];
  }
  if (cleanPath === '/notifications') {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'notifications', scrollY: 0 },
    ];
  }
  if (cleanPath === '/profile') {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'profile', scrollY: 0 },
    ];
  }
  if (cleanPath === '/download-app' || cleanPath === '/download') {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'download-app', scrollY: 0 },
    ];
  }

  const slug = cleanPath.slice(1) as LegalSupportPageId;
  if (DIRECT_LEGAL_ROUTES.has(slug)) {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'legal', pageId: slug, scrollY: 0 },
    ];
  }

  const mangaMatch = cleanPath.match(/^\/manga\/([^/]+)$/);
  if (mangaMatch && mangaMatch[1]) {
    return [
      { type: 'home', scrollY: 0 },
      { type: 'detail', mangaId: decodeURIComponent(mangaMatch[1]), scrollY: 0 },
    ];
  }

  return [
    { type: 'home', scrollY: 0 },
    { type: 'not-found', missingPath: cleanPath, scrollY: 0 },
  ];
}
