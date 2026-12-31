import { type ReactNode, type RefObject } from 'react';
import { Search, X } from 'lucide-react';
import { EXPLORE_HEADER_CHARACTER } from '../../data/catalog';
import { BrandLogo } from './BrandLogo';

export interface EditorialHeaderAction {
  icon: ReactNode;
  ariaLabel: string;
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  badgeCount?: number;
  ariaExpanded?: boolean;
  desktopLabel?: string;
}

interface EditorialPageHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  metaItems: string[];
  desktopSubtitle?: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onLogoClick: () => void;
  action: EditorialHeaderAction;
  mobileSearchRef?: RefObject<HTMLInputElement | null>;
  desktopSearchRef?: RefObject<HTMLInputElement | null>;
  desktopBottomSlot?: ReactNode;
}

export function EditorialPageHeader({
  eyebrow,
  title,
  subtitle,
  metaItems,
  desktopSubtitle,
  searchPlaceholder,
  searchAriaLabel,
  searchValue,
  onSearchChange,
  onClearSearch,
  onLogoClick,
  action,
  mobileSearchRef,
  desktopSearchRef,
  desktopBottomSlot,
}: EditorialPageHeaderProps) {

  const hasActiveBadge =
    typeof action.badgeCount === 'number' && action.badgeCount > 0;
  const actionHighlighted = Boolean(action.isActive || hasActiveBadge);

  return (
    <>
      {/* ================= MOBILE EDITORIAL CHARACTER HEADER (< 1024px) ================= */}
      <header
        className="relative z-[5] w-full overflow-x-clip pb-1 lg:hidden"
        style={{ paddingTop: 'calc(14px + env(safe-area-inset-top))' }}
      >
        {/* Subtle manga screentone halftone dots */}
        <div
          aria-hidden="true"
          className="koma-screentone pointer-events-none absolute inset-x-0 top-0 bottom-[-44px] z-[1]"
        />

        {/* Whisper-faint Japanese katakana watermark */}
        <span
          aria-hidden="true"
          className="koma-watermark pointer-events-none absolute right-[16px] top-[12px] z-[1] text-[112px] sm:text-[138px]"
        >
          コマ
        </span>

        <div className="relative flex min-h-[168px] sm:min-h-[188px] items-end justify-between px-4 sm:px-6">
          {/* Left editorial typography stack (~62% width) */}
          <div className="relative z-[10] max-w-[65%] sm:max-w-[360px] pb-3.5 sm:pb-4">
            <button
              type="button"
              onClick={onLogoClick}
              aria-label="Koma home"
              className="mb-3.5 inline-flex items-center bg-transparent border-none p-0 active:scale-[0.98] transition-transform"
            >
              <BrandLogo tone="adaptive" />
            </button>

            <p
              className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              {eyebrow}
            </p>

            <h1
              className="text-[34px] sm:text-[36px] font-extrabold leading-[1.06] tracking-[-0.035em]"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h1>

            <p
              className="mt-1 truncate text-[12px] sm:text-[13.5px] leading-[1.4] tracking-[-0.01em]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {subtitle}
            </p>

            {/* Compact 1-line micro-stats strip anchoring the left stack */}
            <p
              className="mt-1.5 flex items-center gap-x-1.5 whitespace-nowrap text-[10.5px] sm:text-[11.5px] font-medium leading-tight tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {metaItems.map((item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-x-1.5">
                  {idx > 0 && (
                    <span aria-hidden="true" style={{ color: 'var(--accent)' }}>
                      •
                    </span>
                  )}
                  <span>{item}</span>
                </span>
              ))}
            </p>
          </div>

          {/* Enlarged upper-right character bust (tucked behind Search Bar, zero glow) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[2px] right-[-10px] sm:right-1 z-[5] h-[222px] w-[222px] sm:h-[258px] sm:w-[258px] select-none"
          >
            <img
              src={EXPLORE_HEADER_CHARACTER}
              alt=""
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              className="koma-character-mask h-full w-full object-contain object-top"
            />
          </div>

          {/* Full-width bottom --bg-canvas scrim dissolving character waist cleanly */}
          <div
            aria-hidden="true"
            className="koma-character-scrim pointer-events-none absolute inset-x-0 bottom-[-48px] sm:bottom-[-52px] z-[6] h-[108px] sm:h-[120px]"
          />
        </div>
      </header>

      {/* Mobile Search Bar Row — normal document flow, overlaps tucked character waist cleanly */}
      <div className="relative z-20 w-full py-2.5 sm:py-3 lg:hidden">
        <div className="mx-auto w-full px-4 sm:px-6">
          <div className="flex items-center gap-[10px]">
            <div
              className="relative flex h-[48px] flex-1 min-w-0 items-center rounded-full px-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
                transition: 'background-color 220ms ease, border-color 180ms ease',
              }}
            >
              <Search
                size={17}
                strokeWidth={1.9}
                className="shrink-0"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <input
                ref={mobileSearchRef}
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchAriaLabel}
                className="ml-2.5 w-full min-w-0 bg-transparent text-[13.5px] sm:text-[14px] font-medium outline-none placeholder:text-[var(--text-muted)]"
                style={{ color: 'var(--text-primary)' }}
              />
              {searchValue.length > 0 && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  aria-label="Clear search query"
                  className="ml-1 inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-transparent border-none hover:opacity-75 active:scale-90 transition-transform"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X size={15} strokeWidth={2.2} />
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={action.disabled}
              onClick={action.onClick}
              aria-expanded={action.ariaExpanded}
              aria-label={action.ariaLabel}
              className="relative inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full active:scale-[0.94] disabled:opacity-40 disabled:pointer-events-none"
              style={{
                backgroundColor: actionHighlighted
                  ? 'var(--accent)'
                  : 'var(--bg-surface)',
                color: actionHighlighted ? '#141413' : 'var(--text-primary)',
                border: actionHighlighted
                  ? '1px solid transparent'
                  : '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
                transition:
                  'background-color 200ms ease, color 200ms ease, border-color 200ms ease, transform 150ms ease',
              }}
            >
              {action.icon}
              {hasActiveBadge && (
                <span
                  className="absolute -top-0.5 -right-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums"
                  style={{
                    backgroundColor: '#141413',
                    color: '#F7F6F3',
                    border: '1.5px solid var(--bg-canvas)',
                  }}
                >
                  {action.badgeCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP EDITORIAL BANNER CARD (>= 1024px) ================= */}
      <div className="hidden lg:block mx-auto w-full max-w-[1380px] px-8 pt-5 pb-6">
        <div
          className="relative overflow-hidden rounded-[24px] min-h-[290px] px-[44px] py-[38px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          {/* Manga Screentone Halftone Dots */}
          <div
            aria-hidden="true"
            className="koma-screentone pointer-events-none absolute inset-0 z-[1]"
          />

          {/* Faint Japanese Katakana Watermark */}
          <span
            aria-hidden="true"
            className="koma-watermark pointer-events-none absolute right-[180px] top-1/2 -translate-y-1/2 z-[1] text-[210px]"
          >
            コマ
          </span>

          {/* Left Column — Eyebrow, Title, Subtitle, Integrated Search + Action, Optional Chips */}
          <div className="relative z-[10] max-w-[650px]">
            <p
              className="mb-2 text-[12px] font-bold uppercase tracking-[0.16em] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              {eyebrow}
            </p>

            <h1
              className="font-extrabold tracking-[-0.04em] leading-[1.04]"
              style={{
                fontSize: 'clamp(44px, 3.8vw, 54px)',
                color: 'var(--text-primary)',
              }}
            >
              {title}
            </h1>

            <p
              className="mt-2 mb-2 max-w-[540px] text-[15.5px] leading-[1.5]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {desktopSubtitle ?? subtitle}
            </p>

            <p
              className="mb-[20px] flex items-center gap-x-2 whitespace-nowrap text-[12.5px] font-medium leading-tight tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {metaItems.map((item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-x-2">
                  {idx > 0 && (
                    <span aria-hidden="true" style={{ color: 'var(--accent)' }}>
                      •
                    </span>
                  )}
                  <span>{item}</span>
                </span>
              ))}
            </p>

            {/* Integrated Search Bar + Right Action (recessed --bg-canvas fill) */}
            <div className="flex items-center gap-3">
              <div
                className="relative flex h-[52px] flex-1 items-center rounded-full px-5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-strong)',
                  transition: 'background-color 220ms ease, border-color 180ms ease',
                }}
              >
                <Search
                  size={18}
                  strokeWidth={1.9}
                  className="shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                <input
                  ref={desktopSearchRef}
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchAriaLabel}
                  className="ml-3 w-full bg-transparent text-[14.5px] font-medium outline-none placeholder:text-[var(--text-muted)]"
                  style={{ color: 'var(--text-primary)' }}
                />
                {searchValue.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    aria-label="Clear search query"
                    className="ml-1 inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-transparent border-none hover:opacity-75 active:scale-90 transition-transform"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <X size={15} strokeWidth={2.2} />
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={action.disabled}
                onClick={action.onClick}
                aria-expanded={action.ariaExpanded}
                aria-label={action.ariaLabel}
                className={`relative inline-flex h-[52px] shrink-0 items-center justify-center rounded-full active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none ${
                  action.desktopLabel ? 'gap-2 px-5' : 'w-[52px]'
                }`}
                style={{
                  backgroundColor: actionHighlighted
                    ? 'var(--accent)'
                    : 'var(--bg-canvas)',
                  color: actionHighlighted ? '#141413' : 'var(--text-primary)',
                  border: actionHighlighted
                    ? '1px solid transparent'
                    : '1px solid var(--border-strong)',
                  transition:
                    'background-color 200ms ease, color 200ms ease, border-color 200ms ease, transform 150ms ease',
                }}
              >
                {action.icon}
                {action.desktopLabel && (
                  <span className="text-[14px] font-semibold">
                    {action.desktopLabel}
                  </span>
                )}
                {hasActiveBadge && (
                  <span
                    className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none tabular-nums"
                    style={{
                      backgroundColor: '#141413',
                      color: '#F7F6F3',
                    }}
                  >
                    {action.badgeCount}
                  </span>
                )}
              </button>
            </div>

            {desktopBottomSlot && (
              <div className="mt-[14px]">{desktopBottomSlot}</div>
            )}
          </div>

          {/* Right-Anchored Character (tall, blended bottom ~28% into --bg-surface, zero glow) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[28px] bottom-0 h-[96%] z-[5] select-none"
          >
            <img
              src={EXPLORE_HEADER_CHARACTER}
              alt=""
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              className="koma-character-mask-surface h-full w-auto object-contain object-bottom"
            />
          </div>

          {/* Bottom --bg-surface fade ensuring zero hard edge */}
          <div
            aria-hidden="true"
            className="koma-character-scrim-surface pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-[30%]"
          />
        </div>
      </div>
    </>
  );
}
