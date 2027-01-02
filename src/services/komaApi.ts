import { API_BASE_URL, USE_DEMO_DATA } from '../config/env';
import type { ApkWaitlistEntry, AppStoreReview } from '../data/appStore';
import type {
  AuthOperationResult,
  GoogleDemoAccount,
  KomaUser,
  UpdateProfilePatch,
} from '../data/auth';
import type { EngagementStore } from '../data/engagement';
import type { NotificationItem } from '../data/notifications';
import type { KomaBackupPayload, KomaSettings } from '../data/settings';
import type { Shelf } from '../data/shelves';
import type { NewsUpdateItem } from '../data/updates';
import { type DemoUserLibrarySnapshot, demoStore } from '../demo';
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
import type { ArticleFontSize, ArticleReactionState } from '../utils/updatesHelpers';
import { type CloudRequestOptions, cloudClient } from './cloudClient';

export interface MediaPresetOption {
  id: string;
  label: string;
  src: string;
}

export type QuickSearchChip =
  | { label: string; kind: 'query'; value: string }
  | { label: string; kind: 'status'; value: 'All' | 'Ongoing' | 'Completed' };

export interface KomaPresetsBundle {
  shelfCovers: MediaPresetOption[];
  profileBanners: MediaPresetOption[];
  profileAvatars: MediaPresetOption[];
  defaultProfileBanner: string;
  googleDemoAccounts: GoogleDemoAccount[];
}

export interface HomeFeedPayload {
  heroSlides: HeroSlide[];
  recommendedItems: MangaCardItem[];
  initialTrendingItems: MangaCardItem[];
  continueReadingSeed: ContinueReadingItem[];
  hasMoreTrending: boolean;
}

export interface ExploreCatalogPayload {
  catalog: CatalogSeries[];
  exploreShelves: ExploreShelfConfig[];
  quickSearchChips: QuickSearchChip[];
}

export interface AppReleaseBundle {
  release: AppReleaseData;
  seededReviews: AppStoreReview[];
  userReviews: AppStoreReview[];
  helpfulReviewIds: string[];
  waitlist: ApkWaitlistEntry[];
}

export type UserLibrarySnapshot = DemoUserLibrarySnapshot;

function useDemo(override?: boolean): boolean {
  return override ?? USE_DEMO_DATA;
}

export function isDemoMode(override?: boolean): boolean {
  return useDemo(override);
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export async function getSiteControls(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<SiteControlsConfig> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getSiteControls();
  }
  return cloudClient.get<SiteControlsConfig>('/site-controls', options?.request);
}

export async function getHeroSlides(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<HeroSlide[]> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getHeroSlides();
  }
  return cloudClient.get<HeroSlide[]>('/hero-slides', options?.request);
}

export async function getHomeFeed(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<HomeFeedPayload> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getHomeFeed();
  }
  return cloudClient.get<HomeFeedPayload>('/home', options?.request);
}

export async function getExploreCatalog(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<ExploreCatalogPayload> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getExploreCatalog();
  }
  return cloudClient.get<ExploreCatalogPayload>('/explore', options?.request);
}

export async function loadMoreTrending(
  batchIndex: number,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<MangaCardItem[]> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.loadMoreTrending(batchIndex);
  }
  return cloudClient.get<MangaCardItem[]>(
    `/trending?batch=${encodeURIComponent(String(batchIndex))}`,
    options?.request
  );
}

export async function getSeriesDetail(
  mangaId: string,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<MangaSeriesDetail | null> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getSeriesDetail(mangaId);
  }
  return cloudClient.get<MangaSeriesDetail | null>(
    `/manga/${encodeURIComponent(mangaId)}`,
    options?.request
  );
}

export async function getUpdates(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<NewsUpdateItem[]> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getUpdates();
  }
  return cloudClient.get<NewsUpdateItem[]>('/updates', options?.request);
}

export async function getNotifications(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<NotificationItem[]> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getNotifications();
  }
  return cloudClient.get<NotificationItem[]>('/notifications', options?.request);
}

export async function getCmsPage(
  pageId: LegalSupportPageId,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<CmsPageData> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getCmsPage(pageId);
  }
  return cloudClient.get<CmsPageData>(
    `/cms/pages/${encodeURIComponent(pageId)}`,
    options?.request
  );
}

export async function getFooterData(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<FooterCmsData> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getFooterData();
  }
  return cloudClient.get<FooterCmsData>('/cms/footer', options?.request);
}

export async function getAppRelease(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<AppReleaseBundle> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getAppRelease();
  }
  return cloudClient.get<AppReleaseBundle>('/app-release', options?.request);
}

export async function getPresets(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<KomaPresetsBundle> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getPresets();
  }
  return cloudClient.get<KomaPresetsBundle>('/presets', options?.request);
}

export async function getLibrarySnapshot(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<UserLibrarySnapshot> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.getLibrarySnapshot();
  }
  return cloudClient.get<UserLibrarySnapshot>('/library/snapshot', options?.request);
}

export async function signUp(
  input: { name: string; email: string; password: string; theme?: ThemeMode },
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<AuthOperationResult> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.signUp(input);
  }
  return cloudClient.post<AuthOperationResult>('/auth/signup', input, options?.request);
}

export async function signIn(
  input: { email: string; password: string },
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<AuthOperationResult> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.signIn(input);
  }
  return cloudClient.post<AuthOperationResult>('/auth/signin', input, options?.request);
}

export async function signInWithGoogle(
  input: { name?: string; email: string; theme?: ThemeMode },
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<AuthOperationResult> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.signInWithGoogle(input);
  }
  return cloudClient.post<AuthOperationResult>('/auth/google', input, options?.request);
}

export async function signOut(
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.signOut();
  }
  return cloudClient.post<void>('/auth/signout', undefined, options?.request);
}

export async function updateProfile(
  patch: UpdateProfilePatch,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<
  | { ok: true; user: KomaUser }
  | { ok: false; field: 'name' | 'username' | 'general'; error: string }
> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.updateProfile(patch);
  }
  return cloudClient.patch<
    | { ok: true; user: KomaUser }
    | { ok: false; field: 'name' | 'username' | 'general'; error: string }
  >('/profile', patch, options?.request);
}

export async function updateSettings(
  next: KomaSettings,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<KomaSettings> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.updateSettings(next);
  }
  return cloudClient.put<KomaSettings>('/library/settings', next, options?.request);
}

export async function setSavedEntries(
  next: SavedBookmarkEntry[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setSavedEntries(next);
  }
  return cloudClient.put<void>('/library/saved', { entries: next }, options?.request);
}

export async function setFavoriteMangaIds(
  next: string[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setFavoriteMangaIds(next);
  }
  return cloudClient.put<void>(
    '/library/favorites',
    { mangaIds: next },
    options?.request
  );
}

export async function setPinnedFavorites(
  next: string[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setPinnedFavorites(next);
  }
  return cloudClient.put<void>(
    '/library/pinned-favorites',
    { mangaIds: next },
    options?.request
  );
}

export async function setShelves(
  next: Shelf[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setShelves(next);
  }
  return cloudClient.put<void>('/library/shelves', { shelves: next }, options?.request);
}

export async function setReadingProgress(
  next: Record<string, ReadingProgressEntry>,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setReadingProgress(next);
  }
  return cloudClient.put<void>(
    '/library/progress',
    { progress: next },
    options?.request
  );
}

export async function setReadingHistory(
  next: ReadingHistoryEntry[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setReadingHistory(next);
  }
  return cloudClient.put<void>(
    '/library/history',
    { history: next },
    options?.request
  );
}

export async function setReaderSettings(
  next: ReaderSettings,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setReaderSettings(next);
  }
  return cloudClient.put<void>('/library/reader-settings', next, options?.request);
}

export async function setChapterRatings(
  next: Record<string, number>,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setChapterRatings(next);
  }
  return cloudClient.put<void>(
    '/library/chapter-ratings',
    { ratings: next },
    options?.request
  );
}

export async function setEngagement(
  next: EngagementStore,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setEngagement(next);
  }
  return cloudClient.put<void>('/library/engagement', next, options?.request);
}

export async function setUserReviews(
  next: Record<string, MangaReview[]>,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setUserReviews(next);
  }
  return cloudClient.put<void>('/library/reviews', { reviews: next }, options?.request);
}

export async function setHelpfulReviewIds(
  next: string[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setHelpfulReviewIds(next);
  }
  return cloudClient.put<void>(
    '/library/helpful-reviews',
    { reviewIds: next },
    options?.request
  );
}

export async function setSavedArticles(
  next: string[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setSavedArticles(next);
  }
  return cloudClient.put<void>(
    '/library/saved-articles',
    { articleIds: next },
    options?.request
  );
}

export async function setArticleFontSize(
  next: ArticleFontSize,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setArticleFontSize(next);
  }
  return cloudClient.put<void>(
    '/library/article-font-size',
    { articleFontSize: next },
    options?.request
  );
}

export async function setArticleReactions(
  next: Record<string, ArticleReactionState>,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setArticleReactions(next);
  }
  return cloudClient.put<void>(
    '/library/article-reactions',
    { reactions: next },
    options?.request
  );
}

export async function setNotificationState(
  patch: { bellCleared?: boolean; clearedAll?: boolean; readIds?: string[] },
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setNotificationState(patch);
  }
  return cloudClient.patch<void>('/notifications/state', patch, options?.request);
}

export async function importBackup(
  payload: KomaBackupPayload,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.importBackup(payload);
  }
  return cloudClient.post<void>('/library/import', payload, options?.request);
}

export async function submitReport(
  input: StructuredSubmissionInput,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<StructuredSubmissionRecord> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.submitReport(input);
  }
  return cloudClient.post<StructuredSubmissionRecord>(
    '/submissions',
    input,
    options?.request
  );
}

export async function setUserAppReviews(
  next: AppStoreReview[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setUserAppReviews(next);
  }
  return cloudClient.put<void>(
    '/app-release/reviews',
    { reviews: next },
    options?.request
  );
}

export async function setHelpfulAppReviewIds(
  next: string[],
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<void> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.setHelpfulAppReviewIds(next);
  }
  return cloudClient.put<void>(
    '/app-release/helpful',
    { reviewIds: next },
    options?.request
  );
}

export async function submitApkWaitlist(
  email: string,
  options?: { useDemoOverride?: boolean; request?: CloudRequestOptions }
): Promise<ApkWaitlistEntry[]> {
  if (useDemo(options?.useDemoOverride)) {
    return demoStore.submitApkWaitlist(email);
  }
  return cloudClient.post<ApkWaitlistEntry[]>(
    '/app-release/waitlist',
    { email: email.trim() },
    options?.request
  );
}

export const komaApi = {
  isDemoMode,
  getApiBaseUrl,
  getSiteControls,
  getHeroSlides,
  getHomeFeed,
  getExploreCatalog,
  loadMoreTrending,
  getSeriesDetail,
  getUpdates,
  getNotifications,
  getCmsPage,
  getFooterData,
  getAppRelease,
  getPresets,
  getLibrarySnapshot,
  signUp,
  signIn,
  signInWithGoogle,
  signOut,
  updateProfile,
  updateSettings,
  setSavedEntries,
  setFavoriteMangaIds,
  setPinnedFavorites,
  setShelves,
  setReadingProgress,
  setReadingHistory,
  setReaderSettings,
  setChapterRatings,
  setEngagement,
  setUserReviews,
  setHelpfulReviewIds,
  setSavedArticles,
  setArticleFontSize,
  setArticleReactions,
  setNotificationState,
  importBackup,
  submitReport,
  setUserAppReviews,
  setHelpfulAppReviewIds,
  submitApkWaitlist,
};
