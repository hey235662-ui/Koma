import type {
  EditorialDocumentMeta,
  EditorialSection,
  ExploreGenre,
  FaqItem,
  IssueReportCategory,
  LegalSupportPageId,
  SubmissionCategory,
} from '../types/manga';

export type {
  EditorialDocumentMeta,
  EditorialSection,
  FaqItem,
  IssueReportCategory,
  LegalSupportPageId,
  SubmissionCategory,
};

export const ISSUE_REPORT_CATEGORIES: IssueReportCategory[] = [
  'Broken Chapter',
  'Missing Page',
  'UI Bug',
  'Copyright',
  'Other',
];

export const VALID_LEGAL_PAGE_IDS: LegalSupportPageId[] = [
  'about',
  'faq',
  'terms',
  'privacy',
  'dmca',
  'contact',
  'help',
  'request',
  'report',
];

export interface MangaRequestEntry {
  id: string;
  title: string;
  author: string;
  genres: ExploreGenre[];
  notes: string;
  submittedAt: number;
}

export interface IssueReportEntry {
  id: string;
  category: IssueReportCategory;
  target: string;
  description: string;
  submittedAt: number;
}

export function mapIssueCategoryToSubmissionCategory(
  category: IssueReportCategory
): SubmissionCategory {
  if (category === 'Broken Chapter' || category === 'Missing Page') {
    return 'broken_chapter';
  }
  if (category === 'Copyright') {
    return 'dmca';
  }
  return 'support';
}

export function validateMangaRequest(input: {
  title: string;
}): { ok: true; title: string } | { ok: false; error: string } {
  const cleanTitle = input.title.trim();
  if (cleanTitle.length === 0) {
    return { ok: false, error: 'Please enter the manga title you would like to request.' };
  }
  if (cleanTitle.length > 120) {
    return { ok: false, error: 'Keep the manga title under 120 characters.' };
  }
  return { ok: true, title: cleanTitle };
}

export function validateIssueReport(input: {
  description: string;
}): { ok: true; description: string } | { ok: false; error: string } {
  const cleanDescription = input.description.trim();
  if (cleanDescription.length < 8) {
    return {
      ok: false,
      error: 'Please describe what happened (at least 8 characters).',
    };
  }
  if (cleanDescription.length > 1200) {
    return { ok: false, error: 'Keep descriptions under 1,200 characters.' };
  }
  return { ok: true, description: cleanDescription };
}

export function parseMangaRequests(raw: string | null): MangaRequestEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MangaRequestEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.author === 'string' &&
        Array.isArray(item.genres) &&
        typeof item.notes === 'string' &&
        typeof item.submittedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function appendMangaRequest(
  existing: MangaRequestEntry[],
  input: {
    title: string;
    author?: string;
    genres?: ExploreGenre[];
    notes?: string;
    now?: number;
  }
): { next: MangaRequestEntry[]; created: MangaRequestEntry } {
  const now = input.now ?? Date.now();
  const created: MangaRequestEntry = {
    id: `req-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    author: (input.author ?? '').trim(),
    genres: Array.from(new Set(input.genres ?? [])),
    notes: (input.notes ?? '').trim(),
    submittedAt: now,
  };
  return {
    next: [created, ...existing].slice(0, 20),
    created,
  };
}

export function parseIssueReports(raw: string | null): IssueReportEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is IssueReportEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        ISSUE_REPORT_CATEGORIES.includes(item.category) &&
        typeof item.target === 'string' &&
        typeof item.description === 'string' &&
        typeof item.submittedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function appendIssueReport(
  existing: IssueReportEntry[],
  input: {
    category: IssueReportCategory;
    target?: string;
    description: string;
    now?: number;
  }
): { next: IssueReportEntry[]; created: IssueReportEntry } {
  const now = input.now ?? Date.now();
  const safeCategory: IssueReportCategory = ISSUE_REPORT_CATEGORIES.includes(
    input.category
  )
    ? input.category
    : 'Other';
  const created: IssueReportEntry = {
    id: `rep-${now}-${Math.random().toString(36).slice(2, 6)}`,
    category: safeCategory,
    target: (input.target ?? '').trim(),
    description: input.description.trim(),
    submittedAt: now,
  };
  return {
    next: [created, ...existing].slice(0, 20),
    created,
  };
}
