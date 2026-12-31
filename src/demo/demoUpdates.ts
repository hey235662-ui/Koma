import type { NotificationItem } from '../data/notifications';
import type { NewsUpdateItem } from '../data/updates';
import { DEMO_COVERS, DEMO_DESKTOP_BANNERS } from './demoCatalog';

export const DEMO_NEWS_UPDATES: NewsUpdateItem[] = [
  {
    id: 'upd-01',
    title: 'Eclipse Monarch TV Anime Officially Greenlit for Winter 2027',
    excerpt:
      'Studio Eclipse teams up with Renji Kurosawa and Studio Kurohane for a 24-episode adaptation covering the entire Sunken Courts arc.',
    category: 'Anime',
    badgeText: 'ANIME ADAPTATION',
    publishedAt: '2h ago',
    image: DEMO_DESKTOP_BANNERS.banner01,
    cardLayout: 'hero-bottom',
    cta: { type: 'article', label: 'Read Full Article →' },
    relatedMangaId: 'hero-01',
    article: {
      dek: 'The blood-moon dark fantasy heads to broadcast with a full two-cour commitment, theatrical-grade lighting direction, and Renji Kurosawa supervising every key script.',
      readTime: '4 min read',
      author: 'Koma Editorial',
      authorInitials: 'KE',
      quickFacts: [
        { icon: 'calendar', label: 'Premiere', value: 'Winter 2027' },
        { icon: 'studio', label: 'Studio', value: 'Studio Eclipse' },
        { icon: 'tv', label: 'Format', value: 'TV Anime · 24 Eps' },
        { icon: 'sparkles', label: 'Teaser', value: 'Jan 15, 2027' },
      ],
      sections: [
        {
          paragraphs: [
            'Following four years of rising readership and a landmark run atop Koma’s weekly charts, Eclipse Monarch is officially heading to television in Winter 2027. Produced by Studio Eclipse in close collaboration with Koma Originals, the adaptation has secured a full 24-episode broadcast order covering the opening saga through the Fall of the Third Court.',
            'Early production boards revealed during this morning’s showcase emphasize stark chiaroscuro silhouettes, restrained digital compositing, and hand-painted eclipse skies that echo Studio Kurohane’s signature inked brushwork.',
          ],
        },
        {
          heading: 'Original Creators in the Writers’ Room',
          paragraphs: [
            'Series writer Renji Kurosawa confirmed he is personally supervising episode pacing and writing the screenplay for both the hour-long premiere and the mid-season finale. Rather than compressing early worldbuilding, the production aims to let the quiet cathedral and outer-ring salvage scenes breathe.',
            'Veteran director Naoki Aoyama joins the project alongside character designer Mei Watanabe, whose revised turnarounds sharpen Kaelen Vance’s angular cloak motion for high-frame-rate duel choreography.',
          ],
        },
        {
          heading: 'What Comes Next for Readers',
          paragraphs: [
            'The first animated teaser trailer and main voice cast announcement are slated to drop on January 15, 2027. Meanwhile, the serialized manhwa continues uninterrupted every Sunday on Koma, with Chapter 114 already live today.',
          ],
        },
      ],
      pullQuote: {
        text: 'We wanted every shadowed doorway and cracked sigil to carry the same stillness it has on the page—so when the eclipse finally breaks, you feel the weight in your chest.',
        attribution: 'Renji Kurosawa, Original Story Creator',
      },
      inlineVisual: {
        image: DEMO_COVERS.banner01,
        caption:
          'First teaser visual adapting the Sunken Cathedral prologue from Volume 1 of Eclipse Monarch.',
      },
      initialReactions: { hype: 184, love: 112 },
    },
  },
  {
    id: 'upd-02',
    title: 'Eclipse Monarch Ch. 114 Now Live',
    excerpt:
      'Kaelen breaches the fourth drowned court in a dramatic double-spread climax.',
    category: 'Releases',
    badgeText: 'NEW CHAPTER',
    publishedAt: '4h ago',
    image: DEMO_COVERS.banner01,
    cardLayout: 'compact',
    cta: {
      type: 'manga',
      label: 'Read Ch. 114 →',
      mangaId: 'hero-01',
      chapterNumber: 114,
    },
    relatedMangaId: 'hero-01',
  },
  {
    id: 'upd-03',
    title: 'After the Rain in Kamogawa Gets Print Anthology',
    excerpt:
      'Aoba Press unveils a linen-bound collector edition featuring unseen Kyoto watercolors.',
    category: 'Announcements',
    badgeText: 'COLLECTOR PRINT',
    publishedAt: '6h ago',
    image: DEMO_DESKTOP_BANNERS.banner02,
    cardLayout: 'compact',
    cta: { type: 'article', label: 'Read More →' },
    relatedMangaId: 'hero-02',
    article: {
      dek: 'To celebrate Volume 6, Aoba Press is releasing a tactile clothbound edition collecting Haruka Mizuno’s full-color chapter openers and café recipe essays.',
      readTime: '3 min read',
      author: 'Sora Hayashi',
      authorInitials: 'SH',
      quickFacts: [
        { icon: 'calendar', label: 'Release', value: 'Feb 20, 2027' },
        { icon: 'book', label: 'Pages', value: '248 Full-Color' },
        { icon: 'studio', label: 'Publisher', value: 'Aoba Press' },
        { icon: 'sparkles', label: 'Bonus', value: 'Kyoto Map Insert' },
      ],
      sections: [
        {
          paragraphs: [
            'Haruka Mizuno’s quiet riverside series is receiving its first deluxe hardcover anthology next February. Printed on uncoated matte paper stock chosen specifically to absorb indigo and amber ink without glare, the volume collects 36 full-color spreads plus fourteen newly painted sketches of Kyoto’s Kamogawa embankments.',
          ],
        },
        {
          heading: 'Behind the Book Design',
          paragraphs: [
            'The linen dust jacket features blind-debossed raindrop typography, paired with a fold-out neighborhood walking map marking every tea counter, bookshop corner, and stone bridge referenced across Chapters 1 through 62.',
          ],
        },
      ],
      pullQuote: {
        text: 'Paper holds warmth differently than a screen. I wanted this book to feel like finding a dry café awning during an October downpour.',
        attribution: 'Haruka Mizuno, Creator',
      },
      inlineVisual: {
        image: DEMO_DESKTOP_BANNERS.banner02,
        caption:
          'Jacket art painted in transparent gouache exclusively for the Kamogawa anthology.',
      },
      initialReactions: { hype: 64, love: 149 },
    },
  },
  {
    id: 'upd-04',
    title: 'Koma Winter Reading Week Begins Jan 4–10',
    excerpt:
      'Seven days of curated community shelves, author livestreams, and daily bonus spreads.',
    category: 'Events',
    badgeText: 'EVENT BRIEF',
    publishedAt: '8h ago',
    image: DEMO_COVERS.rec04,
    cardLayout: 'compact',
    cta: null,
  },
  {
    id: 'upd-05',
    title: 'Kurogane Blade Key Teaser Reel Drops Early',
    excerpt:
      'Catch 45 seconds of raw ink-wash swordplay previewing the 2027 theatrical feature.',
    category: 'Anime',
    badgeText: 'TEASER REEL',
    publishedAt: '11h ago',
    image: DEMO_DESKTOP_BANNERS.banner03,
    cardLayout: 'compact',
    cta: {
      type: 'external',
      label: 'Watch Teaser ↗',
      url: 'https://www.youtube.com/results?search_query=kurogane+blade+anime+teaser',
    },
    relatedMangaId: 'hero-03',
  },
  {
    id: 'upd-06',
    title: 'Kurogane Blade Film Trilogy Reveals Theatrical Key Visual',
    excerpt:
      'Tatsuya Hayashida’s samurai epic expands onto the big screen with hand-drawn ink smears and a live taiko orchestral score.',
    category: 'Anime',
    badgeText: 'THEATRICAL FILM',
    publishedAt: 'Dec 29, 2026',
    image: DEMO_DESKTOP_BANNERS.banner03,
    cardLayout: 'split-left',
    cta: { type: 'article', label: 'Read Full Article →' },
    relatedMangaId: 'hero-03',
    article: {
      dek: 'Rather than condensing nine volumes into one movie, Seinen Bunko and Studio Kiri commit to a sweeping theatrical trilogy launching Autumn 2027.',
      readTime: '5 min read',
      author: 'Kenji Sato',
      authorInitials: 'KS',
      quickFacts: [
        { icon: 'calendar', label: 'Part I', value: 'Autumn 2027' },
        { icon: 'studio', label: 'Animation', value: 'Studio Kiri' },
        { icon: 'tv', label: 'Runtime', value: '105 Min / Film' },
        { icon: 'sparkles', label: 'Score', value: 'Live Taiko & Strings' },
      ],
      sections: [
        {
          paragraphs: [
            'The northern snowfields of Kurogane Blade are headed to IMAX theaters across three consecutive chapters. Studio Kiri confirmed that Part I will adapt the entire Frost Border arc, ending just as Juro Kurogane reclaims the second splintered blade.',
            'To preserve the gritty immediacy of Hayashida’s brushwork, background artists are scanning real sumi-e ink washes on mulberry paper before layering dynamic snow particles in post.',
          ],
        },
        {
          heading: 'Sound Designed Around Steel & Silence',
          paragraphs: [
            'The production team recorded authentic blacksmith hammer echoes and katana draw acoustics inside a mountain workshop in Nagano. Composer Daichi Mori notes that several duel scenes will feature zero percussion—only wind, breath, and cold iron.',
          ],
        },
      ],
      pullQuote: {
        text: 'A samurai film lives in the pause right before the blade clears the scabbard. The theater gives us room to let that silence stretch.',
        attribution: 'Tatsuya Hayashida, Series Creator',
      },
      inlineVisual: {
        image: DEMO_COVERS.banner03,
        caption:
          'First theatrical teaser frame featuring Juro Kurogane along the northern pass.',
      },
      initialReactions: { hype: 215, love: 138 },
    },
  },
  {
    id: 'upd-07',
    title: 'Abyss Breaker Double-Chapter Drop This Friday',
    excerpt:
      'Chapters 129 and 130 release simultaneously with an expanded 44-page finale sequence.',
    category: 'Releases',
    badgeText: 'RELEASE ALERT',
    publishedAt: 'Dec 29, 2026',
    image: DEMO_COVERS.trend01,
    cardLayout: 'compact',
    cta: null,
    relatedMangaId: 'trend-01',
  },
  {
    id: 'upd-08',
    title: 'Creator Q&A: Yuki Shirai on Ashen Grimoire',
    excerpt:
      'How a single burned sketchbook inspired the rules of living ash sorcery and Valen’s cellar.',
    category: 'Creator Notes',
    badgeText: 'CREATOR NOTE',
    publishedAt: 'Dec 28, 2026',
    image: DEMO_COVERS.banner05,
    cardLayout: 'compact',
    cta: { type: 'article', label: 'Read More →' },
    relatedMangaId: 'hero-05',
    article: {
      dek: 'Ahead of Chapter 97, Yuki Shirai reflects on magic systems with real personal cost, designing library architecture, and sketching Soren’s coat.',
      readTime: '4 min read',
      author: 'Yuki Shirai',
      authorInitials: 'YS',
      quickFacts: [
        { icon: 'book', label: 'Series', value: 'Ashen Grimoire' },
        { icon: 'calendar', label: 'Schedule', value: 'Weekly · Tue' },
        { icon: 'studio', label: 'Publisher', value: 'CloudInk Studio' },
        { icon: 'clock', label: 'Milestone', value: '96 Chapters' },
      ],
      sections: [
        {
          paragraphs: [
            'People often ask why Soren cannot simply memorize the incantations he finds inside the blackened folio. From the very first outline, I wanted magic in Valen to behave like memory and ink—once something is written across the margin, you can never pull the pigment cleanly back out of the fibers.',
            'Whenever I block a new archive room, I start by asking how rain or lantern smoke would move through it. That grounds even the largest spell-circles in a believable physical room.',
          ],
        },
        {
          heading: 'What Readers Can Expect in Arc 5',
          paragraphs: [
            'The upcoming chapters shift focus away from the lower vault toward the terraced senate halls. Several quiet background archivists from Volume 2 finally step forward with pages of their own.',
          ],
        },
      ],
      pullQuote: {
        text: 'A forbidden book is never scary because of the monsters inside it—it is scary because it keeps asking what you are willing to trade for the next sentence.',
        attribution: 'Yuki Shirai, Author & Illustrator',
      },
      inlineVisual: {
        image: DEMO_DESKTOP_BANNERS.banner05,
        caption:
          'Concept lighting study of the Forbidden Vault before the night fire sequence.',
      },
      initialReactions: { hype: 98, love: 162 },
    },
  },
  {
    id: 'upd-09',
    title: 'Cinder Crown Vol. 6 Digital Edition Launches',
    excerpt:
      'Includes twelve remastered spreads, bonus epilogue panels, and a new cover gallery.',
    category: 'Releases',
    badgeText: 'VOLUME DROP',
    publishedAt: 'Dec 28, 2026',
    image: DEMO_COVERS.trend09,
    cardLayout: 'compact',
    cta: {
      type: 'manga',
      label: 'Open Series ↗',
      mangaId: 'trend-09',
    },
    relatedMangaId: 'trend-09',
  },
  {
    id: 'upd-10',
    title: 'Shibuya Manga Craft Exhibition Announces Hours',
    excerpt:
      'Original inked manuscript boards from Phantom Alley and Velvet Crescent go on display.',
    category: 'Events',
    badgeText: 'EXHIBITION',
    publishedAt: 'Dec 27, 2026',
    image: DEMO_COVERS.rec01,
    cardLayout: 'compact',
    cta: null,
  },
  {
    id: 'upd-11',
    title: 'Starfall Protocol Surpasses 10 Million Global Reads',
    excerpt:
      'Kenji Takahashi celebrates the milestone with a surprise side-story arc exploring Relay Station Nine’s forgotten crew.',
    category: 'Announcements',
    badgeText: 'MILESTONE',
    publishedAt: 'Dec 27, 2026',
    image: DEMO_DESKTOP_BANNERS.banner04,
    cardLayout: 'split-right',
    cta: { type: 'article', label: 'Details →' },
    relatedMangaId: 'hero-04',
    article: {
      dek: 'The orbital sci-fi thriller marks its biggest year yet with a three-chapter prequel miniseries and a remastered high-resolution archive.',
      readTime: '3 min read',
      author: 'Koma Editorial',
      authorInitials: 'KE',
      quickFacts: [
        { icon: 'sparkles', label: 'Milestone', value: '10M+ Reads' },
        { icon: 'book', label: 'Bonus Arc', value: '3 Side Chapters' },
        { icon: 'studio', label: 'Art Team', value: 'Atelier Orbit' },
        { icon: 'calendar', label: 'Starts', value: 'Jan 8, 2027' },
      ],
      sections: [
        {
          paragraphs: [
            'Starfall Protocol has officially crossed ten million global reads across Koma’s web and mobile readers. Launched in 2022 as a grounded orbital mystery, the series steadily built a devoted following for its authentic zero-gravity staging and taut relay-station politics.',
            'To thank readers, Kenji Takahashi and Atelier Orbit are publishing Signal Zero—a self-contained three-part prequel chronicling the final forty-eight hours aboard Relay Station Nine before the quarantine seal engaged.',
          ],
        },
        {
          heading: 'Remastered Early Volumes',
          paragraphs: [
            'Alongside the prequel drop, Chapters 1 through 12 are receiving subtle contrast refinements and updated English technical lettering so new readers can jump straight in with crisp orbital schematics.',
          ],
        },
      ],
      pullQuote: {
        text: 'Ten million flights through Station Nine. Thank you to everyone who stayed curious about the voice behind the static.',
        attribution: 'Kenji Takahashi, Creator',
      },
      inlineVisual: {
        image: DEMO_COVERS.banner04,
        caption:
          'Promotional illustration celebrating ten million reads for Starfall Protocol.',
      },
      initialReactions: { hype: 146, love: 204 },
    },
  },
  {
    id: 'upd-12',
    title: 'Tatsuya Hayashida Live Ink Session & Ch. 89 Showcase',
    excerpt:
      'Step inside the newly released Chapter 89 right after exploring our behind-the-scenes brush technique breakdown.',
    category: 'Creator Notes',
    badgeText: 'SPOTLIGHT',
    publishedAt: 'Dec 26, 2026',
    image: DEMO_COVERS.trend02,
    cardLayout: 'hero-bottom',
    cta: {
      type: 'manga',
      label: 'Read Ch. 89 →',
      mangaId: 'hero-03',
      chapterNumber: 89,
    },
    relatedMangaId: 'hero-03',
  },
  {
    id: 'upd-13',
    title: 'Iron Labyrinth Arc 4 Enters Brief Two-Week Production Prep',
    excerpt:
      'Daiki Naruse’s dungeon expedition pauses briefly after Chapter 103 to finalize sprawling subterranean citadel layouts before resuming January 12.',
    category: 'Releases',
    badgeText: 'SCHEDULE NOTE',
    publishedAt: 'Dec 25, 2026',
    image: DEMO_COVERS.rec03,
    cardLayout: 'split-left',
    cta: null,
    relatedMangaId: 'rec-03',
  },
  {
    id: 'upd-14',
    title: 'Ashen Grimoire Soundtrack Teaser Preview',
    excerpt:
      'Composer Elena Park shares an acoustic harp-and-cello motif built for Valen’s ash archive.',
    category: 'Anime',
    badgeText: 'AUDIO PREVIEW',
    publishedAt: 'Dec 24, 2026',
    image: DEMO_DESKTOP_BANNERS.banner05,
    cardLayout: 'compact',
    cta: {
      type: 'external',
      label: 'Watch Teaser ↗',
      url: 'https://www.youtube.com/results?search_query=ashen+grimoire+soundtrack+teaser',
    },
    relatedMangaId: 'hero-05',
  },
  {
    id: 'upd-15',
    title: 'Zero Horizon Returns With Expanded Mecha Arc',
    excerpt:
      'Takumi Oshiro’s sci-fi epic resumes bi-weekly serialization on January 18 with Chapter 80.',
    category: 'Announcements',
    badgeText: 'SERIES RETURN',
    publishedAt: 'Dec 23, 2026',
    image: DEMO_COVERS.trend05,
    cardLayout: 'compact',
    cta: { type: 'article', label: 'Read More →' },
    relatedMangaId: 'trend-05',
    article: {
      dek: 'After a three-month research break sketching industrial cockpit interiors, Zero Horizon returns with a sharper mechanical silhouette and a new orbital theater.',
      readTime: '3 min read',
      author: 'Mei Lin',
      authorInitials: 'ML',
      quickFacts: [
        { icon: 'calendar', label: 'Return Date', value: 'Jan 18, 2027' },
        { icon: 'book', label: 'Chapter', value: 'Ch. 80 · 34 Pages' },
        { icon: 'clock', label: 'Cadence', value: 'Bi-weekly · Mon' },
        { icon: 'sparkles', label: 'Arc Title', value: 'Glass Drift' },
      ],
      sections: [
        {
          paragraphs: [
            'Following an intensive design sabbatical visiting drydock shipyards and vintage aviation museums, Takumi Oshiro is bringing Zero Horizon back into regular rotation on January 18. Chapter 80 opens with an oversized 34-page premiere introducing the rebuilt Vanguard-04 frame.',
          ],
        },
        {
          heading: 'Returning to Tactical Weight',
          paragraphs: [
            'Oshiro noted that Arc 4 pulls back from fleet-wide skirmishes to focus on tense two-pilot duels inside cluttered debris fields where fuel and radio lag matter as much as armor.',
          ],
        },
      ],
      inlineVisual: {
        image: DEMO_COVERS.trend05,
        caption:
          'New unit insignia unveiled alongside the return announcement for Chapter 80.',
      },
      initialReactions: { hype: 129, love: 74 },
    },
  },
  {
    id: 'upd-16',
    title: 'Ember Covenant Winter Festival Gallery Opens Online',
    excerpt:
      'Over 120 curated reader illustrations and official Studio Seo color studies celebrating Chapter 110.',
    category: 'Events',
    badgeText: 'COMMUNITY EVENT',
    publishedAt: 'Dec 22, 2026',
    image: DEMO_COVERS.trend07,
    cardLayout: 'split-right',
    cta: { type: 'article', label: 'Explore Gallery →' },
    relatedMangaId: 'trend-07',
    article: {
      dek: 'Reader tributes from 34 countries meet archival concept sheets in this season’s Ember Covenant digital showcase.',
      readTime: '4 min read',
      author: 'Koma Editorial',
      authorInitials: 'KE',
      quickFacts: [
        { icon: 'sparkles', label: 'Entries', value: '120+ Works' },
        { icon: 'calendar', label: 'Runs Until', value: 'Jan 31, 2027' },
        { icon: 'studio', label: 'Curator', value: 'Jinwoo Seo Team' },
        { icon: 'book', label: 'Spotlight', value: 'Ch. 110 Arc' },
      ],
      sections: [
        {
          paragraphs: [
            'Every December, Koma’s editorial desk invites artists, letterers, and longtime readers to reinterpret a pivotal panel from the year’s most memorable chapters. For Ember Covenant, more than 120 works were selected alongside twelve rare rough thumbnails from Jinwoo Seo’s studio desk.',
          ],
        },
        {
          heading: 'Highlighted Motifs',
          paragraphs: [
            'This year’s strongest submissions leaned into stark ember-and-charcoal palettes, framing quiet bonfire dialogues rather than sprawling battlefield explosions.',
          ],
        },
      ],
      pullQuote: {
        text: 'Seeing familiar alleys and lanterns filtered through so many different eyes is the best reminder of why we draw.',
        attribution: 'Jinwoo Seo, Creator of Ember Covenant',
      },
      inlineVisual: {
        image: DEMO_COVERS.trend07,
        caption:
          'Official festival header artwork from Jinwoo Seo’s studio archive.',
      },
      initialReactions: { hype: 87, love: 173 },
    },
  },
  {
    id: 'upd-17',
    title: 'Autumn Location Notes: Inside Kamogawa’s Bookshops',
    excerpt:
      'Haruka Mizuno shares quick pencil thumbnails drawn beside Kyoto’s evening riverbanks.',
    category: 'Creator Notes',
    badgeText: 'FIELD NOTES',
    publishedAt: 'Dec 21, 2026',
    image: DEMO_COVERS.trend08,
    cardLayout: 'compact',
    cta: null,
    relatedMangaId: 'hero-02',
  },
  {
    id: 'upd-18',
    title: 'Ashen Grimoire Ch. 96 Color Spread Live',
    excerpt:
      'Open Chapter 96 now to read the full-color vault sequence in high clarity.',
    category: 'Releases',
    badgeText: 'COLOR SPREAD',
    publishedAt: 'Dec 20, 2026',
    image: DEMO_COVERS.trend04,
    cardLayout: 'compact',
    cta: {
      type: 'manga',
      label: 'Read Ch. 96 →',
      mangaId: 'hero-05',
      chapterNumber: 96,
    },
    relatedMangaId: 'hero-05',
  },
  {
    id: 'upd-19',
    title: 'Salt and Iron Complete Box Set Announced',
    excerpt:
      'All 54 chapters gathered inside a matte slipcase with numbered archival prints.',
    category: 'Announcements',
    badgeText: 'BOX SET',
    publishedAt: 'Dec 19, 2026',
    image: DEMO_COVERS.trend03,
    cardLayout: 'compact',
    cta: null,
    relatedMangaId: 'trend-03',
  },
  {
    id: 'upd-20',
    title: 'Moonlit Shrine Original OVA Greenlit for 2027',
    excerpt:
      'A standalone 45-minute animated folk tale expands Natsuki Tachibana’s shrine universe.',
    category: 'Anime',
    badgeText: 'OVA NEWS',
    publishedAt: 'Dec 18, 2026',
    image: DEMO_COVERS.trend06,
    cardLayout: 'compact',
    cta: { type: 'article', label: 'Read More →' },
    relatedMangaId: 'trend-06',
    article: {
      dek: 'Produced with hand-inked backgrounds and ambient shrine soundscapes, the special episode arrives ahead of the manga’s autumn folklore arc.',
      readTime: '3 min read',
      author: 'Kenji Sato',
      authorInitials: 'KS',
      quickFacts: [
        { icon: 'calendar', label: 'Target', value: 'Summer 2027' },
        { icon: 'tv', label: 'Format', value: 'Original OVA' },
        { icon: 'clock', label: 'Runtime', value: '45 Minutes' },
        { icon: 'studio', label: 'Studio', value: 'Lantern Works' },
      ],
      sections: [
        {
          paragraphs: [
            'Fans of Moonlit Shrine’s gentle supernatural mysteries have a new reason to look ahead to Summer 2027. Lantern Works confirmed production of an original 45-minute OVA scripted directly alongside Natsuki Tachibana.',
            'Rather than retelling Chapter 1, the special follows an unadapted mid-winter lantern festival story bridging Volumes 3 and 4, giving newcomers and longtime readers an evocative standalone evening watch.',
          ],
        },
      ],
      pullQuote: {
        text: 'We treated the shrine steps and paper talismans like living characters. Even without dialogue, the evening mist tells half the story.',
        attribution: 'Natsuki Tachibana, Original Creator',
      },
      inlineVisual: {
        image: DEMO_COVERS.trend06,
        caption:
          'Production color key developed by Lantern Works for the twilight torii scene.',
      },
      initialReactions: { hype: 118, love: 156 },
    },
  },
];

export const DEMO_SEEDED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-01',
    title: 'Eclipse Monarch',
    message: 'Chapter 114 is now live — Drowned Fourth Court.',
    metaText: 'Ch. 114 out now · 2h ago',
    group: 'Today',
    kind: 'chapter',
    cover: DEMO_COVERS.banner01,
    target: { kind: 'reader', mangaId: 'hero-01', chapterNumber: 114 },
  },
  {
    id: 'notif-02',
    title: 'Winter 2027 Anime Greenlit',
    message: 'Studio Eclipse reveals a 24-episode Eclipse Monarch adaptation.',
    metaText: 'Announcement · 4h ago',
    group: 'Today',
    kind: 'anime',
    cover: DEMO_DESKTOP_BANNERS.banner01,
    target: { kind: 'article', articleId: 'upd-01' },
  },
  {
    id: 'notif-03',
    title: 'Ashen Grimoire',
    message: 'New chapter added to your followed dark fantasy shelf.',
    metaText: 'Ch. 96 out now · 6h ago',
    group: 'Today',
    kind: 'chapter',
    cover: DEMO_COVERS.banner05,
    target: { kind: 'detail', mangaId: 'hero-05' },
  },
  {
    id: 'notif-04',
    title: 'After the Rain in Kamogawa',
    message: 'Resume where you paused — Chapter 62 is ready.',
    metaText: 'Continue reading · 2d ago',
    group: 'This week',
    kind: 'chapter',
    cover: DEMO_COVERS.banner02,
    target: { kind: 'reader', mangaId: 'hero-02', chapterNumber: 62 },
  },
  {
    id: 'notif-05',
    title: 'Kurogane Blade',
    message: 'Tatsuya Hayashida shared brush and ink pacing notes.',
    metaText: 'Creator note · 4d ago',
    group: 'This week',
    kind: 'creator',
    cover: DEMO_COVERS.banner03,
    target: { kind: 'detail', mangaId: 'hero-03' },
  },
  {
    id: 'notif-06',
    title: 'Starfall Protocol',
    message: 'Chapter 74 released — Relay Nine orbital breach.',
    metaText: 'Ch. 74 out now · 5d ago',
    group: 'This week',
    kind: 'chapter',
    cover: DEMO_COVERS.banner04,
    defaultRead: true,
    target: { kind: 'reader', mangaId: 'hero-04', chapterNumber: 74 },
  },
  {
    id: 'notif-07',
    title: 'Phantom Alley',
    message: 'Featured in Late Night Mystery picks across Koma.',
    metaText: 'Curated shelf · 2w ago',
    group: 'Earlier',
    kind: 'creator',
    cover: DEMO_COVERS.rec01,
    defaultRead: true,
    target: { kind: 'detail', mangaId: 'rec-01' },
  },
  {
    id: 'notif-08',
    title: 'Local Archive Backups Ready',
    message: 'Export or restore Shelves, Favorites, and history anytime.',
    metaText: 'Reader guide · 3w ago',
    group: 'Earlier',
    kind: 'system',
    defaultRead: true,
    target: { kind: 'legal', pageId: 'help' },
  },
];
