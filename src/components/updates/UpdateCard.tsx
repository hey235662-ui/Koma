import { Calendar, Clock } from 'lucide-react';
import type { NewsUpdateItem, UpdateCta } from '../../data/updates';

interface UpdateCardProps {
  item: NewsUpdateItem;
  onOpenArticle: (articleId: string) => void;
  onOpenManga: (mangaId: string, chapterNumber?: number) => void;
  /** Optional class override when filling full Bento height on desktop */
  fillHeight?: boolean;
  /** Slightly tighter desktop aspect for the 2x2 Bento showcase beside the hero */
  bentoCompact?: boolean;
  /** Optional stagger index for crisp entrance reveal */
  staggerIndex?: number;
}

function isActionableCta(cta: UpdateCta | null): cta is Exclude<UpdateCta, { type: 'none' }> {
  return Boolean(cta && cta.type !== 'none');
}

export function UpdateCard({
  item,
  onOpenArticle,
  onOpenManga,
  fillHeight = false,
  bentoCompact = false,
  staggerIndex = 0,
}: UpdateCardProps) {
  const actionableCta = isActionableCta(item.cta) ? item.cta : null;

  const triggerAction = () => {
    if (!actionableCta) {
      return;
    }
    if (actionableCta.type === 'article') {
      onOpenArticle(item.id);
    } else if (actionableCta.type === 'manga') {
      onOpenManga(actionableCta.mangaId, actionableCta.chapterNumber);
    }
  };

  const renderCtaControl = (variant: 'hero' | 'split' | 'compact') => {
    if (!actionableCta) {
      return null;
    }

    const baseClasses =
      variant === 'hero'
        ? 'mt-3 inline-flex h-[38px] items-center justify-center rounded-full px-4 text-[12.5px] font-bold tracking-[-0.005em] whitespace-nowrap transition-colors active:scale-[0.97]'
        : variant === 'split'
          ? 'mt-2.5 self-start inline-flex h-[34px] items-center justify-center rounded-full px-3.5 text-[12px] font-bold tracking-[-0.005em] whitespace-nowrap transition-colors active:scale-[0.97]'
          : 'inline-flex h-[28px] items-center justify-center rounded-full px-[10px] text-[11px] font-bold whitespace-nowrap transition-colors active:scale-[0.96]';

    const style =
      variant === 'compact'
        ? {
            backgroundColor: 'rgba(200, 138, 85, 0.13)',
            border: '1px solid rgba(200, 138, 85, 0.42)',
            color: 'var(--update-compact-cta-fg, #C88A55)',
          }
        : {
            backgroundColor: '#C88A55',
            color: '#141413',
          };

    const hoverClass =
      variant === 'compact'
        ? 'hover:!bg-[#C88A55] hover:!text-[#141413] hover:!border-[#C88A55]'
        : 'hover:!bg-[#B87A45]';

    if (actionableCta.type === 'external') {
      return (
        <a
          href={actionableCta.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`${baseClasses} ${hoverClass}`}
          style={style}
        >
          {actionableCta.label}
        </a>
      );
    }

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerAction();
        }}
        className={`${baseClasses} ${hoverClass} border-none`}
        style={style}
      >
        {actionableCta.label}
      </button>
    );
  };

  const staggerStyle = {
    animationDelay: `${Math.min(staggerIndex, 8) * 35}ms`,
  };

  const isInternalClickable =
    actionableCta !== null && actionableCta.type !== 'external';

  // ================= 1. LARGE HERO-BOTTOM CARD =================
  if (item.cardLayout === 'hero-bottom') {
    return (
      <article
        onClick={isInternalClickable ? triggerAction : undefined}
        className={`koma-card-enter group relative flex flex-col justify-end overflow-hidden rounded-[20px] ${
          fillHeight
            ? 'min-h-[310px] lg:h-full lg:min-h-[420px]'
            : 'min-h-[310px] lg:min-h-[360px]'
        } ${isInternalClickable ? 'cursor-pointer' : ''}`}
        style={{
          ...staggerStyle,
          border: '1px solid var(--border-subtle)',
          backgroundColor: '#121211',
        }}
      >
        <img
          src={item.image}
          alt={item.title}
          loading={staggerIndex === 0 ? 'eager' : 'lazy'}
          className="koma-update-img absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Deep silky multi-stop bottom-to-top scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, #121211 0%, rgba(18, 18, 17, 0.94) 28%, rgba(18, 18, 17, 0.72) 52%, rgba(18, 18, 17, 0.22) 76%, rgba(18, 18, 17, 0.08) 100%)',
          }}
        />

        {/* Floating frosted caramel category pill */}
        <span
          className="absolute top-3.5 left-3.5 z-[2] inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.11em]"
          style={{
            backgroundColor: 'rgba(18, 18, 17, 0.68)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(200, 138, 85, 0.45)',
            color: '#E5B486',
          }}
        >
          {item.badgeText}
        </span>

        {/* Bottom-anchored editorial content */}
        <div className="relative z-[2] p-[18px] lg:p-6 text-[#F7F6F3]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] font-medium text-[rgba(247,246,243,0.72)]">
            <span className="inline-flex items-center gap-1">
              <Calendar size={11.5} strokeWidth={1.9} aria-hidden="true" />
              <span>{item.publishedAt}</span>
            </span>
            {item.article && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={11.5} strokeWidth={1.9} aria-hidden="true" />
                  <span>{item.article.readTime}</span>
                </span>
              </>
            )}
          </div>

          <h2 className="mt-2 max-w-[34ch] text-[19px] sm:text-[21px] lg:text-[24px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[#F7F6F3]">
            {item.title}
          </h2>

          <p className="mt-1.5 max-w-[56ch] text-[13px] leading-[1.48] text-[rgba(247,246,243,0.78)] line-clamp-2">
            {item.excerpt}
          </p>

          {renderCtaControl('hero')}
        </div>
      </article>
    );
  }

  // ================= 2 & 3. LARGE SPLIT-LEFT / SPLIT-RIGHT CARDS =================
  if (item.cardLayout === 'split-left' || item.cardLayout === 'split-right') {
    const isLeftImage = item.cardLayout === 'split-left';
    return (
      <article
        onClick={isInternalClickable ? triggerAction : undefined}
        className={`koma-card-enter group relative flex min-h-[205px] lg:min-h-[240px] w-full overflow-hidden rounded-[20px] ${
          isInternalClickable ? 'cursor-pointer' : ''
        }`}
        style={{
          ...staggerStyle,
          backgroundColor: '#141413',
          border: '1px solid var(--border-subtle)',
        }}
      >
        {/* Artwork positioned on left or right (~62% width) */}
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          className={`koma-update-img absolute top-0 bottom-0 h-full w-[62%] object-cover object-center ${
            isLeftImage ? 'left-0' : 'right-0'
          }`}
        />

        {/* Smooth multi-stop horizontal gradient dissolving image into #141413 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isLeftImage
              ? 'linear-gradient(to left, #141413 0%, #141413 44%, rgba(20, 20, 19, 0.92) 56%, rgba(20, 20, 19, 0.45) 74%, rgba(20, 20, 19, 0.08) 100%)'
              : 'linear-gradient(to right, #141413 0%, #141413 44%, rgba(20, 20, 19, 0.92) 56%, rgba(20, 20, 19, 0.45) 74%, rgba(20, 20, 19, 0.08) 100%)',
          }}
        />

        {/* Content Block */}
        <div
          className={`relative z-[2] flex w-[60%] lg:w-[54%] flex-col justify-center ${
            isLeftImage
              ? 'ml-auto py-4 pr-4 pl-[10px] lg:py-5 lg:pr-6 lg:pl-3'
              : 'mr-auto py-4 pl-4 pr-[10px] lg:py-5 lg:pl-6 lg:pr-3'
          }`}
        >
          <span
            className="self-start inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{
              backgroundColor: 'rgba(200, 138, 85, 0.16)',
              border: '1px solid rgba(200, 138, 85, 0.4)',
              color: '#E5B486',
            }}
          >
            {item.badgeText}
          </span>

          <h2 className="mt-2 text-[16px] sm:text-[17px] lg:text-[20px] font-extrabold leading-[1.22] tracking-[-0.02em] text-[#F7F6F3] line-clamp-3">
            {item.title}
          </h2>

          <p className="mt-1.5 text-[12px] leading-[1.45] text-[rgba(247,246,243,0.75)] line-clamp-2">
            {item.excerpt}
          </p>

          <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[rgba(247,246,243,0.62)]">
            <Calendar size={10.5} strokeWidth={1.9} aria-hidden="true" />
            <span>{item.publishedAt}</span>
          </p>

          {renderCtaControl('split')}
        </div>
      </article>
    );
  }

  // ================= 4. COMPACT 2-COLUMN CARD =================
  return (
    <article
      onClick={isInternalClickable ? triggerAction : undefined}
      className={`koma-card-enter koma-theme-surface group flex h-full flex-col overflow-hidden rounded-[16px] ${
        isInternalClickable ? 'cursor-pointer' : ''
      }`}
      style={{
        ...staggerStyle,
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* Top 16:10 artwork (sleeker 16:9 inside Desktop Bento showcase so entire hero fits above fold) */}
      <div
        className={`relative w-full shrink-0 overflow-hidden ${
          bentoCompact ? 'aspect-[16/10] lg:aspect-[16/9]' : 'aspect-[16/10]'
        }`}
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          className="koma-update-img h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
          style={{
            background:
              'linear-gradient(to top, rgba(14, 14, 13, 0.34) 0%, transparent 100%)',
          }}
        />
        <span
          className="absolute top-2 left-2 inline-flex items-center rounded-full px-2 py-[3px] text-[9.5px] font-bold uppercase leading-none tracking-[0.09em]"
          style={{
            backgroundColor: 'rgba(18, 18, 17, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            border: '1px solid rgba(200, 138, 85, 0.4)',
            color: '#E5B486',
          }}
        >
          {item.badgeText}
        </span>
      </div>

      {/* Compact body */}
      <div className="flex flex-1 flex-col p-[10px_11px_12px] lg:p-3">
        <p
          className="inline-flex items-center gap-1 text-[10.5px] font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          <Clock size={11} strokeWidth={1.8} aria-hidden="true" />
          <span>{item.publishedAt}</span>
        </p>

        <h3
          className="mt-1 text-[13.5px] lg:text-[15px] font-bold leading-[1.28] tracking-[-0.015em] line-clamp-3"
          style={{ color: 'var(--text-primary)' }}
        >
          {item.title}
        </h3>

        <p
          className="mt-1 text-[11.5px] leading-[1.42] line-clamp-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          {item.excerpt}
        </p>

        {actionableCta && (
          <div className="mt-auto pt-[10px]">{renderCtaControl('compact')}</div>
        )}
      </div>
    </article>
  );
}
