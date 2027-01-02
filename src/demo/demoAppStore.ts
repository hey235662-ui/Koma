import type { AppStoreReview } from '../data/appStore';

export const DEMO_APP_BASELINE_COUNTS: Record<1 | 2 | 3 | 4 | 5, number> = {
  5: 296,
  4: 22,
  3: 4,
  2: 1,
  1: 1,
};

export const DEMO_APP_REVIEWS: AppStoreReview[] = [
  {
    id: 'demo-app-rev-01',
    author: 'Haruto Sato',
    avatarInitials: 'HS',
    rating: 5,
    dateLabel: '3 days ago',
    timestamp: Date.now() - 3 * 24 * 60 * 60 * 1000,
    deviceTag: 'Pixel 8 · Android 15',
    body: 'Finally an offline manga reader with zero clutter. Downloading an arc before a flight and reading in AMOLED dark mode feels effortless.',
    helpfulCount: 48,
    isUserReview: false,
  },
  {
    id: 'demo-app-rev-02',
    author: 'Nadia Chen',
    avatarInitials: 'NC',
    rating: 5,
    dateLabel: '1 week ago',
    timestamp: Date.now() - 7 * 24 * 60 * 60 * 1000,
    deviceTag: 'Galaxy Tab S9 · Android 14',
    body: 'The page transitions and typography feel like an art book. CBZ export support lets me keep a clean archive across all my devices.',
    helpfulCount: 31,
    isUserReview: false,
  },
  {
    id: 'demo-app-rev-03',
    author: 'Mateo Rivera',
    avatarInitials: 'MR',
    rating: 4,
    dateLabel: '2 weeks ago',
    timestamp: Date.now() - 14 * 24 * 60 * 60 * 1000,
    deviceTag: 'OnePlus 12 · Android 14',
    body: 'Warm Ivory light theme makes daytime reading easy on the eyes, and shelves sync fast between library visits.',
    helpfulCount: 19,
    isUserReview: false,
  },
];
