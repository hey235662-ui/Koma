import type { ApkWaitlistEntry, AppStoreReview } from '../data/appStore';
import {
  type AuthOperationResult,
  type KomaUser,
  type StoredAccount,
  type UpdateProfilePatch,
  authenticateAccount,
  registerAccount,
  signInWithGoogleAccount,
  updateUserAccount,
} from '../data/auth';
import {
  type IssueReportEntry,
  type MangaRequestEntry,
  appendIssueReport,
  appendMangaRequest,
} from '../data/editorialPages';
import type { EngagementStore } from '../data/engagement';
import { type NotificationItem, getDefaultReadNotificationIds } from '../data/notifications';
import { type KomaBackupPayload, type KomaSettings, DEFAULT_KOMA_SETTINGS } from '../data/settings';
import type { Shelf } from '../data/shelves';
import type { NewsUpdateItem } from '../data/updates';
import { assertOnlineOrReject } from '../services/cloudClient';
import type {
  AppReleaseData,
  CatalogSeries,
  CmsPageData,
  ContinueReadingItem,
  ExploreShelfConfig,
  FooterCmsData,
  HeroSlide,
  LegalSupportPageId,
  MangaCardItem,
  MangaReview,
  MangaSeriesDetail,
  ReaderSettings,
  ReadingHistoryEntry,
  ReadingProgressEntry,
  SavedBookmarkEntry,
  SiteControlsConfig,
  StructuredSubmissionInput,
  StructuredSubmissionRecord,
  ThemeMode,
} from '../types/manga';
import { buildLoadMoreBatch } from '../utils/catalogHelpers';
import { buildMangaDetail } from '../utils/detailHelpers';
import { DEFAULT_READER_SETTINGS } from '../utils/readerHelpers';
import type { ArticleFontSize, ArticleReactionState } from '../utils/updatesHelpers';
import { DEMO_APP_REVIEWS } from './demoAppStore';
import {
  DEMO_BATCH_SUFFIXES,
  DEMO_CONTINUE_READING_ITEMS,
  DEMO_EXPLORE_CATALOG,
  DEMO_EXPLORE_SHELVES,
  DEMO_HERO_SLIDES,
  DEMO_INITIAL_TRENDING_ITEMS,
  DEMO_LOAD_MORE_SEEDS,
  DEMO_QUICK_SEARCH_CHIPS,
  DEMO_RECOMMENDED_ITEMS,
} from './demoCatalog';
import {
  DEMO_CMS_PAGES,
  DEMO_FOOTER_DATA,
  DEMO_SITE_CONTROLS,
  createDemoAppRelease,
} from './demoCms';
import {
  DEMO_DEFAULT_USER_BANNER,
  DEMO_FAVORITE_MANGA_IDS,
  DEMO_GOOGLE_ACCOUNTS,
  DEMO_PINNED_FAVORITES,
  DEMO_PROFILE_AVATAR_PRESETS,
  DEMO_PROFILE_BANNER_PRESETS,
  DEMO_SHELF_PRESET_COVERS,
  createDemoSeededAccounts,
  createDemoSeededBookmarks,
  createDemoSeededEngagementStore,
  createDemoSeededHistory,
  createDemoSeededShelves,
} from './demoSeed';
import { DEMO_NEWS_UPDATES, DEMO_SEEDED_NOTIFICATIONS } from './demoUpdates';

export interface DemoUserLibrarySnapshot {
  user: KomaUser | null;
  theme: ThemeMode;
  settings: KomaSettings;
  savedEntries: SavedBookmarkEntry[];
  favoriteMangaIds: string[];
  pinnedFavorites: string[];
  shelves: Shelf[];
  readingProgress: Record<string, ReadingProgressEntry>;
  readingHistory: ReadingHistoryEntry[];
  readerSettings: ReaderSettings;
  chapterRatings: Record<string, number>;
  engagement: EngagementStore;
  userReviews: Record<string, MangaReview[]>;
  helpfulReviewIds: string[];
  savedArticleIds: string[];
  articleFontSize: ArticleFontSize;
  articleReactions: Record<string, ArticleReactionState>;
  notificationsBellCleared: boolean;
  notificationsClearedAll: boolean;
  readNotificationIds: string[];
  userAppReviews: AppStoreReview[];
  helpfulAppReviewIds: string[];
  apkWaitlist: ApkWaitlistEntry[];
}

export function createDemoStore() {
  const now = Date.now();
  let accounts: StoredAccount[] = createDemoSeededAccounts();
  let activeUser: KomaUser | null = null;
  let theme: ThemeMode = 'dark';
  let settings: KomaSettings = { ...DEFAULT_KOMA_SETTINGS };
  let savedEntries: SavedBookmarkEntry[] = createDemoSeededBookmarks(now);
  let favoriteMangaIds: string[] = [...DEMO_FAVORITE_MANGA_IDS];
  let pinnedFavorites: string[] = [...DEMO_PINNED_FAVORITES];
  let shelves: Shelf[] = createDemoSeededShelves(now);
  let readingProgress: Record<string, ReadingProgressEntry> = {};
  let readingHistory: ReadingHistoryEntry[] = createDemoSeededHistory(now);
  let readerSettings: ReaderSettings = { ...DEFAULT_READER_SETTINGS };
  let chapterRatings: Record<string, number> = {};
  let engagement: EngagementStore = createDemoSeededEngagementStore(now);
  let userReviews: Record<string, MangaReview[]> = {};
  let helpfulReviewIds: string[] = [];
  let savedArticleIds: string[] = [];
  let articleFontSize: ArticleFontSize = 'md';
  let articleReactions: Record<string, ArticleReactionState> = {};
  let notificationsBellCleared = false;
  let notificationsClearedAll = false;
  let readNotificationIds: string[] = getDefaultReadNotificationIds(
    DEMO_SEEDED_NOTIFICATIONS
  );
  let userAppReviews: AppStoreReview[] = [];
  let helpfulAppReviewIds: string[] = [];
  let apkWaitlist: ApkWaitlistEntry[] = [];
  let mangaRequests: MangaRequestEntry[] = [];
  let issueReports: IssueReportEntry[] = [];
  let submissions: StructuredSubmissionRecord[] = [];
  let siteControls: SiteControlsConfig = { ...DEMO_SITE_CONTROLS };
  let heroSlides: HeroSlide[] = DEMO_HERO_SLIDES.map((s) => ({ ...s }));

  return {
    async getSiteControls(): Promise<SiteControlsConfig> {
      assertOnlineOrReject();
      return { ...siteControls };
    },

    setSiteControlsForTest(patch: Partial<SiteControlsConfig>) {
      siteControls = { ...siteControls, ...patch };
    },

    async getHeroSlides(): Promise<HeroSlide[]> {
      assertOnlineOrReject();
      return heroSlides.map((s) => ({ ...s }));
    },

    setHeroSlidesForTest(nextSlides: HeroSlide[]) {
      heroSlides = nextSlides.map((s) => ({ ...s }));
    },

    async getHomeFeed(): Promise<{
      heroSlides: HeroSlide[];
      recommendedItems: MangaCardItem[];
      initialTrendingItems: MangaCardItem[];
      continueReadingSeed: ContinueReadingItem[];
      hasMoreTrending: boolean;
    }> {
      assertOnlineOrReject();
      return {
        heroSlides: heroSlides.map((s) => ({ ...s })),
        recommendedItems: [...DEMO_RECOMMENDED_ITEMS],
        initialTrendingItems: [...DEMO_INITIAL_TRENDING_ITEMS],
        continueReadingSeed: [...DEMO_CONTINUE_READING_ITEMS],
        hasMoreTrending: true,
      };
    },

    async getExploreCatalog(): Promise<{
      catalog: CatalogSeries[];
      exploreShelves: ExploreShelfConfig[];
      quickSearchChips: typeof DEMO_QUICK_SEARCH_CHIPS;
    }> {
      assertOnlineOrReject();
      return {
        catalog: [...DEMO_EXPLORE_CATALOG],
        exploreShelves: [...DEMO_EXPLORE_SHELVES],
        quickSearchChips: [...DEMO_QUICK_SEARCH_CHIPS],
      };
    },

    async loadMoreTrending(batchIndex: number): Promise<MangaCardItem[]> {
      assertOnlineOrReject();
      return buildLoadMoreBatch(
        batchIndex,
        DEMO_INITIAL_TRENDING_ITEMS,
        DEMO_LOAD_MORE_SEEDS,
        DEMO_BATCH_SUFFIXES
      );
    },

    async getSeriesDetail(mangaId: string): Promise<MangaSeriesDetail | null> {
      assertOnlineOrReject();
      const series = DEMO_EXPLORE_CATALOG.find(
        (item) => item.id === mangaId || item.slug === mangaId
      );
      if (!series) return null;
      return buildMangaDetail(series, DEMO_EXPLORE_CATALOG, { heroSlides });
    },

    async getUpdates(): Promise<NewsUpdateItem[]> {
      assertOnlineOrReject();
      return [...DEMO_NEWS_UPDATES];
    },

    async getNotifications(): Promise<NotificationItem[]> {
      assertOnlineOrReject();
      return [...DEMO_SEEDED_NOTIFICATIONS];
    },

    async getCmsPage(pageId: LegalSupportPageId): Promise<CmsPageData> {
      assertOnlineOrReject();
      const page = DEMO_CMS_PAGES[pageId] ?? DEMO_CMS_PAGES.help;
      return {
        ...page,
        meta: { ...page.meta },
        sections: page.sections.map((s) => ({ ...s, paragraphs: [...s.paragraphs] })),
        ...(page.faqs ? { faqs: page.faqs.map((f) => ({ ...f })) } : {}),
      };
    },

    async getFooterData(): Promise<FooterCmsData> {
      assertOnlineOrReject();
      return {
        ...DEMO_FOOTER_DATA,
        legalLinks: [...DEMO_FOOTER_DATA.legalLinks],
        supportLinks: [...DEMO_FOOTER_DATA.supportLinks],
      };
    },

    async getAppRelease(): Promise<{
      release: AppReleaseData;
      seededReviews: AppStoreReview[];
      userReviews: AppStoreReview[];
      helpfulReviewIds: string[];
      waitlist: ApkWaitlistEntry[];
    }> {
      assertOnlineOrReject();
      return {
        release: createDemoAppRelease(),
        seededReviews: DEMO_APP_REVIEWS.map((r) => ({ ...r })),
        userReviews: userAppReviews.map((r) => ({ ...r })),
        helpfulReviewIds: [...helpfulAppReviewIds],
        waitlist: [...apkWaitlist],
      };
    },

    async getPresets() {
      return {
        shelfCovers: [...DEMO_SHELF_PRESET_COVERS],
        profileBanners: [...DEMO_PROFILE_BANNER_PRESETS],
        profileAvatars: [...DEMO_PROFILE_AVATAR_PRESETS],
        defaultProfileBanner: DEMO_DEFAULT_USER_BANNER,
        googleDemoAccounts: [...DEMO_GOOGLE_ACCOUNTS],
      };
    },

    async getLibrarySnapshot(): Promise<DemoUserLibrarySnapshot> {
      assertOnlineOrReject();
      return {
        user: activeUser ? { ...activeUser } : null,
        theme,
        settings: { ...settings },
        savedEntries: [...savedEntries],
        favoriteMangaIds: [...favoriteMangaIds],
        pinnedFavorites: [...pinnedFavorites],
        shelves: shelves.map((s) => ({ ...s, mangaIds: [...s.mangaIds] })),
        readingProgress: { ...readingProgress },
        readingHistory: [...readingHistory],
        readerSettings: { ...readerSettings },
        chapterRatings: { ...chapterRatings },
        engagement: {
          manga: { ...engagement.manga },
          shelves: { ...engagement.shelves },
        },
        userReviews: { ...userReviews },
        helpfulReviewIds: [...helpfulReviewIds],
        savedArticleIds: [...savedArticleIds],
        articleFontSize,
        articleReactions: { ...articleReactions },
        notificationsBellCleared,
        notificationsClearedAll,
        readNotificationIds: [...readNotificationIds],
        userAppReviews: [...userAppReviews],
        helpfulAppReviewIds: [...helpfulAppReviewIds],
        apkWaitlist: [...apkWaitlist],
      };
    },

    async signUp(input: {
      name: string;
      email: string;
      password: string;
      theme?: ThemeMode;
    }): Promise<AuthOperationResult> {
      assertOnlineOrReject();
      if (!siteControls.allowSignUps) {
        return {
          ok: false,
          field: 'general',
          error: 'New sign ups are temporarily paused during maintenance.',
        };
      }
      const res = registerAccount(accounts, {
        ...input,
        theme: input.theme ?? theme,
      });
      if (res.ok) {
        accounts = res.nextAccounts;
        activeUser = res.user;
      }
      return res;
    },

    async signIn(input: {
      email: string;
      password: string;
    }): Promise<AuthOperationResult> {
      assertOnlineOrReject();
      const res = authenticateAccount(accounts, input);
      if (res.ok) {
        activeUser = res.user;
        if (res.user.theme) {
          theme = res.user.theme;
          settings = { ...settings, theme: res.user.theme };
        }
      }
      return res;
    },

    async signInWithGoogle(input: {
      name?: string;
      email: string;
      theme?: ThemeMode;
    }): Promise<AuthOperationResult> {
      assertOnlineOrReject();
      const existing = accounts.some(
        (acc) => acc.email.toLowerCase() === input.email.trim().toLowerCase()
      );
      if (!existing && !siteControls.allowSignUps) {
        return {
          ok: false,
          field: 'general',
          error: 'New sign ups are temporarily paused.',
        };
      }
      const res = signInWithGoogleAccount(accounts, {
        ...input,
        theme: input.theme ?? theme,
      });
      if (res.ok) {
        accounts = res.nextAccounts;
        activeUser = res.user;
        if (res.user.theme) {
          theme = res.user.theme;
          settings = { ...settings, theme: res.user.theme };
        }
      }
      return res;
    },

    async signOut(): Promise<void> {
      assertOnlineOrReject();
      activeUser = null;
    },

    async updateProfile(
      patch: UpdateProfilePatch
    ): Promise<
      | { ok: true; user: KomaUser }
      | { ok: false; field: 'name' | 'username' | 'general'; error: string }
    > {
      assertOnlineOrReject();
      if (!activeUser) {
        return {
          ok: false,
          field: 'general',
          error: 'Sign in to update your cloud profile.',
        };
      }
      const res = updateUserAccount(accounts, activeUser, patch);
      if (!res.ok) return res;
      accounts = res.nextAccounts;
      activeUser = res.user;
      if (patch.theme) {
        theme = patch.theme;
        settings = { ...settings, theme: patch.theme };
      }
      return { ok: true, user: res.user };
    },

    async updateSettings(next: KomaSettings): Promise<KomaSettings> {
      assertOnlineOrReject();
      settings = { ...next };
      theme = next.theme;
      if (activeUser) {
        activeUser = { ...activeUser, theme: next.theme };
      }
      return settings;
    },

    async setSavedEntries(next: SavedBookmarkEntry[]): Promise<void> {
      assertOnlineOrReject();
      savedEntries = [...next];
    },

    async setFavoriteMangaIds(next: string[]): Promise<void> {
      assertOnlineOrReject();
      favoriteMangaIds = [...next];
    },

    async setPinnedFavorites(next: string[]): Promise<void> {
      assertOnlineOrReject();
      pinnedFavorites = [...next];
    },

    async setShelves(next: Shelf[]): Promise<void> {
      assertOnlineOrReject();
      shelves = next.map((s) => ({ ...s, mangaIds: [...s.mangaIds] }));
    },

    async setReadingProgress(next: Record<string, ReadingProgressEntry>): Promise<void> {
      assertOnlineOrReject();
      readingProgress = { ...next };
    },

    async setReadingHistory(next: ReadingHistoryEntry[]): Promise<void> {
      assertOnlineOrReject();
      readingHistory = [...next];
    },

    async setReaderSettings(next: ReaderSettings): Promise<void> {
      assertOnlineOrReject();
      readerSettings = { ...next };
    },

    async setChapterRatings(next: Record<string, number>): Promise<void> {
      assertOnlineOrReject();
      chapterRatings = { ...next };
    },

    async setEngagement(next: EngagementStore): Promise<void> {
      assertOnlineOrReject();
      engagement = { manga: { ...next.manga }, shelves: { ...next.shelves } };
    },

    async setUserReviews(next: Record<string, MangaReview[]>): Promise<void> {
      assertOnlineOrReject();
      userReviews = { ...next };
    },

    async setHelpfulReviewIds(next: string[]): Promise<void> {
      assertOnlineOrReject();
      helpfulReviewIds = [...next];
    },

    async setSavedArticles(next: string[]): Promise<void> {
      assertOnlineOrReject();
      savedArticleIds = [...next];
    },

    async setArticleFontSize(next: ArticleFontSize): Promise<void> {
      assertOnlineOrReject();
      articleFontSize = next;
    },

    async setArticleReactions(next: Record<string, ArticleReactionState>): Promise<void> {
      assertOnlineOrReject();
      articleReactions = { ...next };
    },

    async setNotificationState(patch: {
      bellCleared?: boolean;
      clearedAll?: boolean;
      readIds?: string[];
    }): Promise<void> {
      assertOnlineOrReject();
      if (patch.bellCleared !== undefined) notificationsBellCleared = patch.bellCleared;
      if (patch.clearedAll !== undefined) notificationsClearedAll = patch.clearedAll;
      if (patch.readIds !== undefined) readNotificationIds = [...patch.readIds];
    },

    async importBackup(payload: KomaBackupPayload): Promise<void> {
      assertOnlineOrReject();
      savedEntries = [...payload.saved];
      shelves = payload.shelves.map((s) => ({ ...s, mangaIds: [...s.mangaIds] }));
      readingHistory = [...payload.history];
      pinnedFavorites = [...payload.pinnedFavorites];
      if (payload.favoritesManga) {
        favoriteMangaIds = [...payload.favoritesManga];
      }
      if (payload.engagement) {
        engagement = {
          manga: { ...payload.engagement.manga },
          shelves: { ...payload.engagement.shelves },
        };
      }
      settings = { ...payload.settings };
      theme = payload.settings.theme;
    },

    async submitReport(
      input: StructuredSubmissionInput
    ): Promise<StructuredSubmissionRecord> {
      assertOnlineOrReject();
      const nowTs = Date.now();
      const created: StructuredSubmissionRecord = {
        ...input,
        id: `sub-${nowTs}-${Math.random().toString(36).slice(2, 6)}`,
        submittedAt: nowTs,
        status: 'received',
      };
      submissions = [created, ...submissions].slice(0, 50);

      if (input.category === 'manga_request' && input.title) {
        mangaRequests = appendMangaRequest(mangaRequests, {
          title: input.title,
          author: input.author,
          genres: input.genres,
          notes: input.description,
          now: nowTs,
        }).next;
      } else {
        issueReports = appendIssueReport(issueReports, {
          category: input.issueType ?? (input.category === 'dmca' ? 'Copyright' : 'Broken Chapter'),
          target: input.target,
          description: input.description,
          now: nowTs,
        }).next;
      }
      return created;
    },

    getSubmissions(): StructuredSubmissionRecord[] {
      return [...submissions];
    },

    async setUserAppReviews(next: AppStoreReview[]): Promise<void> {
      assertOnlineOrReject();
      userAppReviews = [...next];
    },

    async setHelpfulAppReviewIds(next: string[]): Promise<void> {
      assertOnlineOrReject();
      helpfulAppReviewIds = [...next];
    },

    async submitApkWaitlist(email: string): Promise<ApkWaitlistEntry[]> {
      assertOnlineOrReject();
      const cleanEmail = email.trim().toLowerCase();
      if (!apkWaitlist.some((item) => item.email.toLowerCase() === cleanEmail)) {
        apkWaitlist = [
          { email: cleanEmail, submittedAt: new Date().toISOString() },
          ...apkWaitlist,
        ];
      }
      return [...apkWaitlist];
    },
  };
}

export const demoStore = createDemoStore();
