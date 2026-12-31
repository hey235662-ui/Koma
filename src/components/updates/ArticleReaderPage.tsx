import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Calendar,
  Clock,
  Flame,
  Heart,
  Share2,
  Sparkles,
  Tv,
  Building2,
  Star,
} from 'lucide-react';
import { type NewsUpdateItem, type UpdateQuickFact } from '../../data/updates';
import { useKoma } from '../../context/KomaContext';
import { komaApi } from '../../services/komaApi';
import { computeReadingProgress, getNextArticles } from '../../utils/updatesHelpers';
import { EmptyState } from '../common/EmptyState';

interface ArticleReaderPageProps {
  articleItem: NewsUpdateItem;
}

function QuickFactIcon({ icon }: { icon: UpdateQuickFact['icon'] }) {
  const props = { size: 14, strokeWidth: 1.8, 'aria-hidden': true as const };
  switch (icon) {
    case 'calendar':
      return <Calendar {...props} />;
    case 'studio':
      return <Building2 {...props} />;
    case 'tv':
      return <Tv {...props} />;
    case 'book':
      return <BookOpen {...props} />;
    case 'clock':
      return <Clock {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

export function ArticleReaderPage({ articleItem }: ArticleReaderPageProps) {
  const {
    theme,
    goBack,
    openArticle,
    openMangaDetail,
    savedIds,
    toggleSave,
    savedArticleIds,
    toggleSaveArticle,
    articleFontSize,
    toggleArticleFontSize,
    articleReactions,
    toggleArticleReaction,
    catalogMap,
    showToast,
  } = useKoma();

  const content = articleItem.article ?? null;
  const [isScrolled, setIsScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const mobileBannerRef = useRef<HTMLImageElement | null>(null);
  const desktopBannerRef = useRef<HTMLImageElement | null>(null);

  const isArticleSaved = savedArticleIds.includes(articleItem.id);
  const reaction = articleReactions[articleItem.id] ?? { hype: false, love: false };
  const hypeCount = (content?.initialReactions.hype ?? 0) + (reaction.hype ? 1 : 0);
  const loveCount = (content?.initialReactions.love ?? 0) + (reaction.love ? 1 : 0);

  const relatedSeries = articleItem.relatedMangaId
    ? catalogMap.get(articleItem.relatedMangaId) ?? null
    : null;
  const isSeriesSaved = relatedSeries ? savedIds.includes(relatedSeries.id) : false;

  const newsUpdates = useMemo(() => komaApi.getUpdates(), []);
  const nextArticles = useMemo(
    () => getNextArticles(newsUpdates, articleItem.id, 2),
    [newsUpdates, articleItem.id]
  );

  // Track scroll for header morph, live 2px caramel reading progress line, and GPU banner parallax
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setIsScrolled(y > 140);
      setProgress(
        computeReadingProgress(
          y,
          document.documentElement.scrollHeight,
          window.innerHeight
        )
      );
      const offset = Math.min(48, y * 0.24);
      const transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.06)`;
      if (mobileBannerRef.current) {
        mobileBannerRef.current.style.transform = transform;
      }
      if (desktopBannerRef.current) {
        desktopBannerRef.current.style.transform = transform;
      }
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [articleItem.id]);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#article-${articleItem.id}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Clipboard may be restricted in sandboxed previews; still confirm action
    }
    showToast('Article link copied');
  };

  const handleToggleSaveArticle = () => {
    toggleSaveArticle(articleItem.id);
    showToast(isArticleSaved ? 'Removed from saved articles' : 'Article saved');
  };

  const isAdjustedSize = articleFontSize !== 'md';
  const fontScaleLabel =
    articleFontSize === 'sm' ? 'S' : articleFontSize === 'lg' ? 'L' : 'M';
  const fontScaleWord =
    articleFontSize === 'sm' ? 'Small' : articleFontSize === 'lg' ? 'Large' : 'Medium';

  // Reusable "AT A GLANCE" 2×2 Editorial Bento card
  const renderAtAGlance = (headingId: string) => (
    <section aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
        style={{ color: '#C88A55' }}
      >
        At a Glance
      </h2>
      <div
        className="grid grid-cols-2 overflow-hidden rounded-[16px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {content?.quickFacts.slice(0, 4).map((fact, idx) => {
          const isLeft = idx % 2 === 0;
          const isTop = idx < 2;
          return (
            <div
              key={`${fact.label}-${idx}`}
              className="flex flex-col gap-1 p-3.5"
              style={{
                borderRight: isLeft ? '1px solid var(--border-subtle)' : undefined,
                borderBottom: isTop ? '1px solid var(--border-subtle)' : undefined,
              }}
            >
              <span
                className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em]"
                style={{ color: 'var(--text-muted)' }}
              >
                <QuickFactIcon icon={fact.icon} />
                <span className="truncate">{fact.label}</span>
              </span>
              <span
                className="text-[13.5px] font-bold leading-[1.28]"
                style={{ color: 'var(--text-primary)' }}
              >
                {fact.value}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );

  // Reusable "IN THIS STORY" Spotlight Manga Card
  const renderSpotlightCard = (headingId: string) => {
    if (!relatedSeries) {
      return null;
    }
    return (
      <section aria-labelledby={headingId}>
        <h2
          id={headingId}
          className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
          style={{ color: '#C88A55' }}
        >
          In This Story
        </h2>
        <div
          className="flex items-center gap-[13px] rounded-[18px] p-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => openMangaDetail(relatedSeries.id)}
            aria-label={`Open ${relatedSeries.title}`}
            className="h-[88px] w-[64px] shrink-0 overflow-hidden rounded-[10px] p-0 border-none active:scale-[0.97] transition-transform"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {relatedSeries.cover && (
              <img
                src={relatedSeries.cover}
                alt={relatedSeries.title}
                className="h-full w-full object-cover object-[center_18%]"
              />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <p
              className="text-[9.5px] font-bold uppercase tracking-[0.12em]"
              style={{ color: '#C88A55' }}
            >
              Featured Series
            </p>
            <h3
              className="mt-0.5 truncate text-[15px] font-extrabold leading-[1.22] tracking-[-0.015em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {relatedSeries.title}
            </h3>
            <p
              className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-medium tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Star
                size={11}
                fill="#C88A55"
                stroke="#C88A55"
                aria-hidden="true"
              />
              <span>{relatedSeries.rating.toFixed(1)}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span>{relatedSeries.latestChapter}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
              <span>{relatedSeries.status}</span>
            </p>
            <div className="mt-2">
              <button
                type="button"
                onClick={() => openMangaDetail(relatedSeries.id)}
                className="inline-flex h-[28px] items-center justify-center rounded-full border-none px-3 text-[11.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.96]"
                style={{ backgroundColor: '#C88A55', color: '#141413' }}
              >
                Open Series →
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              toggleSave(relatedSeries.id);
              showToast(isSeriesSaved ? 'Removed from bookmarks' : 'Series bookmarked');
            }}
            aria-label={isSeriesSaved ? 'Remove series bookmark' : 'Bookmark series'}
            aria-pressed={isSeriesSaved}
            className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full transition-colors active:scale-[0.92]"
            style={{
              backgroundColor: isSeriesSaved
                ? 'rgba(200, 138, 85, 0.16)'
                : 'var(--bg-subtle)',
              border: `1px solid ${
                isSeriesSaved ? 'rgba(200, 138, 85, 0.45)' : 'var(--border-subtle)'
              }`,
              color: isSeriesSaved ? '#C88A55' : 'var(--text-secondary)',
            }}
          >
            <Bookmark
              size={15}
              strokeWidth={2}
              fill={isSeriesSaved ? '#C88A55' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>
      </section>
    );
  };

  // Shared Headline + Dek + Byline block
  const renderHeadlineBlock = () => (
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className="inline-flex items-center rounded-full px-2.5 py-[4px] text-[10px] font-bold uppercase tracking-[0.11em]"
          style={{
            backgroundColor: 'rgba(200, 138, 85, 0.14)',
            border: '1px solid rgba(200, 138, 85, 0.42)',
            color: '#C88A55',
          }}
        >
          {articleItem.badgeText}
        </span>
        <span
          className="inline-flex items-center gap-1 text-[12px] font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          <Clock size={12} strokeWidth={1.8} aria-hidden="true" />
          <span>{content?.readTime ?? '3 min read'}</span>
        </span>
      </div>

      <h1
        className="mt-3 text-[24px] sm:text-[26px] lg:text-[36px] font-extrabold leading-[1.15] tracking-[-0.025em]"
        style={{ color: 'var(--text-primary)' }}
      >
        {articleItem.title}
      </h1>

      <p
        className="mt-2 max-w-[62ch] text-[15px] lg:text-[16px] leading-[1.52]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {content?.dek ?? articleItem.excerpt}
      </p>

      {/* Hairline Byline Strip */}
      <div
        className="mt-[14px] flex items-center gap-3 py-3"
        style={{
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
          style={{
            backgroundColor: 'rgba(200, 138, 85, 0.16)',
            border: '1px solid rgba(200, 138, 85, 0.35)',
            color: '#C88A55',
          }}
        >
          {content?.authorInitials ?? 'KM'}
        </span>
        <div className="min-w-0 text-[13px] leading-[1.3]">
          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
            {content?.author ?? 'Koma Editorial'}
          </span>
          <span className="mx-1.5" style={{ color: 'var(--text-muted)' }}>
            ·
          </span>
          <span style={{ color: 'var(--text-muted)' }}>{articleItem.publishedAt}</span>
        </div>
      </div>
    </div>
  );

  // Shared Body Flow (Prose + Pull-Quote + Inline Visual)
  const renderArticleBody = () => {
    const proseSizeClass =
      articleFontSize === 'sm'
        ? 'text-[13.5px]'
        : articleFontSize === 'lg'
          ? 'text-[17.5px]'
          : 'text-[15px]';
    const firstSection = content?.sections[0];
    const remainingSections = content?.sections.slice(1) ?? [];

    return (
      <div className="max-w-[68ch]">
        {firstSection && (
          <div className="space-y-4">
            {firstSection.heading && (
              <h2
                className="mt-6 text-[18px] font-bold leading-[1.3] tracking-[-0.015em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {firstSection.heading}
              </h2>
            )}
            {firstSection.paragraphs.map((p, idx) => (
              <p
                key={`s0-${idx}`}
                className={`${proseSizeClass} leading-[1.78] transition-[font-size] duration-200`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {p}
              </p>
            ))}
          </div>
        )}

        {/* Open-Canvas Pull-Quote (Zero heavy box) */}
        {content?.pullQuote && (
          <blockquote
            className="my-7 pl-4"
            style={{ borderLeft: '2.5px solid #C88A55' }}
          >
            <p
              className="text-[16.5px] lg:text-[17.5px] font-medium leading-[1.58] tracking-[-0.01em]"
              style={{ color: 'var(--text-primary)' }}
            >
              “{content.pullQuote.text}”
            </p>
            <footer
              className="mt-2 text-[12.5px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              — {content.pullQuote.attribution}
            </footer>
          </blockquote>
        )}

        {/* Remaining Sections */}
        {remainingSections.map((section, sIdx) => (
          <div key={`sec-${sIdx}`} className="mt-6 space-y-4">
            {section.heading && (
              <h2
                className="text-[18px] font-bold leading-[1.3] tracking-[-0.015em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {section.heading}
              </h2>
            )}
            {section.paragraphs.map((p, pIdx) => (
              <p
                key={`s-${sIdx}-${pIdx}`}
                className={`${proseSizeClass} leading-[1.78] transition-[font-size] duration-200`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {p}
              </p>
            ))}
          </div>
        ))}

        {/* Inline Key Visual with quiet caption */}
        {content?.inlineVisual && (
          <figure className="mt-7">
            <div
              className="aspect-[16/9] w-full overflow-hidden rounded-[16px]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {content.inlineVisual.image && (
                <img
                  src={content.inlineVisual.image}
                  alt={content.inlineVisual.caption}
                  className="h-full w-full object-cover object-center"
                />
              )}
            </div>
            <figcaption
              className="mt-2 text-[12px] leading-[1.45]"
              style={{ color: 'var(--text-muted)' }}
            >
              {content.inlineVisual.caption}
            </figcaption>
          </figure>
        )}
      </div>
    );
  };

  // Shared Community Reactions & Share Strip (NO redundant "Back to News" button)
  const renderReactionsStrip = () => (
    <div
      className="mt-8 flex flex-wrap items-center gap-[7px] sm:gap-2 pt-[18px]"
      style={{ borderTop: '1px solid var(--border-subtle)' }}
    >
      <button
        type="button"
        onClick={() => toggleArticleReaction(articleItem.id, 'hype')}
        aria-pressed={reaction.hype}
        className="inline-flex h-[34px] sm:h-[36px] items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[11.5px] sm:text-[12.5px] font-semibold tabular-nums whitespace-nowrap transition-colors active:scale-[0.96]"
        style={
          reaction.hype
            ? {
                backgroundColor: 'rgba(200, 138, 85, 0.16)',
                border: '1px solid rgba(200, 138, 85, 0.5)',
                color: '#C88A55',
              }
            : {
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }
        }
      >
        <Flame
          size={13.5}
          strokeWidth={2}
          fill={reaction.hype ? '#C88A55' : 'none'}
          aria-hidden="true"
        />
        <span>Hype ({hypeCount})</span>
      </button>

      <button
        type="button"
        onClick={() => toggleArticleReaction(articleItem.id, 'love')}
        aria-pressed={reaction.love}
        className="inline-flex h-[34px] sm:h-[36px] items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[11.5px] sm:text-[12.5px] font-semibold tabular-nums whitespace-nowrap transition-colors active:scale-[0.96]"
        style={
          reaction.love
            ? {
                backgroundColor: 'rgba(200, 138, 85, 0.16)',
                border: '1px solid rgba(200, 138, 85, 0.5)',
                color: '#C88A55',
              }
            : {
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }
        }
      >
        <Heart
          size={13.5}
          strokeWidth={2}
          fill={reaction.love ? '#C88A55' : 'none'}
          aria-hidden="true"
        />
        <span>Love ({loveCount})</span>
      </button>

      <button
        type="button"
        onClick={handleToggleSaveArticle}
        aria-pressed={isArticleSaved}
        className="inline-flex h-[34px] sm:h-[36px] items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[11.5px] sm:text-[12.5px] font-semibold whitespace-nowrap transition-colors active:scale-[0.96]"
        style={
          isArticleSaved
            ? {
                backgroundColor: 'rgba(200, 138, 85, 0.16)',
                border: '1px solid rgba(200, 138, 85, 0.5)',
                color: '#C88A55',
              }
            : {
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }
        }
      >
        <Bookmark
          size={13.5}
          strokeWidth={2}
          fill={isArticleSaved ? '#C88A55' : 'none'}
          aria-hidden="true"
        />
        <span>{isArticleSaved ? 'Saved' : 'Save'}</span>
      </button>

      <button
        type="button"
        onClick={handleShare}
        className="inline-flex h-[34px] sm:h-[36px] items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[11.5px] sm:text-[12.5px] font-semibold whitespace-nowrap transition-colors active:scale-[0.96]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <Share2 size={13.5} strokeWidth={2} aria-hidden="true" />
        <span>Share</span>
      </button>
    </div>
  );

  // Shared "READ NEXT" section
  const renderReadNext = () => {
    if (nextArticles.length === 0) {
      return null;
    }
    return (
      <section
        aria-labelledby="article-read-next-heading"
        className="mt-9 pt-6"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <h2
          id="article-read-next-heading"
          className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.14em]"
          style={{ color: '#C88A55' }}
        >
          Read Next
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {nextArticles.map((next) => (
            <button
              key={next.id}
              type="button"
              onClick={() => openArticle(next.id)}
              className="group flex items-center gap-3 rounded-[16px] p-2.5 text-left transition-colors hover:!border-[#C88A55]/45 active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                className="h-[68px] w-[86px] shrink-0 overflow-hidden rounded-[10px]"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                {next.image && (
                  <img
                    src={next.image}
                    alt={next.title}
                    className="koma-update-img h-full w-full object-cover object-center"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span
                  className="text-[9.5px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: '#C88A55' }}
                >
                  {next.badgeText}
                </span>
                <p
                  className="mt-0.5 text-[13.5px] font-bold leading-[1.28] line-clamp-2"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {next.title}
                </p>
                <p
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Clock size={10.5} strokeWidth={1.8} aria-hidden="true" />
                  <span>{next.article?.readTime ?? '3 min read'}</span>
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  };

  // Reading Progress Hairline
  const progressLine = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
      style={{ backgroundColor: 'transparent' }}
    >
      <div
        className="h-full w-full origin-left"
        style={{
          backgroundColor: '#C88A55',
          transform: `scaleX(${progress})`,
          transition: 'transform 80ms linear',
        }}
      />
    </div>
  );

  // Mobile icon button styling morphing cleanly between over-banner white and scrolled adaptive ink
  const mobileIconStyle = isScrolled
    ? { color: 'var(--text-primary)' }
    : { color: '#FFFFFF' };

  if (!content) {
    return (
      <div
        className="koma-page-enter min-h-dvh w-full px-4 py-16 lg:pt-[96px]"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <div className="mx-auto max-w-[560px]">
          <EmptyState
            icon={<BookOpen size={22} strokeWidth={1.8} />}
            title="Article unavailable"
            description="Full editorial copy for this update is not loaded yet."
            actionLabel="Go Back"
            onAction={goBack}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="koma-page-enter min-h-dvh w-full pb-16 lg:pt-[64px]"
      data-theme-mode={theme}
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* ================= MOBILE MORPHING FIXED TOP HEADER (< 1024px) ================= */}
      <header
        data-collapsed={isScrolled ? 'true' : 'false'}
        className="koma-detail-mobile-header fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] lg:hidden"
        style={
          isScrolled
            ? { borderBottom: '1px solid var(--border-subtle)' }
            : undefined
        }
      >
        <div className="flex h-[56px] items-center gap-2 px-3">
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back"
            className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border-none active:scale-[0.92] transition-all"
            style={{
              ...mobileIconStyle,
              backgroundColor: isScrolled
                ? 'transparent'
                : 'rgba(14, 14, 13, 0.52)',
              backdropFilter: isScrolled ? 'none' : 'blur(10px)',
              WebkitBackdropFilter: isScrolled ? 'none' : 'blur(10px)',
            }}
          >
            <ArrowLeft size={20} strokeWidth={2.1} aria-hidden="true" />
          </button>

          <p
            className="min-w-0 flex-1 truncate text-[15px] font-bold tracking-[-0.015em]"
            style={{
              color: 'var(--text-primary)',
              opacity: isScrolled ? 1 : 0,
              transform: isScrolled ? 'translateY(0)' : 'translateY(8px)',
              transition:
                'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {articleItem.title}
          </p>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={toggleArticleFontSize}
              aria-label={`Switch font size (current: ${fontScaleWord})`}
              aria-pressed={isAdjustedSize}
              className="relative inline-flex h-[38px] min-w-[38px] items-center justify-center rounded-full border-none px-2 text-[13.5px] font-bold active:scale-[0.92] transition-all"
              style={{
                color: isAdjustedSize ? '#C88A55' : mobileIconStyle.color,
                backgroundColor: isScrolled
                  ? isAdjustedSize
                    ? 'rgba(200, 138, 85, 0.14)'
                    : 'transparent'
                  : 'rgba(14, 14, 13, 0.52)',
                backdropFilter: isScrolled ? 'none' : 'blur(10px)',
                WebkitBackdropFilter: isScrolled ? 'none' : 'blur(10px)',
              }}
            >
              <span>Aa</span>
              {isAdjustedSize && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 text-[9px] font-extrabold leading-none"
                  style={{ color: '#C88A55' }}
                >
                  {fontScaleLabel}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleSaveArticle}
              aria-label={isArticleSaved ? 'Remove saved article' : 'Save article'}
              aria-pressed={isArticleSaved}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border-none active:scale-[0.92] transition-all"
              style={{
                color: isArticleSaved ? '#C88A55' : mobileIconStyle.color,
                backgroundColor: isScrolled
                  ? 'transparent'
                  : 'rgba(14, 14, 13, 0.52)',
                backdropFilter: isScrolled ? 'none' : 'blur(10px)',
                WebkitBackdropFilter: isScrolled ? 'none' : 'blur(10px)',
              }}
            >
              <Bookmark
                size={18}
                strokeWidth={2}
                fill={isArticleSaved ? '#C88A55' : 'none'}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share article"
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border-none active:scale-[0.92] transition-all"
              style={{
                ...mobileIconStyle,
                backgroundColor: isScrolled
                  ? 'transparent'
                  : 'rgba(14, 14, 13, 0.52)',
                backdropFilter: isScrolled ? 'none' : 'blur(10px)',
                WebkitBackdropFilter: isScrolled ? 'none' : 'blur(10px)',
              }}
            >
              <Share2 size={17.5} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
        {progressLine}
      </header>

      {/* ================= DESKTOP STICKY SUB-HEADER (>= 1024px) ================= */}
      <div
        className="sticky top-[64px] z-30 hidden lg:block"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
          backdropFilter: 'blur(16px) saturate(140%)',
          WebkitBackdropFilter: 'blur(16px) saturate(140%)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex h-[52px] w-full max-w-[1140px] items-center justify-between gap-4 px-8">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 text-[13px] font-semibold transition-colors hover:text-[#C88A55]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            <span>Back</span>
          </button>

          <p
            className="min-w-0 flex-1 truncate text-center text-[13.5px] font-bold"
            style={{
              color: 'var(--text-primary)',
              opacity: isScrolled ? 1 : 0,
              transform: isScrolled ? 'translateY(0)' : 'translateY(4px)',
              transition: 'opacity 200ms ease, transform 200ms ease',
            }}
          >
            {articleItem.title}
          </p>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleArticleFontSize}
              aria-label={`Switch font size (current: ${fontScaleWord})`}
              aria-pressed={isAdjustedSize}
              className="relative inline-flex h-[32px] items-center gap-1 rounded-full px-3 text-[12.5px] font-bold transition-colors"
              style={{
                backgroundColor: isAdjustedSize
                  ? 'rgba(200, 138, 85, 0.16)'
                  : 'var(--bg-surface)',
                border: `1px solid ${
                  isAdjustedSize ? 'rgba(200, 138, 85, 0.45)' : 'var(--border-subtle)'
                }`,
                color: isAdjustedSize ? '#C88A55' : 'var(--text-secondary)',
              }}
            >
              <span>Aa</span>
              <span className="text-[10px] font-bold opacity-80">{fontScaleLabel}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleSaveArticle}
              aria-label={isArticleSaved ? 'Remove saved article' : 'Save article'}
              aria-pressed={isArticleSaved}
              className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full transition-colors"
              style={{
                backgroundColor: isArticleSaved
                  ? 'rgba(200, 138, 85, 0.16)'
                  : 'var(--bg-surface)',
                border: `1px solid ${
                  isArticleSaved ? 'rgba(200, 138, 85, 0.45)' : 'var(--border-subtle)'
                }`,
                color: isArticleSaved ? '#C88A55' : 'var(--text-secondary)',
              }}
            >
              <Bookmark
                size={14}
                strokeWidth={2}
                fill={isArticleSaved ? '#C88A55' : 'none'}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share article"
              className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Share2 size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
        {progressLine}
      </div>

      {/* ================= MOBILE LAYOUT (< 1024px) ================= */}
      <div className="lg:hidden">
        {/* Seamless Full-Bleed Hero Banner (ZERO horizontal seam line!) */}
        <div
          className="relative h-[255px] sm:h-[270px] w-full"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="absolute inset-0 overflow-hidden">
            {articleItem.image && (
              <img
                ref={mobileBannerRef}
                src={articleItem.image}
                alt=""
                className="h-full w-full object-cover object-center will-change-transform"
                style={{ transform: 'translate3d(0, 0, 0) scale(1.06)' }}
              />
            )}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                'linear-gradient(to bottom, rgba(10,10,10,0.52) 0%, rgba(10,10,10,0.12) 40%, transparent 62%)',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: '-2px',
              height: '72%',
              pointerEvents: 'none',
              zIndex: 2,
              background:
                'linear-gradient(to top, var(--bg-canvas) 0%, var(--bg-canvas) 22%, color-mix(in srgb, var(--bg-canvas) 88%, transparent) 40%, color-mix(in srgb, var(--bg-canvas) 54%, transparent) 62%, color-mix(in srgb, var(--bg-canvas) 16%, transparent) 82%, transparent 100%)',
            }}
          />
        </div>

        <article className="relative z-[3] -mt-12 px-4 sm:px-6">
          {renderHeadlineBlock()}

          <div className="mt-6">{renderAtAGlance('mob-glance-heading')}</div>

          <div className="mt-6">{renderArticleBody()}</div>

          {relatedSeries && (
            <div className="mt-8">{renderSpotlightCard('mob-story-heading')}</div>
          )}

          {renderReactionsStrip()}
          {renderReadNext()}
        </article>
      </div>

      {/* ================= DESKTOP 2-COLUMN EDITORIAL LAYOUT (>= 1024px) ================= */}
      <div className="hidden lg:block">
        {/* Seamless Wide Banner */}
        <div
          className="relative h-[340px] w-full"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="absolute inset-0 overflow-hidden">
            {articleItem.image && (
              <img
                ref={desktopBannerRef}
                src={articleItem.image}
                alt=""
                className="h-full w-full object-cover object-center will-change-transform"
                style={{ transform: 'translate3d(0, 0, 0) scale(1.06)' }}
              />
            )}
          </div>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: '-2px',
              height: '72%',
              pointerEvents: 'none',
              zIndex: 2,
              background:
                'linear-gradient(to top, var(--bg-canvas) 0%, var(--bg-canvas) 20%, color-mix(in srgb, var(--bg-canvas) 88%, transparent) 38%, color-mix(in srgb, var(--bg-canvas) 52%, transparent) 60%, color-mix(in srgb, var(--bg-canvas) 16%, transparent) 82%, transparent 100%)',
            }}
          />
        </div>

        <div className="relative z-[3] mx-auto -mt-16 grid w-full max-w-[1140px] grid-cols-[1fr_310px] items-start gap-[44px] px-8">
          {/* Left Main Column */}
          <article className="min-w-0">
            {renderHeadlineBlock()}
            <div className="mt-7">{renderArticleBody()}</div>
            {renderReactionsStrip()}
            {renderReadNext()}
          </article>

          {/* Right Sticky Editorial Sidebar */}
          <aside className="sticky top-[132px] space-y-6 pt-2">
            {renderAtAGlance('desk-glance-heading')}
            {renderSpotlightCard('desk-story-heading')}

            <section aria-label="Reading controls">
              <p
                className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
                style={{ color: '#C88A55' }}
              >
                Reading Controls
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleArticleFontSize}
                  aria-pressed={isAdjustedSize}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold transition-colors"
                  style={
                    isAdjustedSize
                      ? {
                          backgroundColor: 'rgba(200, 138, 85, 0.16)',
                          border: '1px solid rgba(200, 138, 85, 0.45)',
                          color: '#C88A55',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <span>Aa</span>
                  <span className="font-medium opacity-80">
                    {fontScaleWord}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleSaveArticle}
                  aria-pressed={isArticleSaved}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors"
                  style={
                    isArticleSaved
                      ? {
                          backgroundColor: 'rgba(200, 138, 85, 0.16)',
                          border: '1px solid rgba(200, 138, 85, 0.45)',
                          color: '#C88A55',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <Bookmark
                    size={13}
                    strokeWidth={2}
                    fill={isArticleSaved ? '#C88A55' : 'none'}
                    aria-hidden="true"
                  />
                  <span>{isArticleSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Share2 size={13} strokeWidth={2} aria-hidden="true" />
                  <span>Share</span>
                </button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
