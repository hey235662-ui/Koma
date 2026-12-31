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
  SHELVES_STORAGE_KEY,
  type UpdateShelfPatch,
  addMangaToShelf,
  createShelf,
  deleteShelf,
  parseShelves,
  removeMangaFromShelf,
  restoreMangaToShelf,
  setMangaShelves,
  toggleMangaInShelf,
  toggleShelfFavorite,
  updateShelf,
} from '../data/shelves';
import {
  FAVORITES_MANGA_STORAGE_KEY,
  parseFavoriteMangaIds,
  removeFavoriteMangaId,
  restoreFavoriteMangaId,
  toggleFavoriteMangaId,
} from '../data/favorites';
import {
  ENGAGEMENT_STORAGE_KEY,
  type EngagementStore,
  parseEngagementStore,
  recordEntityTime,
  recordEntityVisit,
} from '../data/engagement';
import {
  ACCOUNTS_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
  type AuthOperationResult,
  type KomaUser,
  type StoredAccount,
  type UpdateProfilePatch,
  authenticateAccount,
  parseActiveUser,
  parseStoredAccounts,
  registerAccount,
  signInWithGoogleAccount,
  updateUserAccount,
} from '../data/auth';
import {
  type KomaSettings,
  DEFAULT_KOMA_SETTINGS,
  PINNED_FAVORITES_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  buildBackupPayload,
  formatBackupFilename,
  parseBackupPayload,
  parseKomaSettings,
  parsePinnedFavorites,
} from '../data/settings';
import type { NewsUpdateItem } from '../data/updates';
import {
  NOTIFICATIONS_BELL_CLEARED_KEY,
  NOTIFICATIONS_CLEARED_ALL_KEY,
  NOTIFICATION_READ_IDS_KEY,
  type NotificationItem,
  countUnreadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  parseNotificationReadIds,
  parseNotificationsBellCleared,
} from '../data/notifications';
import type {
  IssueReportCategory,
  LegalSupportPageId,
} from '../data/editorialPages';
import { komaApi } from '../services/komaApi';
import type {
  AppPage,
  AuthMode,
  CatalogSeries,
  ContinueReadingItem,
  ExploreGenre,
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
  ThemeMode,
} from '../types/manga';
import { parseSavedIds, toggleBookmarkId } from '../utils/catalogHelpers';
import {
  parseReadingHistory,
  parseSavedBookmarks,
  removeSavedBookmarkEntry,
  restoreSavedBookmarkEntry,
  toggleSavedBookmarkEntry,
  upsertReadingHistoryEntry,
} from '../utils/libraryHelpers';
import {
  parseUserReviews,
  popNavEntry,
  pushNavEntry,
  resolveDetailById,
} from '../utils/detailHelpers';
import {
  DEFAULT_READER_SETTINGS,
  buildSyncedContinueReading,
  getChapterRatingKey,
  parseChapterRatings,
  parseReaderSettings,
  parseReadingProgress,
  upsertReadingProgress,
} from '../utils/readerHelpers';
import {
  type ArticleFontSize,
  type ArticleReactionState,
  cycleArticleFontSize,
  parseArticleFontSize,
  parseArticleReactions,
  parseSavedArticles,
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

const THEME_STORAGE_KEY = 'koma:theme';
const BOOKMARKS_STORAGE_KEY = 'koma:bookmarks';
const USER_REVIEWS_STORAGE_KEY = 'koma_user_reviews';
const HELPFUL_REVIEWS_STORAGE_KEY = 'koma_helpful_reviews';
const READING_PROGRESS_STORAGE_KEY = 'koma_reading_progress';
const READING_HISTORY_STORAGE_KEY = 'koma_reading_history';
const HISTORY_CLEARED_STORAGE_KEY = 'koma_history_cleared';
const READER_SETTINGS_STORAGE_KEY = 'koma_reader_settings';
const CHAPTER_RATINGS_STORAGE_KEY = 'koma_chapter_ratings';
const SAVED_ARTICLES_STORAGE_KEY = 'koma_saved_articles';
const ARTICLE_FONT_SIZE_STORAGE_KEY = 'koma_article_font_size';
const ARTICLE_REACTIONS_STORAGE_KEY = 'koma_article_reactions';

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
}

export type PendingExploreConcept =
  | { kind: 'shelf'; shelfId: string; key: number }
  | { kind: 'genre'; genre: ExploreGenre; key: number }
  | { kind: 'reset'; key: number };

interface KomaContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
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
  signUp: (input: { name: string; email: string; password: string }) => AuthOperationResult;
  signIn: (input: { email: string; password: string }) => AuthOperationResult;
  signInWithGoogle: (input: { name?: string; email: string }) => AuthOperationResult;
  signOut: () => void;
  updateProfile: (
    patch: UpdateProfilePatch
  ) => { ok: true } | { ok: false; field: 'name' | 'username'; error: string };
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
  importLibraryBackup: (rawJson: string) => { ok: true } | { ok: false; error: string };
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
      | 'not-found'
    >,
    options?: NavigateOptions
  ) => void;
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

function getInitialTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'dark';
}

function getInitialSavedEntries(): SavedBookmarkEntry[] {
  try {
    const parsed = parseSavedBookmarks(window.localStorage.getItem(BOOKMARKS_STORAGE_KEY));
    return parsed === null ? komaApi.getSeededBookmarks() : parsed;
  } catch {
    return komaApi.getSeededBookmarks();
  }
}

function getInitialReadingHistory(): ReadingHistoryEntry[] {
  try {
    const wasCleared = window.localStorage.getItem(HISTORY_CLEARED_STORAGE_KEY) === 'true';
    const parsed = parseReadingHistory(window.localStorage.getItem(READING_HISTORY_STORAGE_KEY));
    if (wasCleared) {
      return parsed ?? [];
    }
    if (parsed === null || parsed.length === 0) {
      return komaApi.getSeededHistory();
    }
    return parsed;
  } catch {
    return komaApi.getSeededHistory();
  }
}

function getInitialUserReviews(): Record<string, MangaReview[]> {
  try {
    return parseUserReviews(window.localStorage.getItem(USER_REVIEWS_STORAGE_KEY));
  } catch {
    return {};
  }
}

function getInitialHelpfulIds(): string[] {
  try {
    return parseSavedIds(window.localStorage.getItem(HELPFUL_REVIEWS_STORAGE_KEY));
  } catch {
    return [];
  }
}

function getInitialReadingProgress(): Record<string, ReadingProgressEntry> {
  try {
    return parseReadingProgress(window.localStorage.getItem(READING_PROGRESS_STORAGE_KEY));
  } catch {
    return {};
  }
}

function getInitialReaderSettings(): ReaderSettings {
  try {
    return parseReaderSettings(window.localStorage.getItem(READER_SETTINGS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_READER_SETTINGS };
  }
}

function getInitialChapterRatings(): Record<string, number> {
  try {
    return parseChapterRatings(window.localStorage.getItem(CHAPTER_RATINGS_STORAGE_KEY));
  } catch {
    return {};
  }
}

function getInitialSavedArticles(): string[] {
  try {
    return parseSavedArticles(window.localStorage.getItem(SAVED_ARTICLES_STORAGE_KEY));
  } catch {
    return [];
  }
}

function getInitialArticleFontSize(): ArticleFontSize {
  try {
    return parseArticleFontSize(window.localStorage.getItem(ARTICLE_FONT_SIZE_STORAGE_KEY));
  } catch {
    return 'md';
  }
}

function getInitialSettings(): KomaSettings {
  const fallbackTheme = getInitialTheme();
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw !== null) {
      return parseKomaSettings(raw, fallbackTheme);
    }
    return {
      ...DEFAULT_KOMA_SETTINGS,
      theme: fallbackTheme,
      articleFontSize: getInitialArticleFontSize(),
    };
  } catch {
    return { ...DEFAULT_KOMA_SETTINGS, theme: fallbackTheme };
  }
}

function getInitialPinnedFavorites(): string[] {
  try {
    const parsed = parsePinnedFavorites(
      window.localStorage.getItem(PINNED_FAVORITES_STORAGE_KEY)
    );
    return parsed === null ? komaApi.getSeededPinnedFavorites() : parsed;
  } catch {
    return komaApi.getSeededPinnedFavorites();
  }
}

function getInitialArticleReactions(): Record<string, ArticleReactionState> {
  try {
    return parseArticleReactions(window.localStorage.getItem(ARTICLE_REACTIONS_STORAGE_KEY));
  } catch {
    return {};
  }
}

function getInitialShelves(): Shelf[] {
  try {
    const parsed = parseShelves(window.localStorage.getItem(SHELVES_STORAGE_KEY));
    return parsed === null ? komaApi.getSeededShelves() : parsed;
  } catch {
    return komaApi.getSeededShelves();
  }
}

function getInitialStoredAccounts(): StoredAccount[] {
  try {
    const parsed = parseStoredAccounts(
      window.localStorage.getItem(ACCOUNTS_STORAGE_KEY)
    );
    if (parsed === null || parsed.length === 0) {
      return komaApi.getSeededAccounts();
    }
    return parsed;
  } catch {
    return komaApi.getSeededAccounts();
  }
}

function getInitialAuthUser(): KomaUser | null {
  try {
    return parseActiveUser(window.localStorage.getItem(AUTH_USER_STORAGE_KEY));
  } catch {
    return null;
  }
}

function getInitialFavoriteMangaIds(): string[] {
  try {
    const parsed = parseFavoriteMangaIds(
      window.localStorage.getItem(FAVORITES_MANGA_STORAGE_KEY)
    );
    return parsed === null ? komaApi.getSeededFavoriteMangaIds() : parsed;
  } catch {
    return komaApi.getSeededFavoriteMangaIds();
  }
}

function getInitialEngagementStore(): EngagementStore {
  try {
    const parsed = parseEngagementStore(
      window.localStorage.getItem(ENGAGEMENT_STORAGE_KEY)
    );
    return parsed === null ? komaApi.getSeededEngagementStore() : parsed;
  } catch {
    return komaApi.getSeededEngagementStore();
  }
}

function getInitialBellCleared(): boolean {
  try {
    return parseNotificationsBellCleared(
      window.localStorage.getItem(NOTIFICATIONS_BELL_CLEARED_KEY)
    );
  } catch {
    return false;
  }
}

function getInitialNotificationReadIds(): string[] {
  try {
    const parsed = parseNotificationReadIds(
      window.localStorage.getItem(NOTIFICATION_READ_IDS_KEY)
    );
    return parsed === null ? komaApi.getDefaultReadNotificationIdsForMode() : parsed;
  } catch {
    return komaApi.getDefaultReadNotificationIdsForMode();
  }
}

function getInitialNotificationsClearedAll(): boolean {
  try {
    return parseNotificationsBellCleared(
      window.localStorage.getItem(NOTIFICATIONS_CLEARED_ALL_KEY)
    );
  } catch {
    return false;
  }
}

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
  const [settings, setSettings] = useState<KomaSettings>(getInitialSettings);
  const theme: ThemeMode = settings.theme;
  const articleFontSize: ArticleFontSize = settings.articleFontSize;
  const [pinnedFavorites, setPinnedFavoritesState] = useState<string[]>(
    getInitialPinnedFavorites
  );
  const [favoriteMangaIds, setFavoriteMangaIds] = useState<string[]>(
    getInitialFavoriteMangaIds
  );
  const [engagement, setEngagement] = useState<EngagementStore>(
    getInitialEngagementStore
  );
  const [accounts, setAccounts] = useState<StoredAccount[]>(
    getInitialStoredAccounts
  );
  const [currentUser, setCurrentUser] = useState<KomaUser | null>(
    getInitialAuthUser
  );
  const [savedEntries, setSavedEntries] = useState<SavedBookmarkEntry[]>(
    getInitialSavedEntries
  );
  const savedIds = useMemo(
    () => savedEntries.map((entry) => entry.mangaId),
    [savedEntries]
  );
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>(
    getInitialReadingHistory
  );
  const [shelves, setShelves] = useState<Shelf[]>(getInitialShelves);
  const [addingToShelfId, setAddingToShelfId] = useState<string | null>(null);
  const [navStack, setNavStack] = useState<NavEntry[]>(getInitialNavStack);
  const [bellUnreadCleared, setBellUnreadCleared] = useState<boolean>(
    getInitialBellCleared
  );
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(
    getInitialNotificationReadIds
  );
  const [notificationsClearedAll, setNotificationsClearedAll] = useState<boolean>(
    getInitialNotificationsClearedAll
  );
  const catalog = useMemo(() => komaApi.getExploreCatalog(), []);
  const heroSlides = useMemo(() => komaApi.getHeroSlides(), []);
  const continueReadingSeed = useMemo(() => komaApi.getContinueReadingSeed(), []);
  const newsUpdates = useMemo(() => komaApi.getUpdates(), []);
  const initialNotifications = useMemo(() => komaApi.getNotifications(), []);
  const notifications = useMemo(
    () => (notificationsClearedAll ? [] : initialNotifications),
    [notificationsClearedAll, initialNotifications]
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

  const [userReviews, setUserReviews] = useState<Record<string, MangaReview[]>>(
    getInitialUserReviews
  );
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<string[]>(
    getInitialHelpfulIds
  );
  const [readingProgress, setReadingProgress] = useState<
    Record<string, ReadingProgressEntry>
  >(getInitialReadingProgress);
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(
    getInitialReaderSettings
  );
  const [chapterRatings, setChapterRatings] = useState<Record<string, number>>(
    getInitialChapterRatings
  );
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>(
    getInitialSavedArticles
  );
  const [articleReactions, setArticleReactions] = useState<
    Record<string, ArticleReactionState>
  >(getInitialArticleReactions);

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
    if (!activeArticleId) {
      return null;
    }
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
    if (!activeMangaId) {
      return null;
    }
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
    if (!found) {
      return null;
    }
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
    if (pendingRestoreScrollRef.current === null) {
      return;
    }
    const targetY = pendingRestoreScrollRef.current;
    pendingRestoreScrollRef.current = null;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    });
  }, [navStack]);

  // Sync theme attribute, meta theme-color, and localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'light' ? '#F7F4EF' : '#0E0E0D'
      );
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  // Persist unified settings and sync reduced-motion attribute
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      settings.reducedMotion ? 'true' : 'false'
    );
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write errors
    }
  }, [settings]);

  // Persist pinned top-3 favorites
  useEffect(() => {
    try {
      window.localStorage.setItem(
        PINNED_FAVORITES_STORAGE_KEY,
        JSON.stringify(pinnedFavorites.slice(0, 3))
      );
    } catch {
      // Ignore storage write errors
    }
  }, [pinnedFavorites]);

  // Persist favorited manga IDs
  useEffect(() => {
    try {
      window.localStorage.setItem(
        FAVORITES_MANGA_STORAGE_KEY,
        JSON.stringify(favoriteMangaIds)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [favoriteMangaIds]);

  // Persist live manga & shelf engagement metrics
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ENGAGEMENT_STORAGE_KEY,
        JSON.stringify(engagement)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [engagement]);

  // Persist bookmarked series entries (chronological)
  useEffect(() => {
    try {
      window.localStorage.setItem(
        BOOKMARKS_STORAGE_KEY,
        JSON.stringify(savedEntries)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [savedEntries]);

  // Persist reading history entries
  useEffect(() => {
    try {
      window.localStorage.setItem(
        READING_HISTORY_STORAGE_KEY,
        JSON.stringify(readingHistory)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [readingHistory]);

  // Persist user reviews
  useEffect(() => {
    try {
      window.localStorage.setItem(
        USER_REVIEWS_STORAGE_KEY,
        JSON.stringify(userReviews)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [userReviews]);

  // Persist helpful review toggles
  useEffect(() => {
    try {
      window.localStorage.setItem(
        HELPFUL_REVIEWS_STORAGE_KEY,
        JSON.stringify(helpfulReviewIds)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [helpfulReviewIds]);

  // Persist reading progress
  useEffect(() => {
    try {
      window.localStorage.setItem(
        READING_PROGRESS_STORAGE_KEY,
        JSON.stringify(readingProgress)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [readingProgress]);

  // Persist reader settings
  useEffect(() => {
    try {
      window.localStorage.setItem(
        READER_SETTINGS_STORAGE_KEY,
        JSON.stringify(readerSettings)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [readerSettings]);

  // Persist chapter ratings
  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHAPTER_RATINGS_STORAGE_KEY,
        JSON.stringify(chapterRatings)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [chapterRatings]);

  // Persist saved articles
  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_ARTICLES_STORAGE_KEY,
        JSON.stringify(savedArticleIds)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [savedArticleIds]);

  // Persist article font size preference
  useEffect(() => {
    try {
      window.localStorage.setItem(ARTICLE_FONT_SIZE_STORAGE_KEY, articleFontSize);
    } catch {
      // Ignore storage write errors
    }
  }, [articleFontSize]);

  // Persist article reactions
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ARTICLE_REACTIONS_STORAGE_KEY,
        JSON.stringify(articleReactions)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [articleReactions]);

  // Persist custom shelves
  useEffect(() => {
    try {
      window.localStorage.setItem(SHELVES_STORAGE_KEY, JSON.stringify(shelves));
    } catch {
      // Ignore storage write errors
    }
  }, [shelves]);

  // Persist registered local accounts (keeps pre-seeded demo account synced)
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ACCOUNTS_STORAGE_KEY,
        JSON.stringify(accounts)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [accounts]);

  // Persist active signed-in session (never wipes guest Saved/History/Shelves on sign out)
  useEffect(() => {
    try {
      if (currentUser) {
        window.localStorage.setItem(
          AUTH_USER_STORAGE_KEY,
          JSON.stringify(currentUser)
        );
      } else {
        window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [currentUser]);

  // Persist notifications bell indicator cleared flag, read IDs, and cleared-all flag
  useEffect(() => {
    try {
      window.localStorage.setItem(
        NOTIFICATIONS_BELL_CLEARED_KEY,
        bellUnreadCleared ? 'true' : 'false'
      );
    } catch {
      // Ignore storage write errors
    }
  }, [bellUnreadCleared]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        NOTIFICATION_READ_IDS_KEY,
        JSON.stringify(readNotificationIds)
      );
    } catch {
      // Ignore storage write errors
    }
  }, [readNotificationIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        NOTIFICATIONS_CLEARED_ALL_KEY,
        notificationsClearedAll ? 'true' : 'false'
      );
    } catch {
      // Ignore storage write errors
    }
  }, [notificationsClearedAll]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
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

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<KomaSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (patch.defaultReadingMode) {
      const nextMode = patch.defaultReadingMode === 'paged' ? 'rtl' : 'vertical';
      setReaderSettings((prev) =>
        prev.mode === nextMode ? prev : { ...prev, mode: nextMode }
      );
    }
    if (patch.autoHideDock === false) {
      resetDockVisibility();
    }
  }, [resetDockVisibility]);

  const setPinnedFavorites = useCallback((ids: string[]) => {
    const seen = new Set<string>();
    const clean: string[] = [];
    for (const id of ids) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      clean.push(id);
      if (clean.length >= 3) break;
    }
    setPinnedFavoritesState(clean);
  }, []);

  const toggleFavoriteManga = useCallback(
    (mangaId: string): boolean => {
      const willAdd = !favoriteMangaIds.includes(mangaId);
      setFavoriteMangaIds((prev) => toggleFavoriteMangaId(prev, mangaId).next);
      return willAdd;
    },
    [favoriteMangaIds]
  );

  const removeFavoriteManga = useCallback((mangaId: string) => {
    setFavoriteMangaIds((prev) => removeFavoriteMangaId(prev, mangaId));
  }, []);

  const restoreFavoriteManga = useCallback((mangaId: string, originalIndex = 0) => {
    setFavoriteMangaIds((prev) => restoreFavoriteMangaId(prev, mangaId, originalIndex));
  }, []);

  const trackMangaVisit = useCallback((mangaId: string) => {
    setEngagement((prev) => recordEntityVisit(prev, 'manga', mangaId));
  }, []);

  const trackMangaTime = useCallback((mangaId: string, deltaSec: number) => {
    setEngagement((prev) => recordEntityTime(prev, 'manga', mangaId, deltaSec));
  }, []);

  const trackShelfVisit = useCallback((shelfId: string) => {
    setEngagement((prev) => recordEntityVisit(prev, 'shelves', shelfId));
  }, []);

  const trackShelfTime = useCallback((shelfId: string, deltaSec: number) => {
    setEngagement((prev) => recordEntityTime(prev, 'shelves', shelfId, deltaSec));
  }, []);

  const toggleSave = useCallback((id: string) => {
    setSavedEntries((prev) => toggleSavedBookmarkEntry(prev, id));
  }, []);

  const removeSavedBookmark = useCallback((id: string) => {
    setSavedEntries((prev) => removeSavedBookmarkEntry(prev, id));
  }, []);

  const restoreSavedBookmark = useCallback((entry: SavedBookmarkEntry) => {
    setSavedEntries((prev) => restoreSavedBookmarkEntry(prev, entry));
  }, []);

  const clearReadingHistory = useCallback(() => {
    try {
      window.localStorage.setItem(HISTORY_CLEARED_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage write errors
    }
    setReadingHistory([]);
  }, []);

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
        // Reset stack cleanly to root tab navigation when hopping Home <-> Explore <-> Updates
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

  const createNewShelf = useCallback((input: CreateShelfInput): Shelf => {
    const { next, created } = createShelf(shelves, input);
    setShelves(next);
    return created;
  }, [shelves]);

  const editShelf = useCallback((shelfId: string, patch: UpdateShelfPatch) => {
    setShelves((prev) => updateShelf(prev, shelfId, patch));
  }, []);

  const removeShelf = useCallback((shelfId: string) => {
    setShelves((prev) => deleteShelf(prev, shelfId));
    setAddingToShelfId((curr) => (curr === shelfId ? null : curr));
  }, []);

  const toggleShelfFavoriteById = useCallback(
    (shelfId: string): boolean => {
      const target = shelves.find((s) => s.id === shelfId);
      const nextFav = target ? !Boolean(target.isFavorite) : false;
      setShelves((prev) => toggleShelfFavorite(prev, shelfId).next);
      return nextFav;
    },
    [shelves]
  );

  const addMangaToShelfById = useCallback((shelfId: string, mangaId: string) => {
    setShelves((prev) => addMangaToShelf(prev, shelfId, mangaId));
  }, []);

  const removeMangaFromShelfById = useCallback(
    (shelfId: string, mangaId: string) => {
      const updated = removeMangaFromShelf(shelves, shelfId, mangaId);
      setShelves(updated.next);
      return {
        removedIndex: updated.removedIndex,
        prevUpdatedAt: updated.prevUpdatedAt,
      };
    },
    [shelves]
  );

  const restoreMangaToShelfById = useCallback(
    (shelfId: string, mangaId: string, originalIndex: number, prevUpdatedAt?: number) => {
      setShelves((prev) =>
        restoreMangaToShelf(prev, shelfId, mangaId, originalIndex, prevUpdatedAt)
      );
    },
    []
  );

  const toggleMangaInShelfById = useCallback(
    (shelfId: string, mangaId: string): boolean => {
      const target = shelves.find((s) => s.id === shelfId);
      const willAdd = target ? !target.mangaIds.includes(mangaId) : false;
      setShelves((prev) => toggleMangaInShelf(prev, shelfId, mangaId).next);
      return willAdd;
    },
    [shelves]
  );

  const applyMangaShelves = useCallback(
    (mangaId: string, targetShelfIds: string[]) => {
      const res = setMangaShelves(shelves, mangaId, targetShelfIds);
      setShelves(res.next);
      return {
        addedCount: res.addedCount,
        removedCount: res.removedCount,
        addedShelfNames: res.addedShelfNames,
      };
    },
    [shelves]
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

  const openReader = useCallback(
    (
      mangaId: string,
      chapterNumber: number,
      initialPage = 1,
      fallbackCard?: MangaCardItem
    ) => {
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

      try {
        window.localStorage.setItem(HISTORY_CLEARED_STORAGE_KEY, 'false');
      } catch {
        // Ignore storage write errors
      }

      // Immediately sync readingProgress + readingHistory (Currently Reading on Profile)
      setReadingProgress((prev) =>
        upsertReadingProgress(prev, mangaId, chapterNumber, safeInitialPage, totalPages, false)
      );
      setReadingHistory((prev) =>
        upsertReadingHistoryEntry(prev, {
          mangaId,
          chapterNumber,
          chapterTitle,
          page: safeInitialPage,
          totalPages,
          readAt: now,
        })
      );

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
        // Replace top reader entry when switching chapters so Back always returns to Detail Page
        if (top && top.type === 'reader') {
          return [...prev.slice(0, -1), nextEntry];
        }
        return pushNavEntry(prev, nextEntry, currentY);
      });
    },
    [catalogMap, fallbackCards, catalog, heroSlides, continueReadingSeed]
  );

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
    (input: { name: string; email: string; password: string }): AuthOperationResult => {
      const result = registerAccount(accounts, input);
      if (result.ok) {
        setAccounts(result.nextAccounts);
        setCurrentUser(result.user);
      }
      return result;
    },
    [accounts]
  );

  const signIn = useCallback(
    (input: { email: string; password: string }): AuthOperationResult => {
      const result = authenticateAccount(accounts, input);
      if (result.ok) {
        setAccounts(result.nextAccounts);
        setCurrentUser(result.user);
      }
      return result;
    },
    [accounts]
  );

  const signInWithGoogle = useCallback(
    (input: { name?: string; email: string }): AuthOperationResult => {
      const result = signInWithGoogleAccount(accounts, input);
      if (result.ok) {
        setAccounts(result.nextAccounts);
        setCurrentUser(result.user);
      }
      return result;
    },
    [accounts]
  );

  const signOut = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const updateProfile = useCallback(
    (
      patch: UpdateProfilePatch
    ): { ok: true } | { ok: false; field: 'name' | 'username'; error: string } => {
      if (!currentUser) {
        return { ok: false, field: 'name', error: 'Sign in to edit your profile.' };
      }
      const result = updateUserAccount(accounts, currentUser, patch);
      if (!result.ok) {
        return result;
      }
      setAccounts(result.nextAccounts);
      setCurrentUser(result.user);
      return { ok: true };
    },
    [accounts, currentUser]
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
    (rawJson: string): { ok: true } | { ok: false; error: string } => {
      const parsed = parseBackupPayload(rawJson);
      if (!parsed.ok) {
        return parsed;
      }
      const { payload } = parsed;
      setSavedEntries(payload.saved);
      setShelves(payload.shelves);
      setReadingHistory(payload.history);
      try {
        window.localStorage.setItem(
          HISTORY_CLEARED_STORAGE_KEY,
          payload.history.length === 0 ? 'true' : 'false'
        );
      } catch {
        // Ignore storage write errors
      }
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
    } else {
      showToast('Still offline — cached titles stay available', {
        variant: 'warning',
      });
    }
    return next;
  }, [rawRetryConnection, showToast]);

  const openNotifications = useCallback(() => {
    // Clearing bell indicator dot persists immediately once Bell is opened
    setBellUnreadCleared(true);
    try {
      window.localStorage.setItem(NOTIFICATIONS_BELL_CLEARED_KEY, 'true');
    } catch {
      // Ignore storage write errors
    }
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
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setBellUnreadCleared(true);
    setReadNotificationIds(markAllNotificationsRead(initialNotifications));
  }, [initialNotifications]);

  const clearAllNotifications = useCallback(() => {
    setBellUnreadCleared(true);
    setNotificationsClearedAll(true);
  }, []);

  const restoreNotifications = useCallback(() => {
    setNotificationsClearedAll(false);
  }, []);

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
      setReadNotificationIds((prev) => markNotificationRead(prev, item.id));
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
      const trimmed = payload.body.trim();
      if (!trimmed) {
        return;
      }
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
      setUserReviews((prev) => ({
        ...prev,
        [mangaId]: [nextReview, ...(prev[mangaId] ?? [])],
      }));
    },
    []
  );

  const toggleHelpfulReview = useCallback((reviewId: string) => {
    setHelpfulReviewIds((prev) => toggleBookmarkId(prev, reviewId));
  }, []);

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
        return upsertReadingProgress(
          prev,
          mangaId,
          chapterNumber,
          page,
          totalPages,
          forceMarkRead
        );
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
        return upsertReadingHistoryEntry(prev, {
          mangaId,
          chapterNumber,
          chapterTitle: resolvedTitle,
          page,
          totalPages,
          readAt: Date.now(),
        });
      });
    },
    []
  );

  const updateReaderSettings = useCallback((partial: Partial<ReaderSettings>) => {
    setReaderSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const rateChapter = useCallback(
    (mangaId: string, chapterNumber: number, stars: number) => {
      const safe = Math.max(1, Math.min(5, Math.round(stars)));
      const key = getChapterRatingKey(mangaId, chapterNumber);
      setChapterRatings((prev) => ({ ...prev, [key]: safe }));
    },
    []
  );

  const toggleSaveArticle = useCallback((articleId: string) => {
    setSavedArticleIds((prev) => toggleBookmarkId(prev, articleId));
  }, []);

  const toggleArticleFontSize = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      articleFontSize: cycleArticleFontSize(prev.articleFontSize),
    }));
  }, []);

  const toggleArticleReaction = useCallback(
    (articleId: string, kind: 'hype' | 'love') => {
      setArticleReactions((prev) => toggleArticleReactionState(prev, articleId, kind));
    },
    []
  );

  const value = useMemo<KomaContextValue>(
    () => ({
      theme,
      toggleTheme,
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
      theme,
      toggleTheme,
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
