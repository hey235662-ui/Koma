import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
  ScrollText,
  Settings,
} from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import { komaApi } from '../../services/komaApi';
import type {
  MangaChapter,
  MangaSeriesDetail,
  ReaderSettings,
} from '../../types/manga';
import {
  READER_CANVAS_TOKENS,
  cycleReaderMode,
  getAdjacentChapters,
  getChapterPages,
  getChapterRatingKey,
  getReaderModeLabel,
} from '../../utils/readerHelpers';
import { EmptyState } from '../common/EmptyState';
import { ReaderChapterSheet } from './ReaderChapterSheet';
import { ReaderEndCard } from './ReaderEndCard';
import { ReaderPageView } from './ReaderPageView';
import { ReaderSettingsSheet } from './ReaderSettingsSheet';

interface MangaReaderPageProps {
  detail: MangaSeriesDetail;
  chapter: MangaChapter;
  initialPage: number;
}

const INITIAL_HUD_AUTO_HIDE_MS = 2200;
const DOUBLE_TAP_WINDOW_MS = 240;

export function MangaReaderPage({
  detail,
  chapter,
  initialPage,
}: MangaReaderPageProps) {
  const {
    catalog,
    savedIds,
    toggleSave,
    readerSettings,
    updateReaderSettings,
    readingProgress,
    updateReadingProgress,
    chapterRatings,
    rateChapter,
    openReader,
    goBack,
    showToast,
    trackMangaVisit,
    trackMangaTime,
  } = useKoma();

  const pages = useMemo(
    () =>
      getChapterPages(detail, chapter, {
        heroSlides: komaApi.getHeroSlides(),
        catalog,
      }),
    [detail, chapter, catalog]
  );
  const totalPages = pages.length;
  const clampedInitialPage =
    totalPages > 0 ? Math.max(1, Math.min(totalPages, initialPage || 1)) : 1;

  const [currentPage, setCurrentPage] = useState(clampedInitialPage);
  const [showEndCard, setShowEndCard] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChaptersOpen, setIsChaptersOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubValue, setScrubValue] = useState(clampedInitialPage);
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next');
  const [popKey, setPopKey] = useState(0);
  const [zoomState, setZoomState] = useState<{
    page: number | null;
    origin: string;
  }>({ page: null, origin: '50% 50%' });

  const lastScrollYRef = useRef(0);
  const autoHideTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number; page: number }>({
    time: 0,
    x: 0,
    y: 0,
    page: 1,
  });
  const swipeRef = useRef<{ startX: number; startY: number; active: boolean }>({
    startX: 0,
    startY: 0,
    active: false,
  });
  const verticalStackRef = useRef<HTMLDivElement | null>(null);
  const isUserScrollingToPageRef = useRef(false);
  const programmaticScrollTimerRef = useRef<number | null>(null);
  const syncedChapterRef = useRef<number>(chapter.number);

  const isSaved = savedIds.includes(detail.id);
  const seriesProgress = readingProgress[detail.id];
  const tokens = READER_CANVAS_TOKENS[readerSettings.canvas];
  const isRTL = readerSettings.mode === 'rtl';
  const isVertical = readerSettings.mode === 'vertical';
  const isAnySheetOpen = isSettingsOpen || isChaptersOpen;

  const { prev: prevChapter, next: nextChapter } = useMemo(
    () => getAdjacentChapters(detail.chapters, chapter.number),
    [detail.chapters, chapter.number]
  );

  const ratingKey = getChapterRatingKey(detail.id, chapter.number);
  const savedChapterRating = chapterRatings[ratingKey] ?? 0;

  const clearAutoHide = useCallback(() => {
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearAutoHide();
    autoHideTimerRef.current = window.setTimeout(() => {
      setHudVisible(false);
    }, INITIAL_HUD_AUTO_HIDE_MS);
  }, [clearAutoHide]);

  // Reset state cleanly when switching chapters
  useEffect(() => {
    setCurrentPage(clampedInitialPage);
    setScrubValue(clampedInitialPage);
    setShowEndCard(false);
    setZoomState({ page: null, origin: '50% 50%' });
    setHudVisible(true);
    scheduleAutoHide();

    // Scroll cleanly to top or requested initial page in vertical mode
    if (isVertical && clampedInitialPage > 1) {
      window.setTimeout(() => {
        const el = verticalStackRef.current?.querySelector<HTMLElement>(
          `[data-reader-page="${clampedInitialPage}"]`
        );
        if (el) {
          el.scrollIntoView({ block: 'start', behavior: 'auto' });
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    lastScrollYRef.current = window.scrollY;
    return clearAutoHide;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail.id, chapter.number]);

  // Cancel auto-hide while a sheet or scrubber drag is active
  useEffect(() => {
    if (isAnySheetOpen || isScrubbing) {
      clearAutoHide();
    }
  }, [isAnySheetOpen, isScrubbing, clearAutoHide]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearAutoHide();
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
    };
  }, [clearAutoHide]);

  // Live engagement tracking while reading manga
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

  // Sync live reading progress to context + localStorage
  useEffect(() => {
    if (syncedChapterRef.current !== chapter.number) {
      syncedChapterRef.current = chapter.number;
      updateReadingProgress(
        detail.id,
        chapter.number,
        clampedInitialPage,
        totalPages,
        false,
        chapter.title
      );
      return;
    }
    updateReadingProgress(
      detail.id,
      chapter.number,
      currentPage,
      totalPages,
      false,
      chapter.title
    );
  }, [
    detail.id,
    chapter.number,
    chapter.title,
    clampedInitialPage,
    currentPage,
    totalPages,
    updateReadingProgress,
  ]);

  // Preload adjacent pages in RTL/LTR paged mode so page flips stay instant
  useEffect(() => {
    if (isVertical) {
      return;
    }
    const candidates = [currentPage - 2, currentPage, currentPage + 1];
    for (const idx of candidates) {
      const candidate = pages[idx];
      if (candidate) {
        const img = new Image();
        img.src = candidate.src;
      }
    }
  }, [isVertical, currentPage, pages]);

  // Sync Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Track active page via IntersectionObserver in Vertical Scroll mode
  useEffect(() => {
    if (!isVertical || !verticalStackRef.current) {
      return;
    }
    const pageEls = Array.from(
      verticalStackRef.current.querySelectorAll<HTMLElement>('[data-reader-page]')
    );
    if (pageEls.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (isUserScrollingToPageRef.current) {
          return;
        }
        let bestPage: number | null = null;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const num = Number(entry.target.getAttribute('data-reader-page'));
            if (Number.isFinite(num) && num >= 1) {
              bestRatio = entry.intersectionRatio;
              bestPage = num;
            }
          }
        }
        if (bestPage !== null) {
          setCurrentPage(bestPage);
          if (!isScrubbing) {
            setScrubValue(bestPage);
          }
        }
      },
      {
        rootMargin: '-36% 0px -36% 0px',
        threshold: [0.01, 0.25, 0.5, 0.75],
      }
    );

    for (const el of pageEls) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [isVertical, detail.id, chapter.number, totalPages, isScrubbing]);

  // Auto-hide HUD when scrolling downward more than ~80px in Vertical mode
  useEffect(() => {
    if (!isVertical) {
      return;
    }
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollYRef.current;
      if (delta > 80 && !isAnySheetOpen && !isScrubbing) {
        clearAutoHide();
        setHudVisible(false);
        lastScrollYRef.current = y;
      } else if (delta < -140) {
        lastScrollYRef.current = y;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isVertical, isAnySheetOpen, isScrubbing, clearAutoHide]);

  const jumpToPage = useCallback(
    (targetPage: number, smooth = true) => {
      const safe = Math.max(1, Math.min(totalPages, targetPage));
      setShowEndCard(false);
      setZoomState({ page: null, origin: '50% 50%' });
      setCurrentPage(safe);
      setScrubValue(safe);

      if (isVertical) {
        isUserScrollingToPageRef.current = true;
        if (programmaticScrollTimerRef.current !== null) {
          window.clearTimeout(programmaticScrollTimerRef.current);
        }
        const el = verticalStackRef.current?.querySelector<HTMLElement>(
          `[data-reader-page="${safe}"]`
        );
        if (el) {
          el.scrollIntoView({
            block: 'start',
            behavior: smooth ? 'smooth' : 'auto',
          });
        }
        programmaticScrollTimerRef.current = window.setTimeout(() => {
          isUserScrollingToPageRef.current = false;
        }, 420);
      }
    },
    [isVertical, totalPages]
  );

  const stepPage = useCallback(
    (direction: 'next' | 'prev') => {
      if (isVertical) {
        return;
      }
      setZoomState({ page: null, origin: '50% 50%' });
      setSlideDir(direction);

      if (direction === 'next') {
        if (showEndCard) {
          return;
        }
        if (currentPage >= totalPages) {
          setShowEndCard(true);
          updateReadingProgress(
            detail.id,
            chapter.number,
            totalPages,
            totalPages,
            true,
            chapter.title
          );
          return;
        }
        const next = currentPage + 1;
        setCurrentPage(next);
        setScrubValue(next);
      } else {
        if (showEndCard) {
          setShowEndCard(false);
          setCurrentPage(totalPages);
          setScrubValue(totalPages);
          return;
        }
        if (currentPage <= 1) {
          return;
        }
        const prev = currentPage - 1;
        setCurrentPage(prev);
        setScrubValue(prev);
      }
    },
    [
      isVertical,
      showEndCard,
      currentPage,
      totalPages,
      detail.id,
      chapter.number,
      chapter.title,
      updateReadingProgress,
    ]
  );

  const handleOpenChapter = useCallback(
    (target: MangaChapter) => {
      openReader(detail.id, target.number, 1);
    },
    [openReader, detail.id]
  );

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen unavailable', { variant: 'warning' });
    }
  }, [showToast]);

  const handleCycleMode = useCallback(() => {
    const nextMode = cycleReaderMode(readerSettings.mode);
    updateReaderSettings({ mode: nextMode });
    setShowEndCard(false);
    setZoomState({ page: null, origin: '50% 50%' });
    showToast(getReaderModeLabel(nextMode));
  }, [readerSettings.mode, updateReaderSettings, showToast]);

  const handleToggleBookmark = useCallback(() => {
    if (!isSaved) {
      setPopKey((k) => k + 1);
    }
    toggleSave(detail.id);
    showToast(isSaved ? 'Removed from bookmarks' : 'Saved to bookmarks');
  }, [isSaved, toggleSave, detail.id, showToast]);

  const handleUpdateSettings = useCallback(
    (partial: Partial<ReaderSettings>) => {
      updateReaderSettings(partial);
      if (partial.mode) {
        setShowEndCard(false);
        setZoomState({ page: null, origin: '50% 50%' });
      }
    },
    [updateReaderSettings]
  );

  // Desktop Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping) {
        return;
      }

      if (e.key === 'Escape') {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else if (isChaptersOpen) {
          setIsChaptersOpen(false);
        } else {
          goBack();
        }
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 's') {
        e.preventDefault();
        setIsChaptersOpen(false);
        setIsSettingsOpen((v) => !v);
        return;
      }
      if (lower === 'c') {
        e.preventDefault();
        setIsSettingsOpen(false);
        setIsChaptersOpen((v) => !v);
        return;
      }
      if (lower === 'h') {
        e.preventDefault();
        clearAutoHide();
        setHudVisible((v) => !v);
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        void handleToggleFullscreen();
        return;
      }

      if (isAnySheetOpen) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (isVertical) {
          if (prevChapter) {
            handleOpenChapter(prevChapter);
          }
        } else {
          stepPage(isRTL ? 'next' : 'prev');
        }
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (isVertical) {
          if (nextChapter) {
            handleOpenChapter(nextChapter);
          }
        } else {
          stepPage(isRTL ? 'prev' : 'next');
        }
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        if (isVertical) {
          window.scrollBy({
            top: Math.round(window.innerHeight * 0.85),
            behavior: 'smooth',
          });
        } else {
          stepPage('next');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isSettingsOpen,
    isChaptersOpen,
    isAnySheetOpen,
    isVertical,
    isRTL,
    prevChapter,
    nextChapter,
    goBack,
    clearAutoHide,
    handleToggleFullscreen,
    handleOpenChapter,
    stepPage,
  ]);

  // Unified Tap Handler: Double-tap zoom (1x <-> 1.85x) + 3-zone single tap
  const handleCanvasClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, a, input, [role="dialog"]')) {
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const pageEl = target.closest<HTMLElement>('[data-reader-page]');
      const tappedPage = pageEl
        ? Number(pageEl.getAttribute('data-reader-page')) || currentPage
        : currentPage;

      const now = performance.now();
      const last = lastTapRef.current;
      const isDoubleTap =
        now - last.time < DOUBLE_TAP_WINDOW_MS &&
        Math.hypot(e.clientX - last.x, e.clientY - last.y) < 34;

      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY, page: tappedPage };

      if (isDoubleTap) {
        if (tapTimerRef.current !== null) {
          window.clearTimeout(tapTimerRef.current);
          tapTimerRef.current = null;
        }
        setZoomState((prev) => {
          if (prev.page === tappedPage) {
            return { page: null, origin: '50% 50%' };
          }
          const originX = pageEl
            ? Math.max(
                0,
                Math.min(
                  100,
                  ((e.clientX - pageEl.getBoundingClientRect().left) /
                    Math.max(1, pageEl.getBoundingClientRect().width)) *
                    100
                )
              )
            : 50;
          const originY = pageEl
            ? Math.max(
                0,
                Math.min(
                  100,
                  ((e.clientY - pageEl.getBoundingClientRect().top) /
                    Math.max(1, pageEl.getBoundingClientRect().height)) *
                    100
                )
              )
            : 50;
          return {
            page: tappedPage,
            origin: `${originX.toFixed(1)}% ${originY.toFixed(1)}%`,
          };
        });
        return;
      }

      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      tapTimerRef.current = window.setTimeout(() => {
        tapTimerRef.current = null;
        if (zoomState.page !== null) {
          // When zoomed, center tap toggles HUD cleanly without turning pages
          if (relX >= 0.3 && relX <= 0.7) {
            clearAutoHide();
            setHudVisible((v) => !v);
          }
          return;
        }

        if (isVertical || showEndCard) {
          clearAutoHide();
          setHudVisible((v) => !v);
          lastScrollYRef.current = window.scrollY;
          return;
        }

        // Paged 3-zone tap navigation: Center 40% toggles HUD; edges turn pages
        if (relX < 0.3) {
          stepPage(isRTL ? 'next' : 'prev');
        } else if (relX > 0.7) {
          stepPage(isRTL ? 'prev' : 'next');
        } else {
          clearAutoHide();
          setHudVisible((v) => !v);
        }
      }, DOUBLE_TAP_WINDOW_MS);
    },
    [
      currentPage,
      zoomState.page,
      isVertical,
      showEndCard,
      isRTL,
      clearAutoHide,
      stepPage,
    ]
  );

  // Horizontal touch swipe for RTL / LTR paged modes
  const handleTouchStart = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => {
      if (isVertical || zoomState.page !== null || e.touches.length !== 1) {
        swipeRef.current.active = false;
        return;
      }
      const touch = e.touches[0];
      swipeRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        active: true,
      };
    },
    [isVertical, zoomState.page]
  );

  const handleTouchEnd = useCallback(
    (e: ReactTouchEvent<HTMLDivElement>) => {
      if (!swipeRef.current.active || e.changedTouches.length !== 1) {
        return;
      }
      const touch = e.changedTouches[0];
      const dx = touch.clientX - swipeRef.current.startX;
      const dy = touch.clientY - swipeRef.current.startY;
      swipeRef.current.active = false;

      if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.2) {
        return;
      }
      if (dx > 0) {
        // Swipe right
        stepPage(isRTL ? 'next' : 'prev');
      } else {
        // Swipe left
        stepPage(isRTL ? 'prev' : 'next');
      }
    },
    [isRTL, stepPage]
  );

  // Scrubber slider values (naturally inverted in RTL so right = Page 1, left = Last Page)
  const displayPage = isScrubbing ? scrubValue : currentPage;
  const sliderMin = 1;
  const sliderMax = Math.max(1, totalPages);
  const progressRatio =
    sliderMax > 1 ? (displayPage - 1) / (sliderMax - 1) : 1;
  const progressPct = Math.max(0, Math.min(100, (currentPage / totalPages) * 100));
  const rawSliderValue = isRTL ? sliderMax + 1 - displayPage : displayPage;
  const thumbPct = progressRatio * 100;
  const bubbleLeftPct = isRTL ? 100 - thumbPct : thumbPct;

  const sliderBackground = isRTL
    ? `linear-gradient(to left, #C88A55 0%, #C88A55 ${thumbPct}%, ${tokens.hudTrack} ${thumbPct}%, ${tokens.hudTrack} 100%)`
    : `linear-gradient(to right, #C88A55 0%, #C88A55 ${thumbPct}%, ${tokens.hudTrack} ${thumbPct}%, ${tokens.hudTrack} 100%)`;

  const dimOpacity = Math.max(0, Math.min(0.45, (100 - readerSettings.brightness) / 100));
  const columnMaxWidth = `${readerSettings.desktopWidth}px`;
  const activePageItem = pages[currentPage - 1] ?? pages[0];
  const slideOffset = isRTL
    ? slideDir === 'next'
      ? '-12px'
      : '12px'
    : slideDir === 'next'
      ? '12px'
      : '-12px';

  const ModeIcon = isVertical ? ScrollText : BookOpen;

  return (
    <div
      data-reader-canvas={readerSettings.canvas}
      data-reader-mode={readerSettings.mode}
      className="relative min-h-dvh w-full overflow-x-clip"
      style={
        {
          backgroundColor: tokens.bg,
          color: tokens.text,
          '--reader-thumb-border': tokens.isLight ? '#FFFFFF' : '#141413',
          transition: 'background-color 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        } as CSSProperties
      }
    >
      {/* ================= TOP FLOATING FROSTED PILL BAR ================= */}
      <header
        data-hud-visible={hudVisible ? 'true' : 'false'}
        className="fixed inset-x-3 z-[45] mx-auto flex h-[56px] max-w-[680px] items-center gap-1.5 rounded-[20px] px-2"
        style={{
          top: 'calc(10px + env(safe-area-inset-top))',
          backgroundColor: tokens.hudBg,
          border: `1px solid ${tokens.hudBorder}`,
          boxShadow: tokens.hudShadow,
          backdropFilter: 'blur(22px) saturate(150%)',
          WebkitBackdropFilter: 'blur(22px) saturate(150%)',
          transform: hudVisible ? 'translateY(0)' : 'translateY(-135%)',
          opacity: hudVisible ? 1 : 0,
          pointerEvents: hudVisible ? 'auto' : 'none',
          transition:
            'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, background-color 220ms ease',
        }}
      >
        <button
          type="button"
          onClick={goBack}
          aria-label="Back to series"
          className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-transparent border-none active:scale-[0.92] transition-transform hover:opacity-80"
          style={{ color: tokens.hudText }}
        >
          <ArrowLeft size={20} strokeWidth={2.1} aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 pr-1">
          <p
            className="truncate text-[14.5px] font-bold leading-[1.18] tracking-[-0.018em]"
            style={{ color: tokens.hudText }}
          >
            {detail.title}
          </p>
          <p
            className="mt-0.5 truncate text-[12px] font-semibold leading-none tabular-nums select-none"
            style={{ color: tokens.hudMuted }}
          >
            {chapter.label}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 pr-0.5">
          {/* Synced Bookmark Toggle (no circle ring) */}
          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove bookmark' : 'Save bookmark'}
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-transform hover:opacity-80"
            style={{ color: isSaved ? '#C88A55' : tokens.hudText }}
          >
            <span
              key={`reader-bm-${popKey}`}
              className={isSaved && popKey > 0 ? 'koma-bookmark-pop inline-flex' : 'inline-flex'}
            >
              <Bookmark
                size={19}
                strokeWidth={2}
                fill={isSaved ? '#C88A55' : 'none'}
                stroke={isSaved ? '#C88A55' : 'currentColor'}
                aria-hidden="true"
              />
            </span>
          </button>

          {/* Reader Settings Gear */}
          <button
            type="button"
            onClick={() => {
              setIsChaptersOpen(false);
              setIsSettingsOpen(true);
            }}
            aria-label="Reader settings"
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-transform hover:opacity-80"
            style={{ color: tokens.hudText }}
          >
            <Settings size={19} strokeWidth={2} aria-hidden="true" />
          </button>

          {/* Fullscreen Toggle — Desktop (>= 1024px) ONLY */}
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden lg:inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-transform hover:opacity-80"
            style={{ color: tokens.hudText }}
          >
            {isFullscreen ? (
              <Minimize2 size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Maximize2 size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* ================= READER ARTWORK CANVAS ================= */}
      <div
        onClick={handleCanvasClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative w-full ${
          isVertical
            ? 'min-h-dvh pb-8'
            : 'flex min-h-dvh items-center justify-center'
        }`}
      >
        {isVertical ? (
          <div className="mx-auto w-full">
            <div
              ref={verticalStackRef}
              className={`mx-auto flex w-full flex-col ${
                readerSettings.seamlessScroll ? 'gap-0' : 'gap-[14px] py-3 px-2 sm:px-0'
              }`}
              style={{
                maxWidth:
                  readerSettings.fitMode === 'screen'
                    ? '560px'
                    : `min(100%, ${columnMaxWidth})`,
              }}
            >
              {pages.map((page) => (
                <ReaderPageView
                  key={`${chapter.id}-p-${page.index}`}
                  page={page}
                  totalPages={totalPages}
                  fitMode={readerSettings.fitMode}
                  isPagedMode={false}
                  isLightCanvas={tokens.isLight}
                  isSeamless={readerSettings.seamlessScroll}
                  isZoomed={zoomState.page === page.index}
                  zoomOrigin={zoomState.origin}
                  eager={page.index <= 3}
                />
              ))}
            </div>

            <div className="pt-4 pb-12">
              <ReaderEndCard
                chapter={chapter}
                nextChapter={nextChapter}
                canvas={readerSettings.canvas}
                savedRating={savedChapterRating}
                onRateChapter={(stars) =>
                  rateChapter(detail.id, chapter.number, stars)
                }
                onNextChapter={() => {
                  if (nextChapter) {
                    handleOpenChapter(nextChapter);
                  }
                }}
                onBackToSeries={goBack}
              />
            </div>
          </div>
        ) : showEndCard ? (
          <div className="flex w-full flex-col items-center justify-center py-14">
            <ReaderEndCard
              chapter={chapter}
              nextChapter={nextChapter}
              canvas={readerSettings.canvas}
              savedRating={savedChapterRating}
              onRateChapter={(stars) =>
                rateChapter(detail.id, chapter.number, stars)
              }
              onNextChapter={() => {
                if (nextChapter) {
                  handleOpenChapter(nextChapter);
                }
              }}
              onBackToSeries={goBack}
            />
            <button
              type="button"
              onClick={() => stepPage('prev')}
              className="mt-1 inline-flex items-center gap-1 bg-transparent border-none px-3 py-1.5 text-[12.5px] font-semibold hover:opacity-80"
              style={{ color: tokens.textMuted }}
            >
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Return to Page {totalPages}</span>
            </button>
          </div>
        ) : totalPages === 0 || !activePageItem ? (
          <div className="mx-auto w-full max-w-[520px] py-16">
            <EmptyState
              compact
              icon={<BookOpen size={22} strokeWidth={1.85} />}
              title="Chapter pages unavailable"
              description="This chapter does not have readable pages loaded yet."
              actionLabel="Back to Series"
              onAction={goBack}
            />
          </div>
        ) : (
          <div
            className="mx-auto flex w-full items-center justify-center"
            style={{
              maxWidth:
                readerSettings.fitMode === 'screen'
                  ? '100%'
                  : `min(100%, ${columnMaxWidth})`,
            }}
          >
            <ReaderPageView
              key={`${chapter.id}-paged-${activePageItem.index}`}
              page={activePageItem}
              totalPages={totalPages}
              fitMode={readerSettings.fitMode}
              isPagedMode
              isLightCanvas={tokens.isLight}
              isSeamless={readerSettings.seamlessScroll}
              isZoomed={zoomState.page === activePageItem.index}
              zoomOrigin={zoomState.origin}
              eager
              slideOffset={slideOffset}
            />
          </div>
        )}
      </div>

      {/* ================= LIVE EYE-COMFORT OVERLAYS (BELOW HUD & SHEETS) ================= */}
      {readerSettings.warmSepia && (
        <div
          aria-hidden="true"
          data-testid="reader-sepia-overlay"
          className="pointer-events-none fixed inset-0 z-[30]"
          style={{
            backgroundColor: 'rgba(215, 145, 70, 0.14)',
            mixBlendMode: 'multiply',
          }}
        />
      )}

      {dimOpacity > 0 && (
        <div
          aria-hidden="true"
          data-testid="reader-brightness-overlay"
          className="pointer-events-none fixed inset-0 z-[31]"
          style={{
            backgroundColor: '#000000',
            opacity: dimOpacity,
          }}
        />
      )}

      {/* ================= MINI PAGE INDICATOR & 2px PROGRESS HAIRLINE ================= */}
      {!hudVisible && readerSettings.miniIndicator && !showEndCard && (
        <>
          <div
            data-testid="reader-mini-indicator"
            className="pointer-events-none fixed z-[40] rounded-full px-[10px] py-[4px] text-[11px] font-semibold leading-none tabular-nums"
            style={{
              bottom: 'calc(12px + env(safe-area-inset-bottom))',
              right: '12px',
              backgroundColor: 'rgba(14, 14, 13, 0.68)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              color: 'rgba(247, 246, 243, 0.85)',
            }}
          >
            {currentPage} / {totalPages}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-[40] h-[2px]"
            style={{ backgroundColor: 'rgba(200, 138, 85, 0.18)' }}
          >
            <div
              className="h-full"
              style={{
                width: `${progressPct}%`,
                backgroundColor: '#C88A55',
                transition: 'width 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        </>
      )}

      {/* ================= BOTTOM FLOATING FROSTED CONTROL DOCK ================= */}
      <div
        data-hud-visible={hudVisible ? 'true' : 'false'}
        className="fixed inset-x-3 z-[45] mx-auto max-w-[560px] rounded-[22px] px-4 pt-3 pb-2.5"
        style={{
          bottom: 'calc(12px + env(safe-area-inset-bottom))',
          backgroundColor: tokens.hudBg,
          border: `1px solid ${tokens.hudBorder}`,
          boxShadow: tokens.hudShadow,
          backdropFilter: 'blur(22px) saturate(150%)',
          WebkitBackdropFilter: 'blur(22px) saturate(150%)',
          transform: hudVisible ? 'translateY(0)' : 'translateY(140%)',
          opacity: hudVisible ? 1 : 0,
          pointerEvents: hudVisible ? 'auto' : 'none',
          transition:
            'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, background-color 220ms ease',
        }}
      >
        {/* Row 1: Warm Caramel Page Scrubber Slider + Live Floating Drag Bubble */}
        <div className="relative flex h-[22px] items-center">
          {isScrubbing && (
            <div
              className="pointer-events-none absolute -top-[34px] -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums"
              style={{
                left: `clamp(32px, ${bubbleLeftPct}%, calc(100% - 32px))`,
                backgroundColor: '#C88A55',
                color: '#141413',
                boxShadow: '0 6px 16px rgba(0,0,0,0.38)',
              }}
            >
              Page {scrubValue}
            </div>
          )}

          <input
            type="range"
            aria-label="Page scrubber"
            min={sliderMin}
            max={sliderMax}
            step={1}
            value={rawSliderValue}
            onPointerDown={() => {
              setIsScrubbing(true);
              setScrubValue(currentPage);
            }}
            onPointerUp={() => {
              setIsScrubbing(false);
              jumpToPage(scrubValue, isVertical);
            }}
            onPointerCancel={() => setIsScrubbing(false)}
            onTouchStart={() => {
              setIsScrubbing(true);
              setScrubValue(currentPage);
            }}
            onTouchEnd={() => {
              setIsScrubbing(false);
              jumpToPage(scrubValue, isVertical);
            }}
            onChange={(e) => {
              const raw = Number(e.target.value);
              const mapped = isRTL ? sliderMax + 1 - raw : raw;
              setScrubValue(mapped);
              jumpToPage(mapped, false);
            }}
            className="koma-reader-slider w-full"
            style={{ background: sliderBackground }}
          />
        </div>

        {/* Row 2: 5-Control Action Strip */}
        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!prevChapter}
            onClick={() => prevChapter && handleOpenChapter(prevChapter)}
            aria-label={
              prevChapter ? `Previous chapter (${prevChapter.label})` : 'No previous chapter'
            }
            className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-all disabled:opacity-30 disabled:pointer-events-none"
            style={{ color: tokens.hudText }}
          >
            <ChevronLeft size={20} strokeWidth={2.1} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSettingsOpen(false);
              setIsChaptersOpen(true);
            }}
            aria-label="Open chapter list"
            className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-transform hover:opacity-80"
            style={{ color: tokens.hudText }}
          >
            <List size={19} strokeWidth={2} aria-hidden="true" />
          </button>

          <span
            data-testid="reader-page-counter"
            className="min-w-[68px] text-center text-[12.5px] font-semibold tabular-nums"
            style={{ color: tokens.hudText }}
          >
            {displayPage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={handleCycleMode}
            aria-label={`Switch reading mode, currently ${getReaderModeLabel(readerSettings.mode)}`}
            title={getReaderModeLabel(readerSettings.mode)}
            className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-transform hover:opacity-80"
            style={{ color: tokens.hudText }}
          >
            <ModeIcon size={18} strokeWidth={2} aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!nextChapter}
            onClick={() => nextChapter && handleOpenChapter(nextChapter)}
            aria-label={
              nextChapter ? `Next chapter (${nextChapter.label})` : 'No next chapter'
            }
            className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-all disabled:opacity-30 disabled:pointer-events-none"
            style={{ color: tokens.hudText }}
          >
            <ChevronRight size={20} strokeWidth={2.1} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* ================= DRAGGABLE READER SETTINGS SHEET ================= */}
      <ReaderSettingsSheet
        isOpen={isSettingsOpen}
        settings={readerSettings}
        onUpdate={handleUpdateSettings}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* ================= DRAGGABLE CHAPTER SWITCHER SHEET ================= */}
      <ReaderChapterSheet
        isOpen={isChaptersOpen}
        chapters={detail.chapters}
        currentChapterNumber={chapter.number}
        currentPage={currentPage}
        totalPages={totalPages}
        fallbackLastReadChapter={detail.lastReadChapter}
        progress={seriesProgress}
        canvas={readerSettings.canvas}
        onSelectChapter={handleOpenChapter}
        onClose={() => setIsChaptersOpen(false)}
      />
    </div>
  );
}
