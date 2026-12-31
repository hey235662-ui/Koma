import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthPage } from './components/auth/AuthPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OfflineBanner } from './components/common/OfflineState';
import { MangaDetailPage } from './components/detail/MangaDetailPage';
import { ShelfDetailPage } from './components/detail/ShelfDetailPage';
import { ExplorePage } from './components/explore/ExplorePage';
import { ContinueReading } from './components/home/ContinueReading';
import { HeroCarousel } from './components/home/HeroCarousel';
import { QuickAccessStrip } from './components/home/QuickAccessStrip';
import { RecommendedSection } from './components/home/RecommendedSection';
import { TrendingSection } from './components/home/TrendingSection';
import { BottomNav } from './components/layout/BottomNav';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { LegalSupportPage } from './components/legal/LegalSupportPage';
import { NotFoundPage } from './components/legal/NotFoundPage';
import { LibraryPage } from './components/library/LibraryPage';
import { ProfilePage } from './components/profile/ProfilePage';
import { MangaReaderPage } from './components/reader/MangaReaderPage';
import { ArticleReaderPage } from './components/updates/ArticleReaderPage';
import { NotificationsPage } from './components/updates/NotificationsPage';
import { UpdatesPage } from './components/updates/UpdatesPage';
import { KomaProvider, useKoma } from './context/KomaContext';
import { GENRE_FILTERS, HOME_ART_CAPSULES } from './data/catalog';
import { komaApi } from './services/komaApi';
import type { ArtCapsuleItem, GenreFilter, MangaCardItem } from './types/manga';
import { filterTrendingItems } from './utils/catalogHelpers';

const LOAD_MORE_DELAY_MS = 350;

function KomaShell() {
  const {
    theme,
    toggleTheme,
    savedIds,
    toggleSave,
    activePage,
    activeDetail,
    activeReader,
    activeArticle,
    activeShelf,
    activeLegalPage,
    activeAuthMode,
    currentUser,
    openAuth,
    syncedContinueReading,
    navigateTo,
    openMangaDetail,
    openLibraryWithTab,
    hasUnreadBellDot,
    openNotifications,
    isOnline,
    retryConnection,
    resetToHomeSafe,
    isDockVisible,
    settings,
  } = useKoma();

  const heroSlides = useMemo(() => komaApi.getHeroSlides(), []);
  const recommendedItems = useMemo(() => komaApi.getRecommendedItems(), []);
  const [activeFilter, setActiveFilter] = useState<GenreFilter>('All');
  const [trendingItems, setTrendingItems] = useState<MangaCardItem[]>(() =>
    komaApi.getInitialTrendingItems()
  );
  const [loadMoreBatchCount, setLoadMoreBatchCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
  }, []);

  const handleSelectHomeCapsule = useCallback(
    (capsule: ArtCapsuleItem) => {
      if (capsule.genreFilter) {
        setActiveFilter(capsule.genreFilter);
      }

      // Capsules without a Home Trending tab (Romance, Supernatural) jump right into Explore's shelf
      if (
        capsule.targetSectionId.startsWith('genre-') &&
        !capsule.genreFilter
      ) {
        navigateTo('explore', { instantTop: true });
        window.setTimeout(() => {
          const target = document.getElementById(capsule.targetSectionId);
          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
        return;
      }

      const target = document.getElementById(capsule.targetSectionId);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    },
    [navigateTo]
  );

  const handleLoadMore = useCallback(() => {
    if (isLoadingMore) {
      return;
    }
    setIsLoadingMore(true);
    const nextBatch = loadMoreBatchCount + 1;
    loadTimerRef.current = window.setTimeout(() => {
      const appended = komaApi.getLoadMoreBatch(nextBatch);
      setTrendingItems((prev) => [...prev, ...appended]);
      setLoadMoreBatchCount(nextBatch);
      setIsLoadingMore(false);
    }, LOAD_MORE_DELAY_MS);
  }, [isLoadingMore, loadMoreBatchCount]);

  const visibleTrendingItems = useMemo(
    () => filterTrendingItems(trendingItems, activeFilter),
    [trendingItems, activeFilter]
  );

  return (
    <div
      className="min-h-dvh w-full overflow-x-clip"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <Header
        theme={theme}
        activePage={activePage}
        currentUser={currentUser}
        showUpdateBadges={settings.showUpdateBadges}
        hasUnreadNotifications={hasUnreadBellDot}
        onToggleTheme={toggleTheme}
        onOpenAuth={openAuth}
        onOpenNotifications={openNotifications}
        onNavigate={navigateTo}
      />

      <main className="w-full">
        {!isOnline && activePage !== 'reader' && activePage !== 'auth' && (
          <OfflineBanner
            onRetry={retryConnection}
            hasFixedHeaderAbove={activePage === 'home'}
          />
        )}

        {activePage === 'auth' ? (
          <AuthPage key="page-auth" initialMode={activeAuthMode} />
        ) : activePage === 'notifications' ? (
          <NotificationsPage key="page-notifications" />
        ) : activePage === 'not-found' ||
          (activePage === 'detail' && !activeDetail) ||
          (activePage === 'reader' && !activeReader) ||
          (activePage === 'article' && !activeArticle) ||
          (activePage === 'shelf' && !activeShelf) ||
          (activePage === 'legal' && !activeLegalPage) ? (
          <NotFoundPage
            key="page-not-found"
            onBackHome={resetToHomeSafe}
            onExplore={() => navigateTo('explore', { instantTop: true })}
          />
        ) : activePage === 'profile' ? (
          <ProfilePage key="page-profile" />
        ) : activePage === 'reader' && activeReader ? (
          <MangaReaderPage
            key={`reader-${activeReader.detail.id}-${activeReader.chapter.number}`}
            detail={activeReader.detail}
            chapter={activeReader.chapter}
            initialPage={activeReader.initialPage}
          />
        ) : activePage === 'detail' && activeDetail ? (
          <MangaDetailPage key={`detail-${activeDetail.id}`} detail={activeDetail} />
        ) : activePage === 'article' && activeArticle ? (
          <ArticleReaderPage
            key={`article-${activeArticle.id}`}
            articleItem={activeArticle}
          />
        ) : activePage === 'updates' ? (
          <UpdatesPage key="page-updates" />
        ) : activePage === 'shelf' && activeShelf ? (
          <ShelfDetailPage key={`shelf-${activeShelf.id}`} shelf={activeShelf} />
        ) : activePage === 'legal' && activeLegalPage ? (
          <LegalSupportPage
            key={`legal-${activeLegalPage.pageId}`}
            pageId={activeLegalPage.pageId}
            scrollToFaq={activeLegalPage.scrollToFaq}
            initialIssueType={activeLegalPage.initialIssueType}
          />
        ) : activePage === 'library' ? (
          <LibraryPage key="page-library" />
        ) : activePage === 'explore' ? (
          <ExplorePage key="page-explore" />
        ) : (
          <div key="page-home" className="koma-page-enter">
            <HeroCarousel
              slides={heroSlides}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onExploreClick={(slideId) => openMangaDetail(slideId)}
            />

            <QuickAccessStrip
              capsules={HOME_ART_CAPSULES}
              onSelectCapsule={handleSelectHomeCapsule}
            />

            <ContinueReading
              items={syncedContinueReading}
              onSelectSeries={(id) => openMangaDetail(id)}
            />

            <RecommendedSection
              items={recommendedItems}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onSelectSeries={(card) => openMangaDetail(card.id, card)}
              onSeeAll={() => openLibraryWithTab('recommended')}
            />

            <TrendingSection
              items={visibleTrendingItems}
              filters={GENRE_FILTERS}
              activeFilter={activeFilter}
              onSelectFilter={setActiveFilter}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onSelectSeries={(card) => openMangaDetail(card.id, card)}
              isLoadingMore={isLoadingMore}
              hasMoreCatalog={komaApi.isDemoMode()}
              onLoadMore={handleLoadMore}
              onSeeAll={() => {
                navigateTo('explore', { instantTop: true });
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
            />

            <Footer />
          </div>
        )}
      </main>

      <BottomNav
        activePage={activePage}
        isAutoHidden={!isDockVisible}
        showUpdateBadges={settings.showUpdateBadges}
        onNavigate={navigateTo}
      />
    </div>
  );
}

export default function App() {
  const [resetKey, setResetKey] = useState(0);

  return (
    <ErrorBoundary onResetView={() => setResetKey((k) => k + 1)}>
      <KomaProvider key={resetKey}>
        <KomaShell />
      </KomaProvider>
    </ErrorBoundary>
  );
}
