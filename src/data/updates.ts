export type UpdateCategory =
  | 'Anime'
  | 'Releases'
  | 'Announcements'
  | 'Events'
  | 'Creator Notes';

export type UpdateCardLayout =
  | 'hero-bottom'
  | 'split-left'
  | 'split-right'
  | 'compact';

export type UpdateCta =
  | { type: 'none' }
  | { type: 'article'; label: string }
  | { type: 'manga'; label: string; mangaId: string; chapterNumber?: number }
  | { type: 'external'; label: string; url: string };

export interface UpdateQuickFact {
  icon: 'calendar' | 'studio' | 'tv' | 'book' | 'sparkles' | 'clock';
  label: string;
  value: string;
}

export interface UpdateArticleContent {
  dek: string;
  readTime: string;
  author: string;
  authorInitials: string;
  quickFacts: UpdateQuickFact[];
  sections: {
    heading?: string;
    paragraphs: string[];
  }[];
  pullQuote?: {
    text: string;
    attribution: string;
  };
  inlineVisual?: {
    image: string;
    caption: string;
  };
  initialReactions: {
    hype: number;
    love: number;
  };
}

export interface NewsUpdateItem {
  id: string;
  title: string;
  excerpt: string;
  category: UpdateCategory;
  badgeText: string;
  publishedAt: string;
  image: string;
  cardLayout: UpdateCardLayout;
  cta: UpdateCta | null;
  relatedMangaId?: string;
  article?: UpdateArticleContent;
}

export const UPDATE_CATEGORIES: Array<'All' | UpdateCategory> = [
  'All',
  'Anime',
  'Releases',
  'Announcements',
  'Events',
  'Creator Notes',
];
