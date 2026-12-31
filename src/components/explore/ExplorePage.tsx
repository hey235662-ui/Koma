import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Library, Search, SlidersHorizontal, X } from 'lucide-react';
import { EXPLORE_GENRE_CAPSULES } from '../../data/catalog';
import { useKoma } from '../../context/KomaContext';
import { komaApi, type QuickSearchChip } from '../../services/komaApi';
import type {
  ArtCapsuleItem,
  CatalogSeries,
  ExploreFilterState,
  ExploreGenre,
  ExploreShelfConfig,
  ExploreSort,
} from '../../types/manga';
import {
  buildExpandedShelfItems,
  buildGenreConceptItems,
  countActiveExploreFilters,
  filterAndSortCatalog,
  hasActiveExploreSearch,
  resolveShelfItems,
} from '../../utils/catalogHelpers';
import { ArtCapsule } from './ArtCapsule';
import { EditorialPageHeader } from '../common/EditorialPageHeader';
import { EmptyState } from '../common/EmptyState';
import { ExploreCard } from './ExploreCard';
import { ExploreFilterPanel } from './ExploreFilterPanel';
import { ExploreShelf } from './ExploreShelf';

const DEFAULT_FILTERS: ExploreFilterState = {
  format: 'All',
  genres: [],
  status: 'All',
  sortBy: 'popular',
  minRating: 0,
};

const SORT_LABELS: Record<ExploreSort, string> = {
  popular: 'Most Popular',
  top_rated: 'Top Rated',
  latest: 'Latest Updated',
  az: 'Alphabetical A–Z',
};

export function ExplorePage() {
  const {
    theme,
    savedIds,
    toggleSave,
    catalog,
    catalogMap,
    focusSearchSignal,
    navigateTo,
    openMangaDetail,
    pendingExploreGenre,
    clearPendingExploreGenre,
    pendingExploreConcept,
    clearPendingExploreConcept,
    acquireOverlayLock,
    shelves,
    addingToShelfId,
    toggleMangaInShelfById,
    finishAddToShelfFlow,
    showToast,
  } = useKoma();

  const exploreShelves = useMemo(() => komaApi.getExploreShelves(), []);
  const quickSearchChips = useMemo(() => komaApi.getQuickSearchChips(), []);

  const targetShelf = useMemo(
    () => (addingToShelfId ? shelves.find((s) => s.id === addingToShelfId) ?? null : null),
    [addingToShelfId, shelves]
  );

  const handleToggleMangaInTargetShelf = (mangaId: string) => {
    if (!targetShelf) return;
    const added = toggleMangaInShelfById(targetShelf.id, mangaId);
    showToast(
      added ? `Added to ${targetShelf.name}` : `Removed from ${targetShelf.name}`,
      { variant: added ? 'saved' : 'removed' }
    );
  };

  const shelfAddContext = targetShelf
    ? {
        shelfName: targetShelf.name,
        mangaIds: targetShelf.mangaIds,
        onToggleShelf: handleToggleMangaInTargetShelf,
      }
    : undefined;

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ExploreFilterState>(DEFAULT_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeGenreCap, setActiveGenreCap] = useState<string | null>(null);
  const [activeConcept, setActiveConcept] = useState<{
    id: string;
    eyebrow: string;
    title: string;
    items: CatalogSeries[];
  } | null>(null);
  const [conceptVisibleCount, setConceptVisibleCount] = useState(8);

  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Focus the visible search input when arriving from Home/Desktop header Search icon
  useEffect(() => {
    if (focusSearchSignal > 0) {
      const id = window.setTimeout(() => {
        const target =
          window.innerWidth >= 1024
            ? desktopSearchInputRef.current
            : mobileSearchInputRef.current;
        target?.focus({ preventScroll: true });
      }, 220);
      return () => window.clearTimeout(id);
    }
  }, [focusSearchSignal]);

  // Pre-select a genre filter when jumping in from a Detail Page genre chip
  useEffect(() => {
    if (pendingExploreGenre) {
      setActiveConcept(null);
      setActiveGenreCap(null);
      setQuery('');
      setFilters({
        ...DEFAULT_FILTERS,
        genres: [pendingExploreGenre.genre],
      });
      setIsFilterOpen(false);
      clearPendingExploreGenre();
    }
  }, [pendingExploreGenre, clearPendingExploreGenre]);

  // Open Explore directly in Focused 2-Column Concept Mode (Footer Rankings / Genre shortcuts) or reset cleanly
  useEffect(() => {
    if (!pendingExploreConcept) {
      return;
    }
    setQuery('');
    setFilters(DEFAULT_FILTERS);
    setIsFilterOpen(false);
    setConceptVisibleCount(8);

    if (pendingExploreConcept.kind === 'reset') {
      setActiveConcept(null);
      setActiveGenreCap(null);
      clearPendingExploreConcept();
      return;
    }

    if (pendingExploreConcept.kind === 'shelf') {
      const shelf = exploreShelves.find((s) => s.id === pendingExploreConcept.shelfId);
      if (shelf) {
        const items = buildExpandedShelfItems(shelf, catalog, catalogMap);
        setActiveGenreCap(null);
        setActiveConcept({
          id: shelf.id,
          eyebrow: shelf.eyebrow,
          title: shelf.title,
          items,
        });
      }
      clearPendingExploreConcept();
      return;
    }

    const genre = pendingExploreConcept.genre;
    const matchingShelf = exploreShelves.find((s) => s.genreTag === genre);
    const matchingCap = EXPLORE_GENRE_CAPSULES.find((c) => c.exploreGenre === genre);
    const items = matchingShelf
      ? buildExpandedShelfItems(matchingShelf, catalog, catalogMap)
      : buildGenreConceptItems(genre, catalog);
    setActiveGenreCap(matchingCap?.id ?? null);
    setActiveConcept({
      id: matchingShelf?.id ?? `genre-${genre.toLowerCase().replace(/\s+/g, '-')}`,
      eyebrow: matchingShelf?.eyebrow ?? 'GENRE SPOTLIGHT',
      title: matchingShelf?.title ?? genre,
      items,
    });
    clearPendingExploreConcept();
  }, [pendingExploreConcept, clearPendingExploreConcept, catalog, catalogMap, exploreShelves]);

  useEffect(() => {
    if (!isFilterOpen) {
      return;
    }
    return acquireOverlayLock();
  }, [isFilterOpen, acquireOverlayLock]);

  const isSearching = hasActiveExploreSearch(query, filters);
  const activeFilterCount = countActiveExploreFilters(filters);

  const searchResults = useMemo(
    () => (isSearching ? filterAndSortCatalog(catalog, query, filters) : []),
    [isSearching, catalog, query, filters]
  );

  const conceptFilteredItems = useMemo(() => {
    if (!activeConcept) return [];
    return isSearching
      ? filterAndSortCatalog(activeConcept.items, query, filters)
      : activeConcept.items;
  }, [activeConcept, isSearching, query, filters]);

  const visibleConceptItems = useMemo(
    () => conceptFilteredItems.slice(0, conceptVisibleCount),
    [conceptFilteredItems, conceptVisibleCount]
  );

  const resolvedShelves = useMemo(
    () =>
      exploreShelves
        .map((shelf) => ({
          ...shelf,
          items: resolveShelfItems(shelf, catalogMap),
        }))
        .filter((shelf) => shelf.items.length > 0),
    [exploreShelves, catalogMap]
  );

  const handleOpenShelfConcept = (shelf: ExploreShelfConfig) => {
    const items = buildExpandedShelfItems(shelf, catalog, catalogMap);
    setActiveGenreCap(null);
    setActiveConcept({
      id: shelf.id,
      eyebrow: shelf.eyebrow,
      title: shelf.title,
      items,
    });
    setConceptVisibleCount(8);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGenreCapsule = (capsule: ArtCapsuleItem) => {
    const matchingShelf = exploreShelves.find(
      (s) => s.id === capsule.targetSectionId
    );
    const items = matchingShelf
      ? buildExpandedShelfItems(matchingShelf, catalog, catalogMap)
      : capsule.exploreGenre
        ? buildGenreConceptItems(capsule.exploreGenre, catalog)
        : [];
    setActiveGenreCap(capsule.id);
    setActiveConcept({
      id: capsule.id,
      eyebrow: matchingShelf?.eyebrow ?? 'GENRE SPOTLIGHT',
      title: matchingShelf?.title ?? capsule.label,
      items,
    });
    setConceptVisibleCount(8);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitConcept = () => {
    setActiveConcept(null);
    setActiveGenreCap(null);
    setConceptVisibleCount(8);
  };

  const handleClearAll = () => {
    setQuery('');
    setFilters(DEFAULT_FILTERS);
    setIsFilterOpen(false);
  };

  const removeGenreFilter = (genre: ExploreGenre) => {
    setFilters((prev) => ({
      ...prev,
      genres: prev.genres.filter((g) => g !== genre),
    }));
  };

  const handleQuickChip = (chip: QuickSearchChip) => {
    if (chip.kind === 'status') {
      setQuery('');
      setFilters((prev) => ({ ...prev, status: chip.value }));
      return;
    }
    setQuery(chip.value);
  };

  return (
    <>
      {/* Floating Frosted Glass Capsule (visible ONLY when addingToShelfId is active) */}
      {targetShelf && (
        <div
          className="pointer-events-none fixed inset-x-4 top-[12px] z-50 flex justify-center lg:top-[76px]"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div
            role="status"
            aria-live="polite"
            className="koma-add-bar-enter pointer-events-auto flex w-full max-w-[520px] items-center gap-[10px] rounded-full"
            style={{
              padding: '7px 7px 7px 10px',
              background:
                theme === 'light'
                  ? 'rgba(255, 255, 255, 0.84)'
                  : 'rgba(24, 24, 23, 0.84)',
              backdropFilter:
                theme === 'light'
                  ? 'blur(22px) saturate(1.4)'
                  : 'blur(22px) saturate(1.3)',
              WebkitBackdropFilter:
                theme === 'light'
                  ? 'blur(22px) saturate(1.4)'
                  : 'blur(22px) saturate(1.3)',
              border:
                theme === 'light'
                  ? '1px solid rgba(255, 255, 255, 0.72)'
                  : '1px solid rgba(255, 255, 255, 0.11)',
              boxShadow:
                theme === 'light'
                  ? '0 10px 30px rgba(20, 20, 19, 0.10), 0 2px 8px rgba(20, 20, 19, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.8)'
                  : '0 14px 34px rgba(0, 0, 0, 0.52), 0 2px 10px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
            }}
          >
            <span
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'rgba(200, 138, 85, 0.15)',
                color: '#C88A55',
              }}
              aria-hidden="true"
            >
              <Library size={17} strokeWidth={1.9} />
            </span>

            <div className="min-w-0 flex-1">
              <p
                className="flex min-w-0 items-center gap-[5px] text-[13.5px] font-bold leading-[1.3]"
                style={{ color: 'var(--text-primary)' }}
              >
                <span className="truncate">{targetShelf.name}</span>
                <span
                  className="shrink-0 font-semibold tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  · {targetShelf.mangaIds.length}
                </span>
              </p>
              <p
                className="mt-[2px] truncate text-[9.5px] font-bold uppercase leading-[1.2] tracking-[0.11em]"
                style={{ color: '#C88A55' }}
              >
                <span className="hidden min-[390px]:inline">
                  Adding to Shelf · Tap +
                </span>
                <span className="min-[390px]:hidden">Adding to Shelf</span>
              </p>
            </div>

            <button
              type="button"
              onClick={finishAddToShelfFlow}
              className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-full border-none px-[20px] text-[13px] font-bold transition-transform hover:bg-[#B87A45] active:scale-[0.95]"
              style={{
                backgroundColor: '#C88A55',
                color: '#141413',
                boxShadow: '0 2px 8px rgba(200, 138, 85, 0.28)',
              }}
            >
              Done
            </button>
          </div>
        </div>
      )}

      <div
        className={`koma-page-enter koma-explore-safe-pb w-full ${
          targetShelf ? 'pt-[74px] lg:pt-[132px]' : 'lg:pt-[64px]'
        }`}
      >

      <EditorialPageHeader
        eyebrow="DISCOVER CATALOG"
        title="Explore"
        subtitle="Find your next favorite story."
        desktopSubtitle="Discover curated weekly shelves, fresh chapters, and timeless stories across every genre."
        metaItems={[
          komaApi.isDemoMode() ? '40+ Series' : `${catalog.length} Series`,
          '8 Genres',
          'Updated Daily',
        ]}
        searchPlaceholder="Search title, author, or genre…"
        searchAriaLabel="Search manga catalog"
        searchValue={query}
        onSearchChange={setQuery}
        onClearSearch={() => setQuery('')}
        onLogoClick={() => navigateTo('home')}
        mobileSearchRef={mobileSearchInputRef}
        desktopSearchRef={desktopSearchInputRef}
        action={{
          icon: <SlidersHorizontal size={18} strokeWidth={2} aria-hidden="true" />,
          ariaLabel: 'Open search filters',
          ariaExpanded: isFilterOpen,
          isActive: isFilterOpen,
          badgeCount: activeFilterCount,
          desktopLabel: 'Filter',
          onClick: () => setIsFilterOpen((open) => !open),
        }}
        desktopBottomSlot={
          quickSearchChips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[12px] font-medium mr-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Popular:
              </span>
              {quickSearchChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleQuickChip(chip)}
                  className="koma-quick-chip inline-flex h-[28px] items-center rounded-full px-3 text-[12px] font-medium active:scale-[0.96]"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {/* Draggable Filter Bottom Sheet (mobile) / Centered Modal (desktop) */}
      <ExploreFilterPanel
        isOpen={isFilterOpen}
        appliedFilters={filters}
        onApply={setFilters}
        onClose={() => setIsFilterOpen(false)}
      />

      {activeConcept ? (
        /* Focused 2-Column Concept Grid View (Shelf See all or Genre Capsule) */
        <section
          aria-label={activeConcept.title}
          className="koma-tab-settle mx-auto w-full max-w-[1380px] px-4 pt-5 pb-6 sm:px-6 lg:px-8"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p
                className="text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
                style={{ color: '#C88A55' }}
              >
                {activeConcept.eyebrow}
              </p>
              <h2
                className="mt-1.5 text-[22px] lg:text-[26px] font-extrabold leading-[1.15] tracking-[-0.025em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {activeConcept.title}
              </h2>
              <p
                className="mt-1 text-[12.5px] font-medium tabular-nums"
                style={{ color: 'var(--text-muted)' }}
              >
                {conceptFilteredItems.length}{' '}
                {conceptFilteredItems.length === 1 ? 'Series' : 'Series'}
                {isSearching ? ' matching' : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={handleExitConcept}
              className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full px-[14px] text-[12.5px] font-semibold transition-transform active:scale-[0.95]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Back</span>
            </button>
          </div>

          {isSearching && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[12px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Filtered inside {activeConcept.title}
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                className="bg-transparent border-none p-0 text-[12px] font-semibold hover:opacity-80"
                style={{ color: '#C88A55' }}
              >
                Clear search &amp; filters
              </button>
            </div>
          )}

          {visibleConceptItems.length > 0 ? (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
                {visibleConceptItems.map((item) => (
                  <ExploreCard
                    key={`concept-${activeConcept.id}-${item.id}`}
                    item={item}
                    isSaved={savedIds.includes(item.id)}
                    onToggleSave={toggleSave}
                    onSelect={(id) => openMangaDetail(id)}
                    variant="grid"
                    shelfAddMode={
                      shelfAddContext
                        ? {
                            shelfName: shelfAddContext.shelfName,
                            isInShelf: shelfAddContext.mangaIds.includes(item.id),
                            onToggleShelf: shelfAddContext.onToggleShelf,
                          }
                        : undefined
                    }
                  />
                ))}
              </div>

              {conceptVisibleCount < conceptFilteredItems.length && (
                <div className="mt-7 flex flex-col items-center gap-2">
                  <p
                    className="text-[12px] font-medium tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Showing {visibleConceptItems.length} of {conceptFilteredItems.length} series
                  </p>
                  <button
                    type="button"
                    onClick={() => setConceptVisibleCount((c) => c + 8)}
                    className="inline-flex h-[40px] items-center justify-center rounded-full px-6 text-[13px] font-bold transition-transform hover:bg-[#B87A45] active:scale-[0.96]"
                    style={{
                      backgroundColor: '#C88A55',
                      color: '#141413',
                      border: 'none',
                    }}
                  >
                    Load More
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              compact
              icon={<Search size={22} strokeWidth={1.85} />}
              title={`No matching series in ${activeConcept.title}`}
              description="Clear search or return to browse all shelves."
              actionLabel="Clear Filters"
              onAction={handleClearAll}
              secondaryActionLabel="All Shelves"
              onSecondaryAction={handleExitConcept}
            />
          )}
        </section>
      ) : isSearching ? (
        /* Live Search Results View */
        <section
          aria-label="Search results"
          className="mx-auto w-full max-w-[1380px] px-4 pt-5 sm:px-6 lg:px-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              className="text-[13.5px] font-semibold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {searchResults.length}{' '}
              {searchResults.length === 1 ? 'result' : 'results'}
              {query.trim().length > 0 ? ` for “${query.trim()}”` : ''}
            </p>
            <button
              type="button"
              onClick={handleClearAll}
              className="bg-transparent border-none p-0 text-[12.5px] font-semibold hover:opacity-80"
              style={{ color: 'var(--accent)' }}
            >
              Clear all
            </button>
          </div>

          {/* Active removable filter chips */}
          {activeFilterCount > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {filters.format !== 'All' && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, format: 'All' }))
                  }
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(200, 138, 85, 0.3)',
                  }}
                >
                  <span>{filters.format}</span>
                  <X size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              )}
              {filters.status !== 'All' && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, status: 'All' }))
                  }
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(200, 138, 85, 0.3)',
                  }}
                >
                  <span>{filters.status}</span>
                  <X size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              )}
              {filters.genres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => removeGenreFilter(genre)}
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(200, 138, 85, 0.3)',
                  }}
                >
                  <span>{genre}</span>
                  <X size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              ))}
              {filters.sortBy !== 'popular' && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, sortBy: 'popular' }))
                  }
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(200, 138, 85, 0.3)',
                  }}
                >
                  <span>Sort: {SORT_LABELS[filters.sortBy]}</span>
                  <X size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              )}
              {filters.minRating > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, minRating: 0 }))
                  }
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                    border: '1px solid rgba(200, 138, 85, 0.3)',
                  }}
                >
                  <span>{filters.minRating.toFixed(1)}+ ★</span>
                  <X size={12} strokeWidth={2.4} aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {searchResults.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
              {searchResults.map((item) => (
                <ExploreCard
                  key={`res-${item.id}`}
                  item={item}
                  isSaved={savedIds.includes(item.id)}
                  onToggleSave={toggleSave}
                  onSelect={(id) => openMangaDetail(id)}
                  variant="grid"
                  shelfAddMode={
                    shelfAddContext
                      ? {
                          shelfName: shelfAddContext.shelfName,
                          isInShelf: shelfAddContext.mangaIds.includes(item.id),
                          onToggleShelf: shelfAddContext.onToggleShelf,
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Search size={22} strokeWidth={1.85} />}
              title="No matching series found"
              description="Try another keyword or clear your active filters."
              actionLabel="Clear Search & Filters"
              onAction={handleClearAll}
            />
          )}
        </section>
      ) : (
        /* Browse Mode — Single-row 8 Genre ArtCapsules + 16 Distinct Shelves */
        <>
          <section
            aria-label="Jump to genre shelf"
            className="mx-auto w-full max-w-[1380px] pt-3 sm:pt-4"
          >
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto snap-x snap-proximity px-4 pb-1 sm:px-6 lg:gap-3 lg:px-8">
              {EXPLORE_GENRE_CAPSULES.map((capsule) => (
                <ArtCapsule
                  key={capsule.id}
                  item={capsule}
                  isActive={activeGenreCap === capsule.id}
                  onSelect={handleSelectGenreCapsule}
                />
              ))}
            </div>
          </section>

          <div className="pb-4">
            {resolvedShelves.length > 0 ? (
              resolvedShelves.map((shelf) => (
                <ExploreShelf
                  key={shelf.id}
                  id={shelf.id}
                  eyebrow={shelf.eyebrow}
                  title={shelf.title}
                  items={shelf.items}
                  savedIds={savedIds}
                  onToggleSave={toggleSave}
                  onSelectSeries={(id) => openMangaDetail(id)}
                  onSeeAll={() => handleOpenShelfConcept(shelf)}
                  shelfAddContext={shelfAddContext}
                />
              ))
            ) : (
              <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8">
                <EmptyState
                  icon={<Library size={22} strokeWidth={1.85} />}
                  title="Catalog is empty"
                  description="No series are loaded yet. Connect your API endpoint or switch back to demo mode."
                  actionLabel="Back to Home"
                  onAction={() => navigateTo('home', { instantTop: true })}
                />
              </div>
            )}
          </div>
        </>
      )}
      </div>
    </>
  );
}
