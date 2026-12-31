import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bookmark,
  Clock,
  Library,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import { rankMangaIdsByEngagement } from '../../data/engagement';
import { type CreateShelfInput, filterShelves } from '../../data/shelves';
import type { LibraryTab, ReadingHistoryEntry, SavedBookmarkEntry } from '../../types/manga';
import {
  buildRecommendedPicks,
  filterFavoriteSeries,
  filterHistoryEntries,
  filterRecommendedPicks,
  filterSavedSeries,
} from '../../utils/libraryHelpers';
import { EditorialPageHeader, type EditorialHeaderAction } from '../common/EditorialPageHeader';
import { ClearHistoryModal } from './ClearHistoryModal';
import { FavoritesTab } from './FavoritesTab';
import { HistoryTab } from './HistoryTab';
import { RecommendedTab } from './RecommendedTab';
import { SavedTab } from './SavedTab';
import { ShelfEditorSheet } from './ShelfEditorSheet';
import { ShelvesTab } from './ShelvesTab';

const LIBRARY_TABS: Array<{
  id: LibraryTab;
  label: string;
  Icon: typeof Sparkles;
}> = [
  { id: 'recommended', label: 'Recommended', Icon: Sparkles },
  { id: 'favorites', label: 'Favorites', Icon: Star },
  { id: 'saved', label: 'Saved', Icon: Bookmark },
  { id: 'shelves', label: 'Shelves', Icon: Library },
  { id: 'history', label: 'History', Icon: Clock },
];

export function LibraryPage() {
  const {
    catalog,
    catalogMap,
    favoriteMangaIds,
    removeFavoriteManga,
    restoreFavoriteManga,
    engagement,
    savedEntries,
    removeSavedBookmark,
    restoreSavedBookmark,
    readingHistory,
    clearReadingHistory,
    chapterRatings,
    shelves,
    createNewShelf,
    openShelfDetail,
    navigateTo,
    openMangaDetail,
    openReader,
    showToast,
    resetDockVisibility,
    acquireOverlayLock,
    pendingLibraryTab,
    clearPendingLibraryTab,
  } = useKoma();

  const [activeTab, setActiveTab] = useState<LibraryTab>('recommended');
  const [searchQuery, setSearchQuery] = useState('');
  const [favSortOrder, setFavSortOrder] = useState<'engaged' | 'added'>('engaged');
  const [savedSortOrder, setSavedSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [recShuffleOffset, setRecShuffleOffset] = useState(0);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isCreateShelfOpen, setIsCreateShelfOpen] = useState(false);

  useEffect(() => {
    resetDockVisibility();
  }, [activeTab, resetDockVisibility]);

  useEffect(() => {
    if (!pendingLibraryTab) {
      return;
    }
    setActiveTab(pendingLibraryTab.tab);
    resetDockVisibility();
    clearPendingLibraryTab();
  }, [pendingLibraryTab, clearPendingLibraryTab, resetDockVisibility]);

  useEffect(() => {
    if (!isClearModalOpen) {
      return;
    }
    return acquireOverlayLock();
  }, [isClearModalOpen, acquireOverlayLock]);

  const recommended = useMemo(
    () =>
      buildRecommendedPicks(
        catalog,
        savedEntries,
        readingHistory,
        5,
        10,
        shelves,
        favoriteMangaIds
      ),
    [catalog, savedEntries, readingHistory, shelves, favoriteMangaIds]
  );

  const rotatedSpotlight = useMemo(() => {
    const list = recommended.spotlight;
    if (list.length <= 1 || recShuffleOffset === 0) {
      return list;
    }
    const shift = recShuffleOffset % list.length;
    return [...list.slice(shift), ...list.slice(0, shift)];
  }, [recommended.spotlight, recShuffleOffset]);

  const visibleSpotlight = useMemo(
    () => filterRecommendedPicks(rotatedSpotlight, searchQuery),
    [rotatedSpotlight, searchQuery]
  );

  const visibleGrid = useMemo(
    () => filterRecommendedPicks(recommended.grid, searchQuery),
    [recommended.grid, searchQuery]
  );

  const orderedFavoriteIds = useMemo(
    () =>
      favSortOrder === 'engaged'
        ? rankMangaIdsByEngagement(favoriteMangaIds, engagement)
        : favoriteMangaIds,
    [favoriteMangaIds, engagement, favSortOrder]
  );

  const visibleFavorites = useMemo(
    () => filterFavoriteSeries(orderedFavoriteIds, catalogMap, searchQuery),
    [orderedFavoriteIds, catalogMap, searchQuery]
  );

  const visibleSaved = useMemo(
    () => filterSavedSeries(savedEntries, catalogMap, searchQuery, savedSortOrder),
    [savedEntries, catalogMap, searchQuery, savedSortOrder]
  );

  const visibleHistory = useMemo(
    () => filterHistoryEntries(readingHistory, catalogMap, searchQuery),
    [readingHistory, catalogMap, searchQuery]
  );

  const visibleShelves = useMemo(
    () => filterShelves(shelves, searchQuery),
    [shelves, searchQuery]
  );

  const handleCreateShelf = (input: CreateShelfInput) => {
    const created = createNewShelf(input);
    showToast(`Created ${created.name}`, { variant: 'saved' });
  };

  const handleRemoveSaved = (entry: SavedBookmarkEntry, _title: string) => {
    removeSavedBookmark(entry.mangaId);
    showToast('Removed from Saved', {
      variant: 'removed',
      onUndo: () => restoreSavedBookmark(entry),
    });
  };

  const handleRemoveFavorite = (mangaId: string, _idx: number, _title: string) => {
    const originalIndex = favoriteMangaIds.indexOf(mangaId);
    removeFavoriteManga(mangaId);
    showToast('Removed from Favorites', {
      variant: 'removed',
      onUndo: () => restoreFavoriteManga(mangaId, originalIndex),
    });
  };

  const handleResumeHistory = (entry: ReadingHistoryEntry) => {
    openReader(entry.mangaId, entry.chapterNumber, entry.page);
  };

  const handleConfirmClearHistory = () => {
    clearReadingHistory();
    setIsClearModalOpen(false);
    showToast('Reading history cleared', { variant: 'cleared' });
  };

  const isHistoryEmpty = readingHistory.length === 0;

  const headerAction: EditorialHeaderAction = useMemo(() => {
    if (activeTab === 'history') {
      return {
        icon: <Trash2 size={18} strokeWidth={1.9} aria-hidden="true" />,
        ariaLabel: 'Clear history',
        disabled: isHistoryEmpty,
        desktopLabel: 'Clear',
        onClick: () => setIsClearModalOpen(true),
      };
    }
    if (activeTab === 'favorites') {
      return {
        icon: <ArrowUpDown size={18} strokeWidth={1.9} aria-hidden="true" />,
        ariaLabel:
          favSortOrder === 'engaged'
            ? 'Sort favorites by added order'
            : 'Sort favorites by most read',
        isActive: favSortOrder === 'added',
        desktopLabel: favSortOrder === 'engaged' ? 'Most Read' : 'Added',
        onClick: () => {
          const next = favSortOrder === 'engaged' ? 'added' : 'engaged';
          setFavSortOrder(next);
          showToast(
            next === 'engaged' ? 'Sorted by most read' : 'Sorted by recently added',
            { variant: 'info' }
          );
        },
      };
    }
    if (activeTab === 'saved') {
      return {
        icon: <ArrowUpDown size={18} strokeWidth={1.9} aria-hidden="true" />,
        ariaLabel:
          savedSortOrder === 'newest'
            ? 'Sort saved oldest first'
            : 'Sort saved newest first',
        isActive: savedSortOrder === 'oldest',
        desktopLabel: savedSortOrder === 'newest' ? 'Newest' : 'Oldest',
        onClick: () => {
          const next = savedSortOrder === 'newest' ? 'oldest' : 'newest';
          setSavedSortOrder(next);
          showToast(next === 'newest' ? 'Newest saved first' : 'Oldest saved first', {
            variant: 'info',
          });
        },
      };
    }
    if (activeTab === 'shelves') {
      return {
        icon: <Plus size={19} strokeWidth={2.2} aria-hidden="true" />,
        ariaLabel: 'Create new shelf',
        isActive: true,
        desktopLabel: 'New Shelf',
        onClick: () => setIsCreateShelfOpen(true),
      };
    }
    return {
      icon: <RefreshCw size={17} strokeWidth={1.95} aria-hidden="true" />,
      ariaLabel: 'Refresh recommendations',
      desktopLabel: 'Refresh',
      onClick: () => {
        setRecShuffleOffset((n) => n + 1);
        showToast('Picks refreshed', { variant: 'info' });
      },
    };
  }, [activeTab, favSortOrder, isHistoryEmpty, savedSortOrder, showToast]);

  return (
    <div
      className="koma-page-enter koma-explore-safe-pb min-h-dvh w-full overflow-x-clip lg:pt-[64px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <EditorialPageHeader
        eyebrow="PERSONAL ARCHIVE"
        title="Library"
        subtitle="Your shelf, taste picks & trail."
        desktopSubtitle="Manage your saved shelf, discover tailored picks, and resume every chapter right where you left off."
        metaItems={[
          `${favoriteMangaIds.length} ${favoriteMangaIds.length === 1 ? 'Favorite' : 'Favorites'}`,
          `${savedEntries.length} Saved`,
          `${shelves.length} ${shelves.length === 1 ? 'Shelf' : 'Shelves'}`,
        ]}
        searchPlaceholder="Search library..."
        searchAriaLabel="Search library"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onClearSearch={() => setSearchQuery('')}
        onLogoClick={() => navigateTo('home')}
        action={headerAction}
      />

      <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* ================= 4-TAB ICON SEGMENTED BAR ================= */}
        <nav
          aria-label="Library sections"
          className="no-scrollbar mt-3 flex items-center gap-[5px] sm:gap-2 overflow-x-auto pb-1 lg:mt-0"
        >
          {LIBRARY_TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className="inline-flex h-[36px] sm:h-[38px] shrink-0 items-center gap-[3.5px] sm:gap-1.5 whitespace-nowrap rounded-full px-[8.5px] sm:px-3.5 text-[11px] sm:text-[12.5px] transition-all active:scale-[0.96]"
                style={{
                  backgroundColor: isActive ? '#C88A55' : 'var(--bg-surface)',
                  border: isActive
                    ? '1px solid #C88A55'
                    : '1px solid var(--border-subtle)',
                  color: isActive ? '#141413' : 'var(--text-secondary)',
                  fontWeight: isActive ? 700 : 600,
                }}
              >
                <Icon
                  size={12.5}
                  strokeWidth={isActive ? 2.3 : 1.9}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* ================= TAB CONTENT ================= */}
        <div className="mt-4 lg:mt-5">
          {activeTab === 'recommended' && (
            <RecommendedTab
              spotlight={visibleSpotlight}
              grid={visibleGrid}
              searchQuery={searchQuery}
              onSelectSeries={(id) => openMangaDetail(id)}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {activeTab === 'favorites' && (
            <FavoritesTab
              items={visibleFavorites}
              searchQuery={searchQuery}
              onOpenSeries={(id) => openMangaDetail(id)}
              onRemoveFavorite={handleRemoveFavorite}
              onExplore={() => navigateTo('explore')}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {activeTab === 'saved' && (
            <SavedTab
              items={visibleSaved}
              searchQuery={searchQuery}
              onOpenSeries={(id) => openMangaDetail(id)}
              onRemoveSaved={handleRemoveSaved}
              onExplore={() => navigateTo('explore')}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {activeTab === 'shelves' && (
            <ShelvesTab
              shelves={visibleShelves}
              catalogMap={catalogMap}
              searchQuery={searchQuery}
              onSelectShelf={openShelfDetail}
              onCreateShelf={() => setIsCreateShelfOpen(true)}
              onClearSearch={() => setSearchQuery('')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryTab
              entries={visibleHistory}
              catalogMap={catalogMap}
              chapterRatings={chapterRatings}
              searchQuery={searchQuery}
              onResumeEntry={handleResumeHistory}
              onExplore={() => navigateTo('explore')}
              onClearSearch={() => setSearchQuery('')}
            />
          )}
        </div>
      </div>

      <ShelfEditorSheet
        isOpen={isCreateShelfOpen}
        mode="create"
        onClose={() => setIsCreateShelfOpen(false)}
        onCreate={handleCreateShelf}
      />

      <ClearHistoryModal
        open={isClearModalOpen}
        onCancel={() => setIsClearModalOpen(false)}
        onConfirm={handleConfirmClearHistory}
      />
    </div>
  );
}
