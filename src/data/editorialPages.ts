import type { ExploreGenre } from '../types/manga';

export type LegalSupportPageId =
  | 'privacy'
  | 'terms'
  | 'dmca'
  | 'help'
  | 'request'
  | 'report';

export type IssueReportCategory =
  | 'Broken Chapter'
  | 'Missing Page'
  | 'UI Bug'
  | 'Copyright'
  | 'Other';

export const ISSUE_REPORT_CATEGORIES: IssueReportCategory[] = [
  'Broken Chapter',
  'Missing Page',
  'UI Bug',
  'Copyright',
  'Other',
];

export const MANGA_REQUESTS_STORAGE_KEY = 'koma_manga_requests';
export const ISSUE_REPORTS_STORAGE_KEY = 'koma_issue_reports';
export const KOMA_CONTACT_EMAIL = 'hello@komareads.app';
export const KOMA_SOCIAL_HANDLE = '@komareads';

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

export interface EditorialSection {
  number: string;
  heading: string;
  paragraphs: string[];
  callout?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface EditorialDocumentMeta {
  id: LegalSupportPageId;
  sectionLabel: 'LEGAL' | 'SUPPORT';
  eyebrow: string;
  title: string;
  dek: string;
  readTime?: string;
}

export const EDITORIAL_PAGE_META: Record<
  LegalSupportPageId,
  EditorialDocumentMeta
> = {
  privacy: {
    id: 'privacy',
    sectionLabel: 'LEGAL',
    eyebrow: 'PRIVACY POLICY · UPDATED JAN 2027',
    title: 'Your reading stays yours.',
    dek: 'Koma is built as a local-first reading space with zero cross-site ad trackers, zero third-party data brokers, and full user control over your archive.',
    readTime: '3 min read',
  },
  terms: {
    id: 'terms',
    sectionLabel: 'LEGAL',
    eyebrow: 'TERMS OF SERVICE · UPDATED JAN 2027',
    title: 'Simple, respectful reading rules.',
    dek: 'Clear expectations for reading, creating shelves, sharing reviews, and keeping Koma a quiet place for every manga fan.',
    readTime: '3 min read',
  },
  dmca: {
    id: 'dmca',
    sectionLabel: 'LEGAL',
    eyebrow: 'DMCA & COPYRIGHT · UPDATED JAN 2027',
    title: 'Respecting original creators.',
    dek: 'We honor manga authors, illustrators, and licensed publishers worldwide and respond promptly to verified rights inquiries.',
    readTime: '2 min read',
  },
  help: {
    id: 'help',
    sectionLabel: 'SUPPORT',
    eyebrow: 'HELP CENTER · READER GUIDE',
    title: 'Answers & quick guides.',
    dek: 'Everything you need to organize Shelves, customize the Reader, export local JSON backups, and reach the Koma team.',
  },
  request: {
    id: 'request',
    sectionLabel: 'SUPPORT',
    eyebrow: 'REQUEST MANGA · CATALOG',
    title: 'Request a series.',
    dek: 'Looking for a quiet slice-of-life gem, classic seinen, or hidden fantasy run? Tell us what deserves a spot in Koma.',
  },
  report: {
    id: 'report',
    sectionLabel: 'SUPPORT',
    eyebrow: 'REPORT ISSUE · SUPPORT',
    title: 'Report a problem.',
    dek: 'Spot a missing chapter page, layout glitch, or copyright concern? Let us know so we can clean it up quickly.',
  },
};

export const PRIVACY_SECTIONS: EditorialSection[] = [
  {
    number: '01.',
    heading: 'What stays on your device',
    paragraphs: [
      'Your bookmarks, custom Shelves, Favorites, reading progress, chapter ratings, reader canvas choices, and theme preferences live directly inside your browser storage on this device.',
      'Even if you browse without creating a profile, Koma never uploads your reading history or private shelf names to external advertising networks.',
    ],
    callout:
      'Local-first storage means you own your library history and can export or restore a portable JSON backup anytime from Profile → Settings.',
  },
  {
    number: '02.',
    heading: 'Account details & preferences',
    paragraphs: [
      'When you create a Koma Reader profile or connect an account on this browser, we store only your display name, handle, optional bio, avatar/banner choice, and interface preferences such as Reduced Motion and Default Reading Mode.',
      'Updating or deleting custom shelves, favorites, or history takes effect immediately on your device without waiting on remote sync queues.',
    ],
  },
  {
    number: '03.',
    heading: 'Zero third-party trackers',
    paragraphs: [
      'Koma runs without behavioral ad pixels, retargeting beacons, or cross-site fingerprinting scripts. Reading sessions remain calm and uncluttered from opening cover to final page.',
    ],
  },
  {
    number: '04.',
    heading: 'Backups & clearing your data',
    paragraphs: [
      'You can download a complete snapshot of your saved series, shelves, reading history, and preferences under Profile → Settings → Export Backup, or restore an archive via Import Backup.',
      'Clearing reading history from Settings or clearing browser storage removes those records immediately.',
    ],
  },
  {
    number: '05.',
    heading: 'Reaching the privacy team',
    paragraphs: [
      'Questions about how Koma handles local data, backup formats, or privacy safeguards can be sent anytime to hello@komareads.app.',
    ],
  },
];

export const TERMS_SECTIONS: EditorialSection[] = [
  {
    number: '01.',
    heading: 'A calm space for personal reading',
    paragraphs: [
      'Koma is provided for personal, non-commercial manga discovery, library organization, and chapter reading. By browsing or reading on Koma, you agree to use the service respectfully.',
    ],
  },
  {
    number: '02.',
    heading: 'Community reviews & shelves',
    paragraphs: [
      'Series reviews, shelf titles, and notes should remain civil, constructive, and free of harassment or spam. Use the spoiler toggle whenever discussing late-arc reveals or major twists.',
    ],
    callout:
      'Honest criticism helps fellow readers discover great work; abusive language, automated spam, or impersonation does not belong on Koma.',
  },
  {
    number: '03.',
    heading: 'Creators & intellectual property',
    paragraphs: [
      'All manga artwork, story titles, and editorial summaries remain the property of their respective authors, illustrators, and publishers. Do not scrape, mirror, or redistribute Koma catalog assets for commercial resale.',
    ],
  },
  {
    number: '04.',
    heading: 'Service updates & availability',
    paragraphs: [
      'Catalog lineups, curated Explore shelves, and reader tools evolve over time as new releases arrive. Because your shelves and bookmarks are stored locally, keeping occasional JSON backups from Settings helps protect long-term reading lists.',
    ],
  },
  {
    number: '05.',
    heading: 'Questions & support',
    paragraphs: [
      'Need clarification on community guidelines or reader behavior? Visit the Help Center or write to hello@komareads.app for assistance.',
    ],
  },
];

export const DMCA_SECTIONS: EditorialSection[] = [
  {
    number: '01.',
    heading: 'Our commitment to creators',
    paragraphs: [
      'Koma respects the rights of mangaka, writers, translators, studios, and publishers. If you hold copyright or exclusive distribution authority over material featured in the catalog and wish to request review or removal, we take your notice seriously.',
    ],
  },
  {
    number: '02.',
    heading: 'What to include in a takedown notice',
    paragraphs: [
      'To help us verify ownership and act without delay, please share the series title, specific chapter or asset location, proof of rights ownership or publisher authorization, and reliable contact information.',
    ],
    callout:
      'Direct rights inquiries can be sent to hello@komareads.app or submitted immediately through our Issue Report tool pre-tagged as Copyright.',
  },
  {
    number: '03.',
    heading: 'Prompt review & resolution',
    paragraphs: [
      'Verified notices are reviewed promptly, and affected chapters or artwork are restricted or removed while licensing questions are resolved.',
    ],
  },
];

export const HELP_FAQS: FaqItem[] = [
  {
    id: 'faq-shelves',
    question: 'How do custom Shelves and Favorites work?',
    answer:
      'Open any Manga Detail page and use Save or the menu button to add titles to custom Shelves or mark a series as a Favorite. Inside Library → Shelves, you can create new collections, spotlight favorite shelves with a Warm Caramel star, and jump straight into Explore’s Add-to-Shelf mode to build lists in seconds.',
  },
  {
    id: 'faq-backup',
    question: 'Where is my reading library stored, and how do I back it up?',
    answer:
      'Koma saves your bookmarks, Shelves, Favorites, reading history, and preferences locally on your device. Sign in to visit Profile → Settings, then tap Export Backup to save a portable JSON snapshot you can re-import anytime via Import Backup.',
  },
  {
    id: 'faq-reader',
    question: 'How can I change reading direction, canvas tone, or Warm Sepia?',
    answer:
      'Tap anywhere near the center of a chapter inside the Manga Reader to open the reading controls bar, then open Display Settings. Switch between Vertical Scroll, Right-to-Left, or Left-to-Right pages, pick AMOLED / Obsidian / Paper canvas tones, adjust brightness, or set your default mode permanently inside Profile → Settings.',
  },
  {
    id: 'faq-updates',
    question: 'Can I save news articles and switch article text size?',
    answer:
      'Yes. Inside Updates, tap any editorial feature to open the full Article Reader. Use the bookmark icon to keep stories in Saved Articles, tap the Aa control to cycle Small, Medium, or Large reading text, or pick your preferred scale in Settings.',
  },
  {
    id: 'faq-request-report',
    question: 'How do I request a new manga or report a broken chapter?',
    answer:
      'Use the Request Manga or Report Issue links below (or in the footer) anytime. Series requests and bug or copyright reports save right away so the editorial team can review missing chapters, visual glitches, and catalog suggestions.',
  },
];

export const SIBLING_LEGAL_LINKS: Array<{
  id: LegalSupportPageId;
  label: string;
}> = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
  { id: 'dmca', label: 'DMCA & Copyright' },
  { id: 'help', label: 'Help Center' },
  { id: 'request', label: 'Request Manga' },
  { id: 'report', label: 'Report Issue' },
];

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
