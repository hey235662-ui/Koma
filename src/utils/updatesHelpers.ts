import type {
  NewsUpdateItem,
  UpdateCardLayout,
  UpdateCategory,
} from '../data/updates';

export type ArticleFontSize = 'sm' | 'md' | 'lg';

export interface ArticleReactionState {
  hype: boolean;
  love: boolean;
}

export function filterUpdatesByCategory(
  items: NewsUpdateItem[],
  category: 'All' | UpdateCategory
): NewsUpdateItem[] {
  if (category === 'All') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

export function filterUpdates(
  items: NewsUpdateItem[],
  category: 'All' | UpdateCategory,
  query: string,
  savedOnly = false,
  savedArticleIds: string[] = []
): NewsUpdateItem[] {
  const byCategory = filterUpdatesByCategory(items, category);
  const bySaved = savedOnly
    ? byCategory.filter((item) => savedArticleIds.includes(item.id))
    : byCategory;
  const q = query.trim().toLowerCase();
  if (!q) {
    return bySaved;
  }
  return bySaved.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.excerpt.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.badgeText.toLowerCase().includes(q) ||
      item.publishedAt.toLowerCase().includes(q) ||
      Boolean(item.article?.author.toLowerCase().includes(q))
  );
}

export function hasRenderableCta(item: NewsUpdateItem): boolean {
  return Boolean(item.cta && item.cta.type !== 'none');
}

export function getNextArticles(
  items: NewsUpdateItem[],
  currentId: string,
  limit = 2
): NewsUpdateItem[] {
  return items
    .filter(
      (item) =>
        item.id !== currentId && item.cta?.type === 'article' && Boolean(item.article)
    )
    .slice(0, limit);
}

export function getUpdatesGridSpan(layout: UpdateCardLayout): 1 | 2 {
  return layout === 'compact' ? 1 : 2;
}

export function computeReadingProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  if (maxScroll <= 0) {
    return 0;
  }
  const ratio = scrollTop / maxScroll;
  return Math.max(0, Math.min(1, ratio));
}

export function parseArticleFontSize(raw: string | null): ArticleFontSize {
  if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
  if (raw === 'large') return 'lg';
  return 'md';
}

export function cycleArticleFontSize(current: ArticleFontSize): ArticleFontSize {
  if (current === 'sm') return 'md';
  if (current === 'md') return 'lg';
  return 'sm';
}

export function parseSavedArticles(raw: string | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0);
  } catch {
    return [];
  }
}

export function parseArticleReactions(
  raw: string | null
): Record<string, ArticleReactionState> {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, ArticleReactionState> = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const entry = value as Record<string, unknown>;
        result[id] = {
          hype: Boolean(entry.hype),
          love: Boolean(entry.love),
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function toggleArticleReactionState(
  map: Record<string, ArticleReactionState>,
  articleId: string,
  kind: 'hype' | 'love'
): Record<string, ArticleReactionState> {
  const prev = map[articleId] ?? { hype: false, love: false };
  return {
    ...map,
    [articleId]: {
      ...prev,
      [kind]: !prev[kind],
    },
  };
}
