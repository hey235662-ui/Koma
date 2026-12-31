import type {
  IssueReportCategory,
  LegalSupportPageId,
} from '../data/editorialPages';

export type ThemeMode = 'dark' | 'light';

export type AppPage =
  | 'home'
  | 'explore'
  | 'library'
  | 'updates'
  | 'notifications'
  | 'article'
  | 'detail'
  | 'reader'
  | 'shelf'
  | 'auth'
  | 'profile'
  | 'legal'
  | 'not-found';

export type DetailTab = 'chapters' | 'details' | 'reviews' | 'related';

export type LibraryTab = 'recommended' | 'favorites' | 'saved' | 'shelves' | 'history';

export type AuthMode = 'signin' | 'signup';

export type NavEntry =
  | { type: 'home'; scrollY: number }
  | { type: 'explore'; scrollY: number }
  | { type: 'library'; scrollY: number }
  | { type: 'updates'; scrollY: number }
  | { type: 'notifications'; scrollY: number }
  | { type: 'profile'; scrollY: number }
  | { type: 'auth'; mode: AuthMode; scrollY: number }
  | { type: 'article'; articleId: string; scrollY: number }
  | { type: 'shelf'; shelfId: string; scrollY: number }
  | { type: 'detail'; mangaId: string; scrollY: number }
  | { type: 'not-found'; missingPath?: string; scrollY: number }
  | {
      type: 'legal';
      pageId: LegalSupportPageId;
      scrollToFaq?: boolean;
      initialIssueType?: IssueReportCategory;
      scrollY: number;
    }
  | {
      type: 'reader';
      mangaId: string;
      chapterNumber: number;
      initialPage: number;
      scrollY: number;
    };

export type GenreFilter =
  | 'All'
  | 'Action'
  | 'Fantasy'
  | 'Seinen'
  | 'Slice of Life'
  | 'Mystery'
  | 'Sci-Fi'
  | 'Romance'
  | 'Supernatural';

export type ExploreGenre = Exclude<GenreFilter, 'All'>;

export type MangaFormat = 'Manga' | 'Manhwa' | 'Manhua';

export type SeriesStatus = 'Ongoing' | 'Completed';

export type ExploreSort = 'popular' | 'top_rated' | 'latest' | 'az';

export interface ExploreFilterState {
  format: 'All' | MangaFormat;
  genres: ExploreGenre[];
  status: 'All' | SeriesStatus;
  sortBy: ExploreSort;
  minRating: number;
}

export interface HeroSlide {
  id: string;
  slug: string;
  title: string;
  author: string;
  genre: string[];
  primaryGenreLabel: string;
  eyebrow: string;
  latestChapter: string;
  rating: number;
  status: SeriesStatus;
  desktopBanner: string;
  mobileBanner: string;
}

export interface MangaCardItem {
  id: string;
  slug: string;
  title: string;
  author: string;
  genre: string[];
  displayGenre: string;
  latestChapter: string;
  rating: number;
  status: SeriesStatus;
  cover: string;
  section: 'recommended' | 'trending';
}

export interface CatalogSeries {
  id: string;
  slug: string;
  title: string;
  author: string;
  format: MangaFormat;
  genres: ExploreGenre[];
  genreTags: string[];
  displayGenre: string;
  chapterNumber: number;
  latestChapter: string;
  rating: number;
  popularity: number;
  updatedHoursAgo: number;
  releaseOrder: number;
  status: SeriesStatus;
  cover: string;
  isHiddenGem?: boolean;
  isShortComplete?: boolean;
  isDarkMood?: boolean;
}

export interface MangaChapter {
  id: string;
  number: number;
  label: string;
  title: string;
  releaseDate: string;
  pageCount: number;
  thumbnail: string;
  rating: number;
  isNew?: boolean;
  pages?: string[];
}

export interface MangaReview {
  id: string;
  mangaId: string;
  author: string;
  rating: number;
  dateLabel: string;
  timestamp: number;
  body: string;
  helpfulCount: number;
  hasSpoiler: boolean;
  isUserReview?: boolean;
}

export interface RatingBreakdownItem {
  stars: number;
  percent: number;
}

export interface MangaSeriesDetail extends CatalogSeries {
  bannerDesktop: string;
  bannerMobile: string;
  shortSynopsis: string;
  fullSynopsis: string[];
  artist: string;
  publisher: string;
  releaseYear: number;
  schedule: string;
  demographic: string;
  readingMode: string;
  language: string;
  viewsLabel: string;
  ratingCount: number;
  ratingCountLabel: string;
  ratingBreakdown: RatingBreakdownItem[];
  themes: string[];
  altTitles: string[];
  lastReadChapter: number | null;
  chapters: MangaChapter[];
  reviews: MangaReview[];
  relatedIds: string[];
}

export interface ContinueReadingItem {
  id: string;
  slug: string;
  title: string;
  chapterLabel: string;
  readPages: number;
  totalPages: number;
  lastReadLabel: string;
  statusNote: string;
  cover: string;
}

export interface ArtCapsuleItem {
  id: string;
  label: string;
  caption: string;
  image: string;
  objectPosition?: string;
  targetSectionId: string;
  genreFilter?: GenreFilter;
  exploreGenre?: ExploreGenre;
}

export interface ExploreShelfConfig {
  id: string;
  eyebrow: string;
  title: string;
  genreTag?: ExploreGenre;
  itemIds: string[];
}

export type ReaderMode = 'vertical' | 'rtl' | 'ltr';

export type ReaderCanvas = 'amoled' | 'obsidian' | 'paper';

export type ReaderFitMode = 'width' | 'screen';

export interface ReaderSettings {
  mode: ReaderMode;
  canvas: ReaderCanvas;
  brightness: number; // 55..100
  warmSepia: boolean;
  fitMode: ReaderFitMode;
  desktopWidth: number; // 600..1000
  seamlessScroll: boolean;
  miniIndicator: boolean;
}

export interface ReadingProgressEntry {
  lastReadChapter: number;
  lastReadPage: number;
  totalPages: number;
  readChapterNumbers: number[];
  updatedAt: number;
}

export interface ReaderPageItem {
  index: number; // 1-based
  src: string;
  alt: string;
  objectPosition: string;
  aspectClass: 'aspect-[3/4]' | 'aspect-[4/5]' | 'aspect-[2/3]' | 'aspect-[16/10]';
  isSpread: boolean;
  isMonochrome: boolean;
}

export interface SavedBookmarkEntry {
  mangaId: string;
  savedAt: number;
}

export interface ReadingHistoryEntry {
  mangaId: string;
  chapterNumber: number;
  chapterTitle: string;
  page: number;
  totalPages: number;
  readAt: number;
}
