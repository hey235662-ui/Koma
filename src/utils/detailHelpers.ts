import { EXPLORE_GENRES } from '../data/catalog';
import type {
  CatalogSeries,
  ContinueReadingItem,
  ExploreGenre,
  HeroSlide,
  MangaCardItem,
  MangaChapter,
  MangaReview,
  MangaSeriesDetail,
  NavEntry,
  RatingBreakdownItem,
} from '../types/manga';


const HERO_OVERRIDES: Record<
  string,
  {
    shortSynopsis: string;
    fullSynopsis: string[];
    artist: string;
    publisher: string;
    releaseYear: number;
    schedule: string;
    demographic: string;
    themes: string[];
    altTitles: string[];
  }
> = {
  'hero-01': {
    shortSynopsis:
      'When a blood-moon eclipse fractures the boundary between mortals and sunken monarchs, an exiled oath-breaker inherits a crown that devours memory with every drawn breath.',
    fullSynopsis: [
      'Seven years after the Iron Dynasty shattered under a motionless eclipse, cities cling to the ribs of fallen citadels while ash drifts inland from the Black Sea. Kaelen Vance—once the youngest spear-bearer of the royal ward—survives as a relic hunter in the flooded outer rings, trading forbidden shards to keep a fading vow alive.',
      'During a routine salvage beneath the ruined cathedral, Kaelen unseals a cracked obsidian sigil that binds itself to his pulse. Overnight, the dormant monarchs awaken one by one, calling their banners across the continent to claim the Eclipse Throne. Every strike of the sigil grants him terrifying command over shadow and gravity, yet erases another piece of the life he swore to remember.',
      'Now hunted by cathedral inquisitors and courted by rebel generals alike, Kaelen must descend into the nine drowned courts before the final conjunction closes—deciding whether to break the crown forever or become the very tyrant history tried to bury.',
    ],
    artist: 'Studio Kurohane',
    publisher: 'Koma Originals',
    releaseYear: 2022,
    schedule: 'Weekly · Sundays',
    demographic: 'Mature 16+',
    themes: ['Anti-Hero', 'Dark Throne', 'Relic Magic', 'Revenge'],
    altTitles: ['月蝕の覇王', 'Sovereign of the Eclipse', 'Eclipse Crown'],
  },
  'hero-02': {
    shortSynopsis:
      'After returning to Kyoto to close her late grandfather’s bookshop, a weary illustrator meets a quiet pastry chef who opens only when the evening rain reaches Kamogawa River.',
    fullSynopsis: [
      'Reina Aoyama meant to stay in Kyoto for exactly two weeks—just long enough to box up three decades of water-stained novels and hand the keys to a developer. Instead, a stubborn autumn storm traps her inside the cedar-lined shop beside the Kamogawa embankment, where the streetlamps shimmer across the wet stone.',
      'Down the narrow alley, a single warm lamp flickers on inside a tiny café with no sign. Its owner, Shun, opens only during rainstorms, baking chestnut tarts and serving roasted barley tea to insomniacs, travelers, and regulars carrying unspoken regrets. One shared umbrella turns into a ritual of slow sketches, borrowed paperbacks, and late-night conversations.',
      'As the rainy season gives way to clear winter skies, Reina finds herself torn between the brisk ambition waiting in Tokyo and the quiet, unhurried rhythm she has rediscovered along the riverbanks of Kamogawa.',
    ],
    artist: 'Haruka Mizuno',
    publisher: 'Aoba Press',
    releaseYear: 2023,
    schedule: 'Bi-weekly · Fridays',
    demographic: 'General 13+',
    themes: ['Found Community', 'Kyoto', 'Healing', 'Craft'],
    altTitles: ['雨上がりの鴨川', 'Kamogawa After Rain', 'Rain over Kamogawa'],
  },
  'hero-03': {
    shortSynopsis:
      'A disgraced swordsmith wanders war-torn northern provinces carrying a blade forged from meteorite iron—and the ghosts of every clan that bled to possess it.',
    fullSynopsis: [
      'In the final decade of the Frost Wars, steel decides who eats and who vanishes into snow. Once hailed as the empire’s finest bladesmith, Juro Kurogane vanished after refusing to temper a sword for a merciless siege. Three winters later, word spreads of a scarred wanderer drifting from border town to border town, carrying a black scabbard wrapped in hemp.',
      'Every time the Kurogane Blade leaves its sheath, it remembers the weight of every duel fought with its ancestors. Juro travels not to seek glory, but to reclaim seven splintered swords scattered among warlords, bandits, and dying retainers—before the rising Shogunate unites them into a weapon that will erase the northern valleys.',
      'Grounded in crisp, ink-heavy choreography and unflinching character study, Kurogane Blade traces the quiet cost of honor when survival demands ruthless compromise.',
    ],
    artist: 'Tatsuya Hayashida',
    publisher: 'Seinen Bunko',
    releaseYear: 2021,
    schedule: 'Weekly · Thursdays',
    demographic: 'Mature 17+',
    themes: ['Samurai', 'Swordplay', 'Wanderer', 'War'],
    altTitles: ['黒鋼の刃', 'Black Iron Blade', 'Kurogane no Yaiba'],
  },
  'hero-04': {
    shortSynopsis:
      'When an orbital elevator severing Earth from the outer colonies emits a forgotten distress code, a rookie courier discovers humanity’s first starship never left orbit.',
    fullSynopsis: [
      'By 2184, the tether ring around Earth handles ninety percent of inter-colony freight, kept humming by underpaid haulers and corporate auditors. Mina Kuroda takes a routine courier run to Relay Station Nine expecting quiet overtime—only to catch an encrypted analog signal bouncing off the hull from inside a quarantined vault.',
      'The signal belongs to the Starfall Protocol: an abandoned evacuation contingency sealed forty years before Mina was born. Worse, three rival syndicates intercept the ping at the same moment, turning a routine delivery into a zero-gravity chase across decaying orbital rings and frozen shipyard cemeteries.',
      'Partnering with a cynical former flight engineer and an aging diagnostic AI with incomplete memories, Mina must piece together what humanity tried to hide in high orbit before the relay ring collapses toward the sea.',
    ],
    artist: 'Atelier Orbit',
    publisher: 'Mirai Comics',
    releaseYear: 2022,
    schedule: 'Weekly · Wednesdays',
    demographic: 'Teen 14+',
    themes: ['Orbital Thrills', 'Conspiracy', 'Survival', 'Hard Sci-Fi'],
    altTitles: ['星墜プロトコル', 'Protocol: Starfall', 'Fall of Nine'],
  },
  'hero-05': {
    shortSynopsis:
      'Born without a single drop of arcane blood, an apprentice binder steals a living grimoire woven from ash—only to learn every page writes the reader’s own future.',
    fullSynopsis: [
      'In the terraced library-city of Valen, status is measured by the brightness of a mage’s spell-circle. Soren works twelve-hour shifts re-stitching frayed paper spines in the soot-filled cellar, invisible to the noble scholars who trade gilded incantations above his head.',
      'The night fire consumes the Forbidden Vault, Soren rescues a blackened folio that refuses to burn. Its pages are blank until touched by ink mixed with ash—then they bloom with lost sorcery that predates the academy itself. Yet each spell exacts a delicate bargain, rewriting a line of Soren’s fate inside the book’s margins.',
      'With rival houses maneuvering for war and the academy council hunting the thief, Soren must master the grimoire’s hidden chapters before the final page fills itself in.',
    ],
    artist: 'Yuki Shirai',
    publisher: 'CloudInk Studio',
    releaseYear: 2022,
    schedule: 'Weekly · Tuesdays',
    demographic: 'Teen 14+',
    themes: ['Magic Academy', 'Forbidden Lore', 'Underdog', 'Alchemy'],
    altTitles: ['灰の魔導書', 'Grimoire of Ash', 'Cinder Codex'],
  },
};

const CHAPTER_TITLES_BY_GENRE: Record<ExploreGenre, string[]> = {
  Action: [
    'Ash on the Blade', 'First Blood at Dawn', 'Broken Formation', 'The Iron Gate',
    'No Retreat', 'Vanguard Falls', 'Thunder Across the Ridge', 'Edge of Silence',
    'Crimson Counter', 'Rift Opening', 'Siege Breakers', 'Dust & Steel',
    'Price of Mercy', 'The Last Stand', 'Echoes of Impact', 'Crown of Scars',
    'Crossing the Abyss', 'Shattered Banner', 'Unbroken Oath', 'Final Gambit',
  ],
  Fantasy: [
    'Lanterns of Glass', 'The Sealed Tome', 'Whispering Pines', 'Ember & Frost',
    'City Beneath the Roots', 'A Crown of Salt', 'Starlight Covenant', 'The Hollow Court',
    'Silver Thread', 'Ashes of the Archive', 'Sovereign’s Wake', 'Gate of Mirrors',
    'Runes in the Rain', 'Feast of Cinders', 'Seventh Sigil', 'Oath of the Spire',
    'Beyond the Veil', 'Lost Constellation', 'Throne of Fog', 'Winter Solstice',
  ],
  Seinen: [
    'Cold Smoke', 'Debt of Winter', 'Quiet Compromise', 'The Long Crossing',
    'Paper Alibis', 'Heavy Rain', 'Fractured Lines', 'Men Without Names',
    'Salt on the Wound', 'Dead Reckoning', 'Low Tide', 'Unspoken Terms',
    'Rust and Bone', 'Harbor Fog', 'After the Verdict', 'Narrow Margins',
    'Buried Ledger', 'Last Train Out', 'Gray Horizon', 'Still Water',
  ],
  'Slice of Life': [
    'Umbrellas at Dusk', 'Warm Chestnut Tea', 'Cornershop Lights', 'Sunday Laundry',
    'Notebook Pages', 'Summer cicadas', 'Bakery Before Noon', 'Window Seat',
    'Paper Cranes', 'Evening Ferry', 'First Snowfall', 'Borrowed Vinyl',
    'Rooftop Breeze', 'Late-Night Ramen', 'Postcard from Home', 'Autumn Market',
    'Morning Coffee', 'Open Balcony', 'Soft Static', 'Clear Skies Tomorrow',
  ],
  Mystery: [
    'The Missing Ledger', 'Locked Room at Nine', 'Alibi in Ink', 'Shadows on Glass',
    'Signal Interference', 'The Third Witness', 'Foggy Wharf', 'Unfinished Letter',
    'Redacted Page', 'Clockwork Clue', 'Footprints in Ash', 'Double Reflection',
    'Hidden Compartment', 'Midnight Call', 'Cipher of Bells', 'False Summit',
    'Cold Case File', 'Beneath the Floorboards', 'Silent Testimony', 'The Final Key',
  ],
  'Sci-Fi': [
    'Low Orbit Drift', 'Signal from Nine', 'Cold Ignition', 'Docking Bay 4',
    'Broken Telemetry', 'Zero-G Breach', 'Solar Flare', 'Ghost Protocol',
    'Static Horizon', 'Ring Collapse', 'Cryo Wake', 'Synthetic Echo',
    'Black Box', 'Thruster Burn', 'Quarantine Zone', 'Deep Relay',
    'Orbital Decay', 'Starlight Corridor', 'Manual Override', 'Event Horizon',
  ],
  Romance: [
    'Shared Umbrella', 'Almost Said It', 'Ferry at Sunset', 'Second Cup',
    'Warm Scarf', 'Letters Unsent', 'Festival Lanterns', 'Rooftop Talk',
    'Missed Train', 'Quiet Laugh', 'Spring Rain', 'Closer Than Yesterday',
    'Two Tickets', 'Evening Walk', 'Fireworks Echo', 'Soft Promise',
    'Window Reflection', 'Winter Coat', 'Under the Arcade', 'Stay a Little Longer',
  ],
  Supernatural: [
    'Paper Talismans', 'Foxfire Trail', 'Shrine at Midnight', 'Unseen Guests',
    'Bell of Passing', 'Pale Moon', 'Spirit Debt', 'Red Thread',
    'Lantern Keeper', 'Mirror Pool', 'Silent Procession', 'Cursed Heirloom',
    'Hollow Echo', 'Mist Over the Bridge', 'Third Knock', 'Bound Shadow',
    'Twilight Pact', 'Veil Thinning', 'Midnight Offering', 'Beyond the Torii',
  ],
};

const REVIEWER_NAMES = [
  'Haruto S.', 'Claire M.', 'Daniel K.', 'Aoi N.', 'Tomasz R.', 'Mei L.',
  'Sora H.', 'Nadia B.', 'Kenji W.', 'Hannah P.', 'Riku T.', 'Elena G.',
];

const REVIEW_BODIES = [
  'The panel pacing here is genuinely rare. Quiet dialogue beats hit just as hard as the full-spread action sequences, and the visual storytelling trusts the reader instead of over-explaining every twist.',
  'I picked this up expecting a standard weekly read and ended up bingeing thirty chapters past midnight. The worldbuilding unfolds naturally through small details in the backgrounds.',
  'Art direction is sharp and expressive without relying on clutter. Character silhouettes are instantly readable even during chaotic night scenes, and the latest arc has raised the stakes effortlessly.',
  'The mid-arc betrayal completely floored me—when the mentor reveals the sealed map was forged to lure the protagonist out, every quiet clue from the opening ten chapters suddenly snaps into focus.',
  'Slow-burn tension done right. A few early chapters take their time setting up the cast, so give it until chapter six—once the main conflict starts turning, it refuses to let go.',
];

const PUBLISHERS = [
  'Koma Originals',
  'Aoba Press',
  'Seinen Bunko',
  'Mirai Comics',
  'CloudInk Studio',
  'Shinkansen Press',
];

const DEMOGRAPHICS: Record<ExploreGenre, string> = {
  Action: 'Teen 14+',
  Fantasy: 'Teen 13+',
  Seinen: 'Mature 17+',
  'Slice of Life': 'General 13+',
  Mystery: 'Teen 15+',
  'Sci-Fi': 'Teen 14+',
  Romance: 'General 13+',
  Supernatural: 'Teen 15+',
};

const THEMES_POOL: Record<ExploreGenre, string[]> = {
  Action: ['High Stakes', 'Tactical Battles', 'Rivalry', 'Resilience'],
  Fantasy: ['Ancient Relics', 'Worldbuilding', 'Magic Systems', 'Found Family'],
  Seinen: ['Moral Gray', 'Historical Grit', 'Atmospheric', 'Slow Burn'],
  'Slice of Life': ['Cozy', 'Everyday Craft', 'Healing', 'Seasonal'],
  Mystery: ['Whodunit', 'Unreliable Clues', 'Noir', 'Conspiracy'],
  'Sci-Fi': ['Near Future', 'Orbital', 'AI Ethics', 'Survival'],
  Romance: ['Slow Burn', 'Bittersweet', 'Heartfelt', 'Second Chances'],
  Supernatural: ['Folklore', 'Spirits', 'Liminal Places', 'Curses'],
};

const SCHEDULES = [
  'Weekly · Sundays',
  'Weekly · Wednesdays',
  'Weekly · Fridays',
  'Bi-weekly · Thursdays',
  'Weekly · Tuesdays',
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(n);
}

function buildRatingBreakdown(rating: number): RatingBreakdownItem[] {
  if (rating >= 4.9) {
    return [
      { stars: 5, percent: 86 },
      { stars: 4, percent: 10 },
      { stars: 3, percent: 3 },
      { stars: 2, percent: 1 },
      { stars: 1, percent: 0 },
    ];
  }
  if (rating >= 4.8) {
    return [
      { stars: 5, percent: 76 },
      { stars: 4, percent: 16 },
      { stars: 3, percent: 5 },
      { stars: 2, percent: 2 },
      { stars: 1, percent: 1 },
    ];
  }
  if (rating >= 4.7) {
    return [
      { stars: 5, percent: 68 },
      { stars: 4, percent: 21 },
      { stars: 3, percent: 7 },
      { stars: 2, percent: 3 },
      { stars: 1, percent: 1 },
    ];
  }
  return [
    { stars: 5, percent: 60 },
    { stars: 4, percent: 24 },
    { stars: 3, percent: 10 },
    { stars: 2, percent: 4 },
    { stars: 1, percent: 2 },
  ];
}

function formatChapterDate(indexFromLatest: number, updatedHoursAgo: number): string {
  if (indexFromLatest === 0) {
    if (updatedHoursAgo <= 24) {
      return `${updatedHoursAgo}h ago`;
    }
    return '2d ago';
  }
  if (indexFromLatest === 1) {
    return '4d ago';
  }
  if (indexFromLatest <= 3) {
    return `${indexFromLatest}w ago`;
  }
  const baseDateMs = Date.UTC(2026, 11, 28, 12, 0, 0);
  const daysBack = 24 + (indexFromLatest - 3) * 7;
  const date = new Date(baseDateMs - daysBack * 86_400_000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

function buildAltTitles(title: string, format: CatalogSeries['format']): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  const shortTag = words.length > 2 ? words.slice(0, 2).join(' ') : `${title} Chronicle`;
  if (format === 'Manhwa') {
    return [`${title}: Revised`, shortTag, '아카이브 에디션'];
  }
  if (format === 'Manhua') {
    return [`${title} Edition`, shortTag, '典藏版'];
  }
  return [`${title} JP`, shortTag, 'コマ連載版'];
}

function buildChaptersForSeries(
  series: CatalogSeries,
  coverPool: string[],
  seed: number
): MangaChapter[] {
  const primaryGenre = series.genres[0] ?? 'Action';
  const titles = CHAPTER_TITLES_BY_GENRE[primaryGenre] ?? CHAPTER_TITLES_BY_GENRE.Action;
  // Always provide 24–30 realistic chapters for rich browsing & Load More pagination
  const count = 24 + (seed % 7); // 24..30 inclusive
  const latestNum = Math.max(count, series.chapterNumber);
  const chapters: MangaChapter[] = [];

  for (let i = 0; i < count; i += 1) {
    const chNum = latestNum - i;
    const rawTitle = titles[(seed + i * 3) % titles.length];
    const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);
    const thumb = coverPool[(seed + i) % coverPool.length];
    const pageCount = 19 + ((seed + i * 7) % 14);
    const ratingChoices =
      series.rating >= 4.9
        ? [4.8, 4.9, 4.9, 5.0, 5.0, 4.8]
        : series.rating >= 4.8
          ? [4.7, 4.8, 4.9, 4.9, 5.0, 4.8]
          : [4.7, 4.7, 4.8, 4.8, 4.9, 5.0];
    const rating = ratingChoices[(seed + i * 5) % ratingChoices.length];
    chapters.push({
      id: `${series.id}-ch-${chNum}`,
      number: chNum,
      label: `Ch. ${chNum}`,
      title,
      releaseDate: formatChapterDate(i, series.updatedHoursAgo),
      pageCount,
      thumbnail: thumb,
      rating,
      isNew: i < 2 && series.status === 'Ongoing',
    });
  }

  return chapters;
}

function buildReviewsForSeries(series: CatalogSeries, seed: number): MangaReview[] {
  const count = 3 + (seed % 3); // 3..5 inclusive
  const reviews: MangaReview[] = [];
  const baseTs = Date.UTC(2026, 11, 20, 12, 0, 0);

  for (let i = 0; i < count; i += 1) {
    // Guarantee at least one spoiler review (index 1 or 2)
    const isSpoiler = i === 1;
    const bodyIdx = isSpoiler ? 3 : (seed + i) % REVIEW_BODIES.length;
    const finalBodyIdx = !isSpoiler && bodyIdx === 3 ? (bodyIdx + 1) % REVIEW_BODIES.length : bodyIdx;
    const ratingValue = isSpoiler
      ? Math.max(4, Math.min(5, Math.round(series.rating)))
      : i === 0
        ? 5
        : i === count - 1 && seed % 2 === 0
          ? 4
          : 5;
    const daysAgo = 2 + i * 5 + (seed % 4);
    reviews.push({
      id: `${series.id}-rev-${i + 1}`,
      mangaId: series.id,
      author: REVIEWER_NAMES[(seed + i * 2) % REVIEWER_NAMES.length],
      rating: ratingValue,
      dateLabel: daysAgo < 7 ? `${daysAgo}d ago` : `${Math.floor(daysAgo / 7)}w ago`,
      timestamp: baseTs - daysAgo * 86_400_000,
      body: REVIEW_BODIES[finalBodyIdx],
      helpfulCount: 12 + ((seed + i * 17) % 48),
      hasSpoiler: isSpoiler,
    });
  }

  return reviews;
}

function buildRelatedIds(series: CatalogSeries, catalog: CatalogSeries[]): string[] {
  const seenCovers = new Set<string>([series.cover]);
  const candidates = catalog
    .filter((item) => item.id !== series.id)
    .map((item) => {
      let score = 0;
      for (const g of item.genres) {
        if (series.genres.includes(g)) {
          score += 3;
        }
      }
      if (item.format === series.format) {
        score += 1;
      }
      if (item.status === series.status) {
        score += 0.5;
      }
      return { item, score: score + item.popularity / 500 };
    })
    .sort((a, b) => b.score - a.score || b.item.rating - a.item.rating);

  const related: string[] = [];
  for (const { item } of candidates) {
    if (related.length >= 8) {
      break;
    }
    if (seenCovers.has(item.cover)) {
      continue;
    }
    seenCovers.add(item.cover);
    related.push(item.id);
  }
  return related;
}

function buildGeneratedSynopses(series: CatalogSeries): {
  shortSynopsis: string;
  fullSynopsis: string[];
} {
  const primary = series.genres[0] ?? 'Action';
  const secondary = series.genres[1] ?? series.displayGenre;
  const shortSynopsis = `In a world shaped by ${primary.toLowerCase()} and ${secondary.toLowerCase()}, ${series.title} follows an unlikely outsider drawn into a turning point that refuses to stay hidden.`;
  const fullSynopsis = [
    shortSynopsis,
    `Created by ${series.author}, this ${series.format.toLowerCase()} balances intimate character moments with crisp visual pacing. Early chapters establish a sharp contrast between quiet everyday routines and the encroaching stakes waiting just beyond the city edge.`,
    `Across ${series.chapterNumber} published chapters, alliances fracture, buried truths surface, and every choice leaves a lasting mark on the world. ${
      series.status === 'Completed'
        ? 'The complete story is ready to read from opening page to final epilogue.'
        : 'New chapters arrive regularly with escalating arcs and lingering mysteries.'
    }`,
  ];
  return { shortSynopsis, fullSynopsis };
}

export interface BuildMangaDetailOptions {
  heroSlides?: HeroSlide[];
  continueReadingItems?: ContinueReadingItem[];
}

export function buildMangaDetail(
  series: CatalogSeries,
  catalog: CatalogSeries[] = [],
  options: BuildMangaDetailOptions = {}
): MangaSeriesDetail {
  const seed = hashString(series.id);
  const heroSlides = options.heroSlides ?? [];
  const continueItems = options.continueReadingItems ?? [];

  const coverPoolRaw = Array.from(new Set(catalog.map((c) => c.cover).filter(Boolean)));
  const coverPool = coverPoolRaw.length > 0 ? coverPoolRaw : [series.cover];

  const bannerPool =
    heroSlides.length > 0
      ? heroSlides.map((s) => ({
          desktop: s.desktopBanner,
          mobile: s.mobileBanner,
        }))
      : [{ desktop: series.cover, mobile: series.cover }];

  const bannerPair = bannerPool[seed % bannerPool.length];
  const heroMatch = heroSlides.find((h) => h.id === series.id);
  const heroOverride = HERO_OVERRIDES[series.id];
  const primaryGenre = series.genres[0] ?? 'Action';

  const continueLastRead = new Map<string, number>(
    continueItems.map((item) => {
      const match = item.chapterLabel.match(/(\d+)/);
      return [item.id, match ? Number(match[1]) : 1];
    })
  );

  const generated = buildGeneratedSynopses(series);
  const ratingCount = 1400 + ((series.popularity * 127 + seed) % 18500);
  const viewsRaw = series.popularity * 38_000 + (seed % 420_000);

  return {
    ...series,
    bannerDesktop: heroMatch?.desktopBanner ?? bannerPair.desktop,
    bannerMobile: heroMatch?.mobileBanner ?? bannerPair.mobile,
    shortSynopsis: heroOverride?.shortSynopsis ?? generated.shortSynopsis,
    fullSynopsis: heroOverride?.fullSynopsis ?? generated.fullSynopsis,
    artist: heroOverride?.artist ?? series.author,
    publisher: heroOverride?.publisher ?? PUBLISHERS[seed % PUBLISHERS.length],
    releaseYear: heroOverride?.releaseYear ?? 2020 + (seed % 6),
    schedule:
      series.status === 'Completed'
        ? 'Completed'
        : heroOverride?.schedule ?? SCHEDULES[seed % SCHEDULES.length],
    demographic: heroOverride?.demographic ?? DEMOGRAPHICS[primaryGenre],
    readingMode: series.format === 'Manga' ? 'Right-to-Left' : 'Vertical Scroll',
    language: 'English',
    viewsLabel: formatCompactCount(viewsRaw),
    ratingCount,
    ratingCountLabel: formatCompactCount(ratingCount),
    ratingBreakdown: buildRatingBreakdown(series.rating),
    themes: heroOverride?.themes ?? THEMES_POOL[primaryGenre],
    altTitles: heroOverride?.altTitles ?? buildAltTitles(series.title, series.format),
    lastReadChapter: continueLastRead.get(series.id) ?? null,
    chapters: buildChaptersForSeries(series, coverPool, seed),
    reviews: buildReviewsForSeries(series, seed),
    relatedIds: buildRelatedIds(series, catalog),
  };
}

/**
 * Converts a dynamically generated Home Load More card into a valid CatalogSeries
 * so clicking ANY card—even freshly appended batches—opens a full Detail Page.
 */
export function coerceCardToCatalogSeries(card: MangaCardItem): CatalogSeries {
  const numMatch = card.latestChapter.match(/(\d+)/);
  const chapterNumber = numMatch ? Number(numMatch[1]) : 48;
  const matchedGenres: ExploreGenre[] = [];
  const lower = [...card.genre, card.displayGenre].map((g) => g.toLowerCase());
  for (const g of EXPLORE_GENRES) {
    if (lower.some((h) => h.includes(g.toLowerCase()))) {
      matchedGenres.push(g);
    }
  }
  if (matchedGenres.length === 0) {
    matchedGenres.push('Action');
  }

  return {
    id: card.id,
    slug: card.slug,
    title: card.title,
    author: card.author,
    format: card.displayGenre === 'Action' ? 'Manhwa' : 'Manga',
    genres: matchedGenres,
    genreTags: card.genre,
    displayGenre: card.displayGenre,
    chapterNumber,
    latestChapter: card.latestChapter,
    rating: card.rating,
    popularity: 80,
    updatedHoursAgo: 12,
    releaseOrder: 18,
    status: card.status,
    cover: card.cover,
  };
}

export function resolveDetailById(
  id: string,
  catalogMap: Map<string, CatalogSeries>,
  fallbackCard?: MangaCardItem | null,
  catalog: CatalogSeries[] = [],
  options: BuildMangaDetailOptions = {}
): MangaSeriesDetail | null {
  const direct = catalogMap.get(id);
  if (direct) {
    return buildMangaDetail(direct, catalog, options);
  }
  if (fallbackCard && fallbackCard.id === id) {
    return buildMangaDetail(coerceCardToCatalogSeries(fallbackCard), catalog, options);
  }
  return null;
}

export function filterAndSortChapters(
  chapters: MangaChapter[],
  searchQuery: string,
  sortOrder: 'newest' | 'oldest'
): MangaChapter[] {
  const q = searchQuery.trim().toLowerCase();
  const filtered =
    q.length === 0
      ? chapters
      : chapters.filter(
          (ch) =>
            ch.label.toLowerCase().includes(q) ||
            ch.title.toLowerCase().includes(q) ||
            String(ch.number).includes(q)
        );
  const sorted = [...filtered];
  sorted.sort((a, b) => (sortOrder === 'newest' ? b.number - a.number : a.number - b.number));
  return sorted;
}

export function sortReviews(
  reviews: MangaReview[],
  helpfulIds: string[],
  sortBy: 'helpful' | 'newest'
): MangaReview[] {
  const copy = [...reviews];
  if (sortBy === 'newest') {
    return copy.sort((a, b) => b.timestamp - a.timestamp);
  }
  return copy.sort((a, b) => {
    const aCount = a.helpfulCount + (helpfulIds.includes(a.id) ? 1 : 0);
    const bCount = b.helpfulCount + (helpfulIds.includes(b.id) ? 1 : 0);
    return bCount - aCount || b.timestamp - a.timestamp;
  });
}

export function computeAverageRating(
  baseRating: number,
  baseCount: number,
  userReviews: MangaReview[]
): { average: number; totalCount: number; totalLabel: string } {
  const totalCount = baseCount + userReviews.length;
  if (userReviews.length === 0) {
    return {
      average: baseRating,
      totalCount,
      totalLabel: formatCompactCount(totalCount),
    };
  }
  const userSum = userReviews.reduce((acc, r) => acc + r.rating, 0);
  const weighted = (baseRating * baseCount + userSum) / totalCount;
  return {
    average: Number(weighted.toFixed(1)),
    totalCount,
    totalLabel: formatCompactCount(totalCount),
  };
}

export function pushNavEntry(
  stack: NavEntry[],
  next: NavEntry,
  currentScrollY: number
): NavEntry[] {
  const safeScroll = Math.max(0, Math.round(currentScrollY));
  if (stack.length === 0) {
    return [next];
  }
  const updated = stack.slice(0, -1);
  const top = { ...stack[stack.length - 1], scrollY: safeScroll };
  return [...updated, top, next];
}

export function popNavEntry(stack: NavEntry[]): {
  nextStack: NavEntry[];
  restoreScrollY: number;
} {
  if (stack.length <= 1) {
    return {
      nextStack: [{ type: 'home', scrollY: 0 }],
      restoreScrollY: 0,
    };
  }
  const nextStack = stack.slice(0, -1);
  const top = nextStack[nextStack.length - 1];
  return {
    nextStack,
    restoreScrollY: top.scrollY ?? 0,
  };
}

export function parseUserReviews(raw: string | null): Record<string, MangaReview[]> {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, MangaReview[]> = {};
    for (const [key, list] of Object.entries(parsed)) {
      if (Array.isArray(list)) {
        result[key] = list.filter(
          (item): item is MangaReview =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.mangaId === 'string' &&
            typeof item.body === 'string' &&
            typeof item.rating === 'number'
        );
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return 'K';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function detectAltTitleLang(title: string): 'EN' | 'JP' | 'KO' | 'RO' {
  if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(title)) {
    return 'KO';
  }
  if (/[\u3040-\u30FF\u31F0-\u31FF\u4E00-\u9FFF]/.test(title)) {
    return 'JP';
  }
  if (
    /[āīūēō]/i.test(title) ||
    /\b(no|wa|ga|ni|yaiba|monogatari|kurogane)\b/i.test(title)
  ) {
    return 'RO';
  }
  return 'EN';
}

export function formatThemeTag(theme: string): string {
  const cleaned = theme.trim().replace(/^#+\s*/, '');
  return `#${cleaned}`;
}

export function formatCompactSchedule(schedule: string, isOngoing: boolean): string {
  if (!isOngoing) {
    return 'Finished';
  }
  return schedule
    .replace(/Sundays/gi, 'Sun')
    .replace(/Mondays/gi, 'Mon')
    .replace(/Tuesdays/gi, 'Tue')
    .replace(/Wednesdays/gi, 'Wed')
    .replace(/Thursdays/gi, 'Thu')
    .replace(/Fridays/gi, 'Fri')
    .replace(/Saturdays/gi, 'Sat');
}

