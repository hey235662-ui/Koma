import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  type CreateShelfInput,
  type Shelf,
  type UpdateShelfPatch,
  addMangaToShelf,
  createShelf,
  deleteShelf,
  removeMangaFromShelf,
  restoreMangaToShelf,
  setMangaShelves,
  toggleMangaInShelf,
  toggleShelfFavorite,
  updateShelf,
} from '../data/shelves';
import {
  removeFavoriteMangaId,
  restoreFavoriteMangaId,
  toggleFavoriteMangaId,
} from '../data/favorites';
import {
  type EngagementStore,
  recordEntityTime,
  recordEntityVisit,
} from '../data/engagement';
import type {
  AuthOperationResult,
  KomaUser,
  UpdateProfilePatch,
} from '../data/auth';
import {
  type KomaSettings,
  DEFAULT_KOMA_SETTINGS,
  buildBackupPayload,
  formatBackupFilename,
  parseBackupPayload,
} from '../data/settings';
import type { NewsUpdateItem } from '../data/updates';
import {
  type NotificationItem,
  countUnreadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../data/notifications';
import type {
  IssueReportCategory,
  LegalSupportPageId,
} from '../data/editorialPages';
import {
  type KomaPresetsBundle,
  type QuickSearchChip,
  komaApi,
} from '../services/komaApi';
import type {
  AppPage,
  AuthMode,
  CatalogSeries,
  CmsPageData,
  ContinueReadingItem,
  ExploreGenre,
  ExploreShelfConfig,
  FooterCmsData,
  HeroSlide,
  LibraryTab,
  MangaCardItem,
  MangaChapter,
  MangaReview,
  MangaSeriesDetail,
  NavEntry,
  ReaderSettings,
  ReadingHistoryEntry,
  ReadingProgressEntry,
  SavedBookmarkEntry,
  SiteControlsConfig,
  StructuredSubmissionInput,
  StructuredSubmissionRecord,
  ThemeMode,
} from '../types/manga';
import { toggleBookmarkId } from '../utils/catalogHelpers';
import {
  removeSavedBookmarkEntry,
  restoreSavedBookmarkEntry,
  toggleSavedBookmarkEntry,
  upsertReadingHistoryEntry,
} from '../utils/libraryHelpers';
import {
  popNavEntry,
  pushNavEntry,
  resolveDetailById,
} from '../utils/detailHelpers';
import {
  DEFAULT_READER_SETTINGS,
  buildSyncedContinueReading,
  getChapterRatingKey,
  upsertReadingProgress,
} from '../utils/readerHelpers';
import {
  type ArticleFontSize,
  type ArticleReactionState,
  cycleArticleFontSize,
  toggleArticleReactionState,
} from '../utils/updatesHelpers';
import {
  ToastPortal,
  type ToastOptions,
  type ToastVariant,
} from '../components/common/ToastPortal';
import { useAutoHideOnScroll } from '../hooks/useAutoHideOnScroll';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { resolveInitialNavStackFromUrl } from '../utils/routeHelpers';

interface NavigateOptions {
  focusSearch?: boolean;
  instantTop?: boolean;
  resetExplore?: boolean;
}

interface ActiveReaderState {
  detail: MangaSeriesDetail;
  chapter: MangaChapter;
  initialPage: number;
}

export interface ActiveLegalPageState {
  pageId: LegalSupportPageId;
  scrollToFaq?: boolean;
  initialIssueType?: IssueReportCategory;
  initialTarget?: string;
}

export type PendingExploreConcept =
  | { kind: 'shelf'; shelfId: string; key: number }
  | { kind: 'genre'; genre: ExploreGenre; key: number }
  | { kind: 'reset'; key: number };

const DEFAULT_SITE_CONTROLS: SiteControlsConfig = {
  maintenanceMode: false,
  maintenanceTitle: 'Scheduled Maintenance',
  maintenanceMessage: 'Koma is updating right now. Please check back soon.',
  allowSignUps: true,
  allowPublicReviews: true,
  allowDownloads: true,
  allowGuestReading: true,
};

const EMPTY_PRESETS: KomaPresetsBundle = {
  shelfCovers: [],
  profileBanners: [],
  profileAvatars: [],
  defaultProfileBanner: '',
  googleDemoAccounts: [],
};

interface KomaContextValue {
  isHydrating: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;
  siteControls: SiteControlsConfig;
  refreshSiteControls: () => Promise<void>;
  heroSlides: HeroSlide[];
  recommendedItems: MangaCardItem[];
  initialTrendingItems: MangaCardItem[];
  hasMoreTrending: boolean;
  loadMoreTrendingBatch: (batchIndex: number) => Promise<MangaCardItem[]>;
  exploreShelves: ExploreShelfConfig[];
  quickSearchChips: QuickSearchChip[];
  newsUpdates: NewsUpdateItem[];
  footerData: FooterCmsData | null;
  presets: KomaPresetsBundle;
  getCmsPage: (pageId: LegalSupportPageId) => Promise<CmsPageData>;
  submitStructuredReport: (
    input: StructuredSubmissionInput
  ) => Promise<StructuredSubmissionRecord>;
  savedIds: string[];
  savedEntries: SavedBookmarkEntry[];
  toggleSave: (id: string) => void;
  removeSavedBookmark: (id: string) => void;
  restoreSavedBookmark: (entry: SavedBookmarkEntry) => void;
  readingHistory: ReadingHistoryEntry[];
  clearReadingHistory: () => void;
  activePage: AppPage;
  activeMangaId: string | null;
  activeDetail: MangaSeriesDetail | null;
  activeReader: ActiveReaderState | null;
  activeArticleId: string | null;
  activeArticle: NewsUpdateItem | null;
  activeShelfId: string | null;
  activeShelf: Shelf | null;
  activeLegalPage: ActiveLegalPageState | null;
  activeAuthMode: AuthMode;
  currentUser: KomaUser | null;
  openAuth: (mode?: AuthMode) => void;
  exitAuth: () => void;
  signUp: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<AuthOperationResult>;
  signIn: (input: {
    email: string;
    password: string;
  }) => Promise<AuthOperationResult>;
  signInWithGoogle: (input: {
    name?: string;
    email: string;
  }) => Promise<AuthOperationResult>;
  signOut: () => Promise<void>;
  updateProfile: (
    patch: UpdateProfilePatch
  ) => Promise<
    | { ok: true }
    | { ok: false; field: 'name' | 'username' | 'general'; error: string }
  >;
  settings: KomaSettings;
  updateSettings: (patch: Partial<KomaSettings>) => void;
  pinnedFavorites: string[];
  setPinnedFavorites: (ids: string[]) => void;
  favoriteMangaIds: string[];
  toggleFavoriteManga: (mangaId: string) => boolean;
  removeFavoriteManga: (mangaId: string) => void;
  restoreFavoriteManga: (mangaId: string, originalIndex?: number) => void;
  engagement: EngagementStore;
  trackMangaVisit: (mangaId: string) => void;
  trackMangaTime: (mangaId: string, deltaSec: number) => void;
  trackShelfVisit: (shelfId: string) => void;
  trackShelfTime: (shelfId: string, deltaSec: number) => void;
  exportLibraryBackup: () => void;
  importLibraryBackup: (
    rawJson: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  canGoBack: boolean;
  navigateTo: (
    page: Exclude<
      AppPage,
      | 'detail'
      | 'reader'
      | 'article'
      | 'shelf'
      | 'auth'
      | 'legal'
      | 'notifications'
      | 'download-app'
      | 'not-found'
    >,
    options?: NavigateOptions
  ) => void;
  openDownloadApp: () => void;
  notifications: NotificationItem[];
  readNotificationIds: string[];
  hasUnreadBellDot: boolean;
  openNotifications: () => void;
  openNotificationItem: (item: NotificationItem) => void;
  markAllNotificationsAsRead: () => void;
  clearAllNotifications: () => void;
  restoreNotifications: () => void;
  isOnline: boolean;
  retryConnection: () => boolean;
  resetToHomeSafe: () => void;
  openArticle: (articleId: string) => void;
  openShelfDetail: (shelfId: string) => void;
  openLegalSupportPage: (
    pageId: LegalSupportPageId,
    options?: {
      scrollToFaq?: boolean;
      initialIssueType?: IssueReportCategory;
      initialTarget?: string;
      replace?: boolean;
    }
  ) => void;
  openMangaDetail: (id: string, fallbackCard?: MangaCardItem) => void;
  openReader: (
    mangaId: string,
    chapterNumber: number,
    initialPage?: number,
    fallbackCard?: MangaCardItem
  ) => void;
  shelves: Shelf[];
  createNewShelf: (input: CreateShelfInput) => Shelf;
  editShelf: (shelfId: string, patch: UpdateShelfPatch) => void;
  removeShelf: (shelfId: string) => void;
  toggleShelfFavoriteById: (shelfId: string) => boolean;
  addMangaToShelfById: (shelfId: string, mangaId: string) => void;
  removeMangaFromShelfById: (
    shelfId: string,
    mangaId: string
  ) => { removedIndex: number; prevUpdatedAt: number };
  restoreMangaToShelfById: (
    shelfId: string,
    mangaId: string,
    originalIndex: number,
    prevUpdatedAt?: number
  ) => void;
  toggleMangaInShelfById: (shelfId: string, mangaId: string) => boolean;
  applyMangaShelves: (
    mangaId: string,
    targetShelfIds: string[]
  ) => { addedCount: number; removedCount: number; addedShelfNames: string[] };
  addingToShelfId: string | null;
  startAddToShelfFlow: (shelfId: string) => void;
  finishAddToShelfFlow: () => void;
  goBack: () => void;
  openExploreWithGenre: (genre: ExploreGenre) => void;
  pendingExploreGenre: { genre: ExploreGenre; key: number } | null;
  clearPendingExploreGenre: () => void;
  openExploreShelfConcept: (shelfId: string) => void;
  openExploreGenreConcept: (genre: ExploreGenre) => void;
  pendingExploreConcept: PendingExploreConcept | null;
  clearPendingExploreConcept: () => void;
  openLibraryWithTab: (tab: LibraryTab) => void;
  pendingLibraryTab: { tab: LibraryTab; key: number } | null;
  clearPendingLibraryTab: () => void;
  focusSearchSignal: number;
  catalog: CatalogSeries[];
  catalogMap: Map<string, CatalogSeries>;
  syncedContinueReading: ContinueReadingItem[];
  showToast: (message: string, options?: ToastOptions) => void;
  isDockVisible: boolean;
  resetDockVisibility: () => void;
  acquireOverlayLock: () => () => void;
  userReviews: Record<string, MangaReview[]>;
  addUserReview: (
    mangaId: string,
    payload: { rating: number; body: string; hasSpoiler: boolean; author?: string }
  ) => void;
  helpfulReviewIds: string[];
  toggleHelpfulReview: (reviewId: string) => void;
  readingProgress: Record<string, ReadingProgressEntry>;
  updateReadingProgress: (
    mangaId: string,
    chapterNumber: number,
    page: number,
    totalPages: number,
    forceMarkRead?: boolean,
    chapterTitle?: string
  ) => void;
  readerSettings: ReaderSettings;
  updateReaderSettings: (partial: Partial<ReaderSettings>) => void;
  chapterRatings: Record<string, number>;
  rateChapter: (mangaId: string, chapterNumber: number, stars: number) => void;
  savedArticleIds: string[];
  toggleSaveArticle: (articleId: string) => void;
  articleFontSize: ArticleFontSize;
  toggleArticleFontSize: () => void;
  articleReactions: Record<string, ArticleReactionState>;
  toggleArticleReaction: (articleId: string, kind: 'hype' | 'love') => void;
}

const KomaContext = createContext<KomaContextValue | null>(null);

function getInitialNavStack(): NavEntry[] {
  try {
    return resolveInitialNavStackFromUrl(
      window.location.pathname,
      window.location.search
    );
  } catch {
    return [{ type: 'home', scrollY: 0 }];
  }
}

function resetBrowserUrlIfSubpath() {
  try {
    if (window.location.pathname !== '/' || window.location.search) {
      window.history.replaceState(null, '', '/');
    }
  } catch {
    // Ignore history API restrictions
  }
}

export function KomaProvider({ children }: { children: ReactNode }) {
  const [isHydrating, setIsHydrating] = useState(true);
  const [siteControls, setSiteControls] =
    useState<SiteControlsConfig>(DEFAULT_SITE_CONTROLS);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [recommendedItems, setRecommendedItems] = useState<MangaCardItem[]>([]);
  const [initialTrendingItems, setInitialTrendingItems] = useState<MangaCardItem[]>([]);
  const [continueReadingSeed, setContinueReadingSeed] = useState<ContinueReadingItem[]>([]);
  const [hasMoreTrending, setHasMoreTrending] = useState(false);
  const [catalog, setCatalog] = useState<CatalogSeries[]>([]);
  const [exploreShelves, setExploreShelves] = useState<ExploreShelfConfig[]>([]);
  const [quickSearchChips, setQuickSearchChips] = useState<QuickSearchChip[]>([]);
  const [newsUpdates, setNewsUpdates] = useState<NewsUpdateItem[]>([]);
  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>([]);
  const [footerData, setFooterData] = useState<FooterCmsData | null>(null);
  const [presets, setPresets] = useState<KomaPresetsBundle>(EMPTY_PRESETS);

  const [settings, setSettings] = useState<KomaSettings>(() => ({
    ...DEFAULT_KOMA_SETTINGS,
  }));
  const theme: ThemeMode = settings.theme;
  const articleFontSize: ArticleFontSize = settings.articleFontSize;

  const [currentUser, setCurrentUser] = useState<KomaUser | null>(null);
  const [pinnedFavorites, setPinnedFavoritesState] = useState<string[]>([]);
  const [favoriteMangaIds, setFavoriteMangaIds] = useState<string[]>([]);
  const [engagement, setEngagement] = useState<EngagementStore>({
    manga: {},
    shelves: {},
  });
  const [savedEntries, setSavedEntries] = useState<SavedBookmarkEntry[]>([]);
  const savedIds = useMemo(
    () => savedEntries.map((entry) => entry.mangaId),
    [savedEntries]
  );
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>([]);
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [addingToShelfId, setAddingToShelfId] = useState<string | null>(null);
  const [navStack, setNavStack] = useState<NavEntry[]>(getInitialNavStack);

  const [bellUnreadCleared, setBellUnreadCleared] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [notificationsClearedAll, setNotificationsClearedAll] = useState(false);

  const notifications = useMemo(
    () => (notificationsClearedAll ? [] : allNotifications),
    [notificationsClearedAll, allNotifications]
  );

  const hasUnreadBellDot = useMemo(
    () =>
      !bellUnreadCleared &&
      !notificationsClearedAll &&
      countUnreadNotifications(notifications, readNotificationIds) > 0,
    [bellUnreadCleared, notificationsClearedAll, notifications, readNotificationIds]
  );

  const { isOnline, retryConnection: rawRetryConnection } = useOnlineStatus();
  const [fallbackCards, setFallbackCards] = useState<Record<string, MangaCardItem>>({});
  const [focusSearchSignal, setFocusSearchSignal] = useState(0);
  const [pendingExploreGenre, setPendingExploreGenre] = useState<{
    genre: ExploreGenre;
    key: number;
  } | null>(null);
  const [pendingExploreConcept, setPendingExploreConcept] =
    useState<PendingExploreConcept | null>(null);
  const [pendingLibraryTab, setPendingLibraryTab] = useState<{
    tab: LibraryTab;
    key: number;
  } | null>(null);

  const [userReviews, setUserReviews] = useState<Record<string, MangaReview[]>>({});
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<string[]>([]);
  const [readingProgress, setReadingProgress] = useState<
    Record<string, ReadingProgressEntry>
  >({});
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() => ({
    ...DEFAULT_READER_SETTINGS,
  }));
  const [chapterRatings, setChapterRatings] = useState<Record<string, number>>({});
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>([]);
  const [articleReactions, setArticleReactions] = useState<
    Record<string, ArticleReactionState>
  >({});

  const [toast, setToast] = useState<{
    message: string | null;
    key: number;
    variant?: ToastVariant;
    title?: string;
    onUndo?: () => void;
    durationMs: number;
  }>({
    message: null,
    key: 0,
    durationMs: 3000,
  });
  const [overlayCount, setOverlayCount] = useState(0);
  const toastTimerRef = useRef<number | null>(null);
  const pendingRestoreScrollRef = useRef<number | null>(null);

  const acquireOverlayLock = useCallback(() => {
    setOverlayCount((n) => n + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      setOverlayCount((n) => Math.max(0, n - 1));
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast((prev) => ({
      ...prev,
      message: null,
      title: undefined,
      onUndo: undefined,
    }));
  }, []);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const durationMs =
      options?.durationMs ?? (options?.onUndo ? 4200 : 3000);
    setToast((prev) => ({
      message,
      key: prev.key + 1,
      variant: options?.variant,
      title: options?.title,
      onUndo: options?.onUndo,
      durationMs,
    }));
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({
        ...prev,
        message: null,
        title: undefined,
        onUndo: undefined,
      }));
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const hydrateCloudState = useCallback(async () => {
    setIsHydrating(true);
    try {
      const [
        controlsRes,
        homeRes,
        exploreRes,
        updatesRes,
        notifRes,
        footerRes,
        presetsRes,
        snapshotRes,
      ] = await Promise.allSettled([
        komaApi.getSiteControls(),
        komaApi.getHomeFeed(),
        komaApi.getExploreCatalog(),
        komaApi.getUpdates(),
        komaApi.getNotifications(),
        komaApi.getFooterData(),
        komaApi.getPresets(),
        komaApi.getLibrarySnapshot(),
      ]);

      if (controlsRes.status === 'fulfilled') {
        setSiteControls(controlsRes.value);
      }
      if (homeRes.status === 'fulfilled') {
        setHeroSlides(homeRes.value.heroSlides);
        setRecommendedItems(homeRes.value.recommendedItems);
        setInitialTrendingItems(homeRes.value.initialTrendingItems);
        setContinueReadingSeed(homeRes.value.continueReadingSeed);
        setHasMoreTrending(homeRes.value.hasMoreTrending);
      }
      if (exploreRes.status === 'fulfilled') {
        setCatalog(exploreRes.value.catalog);
        setExploreShelves(exploreRes.value.exploreShelves);
        setQuickSearchChips(exploreRes.value.quickSearchChips);
      }
      if (updatesRes.status === 'fulfilled') {
        setNewsUpdates(updatesRes.value);
      }
      if (notifRes.status === 'fulfilled') {
        setAllNotifications(notifRes.value);
      }
      if (footerRes.status === 'fulfilled') {
        setFooterData(footerRes.value);
      }
      if (presetsRes.status === 'fulfilled') {
        setPresets(presetsRes.value);
      }
      if (snapshotRes.status === 'fulfilled') {
        const snap = snapshotRes.value;
        setCurrentUser(snap.user);
        setSettings({
          ...snap.settings,
          theme: snap.user?.theme ?? snap.settings.theme ?? snap.theme,
        });
        setPinnedFavoritesState(snap.pinnedFavorites);
        setFavoriteMangaIds(snap.favoriteMangaIds);
        setEngagement(snap.engagement);
        setSavedEntries(snap.savedEntries);
        setReadingHistory(snap.readingHistory);
        setShelves(snap.shelves);
        setReadingProgress(snap.readingProgress);
        setReaderSettings(snap.readerSettings);
        setChapterRatings(snap.chapterRatings);
        setUserReviews(snap.userReviews);
        setHelpfulReviewIds(snap.helpfulReviewIds);
        setSavedArticleIds(snap.savedArticleIds);
        setArticleReactions(snap.articleReactions);
        setBellUnreadCleared(snap.notificationsBellCleared);
        setNotificationsClearedAll(snap.notificationsClearedAll);
        setReadNotificationIds(snap.readNotificationIds);
      }
    } finally {
      setIsHydrating(false);
    }
  }, []);

  useEffect(() => {
    void hydrateCloudState();
  }, [hydrateCloudState]);

  const refreshSiteControls = useCallback(async () => {
    try {
      const next = await komaApi.getSiteControls();
      setSiteControls(next);
    } catch {
      showToast('Unable to check service status right now', {
        variant: 'warning',
      });
    }
  }, [showToast]);

  const catalogMap = useMemo(
    () => new Map(catalog.map((item) => [item.id, item])),
    [catalog]
  );

  const currentEntry = navStack[navStack.length - 1] ?? { type: 'home', scrollY: 0 };
  const activePage: AppPage = currentEntry.type;
  const activeMangaId =
    currentEntry.type === 'detail' || currentEntry.type === 'reader'
      ? currentEntry.mangaId
      : null;
  const activeArticleId =
    currentEntry.type === 'article' ? currentEntry.articleId : null;
  const activeArticle = useMemo(() => {
    if (!activeArticleId) return null;
    return newsUpdates.find((item) => item.id === activeArticleId && item.article) ?? null;
  }, [activeArticleId, newsUpdates]);
  const activeShelfId = currentEntry.type === 'shelf' ? currentEntry.shelfId : null;
  const activeShelf = useMemo(
    () => (activeShelfId ? shelves.find((s) => s.id === activeShelfId) ?? null : null),
    [activeShelfId, shelves]
  );
  const activeAuthMode: AuthMode =
    currentEntry.type === 'auth' ? currentEntry.mode : 'signin';
  const activeLegalPage = useMemo<ActiveLegalPageState | null>(() => {
    if (currentEntry.type !== 'legal') {
      return null;
    }
    return {
      pageId: currentEntry.pageId,
      scrollToFaq: currentEntry.scrollToFaq,
      initialIssueType: currentEntry.initialIssueType,
      initialTarget: currentEntry.initialTarget,
    };
  }, [currentEntry]);

  const canGoBack = navStack.length > 1;
  const isFullScreenRoute =
    activePage === 'detail' ||
    activePage === 'reader' ||
    activePage === 'article' ||
    activePage === 'shelf' ||
    activePage === 'auth' ||
    activePage === 'legal' ||
    activePage === 'notifications' ||
    activePage === 'download-app' ||
    activePage === 'not-found';
  const dockResetKey = `${activePage}-${navStack.length}-${activeMangaId ?? ''}-${activeArticleId ?? ''}-${activeShelfId ?? ''}-${activeLegalPage?.pageId ?? ''}`;
  const { isVisible: isDockVisible, resetVisibility: resetDockVisibility } =
    useAutoHideOnScroll({
      enabled: !isFullScreenRoute && settings.autoHideDock,
      frozen: overlayCount > 0,
      resetKey: dockResetKey,
    });

  useEffect(() => {
    if (!settings.autoHideDock) {
      resetDockVisibility();
    }
  }, [settings.autoHideDock, resetDockVisibility]);

  const activeDetail = useMemo(() => {
    if (!activeMangaId) return null;
    return resolveDetailById(
      activeMangaId,
      catalogMap,
      fallbackCards[activeMangaId] ?? null,
      catalog,
      { heroSlides, continueReadingItems: continueReadingSeed }
    );
  }, [activeMangaId, catalogMap, fallbackCards, catalog, heroSlides, continueReadingSeed]);

  const activeReader = useMemo<ActiveReaderState | null>(() => {
    if (currentEntry.type !== 'reader' || !activeDetail) {
      return null;
    }
    const found =
      activeDetail.chapters.find((c) => c.number === currentEntry.chapterNumber) ??
      activeDetail.chapters[activeDetail.chapters.length - 1];
    if (!found) return null;
    return {
      detail: activeDetail,
      chapter: found,
      initialPage: currentEntry.initialPage,
    };
  }, [currentEntry, activeDetail]);

  const syncedContinueReading = useMemo(
    () =>
      buildSyncedContinueReading(
        continueReadingSeed,
        readingProgress,
        catalogMap,
        fallbackCards,
        undefined,
        heroSlides
      ),
    [continueReadingSeed, readingProgress, catalogMap, fallbackCards, heroSlides]
  );

  // Restore scroll position cleanly after navigation stack changes mount target view
  useEffect(() => {
    if (pendingRestoreScrollRef.current === null) return;
    const targetY = pendingRestoreScrollRef.current;
    pendingRestoreScrollRef.current = null;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    });
  }, [navStack]);

  // Sync DOM theme attributes cleanly (zero storage reads/writes)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'light' ? '#F7F4EF' : '#0E0E0D'
      );
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      settings.reducedMotion ? 'true' : 'false'
    );
  }, [settings.reducedMotion]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const syncSafe = useCallback(
    (promise: Promise<unknown>, errorMessage?: string) => {
      void promise.catch(() => {
        if (errorMessage) {
          showToast(errorMessage, { variant: 'warning' });
        }
      });
    },
    [showToast]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = settings.theme === 'dark' ? 'light' : 'dark';
    const nextSettings: KomaSettings = { ...settings, theme: nextTheme };
    setSettings(nextSettings);
    if (currentUser) {
      setCurrentUser((prev) => (prev ? { ...prev, theme: nextTheme } : prev));
      syncSafe(komaApi.updateProfile({ theme: nextTheme }));
    }
    if (currentUser || komaApi.isDemoMode()) {
      syncSafe(komaApi.updateSettings(nextSettings));
    }
  }, [settings, currentUser, syncSafe]);

  const updateSettings = useCallback(
    (patch: Partial<KomaSettings>) => {
      const nextSettings: KomaSettings = { ...settings, ...patch };
      setSettings(nextSettings);
      if (patch.theme && currentUser) {
        setCurrentUser((prev) => (prev ? { ...prev, theme: patch.theme } : prev));
        syncSafe(komaApi.updateProfile({ theme: patch.theme }));
      }
      if (patch.defaultReadingMode) {
        const nextMode: ReaderSettings['mode'] =
          patch.defaultReadingMode === 'paged' ? 'rtl' : 'vertical';
        setReaderSettings((prev) => {
          if (prev.mode === nextMode) return prev;
          const updated: ReaderSettings = { ...prev, mode: nextMode };
          syncSafe(komaApi.setReaderSettings(updated));
          return updated;
        });
      }
      if (patch.autoHideDock === false) {
        resetDockVisibility();
      }
      if (currentUser || komaApi.isDemoMode()) {
        syncSafe(komaApi.updateSettings(nextSettings));
      }
    },
    [settings, currentUser, resetDockVisibility, syncSafe]
  );

  const setPinnedFavorites = useCallback(
    (ids: string[]) => {
      const seen = new Set<string>();
      const clean: string[] = [];
      for (const id of ids) {
        if (!id || seen.has(id)) continue;
        seen.add(id);
        clean.push(id);
        if (clean.length >= 3) break;
      }
      setPinnedFavoritesState(clean);
      syncSafe(komaApi.setPinnedFavorites(clean));
    },
    [syncSafe]
  );

  const toggleFavoriteManga = useCallback(
    (mangaId: string): boolean => {
      const willAdd = !favoriteMangaIds.includes(mangaId);
      setFavoriteMangaIds((prev) => {
        const next = toggleFavoriteMangaId(prev, mangaId).next;
        syncSafe(komaApi.setFavoriteMangaIds(next));
        return next;
      });
      return willAdd;
    },
    [favoriteMangaIds, syncSafe]
  );

  const removeFavoriteManga = useCallback(
    (mangaId: string) => {
      setFavoriteMangaIds((prev) => {
        const next = removeFavoriteMangaId(prev, mangaId);
        syncSafe(komaApi.setFavoriteMangaIds(next));
        return next;
      });
    },
    [syncSafe]
  );

  const restoreFavoriteManga = useCallback(
    (mangaId: string, originalIndex = 0) => {
      setFavoriteMangaIds((prev) => {
        const next = restoreFavoriteMangaId(prev, mangaId, originalIndex);
        syncSafe(komaApi.setFavoriteMangaIds(next));
        return next;
      });
    },
    [syncSafe]
  );

  const trackMangaVisit = useCallback(
    (mangaId: string) => {
      setEngagement((prev) => {
        const next = recordEntityVisit(prev, 'manga', mangaId);
        syncSafe(komaApi.setEngagement(next));
        return next;
      });
    },
    [syncSafe]
  );

  const trackMangaTime = useCallback(
    (mangaId: string, deltaSec: number) => {
      setEngagement((prev) => {
        const next = recordEntityTime(prev, 'manga', mangaId, deltaSec);
        syncSafe(komaApi.setEngagement(next));
        return next;
      });
    },
    [syncSafe]
  );

  const trackShelfVisit = useCallback(
    (shelfId: string) => {
      setEngagement((prev) => {
        const next = recordEntityVisit(prev, 'shelves', shelfId);
        syncSafe(komaApi.setEngagement(next));
        return next;
      });
    },
    [syncSafe]
  );

  const trackShelfTime = useCallback(
    (shelfId: string, deltaSec: number) => {
      setEngagement((prev) => {
        const next = recordEntityTime(prev, 'shelves', shelfId, deltaSec);
        syncSafe(komaApi.setEngagement(next));
        return next;
      });
    },
    [syncSafe]
  );

  const toggleSave = useCallback(
    (id: string) => {
      setSavedEntries((prev) => {
        const next = toggleSavedBookmarkEntry(prev, id);
        syncSafe(komaApi.setSavedEntries(next));
        return next;
      });
    },
    [syncSafe]
  );

  const removeSavedBookmark = useCallback(
    (id: string) => {
      setSavedEntries((prev) => {
        const next = removeSavedBookmarkEntry(prev, id);
        syncSafe(komaApi.setSavedEntries(next));
        return next;
      });
    },
    [syncSafe]
  );

  const restoreSavedBookmark = useCallback(
    (entry: SavedBookmarkEntry) => {
      setSavedEntries((prev) => {
        const next = restoreSavedBookmarkEntry(prev, entry);
        syncSafe(komaApi.setSavedEntries(next));
        return next;
      });
    },
    [syncSafe]
  );

  const clearReadingHistory = useCallback(() => {
    setReadingHistory([]);
    syncSafe(komaApi.setReadingHistory([]));
  }, [syncSafe]);

  const navigateTo = useCallback(
    (
      page: Exclude<
        AppPage,
        | 'detail'
        | 'reader'
        | 'article'
        | 'shelf'
        | 'auth'
        | 'legal'
        | 'notifications'
        | 'download-app'
        | 'not-found'
      >,
      options?: NavigateOptions
    ) => {
      resetBrowserUrlIfSubpath();
      if (page !== 'explore') {
        setAddingToShelfId(null);
      } else if (options?.resetExplore) {
        setPendingExploreConcept((prev) => ({
          kind: 'reset',
          key: (prev?.key ?? 0) + 1,
        }));
      }
      const currentY = window.scrollY;
      setNavStack((prev) => {
        const top = prev[prev.length - 1];
        if (top && top.type === page) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return prev;
        }
        if (page === 'home') {
          pendingRestoreScrollRef.current = 0;
          return [{ type: 'home', scrollY: 0 }];
        }
        pendingRestoreScrollRef.current = 0;
        if (top && top.type === 'home') {
          return [{ ...top, scrollY: currentY }, { type: page, scrollY: 0 }];
        }
        return [{ type: page, scrollY: 0 }];
      });

      if (options?.instantTop) {
        pendingRestoreScrollRef.current = 0;
      }

      if (page === 'explore' && options?.focusSearch) {
        setFocusSearchSignal((n) => n + 1);
      }
    },
    []
  );

  const openArticle = useCallback((articleId: string) => {
    const currentY = window.scrollY;
    pendingRestoreScrollRef.current = 0;
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.type === 'article' && top.articleId === articleId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return prev;
      }
      return pushNavEntry(prev, { type: 'article', articleId, scrollY: 0 }, currentY);
    });
  }, []);

  const openShelfDetail = useCallback((shelfId: string) => {
    const currentY = window.scrollY;
    pendingRestoreScrollRef.current = 0;
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.type === 'shelf' && top.shelfId === shelfId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return prev;
      }
      return pushNavEntry(prev, { type: 'shelf', shelfId, scrollY: 0 }, currentY);
    });
  }, []);

  const openLegalSupportPage = useCallback(
    (
      pageId: LegalSupportPageId,
      options?: {
        scrollToFaq?: boolean;
        initialIssueType?: IssueReportCategory;
        initialTarget?: string;
        replace?: boolean;
      }
    ) => {
      const currentY = window.scrollY;
      pendingRestoreScrollRef.current = 0;
      const nextEntry: NavEntry = {
        type: 'legal',
        pageId,
        scrollToFaq: options?.scrollToFaq,
        initialIssueType: options?.initialIssueType,
        initialTarget: options?.initialTarget,
        scrollY: 0,
      };
      setNavStack((prev) => {
        const top = prev[prev.length - 1];
        if (options?.replace && top && top.type === 'legal') {
          return [...prev.slice(0, -1), nextEntry];
        }
        return pushNavEntry(prev, nextEntry, currentY);
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    []
  );

  const createNewShelf = useCallback(
    (input: CreateShelfInput): Shelf => {
      const { next, created } = createShelf(shelves, input);
      setShelves(next);
      syncSafe(komaApi.setShelves(next));
      return created;
    },
    [shelves, syncSafe]
  );

  const editShelf = useCallback(
    (shelfId: string, patch: UpdateShelfPatch) => {
      setShelves((prev) => {
        const next = updateShelf(prev, shelfId, patch);
        syncSafe(komaApi.setShelves(next));
        return next;
      });
    },
    [syncSafe]
  );

  const removeShelf = useCallback(
    (shelfId: string) => {
      setShelves((prev) => {
        const next = deleteShelf(prev, shelfId);
        syncSafe(komaApi.setShelves(next));
        return next;
      });
      setAddingToShelfId((curr) => (curr === shelfId ? null : curr));
    },
    [syncSafe]
  );

  const toggleShelfFavoriteById = useCallback(
    (shelfId: string): boolean => {
      const target = shelves.find((s) => s.id === shelfId);
      const nextFav = target ? !Boolean(target.isFavorite) : false;
      setShelves((prev) => {
        const next = toggleShelfFavorite(prev, shelfId).next;
        syncSafe(komaApi.setShelves(next));
        return next;
      });
      return nextFav;
    },
    [shelves, syncSafe]
  );

  const addMangaToShelfById = useCallback(
    (shelfId: string, mangaId: string) => {
      setShelves((prev) => {
        const next = addMangaToShelf(prev, shelfId, mangaId);
        syncSafe(komaApi.setShelves(next));
        return next;
      });
    },
    [syncSafe]
  );

  const removeMangaFromShelfById = useCallback(
    (shelfId: string, mangaId: string) => {
      const updated = removeMangaFromShelf(shelves, shelfId, mangaId);
      setShelves(updated.next);
      syncSafe(komaApi.setShelves(updated.next));
      return {
        removedIndex: updated.removedIndex,
        prevUpdatedAt: updated.prevUpdatedAt,
      };
    },
    [shelves, syncSafe]
  );

  const restoreMangaToShelfById = useCallback(
    (
      shelfId: string,
      mangaId: string,
      originalIndex: number,
      prevUpdatedAt?: number
    ) => {
      setShelves((prev) => {
        const next = restoreMangaToShelf(
          prev,
          shelfId,
          mangaId,
          originalIndex,
          prevUpdatedAt
        );
        syncSafe(komaApi.setShelves(next));
        return next;
      });
    },
    [syncSafe]
  );

  const toggleMangaInShelfById = useCallback(
    (shelfId: string, mangaId: string): boolean => {
      const target = shelves.find((s) => s.id === shelfId);
      const willAdd = target ? !target.mangaIds.includes(mangaId) : false;
      setShelves((prev) => {
        const next = toggleMangaInShelf(prev, shelfId, mangaId).next;
        syncSafe(komaApi.setShelves(next));
        return next;
      });
      return willAdd;
    },
    [shelves, syncSafe]
  );

  const applyMangaShelves = useCallback(
    (mangaId: string, targetShelfIds: string[]) => {
      const res = setMangaShelves(shelves, mangaId, targetShelfIds);
      setShelves(res.next);
      syncSafe(komaApi.setShelves(res.next));
      return {
        addedCount: res.addedCount,
        removedCount: res.removedCount,
        addedShelfNames: res.addedShelfNames,
      };
    },
    [shelves, syncSafe]
  );

  const startAddToShelfFlow = useCallback(
    (shelfId: string) => {
      const target = shelves.find((s) => s.id === shelfId);
      setAddingToShelfId(shelfId);
      pendingRestoreScrollRef.current = 0;
      setNavStack((prev) => {
        const hasLibrary = prev.some((e) => e.type === 'library');
        const base: NavEntry[] = hasLibrary
          ? [{ type: 'home', scrollY: 0 }, { type: 'library', scrollY: 0 }]
          : [{ type: 'home', scrollY: 0 }];
        return [...base, { type: 'explore', scrollY: 0 }];
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (target) {
        showToast(`Select manga to add to ${target.name}`, { variant: 'info' });
      }
    },
    [shelves, showToast]
  );

  const finishAddToShelfFlow = useCallback(() => {
    const targetShelfId = addingToShelfId;
    setAddingToShelfId(null);
    pendingRestoreScrollRef.current = 0;
    if (targetShelfId) {
      setPendingLibraryTab((prev) => ({
        tab: 'shelves',
        key: (prev?.key ?? 0) + 1,
      }));
      setNavStack([
        { type: 'home', scrollY: 0 },
        { type: 'library', scrollY: 0 },
        { type: 'shelf', shelfId: targetShelfId, scrollY: 0 },
      ]);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [addingToShelfId]);

  const openMangaDetail = useCallback((id: string, fallbackCard?: MangaCardItem) => {
    if (fallbackCard) {
      setFallbackCards((prev) =>
        prev[id] ? prev : { ...prev, [id]: fallbackCard }
      );
    }
    const currentY = window.scrollY;
    pendingRestoreScrollRef.current = 0;
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.type === 'detail' && top.mangaId === id) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return prev;
      }
      return pushNavEntry(prev, { type: 'detail', mangaId: id, scrollY: 0 }, currentY);
    });
  }, []);

  const openAuth = useCallback((mode: AuthMode = 'signin') => {
    const currentY = window.scrollY;
    pendingRestoreScrollRef.current = 0;
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.type === 'auth') {
        if (top.mode === mode) return prev;
        return [...prev.slice(0, -1), { type: 'auth', mode, scrollY: 0 }];
      }
      return pushNavEntry(prev, { type: 'auth', mode, scrollY: 0 }, currentY);
    });
  }, []);

  const openReader = useCallback(
    (
      mangaId: string,
      chapterNumber: number,
      initialPage = 1,
      fallbackCard?: MangaCardItem
    ) => {
      if (!siteControls.allowGuestReading && !currentUser) {
        showToast('Sign in to read chapters on Koma.', { variant: 'warning' });
        openAuth('signin');
        return;
      }

      if (fallbackCard) {
        setFallbackCards((prev) =>
          prev[mangaId] ? prev : { ...prev, [mangaId]: fallbackCard }
        );
      }

      const resolved = resolveDetailById(
        mangaId,
        catalogMap,
        fallbackCard ?? fallbackCards[mangaId] ?? null,
        catalog,
        { heroSlides, continueReadingItems: continueReadingSeed }
      );
      const chapterObj = resolved?.chapters.find((c) => c.number === chapterNumber);
      const totalPages = Math.max(1, chapterObj?.pageCount ?? 18);
      const safeInitialPage = Math.max(1, Math.min(totalPages, initialPage));
      const chapterTitle = chapterObj?.title?.trim() || `Chapter ${chapterNumber}`;
      const now = Date.now();

      setReadingProgress((prev) => {
        const next = upsertReadingProgress(
          prev,
          mangaId,
          chapterNumber,
          safeInitialPage,
          totalPages,
          false
        );
        syncSafe(komaApi.setReadingProgress(next));
        return next;
      });
      setReadingHistory((prev) => {
        const next = upsertReadingHistoryEntry(prev, {
          mangaId,
          chapterNumber,
          chapterTitle,
          page: safeInitialPage,
          totalPages,
          readAt: now,
        });
        syncSafe(komaApi.setReadingHistory(next));
        return next;
      });

      const currentY = window.scrollY;
      pendingRestoreScrollRef.current = 0;
      const nextEntry: NavEntry = {
        type: 'reader',
        mangaId,
        chapterNumber,
        initialPage: safeInitialPage,
        scrollY: 0,
      };
      setNavStack((prev) => {
        const top = prev[prev.length - 1];
        if (top && top.type === 'reader') {
          return [...prev.slice(0, -1), nextEntry];
        }
        return pushNavEntry(prev, nextEntry, currentY);
      });
    },
    [
      siteControls.allowGuestReading,
      currentUser,
      showToast,
      openAuth,
      catalogMap,
      fallbackCards,
      catalog,
      heroSlides,
      continueReadingSeed,
      syncSafe,
    ]
  );

  const exitAuth = useCallback(() => {
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (!top || top.type !== 'auth') {
        return prev;
      }
      if (prev.length <= 1) {
        pendingRestoreScrollRef.current = 0;
        return [{ type: 'home', scrollY: 0 }];
      }
      const { nextStack, restoreScrollY } = popNavEntry(prev);
      pendingRestoreScrollRef.current = restoreScrollY;
      return nextStack;
    });
  }, []);

  const signUp = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
    }): Promise<AuthOperationResult> => {
      if (!siteControls.allowSignUps) {
        return {
          ok: false,
          field: 'general',
          error: 'New sign ups are temporarily paused.',
        };
      }
      try {
        const result = await komaApi.signUp({ ...input, theme: settings.theme });
        if (result.ok) {
          setCurrentUser(result.user);
        }
        return result;
      } catch (err) {
        return {
          ok: false,
          field: 'general',
          error:
            err instanceof Error
              ? err.message
              : 'Unable to create account right now.',
        };
      }
    },
    [siteControls.allowSignUps, settings.theme]
  );

  const signIn = useCallback(
    async (input: {
      email: string;
      password: string;
    }): Promise<AuthOperationResult> => {
      try {
        const result = await komaApi.signIn(input);
        if (result.ok) {
          setCurrentUser(result.user);
          if (result.user.theme) {
            setSettings((prev) => ({ ...prev, theme: result.user.theme! }));
          }
        }
        return result;
      } catch (err) {
        return {
          ok: false,
          field: 'general',
          error:
            err instanceof Error ? err.message : 'Unable to sign in right now.',
        };
      }
    },
    []
  );

  const signInWithGoogle = useCallback(
    async (input: {
      name?: string;
      email: string;
    }): Promise<AuthOperationResult> => {
      try {
        const result = await komaApi.signInWithGoogle({
          ...input,
          theme: settings.theme,
        });
        if (result.ok) {
          setCurrentUser(result.user);
          if (result.user.theme) {
            setSettings((prev) => ({ ...prev, theme: result.user.theme! }));
          }
        }
        return result;
      } catch (err) {
        return {
          ok: false,
          field: 'general',
          error:
            err instanceof Error
              ? err.message
              : 'Unable to connect Google account right now.',
        };
      }
    },
    [settings.theme]
  );

  const signOut = useCallback(async () => {
    setCurrentUser(null);
    try {
      await komaApi.signOut();
    } catch {
      // Session cleared locally in memory even if remote signout call fails
    }
  }, []);

  const updateProfile = useCallback(
    async (
      patch: UpdateProfilePatch
    ): Promise<
      | { ok: true }
      | { ok: false; field: 'name' | 'username' | 'general'; error: string }
    > => {
      if (!currentUser) {
        return {
          ok: false,
          field: 'general',
          error: 'Sign in to edit your profile.',
        };
      }
      try {
        const result = await komaApi.updateProfile(patch);
        if (!result.ok) {
          return result;
        }
        setCurrentUser(result.user);
        if (patch.theme) {
          setSettings((prev) => ({ ...prev, theme: patch.theme! }));
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          field: 'general',
          error:
            err instanceof Error ? err.message : 'Unable to save profile changes.',
        };
      }
    },
    [currentUser]
  );

  const exportLibraryBackup = useCallback(() => {
    const payload = buildBackupPayload({
      user: currentUser,
      saved: savedEntries,
      shelves,
      history: readingHistory,
      pinnedFavorites,
      favoritesManga: favoriteMangaIds,
      engagement,
      settings,
    });
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = formatBackupFilename();
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [
    currentUser,
    savedEntries,
    shelves,
    readingHistory,
    pinnedFavorites,
    favoriteMangaIds,
    engagement,
    settings,
  ]);

  const importLibraryBackup = useCallback(
    async (
      rawJson: string
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      const parsed = parseBackupPayload(rawJson);
      if (!parsed.ok) {
        return parsed;
      }
      const { payload } = parsed;
      try {
        await komaApi.importBackup(payload);
        setSavedEntries(payload.saved);
        setShelves(payload.shelves);
        setReadingHistory(payload.history);
        setPinnedFavoritesState(payload.pinnedFavorites.slice(0, 3));
        if (payload.favoritesManga !== undefined) {
          setFavoriteMangaIds(payload.favoritesManga);
        }
        if (payload.engagement !== undefined) {
          setEngagement(payload.engagement);
        }
        setSettings(payload.settings);
        setReaderSettings((prev) => ({
          ...prev,
          mode: payload.settings.defaultReadingMode === 'paged' ? 'rtl' : 'vertical',
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to sync imported backup right now.',
        };
      }
    },
    []
  );

  const loadMoreTrendingBatch = useCallback(
    async (batchIndex: number): Promise<MangaCardItem[]> => {
      try {
        const items = await komaApi.loadMoreTrending(batchIndex);
        return items;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not load more series',
          { variant: 'error' }
        );
        return [];
      }
    },
    [showToast]
  );

  const getCmsPage = useCallback((pageId: LegalSupportPageId) => {
    return komaApi.getCmsPage(pageId);
  }, []);

  const submitStructuredReport = useCallback(
    (input: StructuredSubmissionInput) => {
      return komaApi.submitReport(input);
    },
    []
  );

  const goBack = useCallback(() => {
    resetBrowserUrlIfSubpath();
    setNavStack((prev) => {
      const { nextStack, restoreScrollY } = popNavEntry(prev);
      pendingRestoreScrollRef.current = restoreScrollY;
      return nextStack;
    });
  }, []);

  const resetToHomeSafe = useCallback(() => {
    resetBrowserUrlIfSubpath();
    setAddingToShelfId(null);
    pendingRestoreScrollRef.current = 0;
    setNavStack([{ type: 'home', scrollY: 0 }]);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const retryConnection = useCallback((): boolean => {
    const next = rawRetryConnection();
    if (next) {
      showToast('Connection restored', { variant: 'success' });
      void hydrateCloudState();
    } else {
      showToast('Still offline — reconnect to continue', {
        variant: 'warning',
      });
    }
    return next;
  }, [rawRetryConnection, showToast, hydrateCloudState]);

  const openNotifications = useCallback(() => {
    setBellUnreadCleared(true);
    syncSafe(komaApi.setNotificationState({ bellCleared: true }));
    const currentY = window.scrollY;
    pendingRestoreScrollRef.current = 0;
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.type === 'notifications') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return prev;
      }
      return pushNavEntry(prev, { type: 'notifications', scrollY: 0 }, currentY);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [syncSafe]);

  const openDownloadApp = useCallback(() => {
    const currentY = window.scrollY;
    pendingRestoreScrollRef.current = 0;
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.type === 'download-app') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return prev;
      }
      return pushNavEntry(prev, { type: 'download-app', scrollY: 0 }, currentY);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setBellUnreadCleared(true);
    const nextRead = markAllNotificationsRead(allNotifications);
    setReadNotificationIds(nextRead);
    syncSafe(
      komaApi.setNotificationState({ bellCleared: true, readIds: nextRead })
    );
  }, [allNotifications, syncSafe]);

  const clearAllNotifications = useCallback(() => {
    setBellUnreadCleared(true);
    setNotificationsClearedAll(true);
    syncSafe(
      komaApi.setNotificationState({ bellCleared: true, clearedAll: true })
    );
  }, [syncSafe]);

  const restoreNotifications = useCallback(() => {
    setNotificationsClearedAll(false);
    syncSafe(komaApi.setNotificationState({ clearedAll: false }));
  }, [syncSafe]);

  const openExploreWithGenre = useCallback((genre: ExploreGenre) => {
    pendingRestoreScrollRef.current = 0;
    setPendingExploreGenre((prev) => ({
      genre,
      key: (prev?.key ?? 0) + 1,
    }));
    setNavStack([{ type: 'home', scrollY: 0 }, { type: 'explore', scrollY: 0 }]);
  }, []);

  const clearPendingExploreGenre = useCallback(() => {
    setPendingExploreGenre(null);
  }, []);

  const openExploreShelfConcept = useCallback((shelfId: string) => {
    pendingRestoreScrollRef.current = 0;
    setPendingExploreConcept((prev) => ({
      kind: 'shelf',
      shelfId,
      key: (prev?.key ?? 0) + 1,
    }));
    setNavStack([{ type: 'home', scrollY: 0 }, { type: 'explore', scrollY: 0 }]);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const openExploreGenreConcept = useCallback((genre: ExploreGenre) => {
    pendingRestoreScrollRef.current = 0;
    setPendingExploreConcept((prev) => ({
      kind: 'genre',
      genre,
      key: (prev?.key ?? 0) + 1,
    }));
    setNavStack([{ type: 'home', scrollY: 0 }, { type: 'explore', scrollY: 0 }]);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const clearPendingExploreConcept = useCallback(() => {
    setPendingExploreConcept(null);
  }, []);

  const openLibraryWithTab = useCallback((tab: LibraryTab) => {
    pendingRestoreScrollRef.current = 0;
    setPendingLibraryTab((prev) => ({
      tab,
      key: (prev?.key ?? 0) + 1,
    }));
    setNavStack([{ type: 'home', scrollY: 0 }, { type: 'library', scrollY: 0 }]);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const clearPendingLibraryTab = useCallback(() => {
    setPendingLibraryTab(null);
  }, []);

  const openNotificationItem = useCallback(
    (item: NotificationItem) => {
      setBellUnreadCleared(true);
      setReadNotificationIds((prev) => {
        const next = markNotificationRead(prev, item.id);
        syncSafe(
          komaApi.setNotificationState({ bellCleared: true, readIds: next })
        );
        return next;
      });
      const { target } = item;
      if (target.kind === 'reader') {
        openReader(target.mangaId, target.chapterNumber, 1);
      } else if (target.kind === 'detail') {
        openMangaDetail(target.mangaId);
      } else if (target.kind === 'article') {
        openArticle(target.articleId);
      } else if (target.kind === 'legal') {
        openLegalSupportPage(target.pageId);
      } else if (target.kind === 'library') {
        openLibraryWithTab(target.tab);
      }
    },
    [
      syncSafe,
      openReader,
      openMangaDetail,
      openArticle,
      openLegalSupportPage,
      openLibraryWithTab,
    ]
  );

  const addUserReview = useCallback(
    (
      mangaId: string,
      payload: { rating: number; body: string; hasSpoiler: boolean; author?: string }
    ) => {
      if (!siteControls.allowPublicReviews) {
        showToast('Public reviews are currently paused.', { variant: 'warning' });
        return;
      }
      const trimmed = payload.body.trim();
      if (!trimmed) return;
      const nextReview: MangaReview = {
        id: `user-${mangaId}-${Date.now()}`,
        mangaId,
        author: payload.author?.trim() || 'You',
        rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
        dateLabel: 'Just now',
        timestamp: Date.now(),
        body: trimmed,
        helpfulCount: 0,
        hasSpoiler: payload.hasSpoiler,
        isUserReview: true,
      };
      setUserReviews((prev) => {
        const next = {
          ...prev,
          [mangaId]: [nextReview, ...(prev[mangaId] ?? [])],
        };
        syncSafe(komaApi.setUserReviews(next));
        return next;
      });
    },
    [siteControls.allowPublicReviews, showToast, syncSafe]
  );

  const toggleHelpfulReview = useCallback(
    (reviewId: string) => {
      setHelpfulReviewIds((prev) => {
        const next = toggleBookmarkId(prev, reviewId);
        syncSafe(komaApi.setHelpfulReviewIds(next));
        return next;
      });
    },
    [syncSafe]
  );

  const updateReadingProgress = useCallback(
    (
      mangaId: string,
      chapterNumber: number,
      page: number,
      totalPages: number,
      forceMarkRead = false,
      chapterTitle?: string
    ) => {
      setReadingProgress((prev) => {
        const current = prev[mangaId];
        if (
          current &&
          !forceMarkRead &&
          current.lastReadChapter === chapterNumber &&
          current.lastReadPage === page &&
          current.totalPages === totalPages &&
          current.readChapterNumbers.includes(chapterNumber)
        ) {
          return prev;
        }
        const next = upsertReadingProgress(
          prev,
          mangaId,
          chapterNumber,
          page,
          totalPages,
          forceMarkRead
        );
        syncSafe(komaApi.setReadingProgress(next));
        return next;
      });

      const resolvedTitle = chapterTitle?.trim() || `Chapter ${chapterNumber}`;
      setReadingHistory((prev) => {
        const top = prev[0];
        if (
          top &&
          !forceMarkRead &&
          top.mangaId === mangaId &&
          top.chapterNumber === chapterNumber &&
          top.page === page &&
          top.totalPages === totalPages
        ) {
          return prev;
        }
        const next = upsertReadingHistoryEntry(prev, {
          mangaId,
          chapterNumber,
          chapterTitle: resolvedTitle,
          page,
          totalPages,
          readAt: Date.now(),
        });
        syncSafe(komaApi.setReadingHistory(next));
        return next;
      });
    },
    [syncSafe]
  );

  const updateReaderSettings = useCallback(
    (partial: Partial<ReaderSettings>) => {
      setReaderSettings((prev) => {
        const next = { ...prev, ...partial };
        syncSafe(komaApi.setReaderSettings(next));
        return next;
      });
    },
    [syncSafe]
  );

  const rateChapter = useCallback(
    (mangaId: string, chapterNumber: number, stars: number) => {
      const safe = Math.max(1, Math.min(5, Math.round(stars)));
      const key = getChapterRatingKey(mangaId, chapterNumber);
      setChapterRatings((prev) => {
        const next = { ...prev, [key]: safe };
        syncSafe(komaApi.setChapterRatings(next));
        return next;
      });
    },
    [syncSafe]
  );

  const toggleSaveArticle = useCallback(
    (articleId: string) => {
      setSavedArticleIds((prev) => {
        const next = toggleBookmarkId(prev, articleId);
        syncSafe(komaApi.setSavedArticles(next));
        return next;
      });
    },
    [syncSafe]
  );

  const toggleArticleFontSize = useCallback(() => {
    setSettings((prev) => {
      const nextScale = cycleArticleFontSize(prev.articleFontSize);
      const next = { ...prev, articleFontSize: nextScale };
      syncSafe(komaApi.setArticleFontSize(nextScale));
      if (currentUser || komaApi.isDemoMode()) {
        syncSafe(komaApi.updateSettings(next));
      }
      return next;
    });
  }, [currentUser, syncSafe]);

  const toggleArticleReaction = useCallback(
    (articleId: string, kind: 'hype' | 'love') => {
      setArticleReactions((prev) => {
        const next = toggleArticleReactionState(prev, articleId, kind);
        syncSafe(komaApi.setArticleReactions(next));
        return next;
      });
    },
    [syncSafe]
  );

  const value = useMemo<KomaContextValue>(
    () => ({
      isHydrating,
      theme,
      toggleTheme,
      siteControls,
      refreshSiteControls,
      heroSlides,
      recommendedItems,
      initialTrendingItems,
      hasMoreTrending,
      loadMoreTrendingBatch,
      exploreShelves,
      quickSearchChips,
      newsUpdates,
      footerData,
      presets,
      getCmsPage,
      submitStructuredReport,
      savedIds,
      savedEntries,
      toggleSave,
      removeSavedBookmark,
      restoreSavedBookmark,
      readingHistory,
      clearReadingHistory,
      activePage,
      activeMangaId,
      activeDetail,
      activeReader,
      activeArticleId,
      activeArticle,
      activeShelfId,
      activeShelf,
      activeLegalPage,
      activeAuthMode,
      currentUser,
      openAuth,
      exitAuth,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      updateProfile,
      settings,
      updateSettings,
      pinnedFavorites,
      setPinnedFavorites,
      favoriteMangaIds,
      toggleFavoriteManga,
      removeFavoriteManga,
      restoreFavoriteManga,
      engagement,
      trackMangaVisit,
      trackMangaTime,
      trackShelfVisit,
      trackShelfTime,
      exportLibraryBackup,
      importLibraryBackup,
      canGoBack,
      navigateTo,
      openDownloadApp,
      notifications,
      readNotificationIds,
      hasUnreadBellDot,
      openNotifications,
      openNotificationItem,
      markAllNotificationsAsRead,
      clearAllNotifications,
      restoreNotifications,
      isOnline,
      retryConnection,
      resetToHomeSafe,
      openArticle,
      openShelfDetail,
      openLegalSupportPage,
      openMangaDetail,
      openReader,
      goBack,
      shelves,
      createNewShelf,
      editShelf,
      removeShelf,
      toggleShelfFavoriteById,
      addMangaToShelfById,
      removeMangaFromShelfById,
      restoreMangaToShelfById,
      toggleMangaInShelfById,
      applyMangaShelves,
      addingToShelfId,
      startAddToShelfFlow,
      finishAddToShelfFlow,
      openExploreWithGenre,
      pendingExploreGenre,
      clearPendingExploreGenre,
      openExploreShelfConcept,
      openExploreGenreConcept,
      pendingExploreConcept,
      clearPendingExploreConcept,
      openLibraryWithTab,
      pendingLibraryTab,
      clearPendingLibraryTab,
      focusSearchSignal,
      catalog,
      catalogMap,
      syncedContinueReading,
      showToast,
      isDockVisible,
      resetDockVisibility,
      acquireOverlayLock,
      userReviews,
      addUserReview,
      helpfulReviewIds,
      toggleHelpfulReview,
      readingProgress,
      updateReadingProgress,
      readerSettings,
      updateReaderSettings,
      chapterRatings,
      rateChapter,
      savedArticleIds,
      toggleSaveArticle,
      articleFontSize,
      toggleArticleFontSize,
      articleReactions,
      toggleArticleReaction,
    }),
    [
      isHydrating,
      theme,
      toggleTheme,
      siteControls,
      refreshSiteControls,
      heroSlides,
      recommendedItems,
      initialTrendingItems,
      hasMoreTrending,
      loadMoreTrendingBatch,
      exploreShelves,
      quickSearchChips,
      newsUpdates,
      footerData,
      presets,
      getCmsPage,
      submitStructuredReport,
      savedIds,
      savedEntries,
      toggleSave,
      removeSavedBookmark,
      restoreSavedBookmark,
      readingHistory,
      clearReadingHistory,
      activePage,
      activeMangaId,
      activeDetail,
      activeReader,
      activeArticleId,
      activeArticle,
      activeShelfId,
      activeShelf,
      activeLegalPage,
      activeAuthMode,
      currentUser,
      openAuth,
      exitAuth,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      updateProfile,
      settings,
      updateSettings,
      pinnedFavorites,
      setPinnedFavorites,
      favoriteMangaIds,
      toggleFavoriteManga,
      removeFavoriteManga,
      restoreFavoriteManga,
      engagement,
      trackMangaVisit,
      trackMangaTime,
      trackShelfVisit,
      trackShelfTime,
      exportLibraryBackup,
      importLibraryBackup,
      canGoBack,
      navigateTo,
      openDownloadApp,
      notifications,
      readNotificationIds,
      hasUnreadBellDot,
      openNotifications,
      openNotificationItem,
      markAllNotificationsAsRead,
      clearAllNotifications,
      restoreNotifications,
      isOnline,
      retryConnection,
      resetToHomeSafe,
      openArticle,
      openShelfDetail,
      openLegalSupportPage,
      openMangaDetail,
      openReader,
      goBack,
      shelves,
      createNewShelf,
      editShelf,
      removeShelf,
      toggleShelfFavoriteById,
      addMangaToShelfById,
      removeMangaFromShelfById,
      restoreMangaToShelfById,
      toggleMangaInShelfById,
      applyMangaShelves,
      addingToShelfId,
      startAddToShelfFlow,
      finishAddToShelfFlow,
      openExploreWithGenre,
      pendingExploreGenre,
      clearPendingExploreGenre,
      openExploreShelfConcept,
      openExploreGenreConcept,
      pendingExploreConcept,
      clearPendingExploreConcept,
      openLibraryWithTab,
      pendingLibraryTab,
      clearPendingLibraryTab,
      focusSearchSignal,
      catalog,
      catalogMap,
      syncedContinueReading,
      showToast,
      isDockVisible,
      resetDockVisibility,
      acquireOverlayLock,
      userReviews,
      addUserReview,
      helpfulReviewIds,
      toggleHelpfulReview,
      readingProgress,
      updateReadingProgress,
      readerSettings,
      updateReaderSettings,
      chapterRatings,
      rateChapter,
      savedArticleIds,
      toggleSaveArticle,
      articleFontSize,
      toggleArticleFontSize,
      articleReactions,
      toggleArticleReaction,
    ]
  );

  return (
    <KomaContext.Provider value={value}>
      {children}
      <ToastPortal
        message={toast.message}
        toastKey={toast.key}
        variant={toast.variant}
        title={toast.title}
        onUndo={toast.onUndo}
        durationMs={toast.durationMs}
        isDockVisible={isDockVisible && !isFullScreenRoute}
        onDismiss={dismissToast}
      />
    </KomaContext.Provider>
  );
}

export function useKoma(): KomaContextValue {
  const ctx = useContext(KomaContext);
  if (!ctx) {
    throw new Error('useKoma must be used inside KomaProvider');
  }
  return ctx;
}
