import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DownloadAppPage } from './components/app/DownloadAppPage';
import { AuthPage } from './components/auth/AuthPage';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { MaintenanceScreen } from './components/common/MaintenanceScreen';
import { OfflineBlocker } from './components/common/OfflineBlocker';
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
import { VALID_LEGAL_PAGE_IDS } from './data/editorialPages';
import type {
  ArtCapsuleItem,
  GenreFilter,
  HeroSlide,
  LegalSupportPageId,
  MangaCardItem,
} from './types/manga';
import { filterTrendingItems } from './utils/catalogHelpers';

function KomaShell() {
  const {
    theme,
    toggleTheme,
    siteControls,
    refreshSiteControls,
    heroSlides,
    recommendedItems,
    initialTrendingItems,
    hasMoreTrending,
    loadMoreTrendingBatch,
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
    openArticle,
    openLegalSupportPage,
    openDownloadApp,
    openLibraryWithTab,
    hasUnreadBellDot,
    openNotifications,
    isOnline,
    retryConnection,
    resetToHomeSafe,
    isDockVisible,
    settings,
  } = useKoma();

  const [activeFilter, setActiveFilter] = useState<GenreFilter>('All');
  const [appendedTrending, setAppendedTrending] = useState<MangaCardItem[]>([]);
  const [loadMoreBatchCount, setLoadMoreBatchCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreRemote, setHasMoreRemote] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const trendingItems = useMemo(() => {
    if (appendedTrending.length === 0) return initialTrendingItems;
    const seen = new Set(initialTrendingItems.map((item) => item.id));
    return [
      ...initialTrendingItems,
      ...appendedTrending.filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      }),
    ];
  }, [initialTrendingItems, appendedTrending]);

  const handleSelectHomeCapsule = useCallback(
    (capsule: ArtCapsuleItem) => {
      if (capsule.genreFilter) {
        setActiveFilter(capsule.genreFilter);
      }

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

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore) {
      return;
    }
    setIsLoadingMore(true);
    const nextBatch = loadMoreBatchCount + 1;
    try {
      const appended = await loadMoreTrendingBatch(nextBatch);
      if (!mountedRef.current) return;
      if (appended.length === 0) {
        setHasMoreRemote(false);
      } else {
        setAppendedTrending((prev) => [...prev, ...appended]);
        setLoadMoreBatchCount(nextBatch);
      }
    } finally {
      if (mountedRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [isLoadingMore, loadMoreBatchCount, loadMoreTrendingBatch]);

  const handleHeroExploreClick = useCallback(
    (slide: HeroSlide) => {
      if (slide.sourceType === 'custom') {
        const rawUrl = slide.targetUrl?.trim();
        if (rawUrl) {
          if (rawUrl.startsWith('/')) {
            const clean = rawUrl.replace(/\/+$/, '');
            if (clean === '/explore') {
              navigateTo('explore', { instantTop: true });
              return;
            }
            if (clean === '/library') {
              navigateTo('library', { instantTop: true });
              return;
            }
            if (clean === '/updates') {
              navigateTo('updates', { instantTop: true });
              return;
            }
            if (clean === '/download-app' || clean === '/download') {
              openDownloadApp();
              return;
            }
            const legalSlug = clean.slice(1) as LegalSupportPageId;
            if (VALID_LEGAL_PAGE_IDS.includes(legalSlug)) {
              openLegalSupportPage(legalSlug);
              return;
            }
          }
          if (/^https?:\/\//i.test(rawUrl)) {
            window.location.assign(rawUrl);
            return;
          }
        }
        if (slide.targetArticleId) {
          openArticle(slide.targetArticleId);
          return;
        }
        if (slide.targetMangaId) {
          openMangaDetail(slide.targetMangaId);
        }
        return;
      }

      if (slide.sourceType === 'news' && slide.targetArticleId) {
        openArticle(slide.targetArticleId);
        return;
      }

      openMangaDetail(slide.targetMangaId || slide.id);
    },
    [navigateTo, openArticle, openDownloadApp, openLegalSupportPage, openMangaDetail]
  );

  const visibleTrendingItems = useMemo(
    () => filterTrendingItems(trendingItems, activeFilter),
    [trendingItems, activeFilter]
  );

  if (!isOnline) {
    return <OfflineBlocker onRetry={retryConnection} />;
  }

  if (siteControls.maintenanceMode) {
    return (
      <MaintenanceScreen
        controls={siteControls}
        onCheckAgain={refreshSiteControls}
      />
    );
  }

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
            initialTarget={activeLegalPage.initialTarget}
          />
        ) : activePage === 'download-app' ? (
          <DownloadAppPage key="page-download-app" />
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
              onExploreClick={handleHeroExploreClick}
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
              hasMoreCatalog={hasMoreTrending && hasMoreRemote}
              onLoadMore={() => void handleLoadMore()}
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
    <AppErrorBoundary onResetView={() => setResetKey((k) => k + 1)}>
      <KomaProvider key={resetKey}>
        <KomaShell />
      </KomaProvider>
    </AppErrorBoundary>
  );
}
