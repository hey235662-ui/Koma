import type {
  ArtCapsuleItem,
  ExploreGenre,
  GenreFilter,
  MangaFormat,
} from '../types/manga';

export const EXPLORE_HEADER_CHARACTER = '/assets/ui/explore-header-character.webp';

export const GENRE_FILTERS: GenreFilter[] = [
  'All',
  'Action',
  'Fantasy',
  'Seinen',
  'Slice of Life',
  'Mystery',
  'Sci-Fi',
];

export const EXPLORE_GENRES: ExploreGenre[] = [
  'Action',
  'Fantasy',
  'Seinen',
  'Slice of Life',
  'Mystery',
  'Sci-Fi',
  'Romance',
  'Supernatural',
];

export const EXPLORE_FORMATS: Array<'All' | MangaFormat> = [
  'All',
  'Manga',
  'Manhwa',
  'Manhua',
];

// Permanent 21:9 genre & discovery capsule artwork under public/assets/genres/
export const HOME_ART_CAPSULES: ArtCapsuleItem[] = [
  {
    id: 'cap-recommended',
    label: 'Recommended',
    caption: 'Picked for you',
    image: '/assets/genres/capsule-recommended.webp',
    targetSectionId: 'recommended-section',
  },
  {
    id: 'cap-trending',
    label: 'Trending',
    caption: 'This week',
    image: '/assets/genres/capsule-trending.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'All',
  },
  {
    id: 'cap-action',
    label: 'Action',
    caption: 'High tempo',
    image: '/assets/genres/capsule-action.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'Action',
    exploreGenre: 'Action',
  },
  {
    id: 'cap-fantasy',
    label: 'Fantasy',
    caption: 'New worlds',
    image: '/assets/genres/capsule-fantasy.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'Fantasy',
    exploreGenre: 'Fantasy',
  },
  {
    id: 'cap-seinen',
    label: 'Seinen',
    caption: 'Mature grit',
    image: '/assets/genres/capsule-seinen.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'Seinen',
    exploreGenre: 'Seinen',
  },
  {
    id: 'cap-slice-of-life',
    label: 'Slice of Life',
    caption: 'Quiet reads',
    image: '/assets/genres/capsule-slice-of-life.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'Slice of Life',
    exploreGenre: 'Slice of Life',
  },
  {
    id: 'cap-mystery',
    label: 'Mystery',
    caption: 'Slow burn',
    image: '/assets/genres/capsule-mystery.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'Mystery',
    exploreGenre: 'Mystery',
  },
  {
    id: 'cap-sci-fi',
    label: 'Sci-Fi',
    caption: 'Beyond orbit',
    image: '/assets/genres/capsule-sci-fi.webp',
    targetSectionId: 'trending-section',
    genreFilter: 'Sci-Fi',
    exploreGenre: 'Sci-Fi',
  },
  {
    id: 'cap-romance',
    label: 'Romance',
    caption: 'Heartfelt',
    image: '/assets/genres/capsule-romance.webp',
    targetSectionId: 'genre-romance',
    exploreGenre: 'Romance',
  },
  {
    id: 'cap-supernatural',
    label: 'Supernatural',
    caption: 'Unseen realms',
    image: '/assets/genres/capsule-supernatural.webp',
    targetSectionId: 'genre-supernatural',
    exploreGenre: 'Supernatural',
  },
];

// Single-row 8 Genre capsules on Explore page linking to matching #genre-* shelves
export const EXPLORE_GENRE_CAPSULES: ArtCapsuleItem[] = HOME_ART_CAPSULES.slice(2).map(
  (cap) => ({
    ...cap,
    targetSectionId: `genre-${cap.exploreGenre!.toLowerCase().replace(/\s+/g, '-')}`,
  })
);
