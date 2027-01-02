import { APK_DOWNLOAD_URL } from '../config/env';
import type {
  AppReleaseData,
  CmsPageData,
  EditorialSection,
  FaqItem,
  FooterCmsData,
  LegalSupportPageId,
  SiteControlsConfig,
} from '../types/manga';
import { DEMO_APP_BASELINE_COUNTS } from './demoAppStore';
import { DEMO_COVERS } from './demoCatalog';

export const DEMO_CONTACT_EMAIL = 'hello@komareads.app';
export const DEMO_SOCIAL_HANDLE = '@komareads';

export const DEMO_SITE_CONTROLS: SiteControlsConfig = {
  maintenanceMode: false,
  maintenanceTitle: 'Scheduled Cloud Maintenance',
  maintenanceMessage:
    'Koma is undergoing a brief scheduled upgrade to keep chapter delivery and shelf sync fast. Please check back in a few minutes.',
  maintenanceEta: 'Back online shortly',
  allowSignUps: true,
  allowPublicReviews: true,
  allowDownloads: true,
  allowGuestReading: true,
};

const PRIVACY_SECTIONS: EditorialSection[] = [
  {
    number: '01.',
    heading: 'What your cloud archive stores',
    paragraphs: [
      'Your bookmarks, custom Shelves, Favorites, reading progress, chapter ratings, reader canvas choices, and theme preferences live securely inside your Koma Cloud account so every device stays in sync.',
      'Even when browsing public pages before signing in, Koma never shares your reading history or private shelf names with external advertising networks.',
    ],
    callout:
      'Portable backups mean you always own your library history and can export or restore a JSON archive anytime from Profile → Settings.',
  },
  {
    number: '02.',
    heading: 'Account details & preferences',
    paragraphs: [
      'When you create a Koma Reader profile, we store only your display name, handle, optional bio, avatar/banner choice, and interface preferences such as Reduced Motion and Default Reading Mode.',
      'Updating or deleting custom shelves, favorites, or reading history syncs immediately to your Koma Cloud library.',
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
      'Clearing reading history from Settings removes your remote history log immediately.',
    ],
  },
  {
    number: '05.',
    heading: 'Reaching the privacy team',
    paragraphs: [
      'Questions about how Koma handles cloud data, backup formats, or privacy safeguards can be sent anytime to hello@komareads.app.',
    ],
  },
];

const TERMS_SECTIONS: EditorialSection[] = [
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
      'Catalog lineups, curated Explore shelves, and reader tools evolve over time as new releases arrive. Keeping occasional JSON backups from Settings provides an extra portable copy of your shelves and reading logs.',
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

const DMCA_SECTIONS: EditorialSection[] = [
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

const ABOUT_SECTIONS: EditorialSection[] = [
  {
    number: '01.',
    heading: 'Editorial reading without noise',
    paragraphs: [
      'Koma was crafted for readers who love print manga magazines and quiet late-night reading sessions. Every screen pairs breathable spacing and Warm Ivory or Matte Obsidian surfaces with distraction-free artwork.',
    ],
    callout:
      'Synced across web and mobile through Koma Cloud so your shelves, bookmarks, and chapter progress follow you effortlessly.',
  },
  {
    number: '02.',
    heading: 'Curated discovery & custom shelves',
    paragraphs: [
      'Instead of cluttered tag walls, Koma highlights seasonal shelves, mood picks, and creator features alongside personal Shelves you can organize by mood, format, or weekend reading plans.',
    ],
  },
  {
    number: '03.',
    heading: 'Built for offline portability',
    paragraphs: [
      'When downloads are enabled for a series, chapters save directly in PDF, CBZ, or ZIP formats—ready for tablets, flights, and the companion Koma Android reader.',
    ],
  },
];

const CONTACT_SECTIONS: EditorialSection[] = [
  {
    number: '01.',
    heading: 'General & editorial inquiries',
    paragraphs: [
      'Reach the Koma editorial and engineering desk anytime at hello@komareads.app for press notes, creator partnerships, or account questions.',
    ],
    callout:
      'For missing pages, broken chapters, or catalog requests, use Request Manga or Report Issue for instant routing to the studio moderation queue.',
  },
  {
    number: '02.',
    heading: 'Community channels',
    paragraphs: [
      'Follow @komareads across social channels for seasonal release roundups, Android APK milestones, and curation spotlights.',
    ],
  },
];

const HELP_FAQS: FaqItem[] = [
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
      'Koma syncs your bookmarks, Shelves, Favorites, reading history, and preferences to your cloud reader profile. Visit Profile → Settings anytime to tap Export Backup and save a portable JSON snapshot you can re-import via Import Backup.',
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
      'Use the Request Manga or Report Issue links in the footer or inside any chapter list anytime. Series requests and bug or copyright reports route straight to the Koma Studio moderation queue.',
  },
];

export const DEMO_CMS_PAGES: Record<LegalSupportPageId, CmsPageData> = {
  privacy: {
    meta: {
      id: 'privacy',
      sectionLabel: 'LEGAL',
      eyebrow: 'PRIVACY POLICY · UPDATED JAN 2027',
      title: 'Your reading stays yours.',
      dek: 'Koma is built as a calm, cloud-synced reading space with zero cross-site ad trackers, zero third-party data brokers, and full user control over your archive.',
      readTime: '3 min read',
    },
    sections: PRIVACY_SECTIONS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  terms: {
    meta: {
      id: 'terms',
      sectionLabel: 'LEGAL',
      eyebrow: 'TERMS OF SERVICE · UPDATED JAN 2027',
      title: 'Simple, respectful reading rules.',
      dek: 'Clear expectations for reading, creating shelves, sharing reviews, and keeping Koma a quiet place for every manga fan.',
      readTime: '3 min read',
    },
    sections: TERMS_SECTIONS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  dmca: {
    meta: {
      id: 'dmca',
      sectionLabel: 'LEGAL',
      eyebrow: 'DMCA & COPYRIGHT · UPDATED JAN 2027',
      title: 'Respecting original creators.',
      dek: 'We honor manga authors, illustrators, and licensed publishers worldwide and respond promptly to verified rights inquiries.',
      readTime: '2 min read',
    },
    sections: DMCA_SECTIONS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  about: {
    meta: {
      id: 'about',
      sectionLabel: 'ABOUT',
      eyebrow: 'ABOUT KOMA · EDITORIAL READER',
      title: 'A quieter home for manga.',
      dek: 'Curated discovery, generous art-book typography, and cloud-synced shelves built for focused daily reading.',
      readTime: '2 min read',
    },
    sections: ABOUT_SECTIONS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  contact: {
    meta: {
      id: 'contact',
      sectionLabel: 'SUPPORT',
      eyebrow: 'CONTACT KOMA · STUDIO DESK',
      title: 'Talk with the Koma team.',
      dek: 'Reach out for creator licensing, partnership notes, accessibility feedback, or general questions.',
    },
    sections: CONTACT_SECTIONS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  faq: {
    meta: {
      id: 'faq',
      sectionLabel: 'SUPPORT',
      eyebrow: 'FAQ · READER QUESTIONS',
      title: 'Frequently asked questions.',
      dek: 'Quick answers covering Shelves, cloud syncing, chapter downloads, and custom display controls.',
    },
    sections: [],
    faqs: HELP_FAQS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  help: {
    meta: {
      id: 'help',
      sectionLabel: 'SUPPORT',
      eyebrow: 'HELP CENTER · READER GUIDE',
      title: 'Answers & quick guides.',
      dek: 'Everything you need to organize Shelves, customize the Reader, export JSON backups, and reach the Koma team.',
    },
    sections: [],
    faqs: HELP_FAQS,
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  request: {
    meta: {
      id: 'request',
      sectionLabel: 'SUPPORT',
      eyebrow: 'REQUEST MANGA · CATALOG',
      title: 'Request a series.',
      dek: 'Looking for a quiet slice-of-life gem, classic seinen, or hidden fantasy run? Tell us what deserves a spot in Koma.',
    },
    sections: [],
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
  report: {
    meta: {
      id: 'report',
      sectionLabel: 'SUPPORT',
      eyebrow: 'REPORT ISSUE · SUPPORT',
      title: 'Report a problem.',
      dek: 'Spot a missing chapter page, layout glitch, or copyright concern? Let us know so we can clean it up quickly.',
    },
    sections: [],
    contactEmail: DEMO_CONTACT_EMAIL,
    socialHandle: DEMO_SOCIAL_HANDLE,
  },
};

export const DEMO_FOOTER_DATA: FooterCmsData = {
  tagline: 'Read curated manga in quiet focus. Cloud-synced shelves, zero clutter.',
  contactEmail: DEMO_CONTACT_EMAIL,
  socialHandle: DEMO_SOCIAL_HANDLE,
  locationLabel: 'Shibuya Digital Commons, Tokyo',
  policyNote:
    'Koma is an editorial manga reading platform. All titles and artwork belong to their respective creators and publishers.',
  appPromoEyebrow: 'KOMA FOR ANDROID · v1.0.0',
  appPromoTitle: 'Get the Koma Android App',
  appPromoSubtitle: 'Offline chapters, AMOLED black canvas, and portable shelves.',
  legalLinks: [
    { label: 'About', pageId: 'about' },
    { label: 'Privacy Policy', pageId: 'privacy' },
    { label: 'Terms of Service', pageId: 'terms' },
    { label: 'DMCA & Copyright', pageId: 'dmca' },
  ],
  supportLinks: [
    { label: 'Help Center & FAQ', pageId: 'help' },
    { label: 'Contact Us', pageId: 'contact' },
    { label: 'Request Manga', pageId: 'request' },
    { label: 'Report Issue', pageId: 'report' },
  ],
};

export function createDemoAppRelease(): AppReleaseData {
  const apkUrl = APK_DOWNLOAD_URL;
  return {
    appName: 'Koma Reader',
    developerName: 'Koma Editorial Studio',
    tagline: 'Editorial manga reader for Android. Calm reading, offline library.',
    version: '1.0.0',
    sizeLabel: '18 MB',
    minAndroid: 'Android 8.0+',
    downloadsLabel: '50K+',
    contentRating: '12+',
    updatedLabel: 'January 2027',
    apkUrl,
    hasDirectApk: apkUrl.length > 0,
    aboutSummary: [
      'Koma for Android brings our signature editorial reading experience to your pocket with native speed, offline chapter archives, and zero advertisements.',
      'Download entire story arcs in PDF, CBZ, or ZIP formats before a commute, read comfortably on AMOLED displays in Pure Matte Obsidian, and sync your shelves seamlessly with the web platform.',
    ],
    highlightPills: [
      'Offline Chapters',
      'AMOLED Obsidian',
      'PDF & CBZ Sync',
      'Custom Shelves',
      'Zero Ads',
      'Volume Key Turning',
    ],
    releaseHighlights: [
      {
        title: 'Offline chapter vault',
        description: 'Save full chapters in PDF, CBZ, or ZIP for flight and subway reading.',
      },
      {
        title: 'Ivory & AMOLED Obsidian',
        description: 'Calibrated daylight paper and pure black OLED modes with zero glare.',
      },
      {
        title: 'JSON library portability',
        description: 'Bring custom shelves, reading history, and favorites from web in one tap.',
      },
    ],
    installSteps: [
      'Download the Koma APK directly to your Android device.',
      'Open the downloaded file and allow installs from your browser when prompted.',
      'Sign in or import your JSON archive to take your shelves and offline chapters anywhere.',
    ],
    screenshots: [
      { id: 'home', label: 'Home', src: DEMO_COVERS.banner01 },
      { id: 'explore', label: 'Explore', src: DEMO_COVERS.rec01 },
      { id: 'reader', label: 'Reader', src: DEMO_COVERS.banner03 },
      { id: 'library', label: 'Library', src: DEMO_COVERS.trend06 },
      { id: 'offline', label: 'Offline', src: DEMO_COVERS.rec04 },
    ],
    baselineCounts: { ...DEMO_APP_BASELINE_COUNTS },
  };
}
