import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Library,
  MinusCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  type Shelf,
  type UpdateShelfPatch,
  formatShelfCountLabel,
  formatShelfRelativeTime,
} from '../../data/shelves';
import { useKoma } from '../../context/KomaContext';
import type { CatalogSeries } from '../../types/manga';
import { DeleteShelfModal } from '../library/DeleteShelfModal';
import { ShelfCoverVisual } from '../library/ShelfCoverVisual';
import { ShelfEditorSheet } from '../library/ShelfEditorSheet';

interface ShelfDetailPageProps {
  shelf: Shelf;
}

/**
 * Dedicated open-canvas Shelf Detail Page:
 * - Hides Mobile Bottom Dock (full-screen focus)
 * - Fixed morphing top bar with single '⋯' (NO duplicate Edit/Delete icons)
 * - Toggleable Remove Mode revealing frosted '×' ONLY when ON
 * - Direct-to-Explore '+ Add Manga' flow
 */
export function ShelfDetailPage({ shelf }: ShelfDetailPageProps) {
  const {
    theme,
    catalogMap,
    goBack,
    openMangaDetail,
    openLibraryWithTab,
    editShelf,
    removeShelf,
    toggleShelfFavoriteById,
    removeMangaFromShelfById,
    restoreMangaToShelfById,
    startAddToShelfFlow,
    trackShelfVisit,
    trackShelfTime,
    showToast,
    acquireOverlayLock,
  } = useKoma();

  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isRemoveMode, setIsRemoveMode] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [isDescClamped, setIsDescClamped] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const desktopMenuRef = useRef<HTMLDivElement | null>(null);
  const descRef = useRef<HTMLParagraphElement | null>(null);

  const mangaItems = useMemo<CatalogSeries[]>(() => {
    const resolved: CatalogSeries[] = [];
    for (const id of shelf.mangaIds) {
      const found = catalogMap.get(id);
      if (found) resolved.push(found);
    }
    return resolved;
  }, [shelf.mangaIds, catalogMap]);

  // Ambient glow artwork derived from custom cover or first manga cover
  const glowCover = useMemo(() => {
    if ((shelf.coverMode === 'upload' || shelf.coverMode === 'preset') && shelf.customCover) {
      return shelf.customCover;
    }
    return mangaItems[0]?.cover ?? null;
  }, [shelf.coverMode, shelf.customCover, mangaItems]);

  // Exit Remove Mode automatically if shelf changes or becomes empty
  useEffect(() => {
    if (mangaItems.length === 0 && isRemoveMode) {
      setIsRemoveMode(false);
    }
  }, [mangaItems.length, isRemoveMode]);

  useEffect(() => {
    setIsRemoveMode(false);
    setMenuOpen(false);
    setDescExpanded(false);
  }, [shelf.id]);

  // Live engagement tracking for Shelf visits + dwell time
  useEffect(() => {
    trackShelfVisit(shelf.id);
    let lastTick = Date.now();
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const elapsedSec = Math.floor((now - lastTick) / 1000);
      if (elapsedSec > 0) {
        trackShelfTime(shelf.id, elapsedSec);
        lastTick = now;
      }
    }, 5000);
    return () => {
      window.clearInterval(intervalId);
      const elapsedSec = Math.floor((Date.now() - lastTick) / 1000);
      if (elapsedSec > 0) {
        trackShelfTime(shelf.id, elapsedSec);
      }
    };
  }, [shelf.id, trackShelfVisit, trackShelfTime]);

  // Measure whether description overflows 3 lines
  useEffect(() => {
    const el = descRef.current;
    if (!el || !shelf.description) {
      setIsDescClamped(false);
      return;
    }
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
    setIsDescClamped(el.scrollHeight > lh * 3 + 3);
  }, [shelf.description]);

  // Track scroll for morphing frosted top bar (cross-fades at 70px)
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY >= 70);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close overflow menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inMobile = menuRef.current?.contains(target) ?? false;
      const inDesktop = desktopMenuRef.current?.contains(target) ?? false;
      if (!inMobile && !inDesktop) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!isDeleteOpen) return;
    return acquireOverlayLock();
  }, [isDeleteOpen, acquireOverlayLock]);

  const handleSaveEdit = (shelfId: string, patch: UpdateShelfPatch) => {
    editShelf(shelfId, patch);
    showToast('Shelf updated', { variant: 'saved' });
  };

  const handleConfirmDelete = () => {
    const deletedName = shelf.name;
    setIsDeleteOpen(false);
    removeShelf(shelf.id);
    openLibraryWithTab('shelves');
    showToast(`Deleted ${deletedName}`, { variant: 'cleared' });
  };

  const handleRemoveManga = (series: CatalogSeries) => {
    const { removedIndex, prevUpdatedAt } = removeMangaFromShelfById(shelf.id, series.id);
    if (removedIndex === -1) return;
    showToast(`Removed from ${shelf.name}`, {
      variant: 'removed',
      onUndo: () => restoreMangaToShelfById(shelf.id, series.id, removedIndex, prevUpdatedAt),
    });
  };

  const handleToggleFavoriteShelf = () => {
    const nextFav = toggleShelfFavoriteById(shelf.id);
    showToast(
      nextFav ? 'Shelf marked as favorite' : 'Removed from favorite shelves',
      { variant: nextFav ? 'saved' : 'removed' }
    );
  };

  const countLabel = formatShelfCountLabel(mangaItems.length);
  const relTime = formatShelfRelativeTime(shelf.updatedAt);

  const frostedIconBtnStyle: React.CSSProperties = {
    backgroundColor:
      theme === 'light'
        ? 'rgba(255, 255, 255, 0.68)'
        : 'rgba(23, 23, 22, 0.68)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid var(--border-subtle)',
    color: 'var(--text-primary)',
  };

  const eyebrowColor = theme === 'light' ? '#9E6330' : '#C88A55';

  // Morphing Fixed Mobile Top Bar (portaled cleanly above page)
  const mobileTopBar =
    typeof document !== 'undefined'
      ? createPortal(
          <header
            data-scrolled={isScrolled ? 'true' : 'false'}
            className="koma-shelf-mobile-header fixed inset-x-0 top-0 z-40 lg:hidden"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            <div className="flex h-[54px] items-center justify-between gap-2 px-3.5">
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full active:scale-[0.92] transition-transform"
                style={frostedIconBtnStyle}
              >
                <ArrowLeft size={18} strokeWidth={2.15} aria-hidden="true" />
              </button>

              {/* Center — Cross-fades from PERSONAL SHELF eyebrow to bold Shelf Name on scroll */}
              <div className="relative flex min-w-0 flex-1 items-center justify-center px-1 h-[36px]">
                <span
                  aria-hidden={isScrolled}
                  className="pointer-events-none absolute inset-x-0 text-center text-[10.5px] font-bold uppercase tracking-[0.16em] whitespace-nowrap"
                  style={{
                    color: eyebrowColor,
                    opacity: isScrolled ? 0 : 1,
                    transform: isScrolled ? 'translateY(-4px)' : 'translateY(0)',
                    transition:
                      'opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  Personal Shelf
                </span>
                <p
                  aria-hidden={!isScrolled}
                  className="w-full truncate text-center text-[15px] font-bold tracking-[-0.02em]"
                  style={{
                    color: 'var(--text-primary)',
                    opacity: isScrolled ? 1 : 0,
                    transform: isScrolled ? 'translateY(0)' : 'translateY(5px)',
                    transition:
                      'opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {shelf.name}
                </p>
              </div>

              <div ref={menuRef} className="relative flex items-center gap-1.5 shrink-0">
                {isRemoveMode && (
                  <button
                    type="button"
                    onClick={() => setIsRemoveMode(false)}
                    className="inline-flex h-[32px] items-center rounded-full border-none px-3.5 text-[12.5px] font-bold active:scale-[0.95]"
                    style={{ backgroundColor: '#C88A55', color: '#141413' }}
                  >
                    Done
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Shelf options"
                  aria-expanded={menuOpen}
                  className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full active:scale-[0.92] transition-transform"
                  style={frostedIconBtnStyle}
                >
                  <MoreHorizontal size={19} strokeWidth={2.1} aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="koma-chapter-search-enter absolute top-[44px] right-0 z-50 w-[198px] overflow-hidden rounded-[16px] p-1.5"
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
                        handleToggleFavoriteShelf();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Star
                        size={15}
                        strokeWidth={1.9}
                        fill={shelf.isFavorite ? '#C88A55' : 'none'}
                        stroke={shelf.isFavorite ? '#C88A55' : 'currentColor'}
                        aria-hidden="true"
                      />
                      <span>{shelf.isFavorite ? 'Remove Favorite' : 'Favorite Shelf'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsEditOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Pencil size={15} strokeWidth={1.9} aria-hidden="true" />
                      <span>Edit Shelf</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      disabled={mangaItems.length === 0}
                      onClick={() => {
                        setMenuOpen(false);
                        setIsRemoveMode((prev) => !prev);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)] disabled:opacity-40"
                      style={{ color: isRemoveMode ? '#C88A55' : 'var(--text-primary)' }}
                    >
                      <MinusCircle size={15} strokeWidth={1.9} aria-hidden="true" />
                      <span>{isRemoveMode ? 'Done Removing' : 'Remove Manga'}</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setIsDeleteOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)]"
                      style={{ color: theme === 'light' ? '#B94A3E' : '#E07A6E' }}
                    >
                      <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                      <span>Delete Shelf</span>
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
      className="koma-page-enter relative min-h-dvh w-full overflow-x-clip pb-16 lg:pt-[64px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {mobileTopBar}

      {/* Seamless Soft-Blur Ambient Cover Banner / Empty Shelf Caramel Glow (ZERO horizontal seam!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[210px] overflow-hidden lg:top-[64px] lg:h-[250px]"
        style={{ zIndex: 0 }}
      >
        {glowCover ? (
          <img
            src={glowCover}
            alt=""
            className="h-full w-full object-cover object-center"
            style={{
              transform: 'scale(1.18)',
              filter: 'blur(22px) saturate(1.18)',
              opacity: theme === 'light' ? 0.34 : 0.42,
            }}
          />
        ) : (
          <div className="relative h-full w-full">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 85% 90% at 32% 18%, rgba(200, 138, 85, 0.16) 0%, rgba(200, 138, 85, 0.06) 46%, transparent 78%)',
              }}
            />
            <span
              className="koma-watermark absolute -top-2 right-3 text-[112px] lg:right-16 lg:text-[160px]"
              style={{ opacity: theme === 'light' ? 0.72 : 0.65 }}
            >
              コマ
            </span>
          </div>
        )}
        {/* Multi-stop dissolve extending bottom: -2px so zero horizontal cut/seam ever appears */}
        <div
          className="absolute inset-x-0 top-0"
          style={{
            bottom: '-2px',
            background:
              theme === 'light'
                ? 'linear-gradient(to bottom, color-mix(in srgb, var(--bg-canvas) 16%, transparent) 0%, color-mix(in srgb, var(--bg-canvas) 54%, transparent) 48%, color-mix(in srgb, var(--bg-canvas) 88%, transparent) 80%, var(--bg-canvas) 100%)'
                : 'linear-gradient(to bottom, color-mix(in srgb, var(--bg-canvas) 22%, transparent) 0%, color-mix(in srgb, var(--bg-canvas) 58%, transparent) 50%, color-mix(in srgb, var(--bg-canvas) 90%, transparent) 82%, var(--bg-canvas) 100%)',
          }}
        />
      </div>

      <div className="relative z-[2] mx-auto w-full max-w-[1320px] px-4 pt-[62px] sm:px-6 lg:px-8 lg:pt-4">
        {/* Desktop Top Action Row — Frosted Back + Centered Eyebrow + Single '⋯' / 'Done' */}
        <div className="mb-4 hidden lg:flex h-[48px] items-center justify-between gap-4">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-transform hover:opacity-85 active:scale-[0.97]"
            style={frostedIconBtnStyle}
          >
            <ArrowLeft size={16} strokeWidth={2.1} aria-hidden="true" />
            <span>Back to Shelves</span>
          </button>

          <span
            className="text-[10.5px] font-bold uppercase tracking-[0.16em]"
            style={{ color: eyebrowColor }}
          >
            Personal Shelf
          </span>

          <div ref={desktopMenuRef} className="relative flex items-center gap-2">
            {isRemoveMode && (
              <button
                type="button"
                onClick={() => setIsRemoveMode(false)}
                className="inline-flex h-[34px] items-center rounded-full border-none px-4 text-[12.5px] font-bold active:scale-[0.96]"
                style={{ backgroundColor: '#C88A55', color: '#141413' }}
              >
                Done
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Shelf options"
              aria-expanded={menuOpen}
              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full transition-transform hover:opacity-85 active:scale-[0.94]"
              style={frostedIconBtnStyle}
            >
              <MoreHorizontal size={19} strokeWidth={2.1} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="koma-chapter-search-enter absolute top-[44px] right-0 z-50 w-[198px] overflow-hidden rounded-[16px] p-1.5"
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
                    handleToggleFavoriteShelf();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Star
                    size={15}
                    strokeWidth={1.9}
                    fill={shelf.isFavorite ? '#C88A55' : 'none'}
                    stroke={shelf.isFavorite ? '#C88A55' : 'currentColor'}
                    aria-hidden="true"
                  />
                  <span>{shelf.isFavorite ? 'Remove Favorite' : 'Favorite Shelf'}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setIsEditOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Pencil size={15} strokeWidth={1.9} aria-hidden="true" />
                  <span>Edit Shelf</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={mangaItems.length === 0}
                  onClick={() => {
                    setMenuOpen(false);
                    setIsRemoveMode((prev) => !prev);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)] disabled:opacity-40"
                  style={{ color: isRemoveMode ? '#C88A55' : 'var(--text-primary)' }}
                >
                  <MinusCircle size={15} strokeWidth={1.9} aria-hidden="true" />
                  <span>{isRemoveMode ? 'Done Removing' : 'Remove Manga'}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setIsDeleteOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[11px] border-none bg-transparent px-3 py-2.5 text-left text-[13px] font-semibold hover:bg-[var(--bg-subtle)]"
                  style={{ color: theme === 'light' ? '#B94A3E' : '#E07A6E' }}
                >
                  <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
                  <span>Delete Shelf</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Open Asymmetric Hero Header (ZERO boxes, ZERO hairlines!) */}
        <section className="flex items-start gap-[18px] pt-1 pb-[6px] lg:gap-7">
          <ShelfCoverVisual shelf={shelf} catalogMap={catalogMap} size="lg" />

          <div className="min-w-0 flex-1 pt-0.5">
            <h1
              className="flex items-center gap-2 text-[22px] font-extrabold leading-[1.18] tracking-[-0.028em] lg:text-[32px]"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="truncate">{shelf.name}</span>
              {shelf.isFavorite && (
                <Star
                  size={17}
                  fill="#C88A55"
                  stroke="#C88A55"
                  className="shrink-0"
                  style={{ filter: 'drop-shadow(0 0 8px rgba(200, 138, 85, 0.55))' }}
                  aria-label="Favorited shelf"
                />
              )}
            </h1>

            {shelf.description.length > 0 && (
              <div className="mt-1.5">
                <p
                  ref={descRef}
                  className={`max-w-[56ch] text-[13.5px] leading-[1.5] lg:text-[14.5px] ${
                    descExpanded ? '' : 'line-clamp-3'
                  }`}
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {shelf.description}
                </p>
                {isDescClamped && !descExpanded && (
                  <button
                    type="button"
                    onClick={() => setDescExpanded(true)}
                    className="mt-0.5 bg-transparent border-none p-0 text-[12.5px] font-bold"
                    style={{ color: '#C88A55' }}
                  >
                    ...more
                  </button>
                )}
              </div>
            )}

            {/* Clean Meta Line (ZERO "Updated" word!) */}
            <p
              className="mt-2 text-[12px] tabular-nums lg:text-[13px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <span style={{ color: '#C88A55', fontWeight: 600 }}>
                {countLabel}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{relTime}</span>
            </p>

            {/* Single Primary Action Pill — Direct-to-Explore '+ Add Manga' */}
            <button
              type="button"
              onClick={() => startAddToShelfFlow(shelf.id)}
              className="mt-3.5 inline-flex h-[38px] items-center gap-1.5 rounded-full border-none px-[18px] text-[13px] font-bold whitespace-nowrap transition-transform active:scale-[0.96] hover:bg-[#B87A45]"
              style={{
                backgroundColor: '#C88A55',
                color: '#141413',
              }}
            >
              <Plus size={15} strokeWidth={2.6} aria-hidden="true" />
              <span>Add Manga</span>
            </button>
          </div>
        </section>

        {/* Calm Remove Mode Status Strip (visible ONLY when Remove Mode ON) */}
        {isRemoveMode && mangaItems.length > 0 && (
          <div className="koma-chapter-search-enter mt-5 flex items-center justify-between gap-3 rounded-full px-4 py-2"
            style={{
              backgroundColor: 'rgba(200, 138, 85, 0.12)',
            }}
          >
            <p
              className="text-[12.5px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Tap <span style={{ color: '#C88A55', fontWeight: 800 }}>×</span> on any series to remove
            </p>
            <button
              type="button"
              onClick={() => setIsRemoveMode(false)}
              className="shrink-0 bg-transparent border-none p-0 text-[12.5px] font-bold"
              style={{ color: '#C88A55' }}
            >
              Done
            </button>
          </div>
        )}

        {/* Open-Canvas Content Area (separated strictly by 24px vertical whitespace) */}
        <div className="mt-6">
          {mangaItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <span
                className="inline-flex h-[56px] w-[56px] items-center justify-center rounded-[16px]"
                style={{
                  border: '1.5px dashed var(--border-strong)',
                  color: '#C88A55',
                }}
                aria-hidden="true"
              >
                <Library size={24} strokeWidth={1.75} />
              </span>
              <h2
                className="mt-4 text-[18px] font-extrabold tracking-[-0.02em]"
                style={{ color: 'var(--text-primary)' }}
              >
                This shelf is empty
              </h2>
              <p
                className="mt-1.5 max-w-[30ch] text-[13.5px] leading-[1.5]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Browse Explore to add your favorite series.
              </p>
              <button
                type="button"
                onClick={() => startAddToShelfFlow(shelf.id)}
                className="mt-5 inline-flex h-[42px] items-center gap-1.5 rounded-full border-none px-5 text-[13.5px] font-bold transition-transform active:scale-[0.96] hover:bg-[#B87A45]"
                style={{
                  backgroundColor: '#C88A55',
                  color: '#141413',
                }}
              >
                <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
                <span>Add Manga</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
              {mangaItems.map((item) => (
                <article
                  key={item.id}
                  className="group relative aspect-[3/4] overflow-hidden rounded-[16px] active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    boxShadow: 'var(--shadow-card)',
                    transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isRemoveMode) {
                        openMangaDetail(item.id);
                      }
                    }}
                    aria-label={`${item.title}, rated ${item.rating.toFixed(1)}, ${item.latestChapter}`}
                    className="relative block h-full w-full border-none bg-transparent p-0 text-left"
                  >
                    <img
                      src={item.cover}
                      alt={item.title}
                      loading="lazy"
                      className="koma-card-img h-full w-full object-cover object-[center_18%]"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 koma-card-scrim"
                      aria-hidden="true"
                    />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 block p-[10px]">
                      <span className="block text-[13px] font-bold leading-[1.2] tracking-[-0.015em] text-white line-clamp-2">
                        {item.title}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-[10.5px] font-medium leading-none text-[#DCDAD5] tabular-nums">
                        <Star
                          size={9.5}
                          fill="#C88A55"
                          stroke="#C88A55"
                          aria-hidden="true"
                        />
                        <span>{item.rating.toFixed(1)}</span>
                        <span aria-hidden="true" className="text-white/45">
                          ·
                        </span>
                        <span>{item.latestChapter}</span>
                      </span>
                    </span>
                  </button>

                  {/* Remove '×' Button — STRICTLY hidden by default, shown ONLY in Remove Mode */}
                  {isRemoveMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveManga(item);
                      }}
                      aria-label={`Remove ${item.title} from ${shelf.name}`}
                      className="koma-remove-x-pop absolute top-[8px] right-[8px] z-[3] inline-flex h-[30px] w-[30px] items-center justify-center rounded-full active:scale-[0.88]"
                      style={{
                        backgroundColor: 'rgba(14, 14, 13, 0.72)',
                        backdropFilter: 'blur(8px)',
                        WebkitBackdropFilter: 'blur(8px)',
                        border: '1px solid rgba(255, 255, 255, 0.18)',
                        color: '#F7F6F3',
                      }}
                    >
                      <X size={15} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Shelf Bottom Sheet */}
      <ShelfEditorSheet
        isOpen={isEditOpen}
        mode="edit"
        initialShelf={shelf}
        onClose={() => setIsEditOpen(false)}
        onSaveEdit={handleSaveEdit}
      />

      {/* Delete Shelf Centered Confirmation Modal */}
      <DeleteShelfModal
        open={isDeleteOpen}
        shelfName={shelf.name}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
