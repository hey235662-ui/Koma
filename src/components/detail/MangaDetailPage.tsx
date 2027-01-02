import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Download,
  Flag,
  Info,
  Layers,
  Library,
  MoreHorizontal,
  Play,
  Share2,
  Star,
} from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import type { DownloadFormat } from '../../data/settings';
import { getShelfIdsForManga } from '../../data/shelves';
import {
  downloadBatchChapters,
  downloadSingleChapter,
  type DownloadProgressInfo,
} from '../../services/downloadEngine';
import type {
  CatalogSeries,
  DetailTab,
  MangaChapter,
  MangaSeriesDetail,
} from '../../types/manga';
import { SaveToShelfSheet } from '../library/SaveToShelfSheet';
import { BatchDownloadSheet } from './BatchDownloadSheet';
import {
  DetailChaptersTab,
  type ChapterDownloadItemState,
} from './DetailChaptersTab';
import { DetailDetailsTab } from './DetailDetailsTab';
import { DetailRelatedTab } from './DetailRelatedTab';
import { DetailReviewsTab } from './DetailReviewsTab';

interface MangaDetailPageProps {
  detail: MangaSeriesDetail;
}

const DETAIL_TABS: Array<{ id: DetailTab; label: string; Icon: typeof BookOpen }> = [
  { id: 'chapters', label: 'Chapters', Icon: BookOpen },
  { id: 'details', label: 'Details', Icon: Info },
  { id: 'reviews', label: 'Reviews', Icon: Star },
  { id: 'related', label: 'Related', Icon: Layers },
];

export function MangaDetailPage({ detail }: MangaDetailPageProps) {
  const {
    theme,
    savedIds,
    toggleSave,
    catalog,
    catalogMap,
    goBack,
    openMangaDetail,
    openReader,
    openExploreWithGenre,
    showToast,
    settings,
    updateSettings,
    acquireOverlayLock,
    userReviews,
    addUserReview,
    helpfulReviewIds,
    toggleHelpfulReview,
    readingProgress,
    chapterRatings,
    shelves,
    favoriteMangaIds,
    toggleFavoriteManga,
    removeFavoriteManga,
    restoreFavoriteManga,
    trackMangaVisit,
    trackMangaTime,
    heroSlides,
    siteControls,
    openLegalSupportPage,
  } = useKoma();

  const [activeTab, setActiveTab] = useState<DetailTab>('chapters');
  const [isHeaderCollapsed, setIsHeaderCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSaveToShelfOpen, setIsSaveToShelfOpen] = useState(false);
  const [isBatchDownloadOpen, setIsBatchDownloadOpen] = useState(false);
  const [downloadStates, setDownloadStates] = useState<
    Record<number, ChapterDownloadItemState>
  >({});
  const [popKey, setPopKey] = useState(0);
  const [isMobileSynClamped, setIsMobileSynClamped] = useState(true);
  const [isDesktopSynClamped, setIsDesktopSynClamped] = useState(false);
  const doneTimersRef = useRef<Record<number, number>>({});

  const memberShelfCount = useMemo(
    () => getShelfIdsForManga(shelves, detail.id).length,
    [shelves, detail.id]
  );

  const mobileBannerImgRef = useRef<HTMLImageElement | null>(null);
  const desktopBannerImgRef = useRef<HTMLImageElement | null>(null);
  const mobileTabAnchorRef = useRef<HTMLDivElement | null>(null);
  const desktopTabAnchorRef = useRef<HTMLDivElement | null>(null);
  const mobileSynTextRef = useRef<HTMLParagraphElement | null>(null);
  const desktopSynTextRef = useRef<HTMLParagraphElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isSaved = savedIds.includes(detail.id);
  const isFavorited = favoriteMangaIds.includes(detail.id);
  const activeTabIndex = Math.max(
    0,
    DETAIL_TABS.findIndex((t) => t.id === activeTab)
  );

  const seriesProgress = readingProgress[detail.id];
  const effectiveLastReadChapter =
    seriesProgress?.lastReadChapter ?? detail.lastReadChapter;

  const ctaLabel =
    effectiveLastReadChapter !== null
      ? `Resume · Ch. ${effectiveLastReadChapter}`
      : 'Start Reading · Ch. 1';

  const statusLabel = `${detail.status.toUpperCase()} · ${detail.format.toUpperCase()}`;
  const isOngoing = detail.status === 'Ongoing';
  const seriesUserReviews = userReviews[detail.id] ?? [];

  const relatedItems = useMemo<CatalogSeries[]>(() => {
    const resolved: CatalogSeries[] = [];
    for (const id of detail.relatedIds) {
      const found = catalogMap.get(id);
      if (found) {
        resolved.push(found);
      }
    }
    return resolved;
  }, [detail.relatedIds, catalogMap]);

  // Reset tab, menu & download timers cleanly when switching to a different manga series
  useEffect(() => {
    setActiveTab('chapters');
    setMenuOpen(false);
    setIsHeaderCollapsed(false);
    setIsBatchDownloadOpen(false);
    setDownloadStates({});
    Object.values(doneTimersRef.current).forEach((t) => window.clearTimeout(t));
    doneTimersRef.current = {};
  }, [detail.id]);

  useEffect(() => {
    return () => {
      Object.values(doneTimersRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // Live engagement tracking for Manga Detail visits + dwell time
  useEffect(() => {
    trackMangaVisit(detail.id);
    let lastTick = Date.now();
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const elapsedSec = Math.floor((now - lastTick) / 1000);
      if (elapsedSec > 0) {
        trackMangaTime(detail.id, elapsedSec);
        lastTick = now;
      }
    }, 5000);
    return () => {
      window.clearInterval(intervalId);
      const elapsedSec = Math.floor((Date.now() - lastTick) / 1000);
      if (elapsedSec > 0) {
        trackMangaTime(detail.id, elapsedSec);
      }
    };
  }, [detail.id, trackMangaVisit, trackMangaTime]);

  // Measure whether the 2-line synopsis overflows so `...more` sits smoothly inline when short
  // and uses a gentle right-bottom fade overlay only when genuinely clamped.
  useEffect(() => {
    const checkOverflow = () => {
      const mobEl = mobileSynTextRef.current;
      if (mobEl && mobEl.clientWidth > 0) {
        const lh = parseFloat(getComputedStyle(mobEl).lineHeight) || 20;
        setIsMobileSynClamped(mobEl.scrollHeight > lh * 2 + 3);
      }
      const deskEl = desktopSynTextRef.current;
      if (deskEl && deskEl.clientWidth > 0) {
        const lh = parseFloat(getComputedStyle(deskEl).lineHeight) || 23;
        setIsDesktopSynClamped(deskEl.scrollHeight > lh * 2 + 3);
      }
    };
    checkOverflow();
    window.addEventListener('resize', checkOverflow, { passive: true });
    return () => window.removeEventListener('resize', checkOverflow);
  }, [detail.id, detail.shortSynopsis]);

  // Close overflow menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  // 60fps scroll-driven parallax + mobile collapsing header + sticky tab detection
  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const y = window.scrollY;
      const isDesktop = window.innerWidth >= 1024;

      // GPU-accelerated parallax clamped cleanly
      const mobileShift = Math.min(72, y * 0.28);
      if (mobileBannerImgRef.current) {
        mobileBannerImgRef.current.style.transform = `translate3d(0, ${mobileShift}px, 0) scale(1.06)`;
      }
      const desktopShift = Math.min(84, y * 0.25);
      if (desktopBannerImgRef.current) {
        desktopBannerImgRef.current.style.transform = `translate3d(0, ${desktopShift}px, 0) scale(1.04)`;
      }

      if (!isDesktop) {
        setIsHeaderCollapsed(y > 148);
      } else {
        setIsHeaderCollapsed(false);
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [detail.id]);

  const scrollToTabsOffset = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const isDesktop = window.innerWidth >= 1024;
    const anchor = isDesktop ? desktopTabAnchorRef.current : mobileTabAnchorRef.current;
    const headerOffset = isDesktop ? 64 : 52;
    if (!anchor) {
      return;
    }
    const targetTop = Math.max(
      0,
      anchor.getBoundingClientRect().top + window.scrollY - headerOffset
    );
    window.scrollTo({ top: targetTop, behavior });
  }, []);

  const handleSelectTab = useCallback(
    (nextTab: DetailTab) => {
      if (nextTab === activeTab) {
        return;
      }
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  const handleToggleSave = useCallback(() => {
    if (!isSaved) {
      setPopKey((k) => k + 1);
    }
    toggleSave(detail.id);
  }, [isSaved, toggleSave, detail.id]);

  const handleToggleFavorite = useCallback(() => {
    const prevIndex = favoriteMangaIds.indexOf(detail.id);
    const added = toggleFavoriteManga(detail.id);
    showToast(added ? 'Added to Favorites' : 'Removed from Favorites', {
      variant: added ? 'saved' : 'removed',
      onUndo: added
        ? () => removeFavoriteManga(detail.id)
        : () => restoreFavoriteManga(detail.id, Math.max(0, prevIndex)),
    });
  }, [
    favoriteMangaIds,
    detail.id,
    toggleFavoriteManga,
    removeFavoriteManga,
    restoreFavoriteManga,
    showToast,
  ]);

  const handleShare = useCallback(async () => {
    setMenuOpen(false);
    const shareUrl = `${window.location.origin}${window.location.pathname}#series/${detail.slug}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Clipboard may be restricted in sandboxed iframes; still confirm non-blockingly
    }
    showToast('Link copied');
  }, [detail.slug, showToast]);

  const handleReadClick = useCallback(
    (chapter?: MangaChapter) => {
      if (chapter) {
        openReader(detail.id, chapter.number, 1);
        return;
      }
      if (effectiveLastReadChapter !== null) {
        const resumePage =
          seriesProgress && seriesProgress.lastReadChapter === effectiveLastReadChapter
            ? seriesProgress.lastReadPage
            : 1;
        openReader(detail.id, effectiveLastReadChapter, resumePage);
        return;
      }
      const firstChapter = [...detail.chapters].sort((a, b) => a.number - b.number)[0];
      openReader(detail.id, firstChapter?.number ?? 1, 1);
    },
    [
      openReader,
      detail.id,
      detail.chapters,
      effectiveLastReadChapter,
      seriesProgress,
    ]
  );

  const handleMoreSynopsis = useCallback(() => {
    setActiveTab('details');
    window.setTimeout(() => {
      scrollToTabsOffset('smooth');
    }, 30);
  }, [scrollToTabsOffset]);

  const handleReportBrokenChapter = useCallback(() => {
    setMenuOpen(false);
    openLegalSupportPage('report', {
      initialIssueType: 'Broken Chapter',
      initialTarget: detail.title,
    });
  }, [openLegalSupportPage, detail.title]);

  const handleOpenBatchDownload = useCallback(() => {
    if (!siteControls.allowDownloads) {
      showToast('Downloads are currently paused.', { variant: 'warning' });
      return;
    }
    setIsBatchDownloadOpen(true);
  }, [siteControls.allowDownloads, showToast]);

  const handleDownloadChapter = useCallback(
    async (chapter: MangaChapter) => {
      if (!siteControls.allowDownloads) {
        showToast('Downloads are currently paused.', { variant: 'warning' });
        return;
      }
      const existing = downloadStates[chapter.number];
      if (existing?.status === 'downloading') return;
      if (doneTimersRef.current[chapter.number]) {
        window.clearTimeout(doneTimersRef.current[chapter.number]);
      }
      const fmt = settings.downloadFormat;
      setDownloadStates((prev) => ({
        ...prev,
        [chapter.number]: { status: 'downloading', progress: 6 },
      }));
      try {
        await downloadSingleChapter(
          detail,
          chapter,
          fmt,
          (info) => {
            setDownloadStates((prev) => ({
              ...prev,
              [chapter.number]: { status: 'downloading', progress: info.percent },
            }));
          },
          { heroSlides, catalog }
        );
        setDownloadStates((prev) => ({
          ...prev,
          [chapter.number]: { status: 'done', progress: 100 },
        }));
        showToast(`Downloaded Ch. ${chapter.number} (${fmt.toUpperCase()})`, {
          variant: 'success',
        });
        doneTimersRef.current[chapter.number] = window.setTimeout(() => {
          setDownloadStates((prev) => {
            const copy = { ...prev };
            delete copy[chapter.number];
            return copy;
          });
        }, 2600);
      } catch {
        setDownloadStates((prev) => {
          const copy = { ...prev };
          delete copy[chapter.number];
          return copy;
        });
        showToast(`Failed to download Ch. ${chapter.number}`, { variant: 'error' });
      }
    },
    [
      siteControls.allowDownloads,
      downloadStates,
      settings.downloadFormat,
      detail,
      heroSlides,
      catalog,
      showToast,
    ]
  );

  const handleDownloadBatch = useCallback(
    async (
      selectedChapters: MangaChapter[],
      fmt: DownloadFormat,
      onProgress: (info: DownloadProgressInfo) => void
    ) => {
      if (!siteControls.allowDownloads) {
        showToast('Downloads are currently paused.', { variant: 'warning' });
        throw new Error('Downloads paused');
      }
      try {
        const res = await downloadBatchChapters(
          detail,
          selectedChapters,
          fmt,
          onProgress,
          { heroSlides, catalog }
        );
        showToast(
          `Downloaded ${res.count} ${res.count === 1 ? 'chapter' : 'chapters'} (${fmt.toUpperCase()})`,
          { variant: 'success' }
        );
      } catch {
        showToast('Batch download failed — please try again', { variant: 'error' });
        throw new Error('Batch download failed');
      }
    },
    [siteControls.allowDownloads, detail, heroSlides, catalog, showToast]
  );

  const renderTabContent = () => {
    if (activeTab === 'details') {
      return (
        <DetailDetailsTab
          detail={detail}
          onSelectGenre={(genre) => openExploreWithGenre(genre)}
          onCopyTitle={() => showToast('Title copied')}
        />
      );
    }
    if (activeTab === 'reviews') {
      return (
        <DetailReviewsTab
          detail={detail}
          userReviews={seriesUserReviews}
          helpfulReviewIds={helpfulReviewIds}
          allowPublicReviews={siteControls.allowPublicReviews}
          onAddReview={(payload) => addUserReview(detail.id, payload)}
          onToggleHelpful={toggleHelpfulReview}
        />
      );
    }
    if (activeTab === 'related') {
      return (
        <DetailRelatedTab
          items={relatedItems}
          savedIds={savedIds}
          onToggleSave={toggleSave}
          onSelectSeries={(id) => openMangaDetail(id)}
        />
      );
    }
    return (
      <DetailChaptersTab
        mangaId={detail.id}
        chapters={detail.chapters}
        lastReadChapter={effectiveLastReadChapter}
        progress={seriesProgress}
        chapterRatings={chapterRatings}
        downloadStates={downloadStates}
        onSelectChapter={handleReadClick}
        onDownloadChapter={siteControls.allowDownloads ? handleDownloadChapter : undefined}
      />
    );
  };

  const renderSegmentedTabs = (className = '') => (
    <div
      role="tablist"
      aria-label="Series sections"
      className={`relative grid grid-cols-4 rounded-full p-1 ${className}`}
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      {/* Gliding Caramel Active Pill */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-full"
        style={{
          backgroundColor: 'var(--accent)',
          transform: `translateX(${activeTabIndex * 100}%)`,
          transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {DETAIL_TABS.map((tab) => {
        const active = tab.id === activeTab;
        const TabIcon = tab.Icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => handleSelectTab(tab.id)}
            className="relative z-[1] inline-flex h-[36px] min-w-0 items-center justify-center gap-[4px] sm:gap-[5px] rounded-full bg-transparent border-none px-1.5 text-[11.5px] sm:text-[12.5px] whitespace-nowrap active:scale-[0.97]"
            style={{
              color: active ? '#141413' : 'var(--text-secondary)',
              fontWeight: active ? 700 : 600,
              transition: 'color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <TabIcon
              size={13.5}
              strokeWidth={1.85}
              className="shrink-0"
              aria-hidden="true"
            />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );

  // Mobile Morphing Fixed Top Header — rendered in portal outside transformed ancestors
  const mobileTopHeader =
    typeof document !== 'undefined'
      ? createPortal(
          <header
            data-collapsed={isHeaderCollapsed ? 'true' : 'false'}
            className="koma-detail-mobile-header fixed inset-x-0 top-0 z-40 lg:hidden"
            style={{
              paddingTop: 'env(safe-area-inset-top)',
            }}
          >
            <div className="flex h-[52px] items-center justify-between gap-2 px-3">
              {/* Left Back Button */}
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className={`inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full active:scale-[0.92] transition-all duration-200 ${
                  isHeaderCollapsed ? '' : 'koma-detail-float-icon text-white'
                }`}
                style={
                  isHeaderCollapsed
                    ? {
                        backgroundColor: 'transparent',
                        border: '1px solid transparent',
                        color: 'var(--text-primary)',
                      }
                    : undefined
                }
              >
                <ArrowLeft size={19} strokeWidth={2.1} aria-hidden="true" />
              </button>

              {/* Center Gliding Collapsed Title */}
              <div className="min-w-0 flex-1 overflow-hidden px-1">
                <p
                  className="truncate text-center text-[14.5px] font-bold tracking-[-0.02em]"
                  style={{
                    color: 'var(--text-primary)',
                    opacity: isHeaderCollapsed ? 1 : 0,
                    transform: isHeaderCollapsed
                      ? 'translateY(0)'
                      : 'translateY(8px)',
                    transition:
                      'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {detail.title}
                </p>
              </div>

              {/* Right Actions — Share + Overflow Menu */}
              <div ref={menuRef} className="relative flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share series"
                  className={`inline-flex h-[36px] w-[36px] items-center justify-center rounded-full active:scale-[0.92] transition-all duration-200 ${
                    isHeaderCollapsed ? '' : 'koma-detail-float-icon text-white'
                  }`}
                  style={
                    isHeaderCollapsed
                      ? {
                          backgroundColor: 'transparent',
                          border: '1px solid transparent',
                          color: 'var(--text-primary)',
                        }
                      : undefined
                  }
                >
                  <Share2 size={17} strokeWidth={2} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label="More options"
                  className={`inline-flex h-[36px] w-[36px] items-center justify-center rounded-full active:scale-[0.92] transition-all duration-200 ${
                    isHeaderCollapsed ? '' : 'koma-detail-float-icon text-white'
                  }`}
                  style={
                    isHeaderCollapsed
                      ? {
                          backgroundColor: 'transparent',
                          border: '1px solid transparent',
                          color: 'var(--text-primary)',
                        }
                      : undefined
                  }
                >
                  <MoreHorizontal size={19} strokeWidth={2.1} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="koma-chapter-search-enter absolute top-[46px] right-0 z-50 w-[204px] overflow-hidden rounded-[16px] p-1.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      boxShadow: 'var(--dock-shadow)',
                    }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        handleToggleFavorite();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-left text-[13px] font-semibold bg-transparent border-none hover:opacity-80"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Star
                        size={15}
                        fill={isFavorited ? '#C88A55' : 'none'}
                        stroke={isFavorited ? '#C88A55' : 'currentColor'}
                        aria-hidden="true"
                      />
                      <span>{isFavorited ? 'Remove Favorite' : 'Favorite'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        handleToggleSave();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-left text-[13px] font-semibold bg-transparent border-none hover:opacity-80"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Bookmark
                        size={15}
                        fill={isSaved ? '#C88A55' : 'none'}
                        stroke={isSaved ? '#C88A55' : 'currentColor'}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Remove Bookmark' : 'Save to Library'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsSaveToShelfOpen(true);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[11px] px-3 py-2.5 text-left text-[13px] font-semibold bg-transparent border-none hover:opacity-80"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Library
                          size={15}
                          stroke={memberShelfCount > 0 ? '#C88A55' : 'currentColor'}
                          aria-hidden="true"
                        />
                        <span>Save to Shelf</span>
                      </span>
                      {memberShelfCount > 0 && (
                        <span
                          className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold tabular-nums"
                          style={{
                            backgroundColor: 'rgba(200, 138, 85, 0.16)',
                            color: '#C88A55',
                          }}
                        >
                          {memberShelfCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveTab('chapters');
                        window.setTimeout(() => scrollToTabsOffset('smooth'), 30);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-left text-[13px] font-semibold bg-transparent border-none hover:opacity-80"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <BookOpen size={15} aria-hidden="true" />
                      <span>Scroll to Chapters</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setActiveTab('details');
                        window.setTimeout(() => scrollToTabsOffset('smooth'), 30);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-left text-[13px] font-semibold bg-transparent border-none hover:opacity-80"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Info size={15} aria-hidden="true" />
                      <span>Jump to Details</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleReportBrokenChapter}
                      className="flex w-full items-center gap-2.5 rounded-[11px] px-3 py-2.5 text-left text-[13px] font-semibold bg-transparent border-none hover:opacity-80"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Flag size={15} aria-hidden="true" />
                      <span>Report Broken Chapter</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>,
          document.body
        )
      : null;

  return (
    <div
      className="koma-page-enter w-full pb-16 lg:pt-[64px]"
      data-theme-mode={theme}
    >
      {mobileTopHeader}

      {/* ================= MOBILE LAYOUT (< 1024px) ================= */}
      <div className="lg:hidden" style={{ backgroundColor: 'var(--bg-canvas)' }}>
        {/* Full-bleed Parallax Hero Banner */}
        <div
          className="relative h-[240px] w-full"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="absolute inset-0 overflow-hidden">
            <img
              ref={mobileBannerImgRef}
              src={detail.bannerMobile}
              alt=""
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              className="h-full w-full object-cover object-[center_20%] will-change-transform"
              style={{ transform: 'translate3d(0, 0, 0) scale(1.06)' }}
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'linear-gradient(to bottom, rgba(10,10,10,0.52) 0%, rgba(10,10,10,0.08) 42%, transparent 60%)',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: '-2px',
              height: '70%',
              pointerEvents: 'none',
              zIndex: 2,
              background:
                'linear-gradient(to top, var(--bg-canvas) 0%, var(--bg-canvas) 20%, color-mix(in srgb, var(--bg-canvas) 88%, transparent) 38%, color-mix(in srgb, var(--bg-canvas) 55%, transparent) 60%, color-mix(in srgb, var(--bg-canvas) 18%, transparent) 80%, transparent 100%)',
            }}
          />
        </div>

        {/* Overlapping Identity Block — balanced Goldilocks 5-line cluster beside 104×146 cover */}
        <div className="relative z-[3] -mt-[82px] px-4 sm:px-6">
          <div className="flex items-center gap-[14px]">
            <div
              className="h-[146px] w-[104px] shrink-0 overflow-hidden rounded-[14px]"
              style={{
                border:
                  theme === 'light'
                    ? '1px solid rgba(20, 20, 19, 0.08)'
                    : '1px solid rgba(255, 255, 255, 0.22)',
                backgroundColor: 'var(--bg-subtle)',
                boxShadow:
                  theme === 'light'
                    ? '0 12px 26px rgba(0, 0, 0, 0.24)'
                    : '0 16px 32px rgba(0, 0, 0, 0.48)',
              }}
            >
              <img
                src={detail.cover}
                alt={detail.title}
                referrerPolicy="no-referrer"
                loading="eager"
                className="h-full w-full object-cover object-[center_18%]"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center gap-0 py-0.5">
              {/* Line 1: Status & Format Eyebrow */}
              <p
                className="mb-[5px] flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.11em] leading-[1.2]"
                style={{ color: 'var(--accent)' }}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-[6px] w-[6px] rounded-full shrink-0"
                  style={{
                    backgroundColor: isOngoing ? '#34D399' : '#60A5FA',
                  }}
                />
                <span className="truncate">{statusLabel}</span>
              </p>

              {/* Line 2: Title */}
              <h1
                className="mb-[5px] text-[23px] sm:text-[24px] font-extrabold leading-[1.14] tracking-[-0.025em] line-clamp-2"
                style={{ color: 'var(--text-primary)' }}
              >
                {detail.title}
              </h1>

              {/* Line 3: Creator */}
              <p
                className="mb-[8px] truncate text-[13.5px] font-medium leading-[1.3]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {detail.author}
              </p>

              {/* Line 4: Rating & Views (compact single line) */}
              <p
                className="mb-[10px] flex items-center gap-1 text-[12.5px] font-semibold leading-[1.3] tabular-nums whitespace-nowrap truncate"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="inline-flex shrink-0 items-center gap-1" style={{ color: 'var(--text-primary)' }}>
                  <Star size={12} fill="#C88A55" stroke="#C88A55" aria-hidden="true" />
                  {detail.rating.toFixed(1)}
                </span>
                <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
                <span className="shrink-0">{detail.ratingCountLabel}</span>
                <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
                <span className="truncate">{detail.viewsLabel} views</span>
              </p>

              {/* Line 5: 2–3 fuller compact genre pills strictly inside right column */}
              <div className="mb-0 flex flex-nowrap items-center gap-[7px] overflow-hidden">
                {(() => {
                  const firstThree = detail.genres.slice(0, 3);
                  const charTotal = firstThree.reduce((sum, g) => sum + g.length, 0);
                  const visibleGenres = charTotal > 22 ? firstThree.slice(0, 2) : firstThree;
                  return visibleGenres.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => openExploreWithGenre(genre)}
                      className="inline-flex h-[26px] shrink-0 items-center rounded-full px-[11px] text-[11.5px] font-medium leading-none whitespace-nowrap active:scale-[0.95]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {genre}
                    </button>
                  ));
                })()}
              </div>
            </div>
          </div>

          {/* 2-Line Synopsis Peek with inline bottom-right ...more STRICTLY ABOVE Action Row */}
          <div
            className="relative mt-3.5 overflow-hidden text-[13.5px] leading-[1.48]"
            style={{
              maxHeight: 'calc(1.48em * 2)',
              color: 'var(--text-secondary)',
            }}
          >
            <p ref={mobileSynTextRef}>
              {detail.shortSynopsis}
              {!isMobileSynClamped && (
                <button
                  type="button"
                  onClick={handleMoreSynopsis}
                  className="ml-1.5 inline bg-transparent border-none p-0 text-[13px] font-bold leading-none hover:opacity-80"
                  style={{ color: 'var(--accent)' }}
                >
                  ...more
                </button>
              )}
            </p>
            {isMobileSynClamped && (
              <div
                className="pointer-events-none absolute right-0 bottom-0 flex items-center pl-12"
                style={{
                  height: '1.48em',
                  background:
                    'linear-gradient(to right, transparent 0%, var(--bg-canvas) 54%, var(--bg-canvas) 100%)',
                }}
              >
                <button
                  type="button"
                  onClick={handleMoreSynopsis}
                  className="pointer-events-auto inline-flex h-full items-center bg-transparent border-none p-0 text-[13px] font-bold leading-none hover:opacity-80"
                  style={{ color: 'var(--accent)' }}
                >
                  ...more
                </button>
              </div>
            )}
          </div>

          {/* Action Row — Full-width Caramel Primary CTA + Bookmark Square Toggle */}
          <div className="mt-3.5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleReadClick()}
              className="inline-flex h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold whitespace-nowrap active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent)',
                color: '#141413',
                boxShadow: '0 10px 24px -10px rgba(200, 138, 85, 0.55)',
                transition: 'transform 140ms ease, background-color 180ms ease',
              }}
            >
              <Play size={15} fill="#141413" stroke="#141413" aria-hidden="true" />
              <span>{ctaLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSave}
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? `Remove ${detail.title} from bookmarks`
                  : `Bookmark ${detail.title}`
              }
              className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full active:scale-[0.94]"
              style={{
                backgroundColor: isSaved ? 'var(--accent-soft)' : 'var(--bg-surface)',
                border: isSaved
                  ? '1px solid rgba(200, 138, 85, 0.4)'
                  : '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-card)',
                transition: 'background-color 180ms ease, border-color 180ms ease, transform 140ms ease',
              }}
            >
              <span
                key={`mob-det-bm-${popKey}`}
                className={isSaved && popKey > 0 ? 'koma-bookmark-pop inline-flex' : 'inline-flex'}
              >
                <Bookmark
                  size={19}
                  strokeWidth={2}
                  stroke={isSaved ? '#C88A55' : 'var(--text-primary)'}
                  fill={isSaved ? '#C88A55' : 'none'}
                  aria-hidden="true"
                />
              </span>
            </button>

            {siteControls.allowDownloads && (
              <button
                type="button"
                onClick={handleOpenBatchDownload}
                aria-label={`Download chapters for ${detail.title}`}
                className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full active:scale-[0.94]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                  color: 'var(--text-primary)',
                  transition: 'background-color 180ms ease, border-color 180ms ease, transform 140ms ease',
                }}
              >
                <Download size={19} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* 4-Tab Segmented Bar — scrolls naturally with page content */}
        <div ref={mobileTabAnchorRef} className="mt-5 h-px w-full" aria-hidden="true" />

        <div className="relative px-4 py-2.5 sm:px-6">
          {renderSegmentedTabs('w-full')}
        </div>

        {/* Mobile Tab Content */}
        <div
          key={`mob-tab-${detail.id}-${activeTab}`}
          className="koma-tab-settle min-h-[calc(100svh-120px)] px-4 pt-3 pb-10 sm:px-6"
        >
          {renderTabContent()}
        </div>
      </div>

      {/* ================= DESKTOP LAYOUT (>= 1024px) ================= */}
      <div className="hidden lg:block" style={{ backgroundColor: 'var(--bg-canvas)' }}>
        {/* Full-Width Parallax Atmospheric Banner */}
        <div
          className="relative h-[320px] w-full"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="absolute inset-0 overflow-hidden">
            <img
              ref={desktopBannerImgRef}
              src={detail.bannerDesktop}
              alt=""
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              className="h-full w-full object-cover object-[center_24%] will-change-transform"
              style={{ transform: 'translate3d(0, 0, 0) scale(1.04)' }}
            />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'linear-gradient(to right, rgba(10,10,10,0.45) 0%, transparent 55%)',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: '-2px',
              height: '70%',
              pointerEvents: 'none',
              zIndex: 2,
              background:
                'linear-gradient(to top, var(--bg-canvas) 0%, var(--bg-canvas) 20%, color-mix(in srgb, var(--bg-canvas) 88%, transparent) 38%, color-mix(in srgb, var(--bg-canvas) 55%, transparent) 60%, color-mix(in srgb, var(--bg-canvas) 18%, transparent) 80%, transparent 100%)',
            }}
          />
        </div>

        {/* Centered 2-Column Editorial Shell */}
        <div className="relative z-[3] mx-auto -mt-[144px] grid w-full max-w-[1320px] grid-cols-[280px_1fr] gap-10 px-8">
          {/* Sticky Left Sidebar */}
          <aside className="self-start lg:sticky lg:top-[88px]">
            <div
              className="aspect-[3/4] w-full overflow-hidden rounded-[20px]"
              style={{
                border:
                  theme === 'light'
                    ? '1px solid rgba(20, 20, 19, 0.08)'
                    : '1px solid rgba(255, 255, 255, 0.22)',
                backgroundColor: 'var(--bg-subtle)',
                boxShadow:
                  theme === 'light'
                    ? '0 12px 26px rgba(0, 0, 0, 0.24)'
                    : '0 16px 32px rgba(0, 0, 0, 0.48)',
              }}
            >
              <img
                src={detail.cover}
                alt={detail.title}
                referrerPolicy="no-referrer"
                loading="eager"
                className="h-full w-full object-cover object-[center_18%]"
              />
            </div>

            <button
              type="button"
              onClick={() => handleReadClick()}
              className="mt-4 inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 text-[14px] font-bold active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent)',
                color: '#141413',
                boxShadow: '0 12px 28px -12px rgba(200, 138, 85, 0.55)',
                transition: 'transform 140ms ease, background-color 180ms ease',
              }}
            >
              <Play size={15} fill="#141413" stroke="#141413" aria-hidden="true" />
              <span>{ctaLabel}</span>
            </button>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleToggleSave}
                aria-pressed={isSaved}
                className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold active:scale-[0.97]"
                style={{
                  backgroundColor: isSaved ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: isSaved ? 'var(--accent)' : 'var(--text-primary)',
                  border: isSaved
                    ? '1px solid rgba(200, 138, 85, 0.38)'
                    : '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <span
                  key={`desk-det-bm-${popKey}`}
                  className={isSaved && popKey > 0 ? 'koma-bookmark-pop inline-flex' : 'inline-flex'}
                >
                  <Bookmark
                    size={15}
                    strokeWidth={2}
                    fill={isSaved ? '#C88A55' : 'none'}
                    stroke={isSaved ? '#C88A55' : 'currentColor'}
                    aria-hidden="true"
                  />
                </span>
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold active:scale-[0.97]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Share2 size={14.5} strokeWidth={2} aria-hidden="true" />
                <span>Share</span>
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-pressed={isFavorited}
                className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold active:scale-[0.97]"
                style={{
                  backgroundColor: isFavorited ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: isFavorited ? 'var(--accent)' : 'var(--text-primary)',
                  border: isFavorited
                    ? '1px solid rgba(200, 138, 85, 0.38)'
                    : '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Star
                  size={14.5}
                  strokeWidth={2}
                  fill={isFavorited ? '#C88A55' : 'none'}
                  stroke={isFavorited ? '#C88A55' : 'currentColor'}
                  aria-hidden="true"
                />
                <span>{isFavorited ? 'Favorited' : 'Favorite'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSaveToShelfOpen(true)}
                className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full px-2 text-[12.5px] font-semibold active:scale-[0.97] whitespace-nowrap"
                style={{
                  backgroundColor: memberShelfCount > 0 ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: memberShelfCount > 0 ? 'var(--accent)' : 'var(--text-primary)',
                  border: memberShelfCount > 0
                    ? '1px solid rgba(200, 138, 85, 0.38)'
                    : '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Library size={14.5} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {memberShelfCount > 0
                    ? `In ${memberShelfCount} ${memberShelfCount === 1 ? 'Shelf' : 'Shelves'}`
                    : 'To Shelf'}
                </span>
              </button>
            </div>

            {siteControls.allowDownloads && (
              <button
                type="button"
                onClick={handleOpenBatchDownload}
                className="mt-2.5 inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-full text-[13px] font-semibold transition-colors hover:opacity-90 active:scale-[0.97]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <Download size={14.5} strokeWidth={2} style={{ color: '#C88A55' }} aria-hidden="true" />
                <span>Download Chapters</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReportBrokenChapter}
              className="mt-2 inline-flex h-[34px] w-full items-center justify-center gap-1.5 rounded-full border-none bg-transparent text-[12px] font-semibold transition-opacity hover:opacity-80 active:scale-[0.98]"
              style={{ color: 'var(--text-muted)' }}
            >
              <Flag size={13} strokeWidth={1.9} aria-hidden="true" />
              <span>Report Broken Chapter</span>
            </button>

            {/* Compact Quick-Stats Card */}
            <div
              className="mt-4 grid grid-cols-2 gap-3.5 rounded-[18px] p-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Format
                </p>
                <p
                  className="mt-0.5 text-[13px] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {detail.format}
                </p>
              </div>
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Status
                </p>
                <p
                  className="mt-0.5 text-[13px] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {detail.status}
                </p>
              </div>
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Chapters
                </p>
                <p
                  className="mt-0.5 text-[13px] font-bold tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {detail.chapterNumber}
                </p>
              </div>
              <div>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Rating
                </p>
                <p
                  className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-bold tabular-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Star size={12} fill="#C88A55" stroke="#C88A55" aria-hidden="true" />
                  {detail.rating.toFixed(1)}
                </p>
              </div>
            </div>
          </aside>

          {/* Right Editorial Column */}
          <div className="min-w-0 pt-2">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold text-white koma-detail-float-icon active:scale-[0.96]"
            >
              <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Back</span>
            </button>

            <p
              className="mt-5 mb-[2px] flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] leading-[1.2]"
              style={{ color: 'var(--accent)' }}
            >
              <span
                aria-hidden="true"
                className="inline-block h-[7px] w-[7px] rounded-full shrink-0"
                style={{
                  backgroundColor: isOngoing ? '#34D399' : '#60A5FA',
                }}
              />
              <span>{statusLabel}</span>
            </p>

            <h1
              className="mb-[3px] font-extrabold tracking-[-0.038em] leading-[1.12]"
              style={{
                fontSize: 'clamp(36px, 3.2vw, 48px)',
                color: 'var(--text-primary)',
              }}
            >
              {detail.title}
            </h1>

            <div
              className="mb-[8px] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] font-medium leading-[1.25] tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>By {detail.author}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--text-primary)' }}>
                <Star size={14} fill="#C88A55" stroke="#C88A55" aria-hidden="true" />
                {detail.rating.toFixed(1)}
              </span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span>{detail.ratingCountLabel} ratings</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span>{detail.viewsLabel} views</span>
            </div>

            <div className="mb-0 flex flex-wrap gap-[6px]">
              {detail.genres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => openExploreWithGenre(genre)}
                  className="inline-flex h-[24px] items-center rounded-full px-[10px] text-[11.5px] font-semibold leading-none active:scale-[0.96]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {genre}
                </button>
              ))}
            </div>

            {/* 2-Line Synopsis Peek with inline ...more */}
            <div
              className="relative mt-4 max-w-[700px] overflow-hidden text-[14.5px] leading-[1.56]"
              style={{
                maxHeight: 'calc(1.56em * 2)',
                color: 'var(--text-secondary)',
              }}
            >
              <p ref={desktopSynTextRef}>
                {detail.shortSynopsis}
                {!isDesktopSynClamped && (
                  <button
                    type="button"
                    onClick={handleMoreSynopsis}
                    className="ml-1.5 inline bg-transparent border-none p-0 text-[13.5px] font-bold leading-none hover:opacity-80"
                    style={{ color: 'var(--accent)' }}
                  >
                    ...more
                  </button>
                )}
              </p>
              {isDesktopSynClamped && (
                <div
                  className="pointer-events-none absolute right-0 bottom-0 flex items-center pl-14"
                  style={{
                    height: '1.56em',
                    background:
                      'linear-gradient(to right, transparent 0%, var(--bg-canvas) 54%, var(--bg-canvas) 100%)',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleMoreSynopsis}
                    className="pointer-events-auto inline-flex h-full items-center bg-transparent border-none p-0 text-[13.5px] font-bold leading-none hover:opacity-80"
                    style={{ color: 'var(--accent)' }}
                  >
                    ...more
                  </button>
                </div>
              )}
            </div>

            {/* 4-Tab Bar — scrolls naturally with page content */}
            <div ref={desktopTabAnchorRef} className="mt-6 h-px w-full" aria-hidden="true" />

            <div className="relative py-3">
              {renderSegmentedTabs('w-full max-w-[500px]')}
            </div>

            {/* Desktop Tab Content */}
            <div
              key={`desk-tab-${detail.id}-${activeTab}`}
              className="koma-tab-settle min-h-[calc(100svh-120px)] pt-3 pb-16"
            >
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
      <SaveToShelfSheet
        isOpen={isSaveToShelfOpen}
        mangaId={detail.id}
        mangaTitle={detail.title}
        onClose={() => setIsSaveToShelfOpen(false)}
      />
      <BatchDownloadSheet
        isOpen={isBatchDownloadOpen}
        mangaTitle={detail.title}
        chapters={detail.chapters}
        lastReadChapter={effectiveLastReadChapter}
        progress={seriesProgress}
        format={settings.downloadFormat}
        onChangeFormat={(next) => updateSettings({ downloadFormat: next })}
        onDownloadBatch={handleDownloadBatch}
        onClose={() => setIsBatchDownloadOpen(false)}
        acquireOverlayLock={acquireOverlayLock}
      />
    </div>
  );
}
