import { useMemo, useState } from 'react';
import { Bookmark, Newspaper } from 'lucide-react';
import {
  UPDATE_CATEGORIES,
  type UpdateCategory,
} from '../../data/updates';
import { komaApi } from '../../services/komaApi';
import { useKoma } from '../../context/KomaContext';
import {
  filterUpdates,
  getUpdatesGridSpan,
} from '../../utils/updatesHelpers';
import { EditorialPageHeader } from '../common/EditorialPageHeader';
import { EmptyState } from '../common/EmptyState';
import { UpdateCard } from './UpdateCard';

const INITIAL_FEED_COUNT = 11;
const LOAD_MORE_STEP = 9;

export function UpdatesPage() {
  const {
    openArticle,
    openMangaDetail,
    openReader,
    navigateTo,
    savedArticleIds,
    showToast,
    resetDockVisibility,
  } = useKoma();
  const newsUpdates = useMemo(() => komaApi.getUpdates(), []);
  const [activeCategory, setActiveCategory] = useState<'All' | UpdateCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_FEED_COUNT);
  const [filterKey, setFilterKey] = useState(0);

  const filteredItems = useMemo(
    () =>
      filterUpdates(
        newsUpdates,
        activeCategory,
        searchQuery,
        savedOnly,
        savedArticleIds
      ),
    [newsUpdates, activeCategory, searchQuery, savedOnly, savedArticleIds]
  );

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const remainingCount = Math.max(0, filteredItems.length - displayedItems.length);
  const isUnfiltered =
    activeCategory === 'All' && !searchQuery.trim() && !savedOnly;
  const showDesktopBento = isUnfiltered && displayedItems.length >= 5;
  const bentoHero = showDesktopBento ? displayedItems[0] : null;
  const bentoSideItems = showDesktopBento ? displayedItems.slice(1, 5) : [];
  const gridItems = showDesktopBento ? displayedItems.slice(5) : displayedItems;

  const handleSelectCategory = (cat: 'All' | UpdateCategory) => {
    if (cat === activeCategory) {
      return;
    }
    setActiveCategory(cat);
    setVisibleCount(INITIAL_FEED_COUNT);
    setFilterKey((k) => k + 1);
    resetDockVisibility();
  };

  const handleToggleSavedOnly = () => {
    const next = !savedOnly;
    setSavedOnly(next);
    setVisibleCount(INITIAL_FEED_COUNT);
    setFilterKey((k) => k + 1);
    resetDockVisibility();
    showToast(next ? 'Showing saved articles' : 'Showing all updates');
  };

  const handleResetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setSavedOnly(false);
    setVisibleCount(INITIAL_FEED_COUNT);
    setFilterKey((k) => k + 1);
  };

  const handleOpenManga = (mangaId: string, chapterNumber?: number) => {
    if (chapterNumber !== undefined) {
      openReader(mangaId, chapterNumber, 1);
    } else {
      openMangaDetail(mangaId);
    }
  };

  return (
    <div
      className="koma-page-enter koma-explore-safe-pb min-h-dvh w-full overflow-x-clip lg:pt-[64px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <EditorialPageHeader
        eyebrow="LATEST NEWS"
        title="Updates"
        subtitle="Anime news, releases & studio notes."
        desktopSubtitle="Anime adaptations, chapter releases, creator notes, and studio announcements from across Koma."
        metaItems={[`${newsUpdates.length} Stories`, 'Anime & Manga', 'Daily']}
        searchPlaceholder="Search news, anime, or series..."
        searchAriaLabel="Search news and updates"
        searchValue={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setVisibleCount(INITIAL_FEED_COUNT);
        }}
        onClearSearch={() => setSearchQuery('')}
        onLogoClick={() => navigateTo('home')}
        action={{
          icon: (
            <Bookmark
              size={18}
              strokeWidth={1.95}
              fill={savedOnly ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          ),
          ariaLabel: savedOnly ? 'Show all updates' : 'Show saved articles only',
          isActive: savedOnly,
          badgeCount: savedOnly && savedArticleIds.length > 0 ? savedArticleIds.length : 0,
          desktopLabel: 'Saved',
          onClick: handleToggleSavedOnly,
        }}
      />

      <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8">
        {/* ================= HORIZONTAL CATEGORY FILTER STRIP ================= */}
        <div
          role="tablist"
          aria-label="Filter updates by category"
          className="no-scrollbar -mx-4 mt-3 mb-[18px] flex items-center gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 lg:mt-0 lg:mb-6"
        >
          {UPDATE_CATEGORIES.map((category) => {
            const active = category === activeCategory;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectCategory(category)}
                className="koma-filter-pill shrink-0 rounded-full px-3.5 py-[7px] text-[12.5px] whitespace-nowrap active:scale-[0.96]"
                style={
                  active
                    ? {
                        backgroundColor: '#C88A55',
                        color: '#141413',
                        border: '1px solid #C88A55',
                        fontWeight: 700,
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                        fontWeight: 600,
                      }
                }
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* ================= EMPTY STATE ================= */}
        {displayedItems.length === 0 ? (
          <EmptyState
            icon={<Newspaper size={22} strokeWidth={1.8} />}
            title={
              newsUpdates.length === 0
                ? 'No updates available yet'
                : savedOnly
                  ? 'No saved articles yet'
                  : searchQuery.trim()
                    ? 'No matching updates'
                    : 'No updates in this category yet'
            }
            description={
              newsUpdates.length === 0
                ? 'Connect a backend feed or switch to demo mode to browse studio news and release notes.'
                : savedOnly
                  ? 'Bookmark stories inside the Article Reader to revisit them here.'
                  : searchQuery.trim()
                    ? `No stories match “${searchQuery}”.`
                    : 'Try switching categories to browse more news.'
            }
            actionLabel={newsUpdates.length === 0 ? 'Explore Catalog' : 'Show all updates'}
            onAction={
              newsUpdates.length === 0
                ? () => navigateTo('explore', { instantTop: true })
                : handleResetFilters
            }
          />
        ) : (
          <div key={filterKey} className="koma-tab-settle space-y-3 lg:space-y-4">
            {/* Desktop Asymmetric Bento Top Showcase (All unfiltered only) */}
            {showDesktopBento && bentoHero && (
              <section
                aria-label="Featured updates"
                className="grid grid-cols-2 gap-3 lg:grid-cols-[1.06fr_1fr] lg:gap-4"
              >
                <div className="col-span-2 lg:col-span-1 lg:h-full">
                  <UpdateCard
                    item={bentoHero}
                    onOpenArticle={openArticle}
                    onOpenManga={handleOpenManga}
                    fillHeight
                    staggerIndex={0}
                  />
                </div>

                <div className="col-span-2 grid grid-cols-2 gap-3 lg:col-span-1 lg:gap-4">
                  {bentoSideItems.map((item, idx) => (
                    <UpdateCard
                      key={item.id}
                      item={item}
                      onOpenArticle={openArticle}
                      onOpenManga={handleOpenManga}
                      bentoCompact
                      staggerIndex={idx + 1}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Main Responsive Magazine Grid (Mobile 2-col, Desktop 4-col) */}
            {gridItems.length > 0 && (
              <section
                aria-label={activeCategory === 'All' ? 'More updates' : `${activeCategory} updates`}
                className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
              >
                {gridItems.map((item, idx) => {
                  const span = getUpdatesGridSpan(item.cardLayout);
                  return (
                    <div
                      key={item.id}
                      className={
                        span === 2
                          ? 'col-span-2 lg:col-span-2'
                          : 'col-span-1 lg:col-span-1'
                      }
                    >
                      <UpdateCard
                        item={item}
                        onOpenArticle={openArticle}
                        onOpenManga={handleOpenManga}
                        staggerIndex={showDesktopBento ? idx + 5 : idx}
                      />
                    </div>
                  );
                })}
              </section>
            )}

            {/* Dynamic Load More Pagination */}
            {remainingCount > 0 && (
              <div className="flex justify-center pt-5 lg:pt-7">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                  className="koma-filter-pill inline-flex h-[42px] items-center justify-center rounded-full px-6 text-[13px] font-bold active:scale-[0.97]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Load More Updates
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
