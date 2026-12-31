import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Copy,
  Layers,
  Palette,
  ScrollText,
  ShieldCheck,
} from 'lucide-react';
import type { ExploreGenre, MangaSeriesDetail } from '../../types/manga';
import {
  detectAltTitleLang,
  formatCompactSchedule,
  formatThemeTag,
  getInitials,
} from '../../utils/detailHelpers';

interface DetailDetailsTabProps {
  detail: MangaSeriesDetail;
  onSelectGenre: (genre: ExploreGenre) => void;
  onCopyTitle?: (title: string) => void;
}

export function DetailDetailsTab({
  detail,
  onSelectGenre,
  onCopyTitle,
}: DetailDetailsTabProps) {
  const [expanded, setExpanded] = useState(false);
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const isSameCreator =
    detail.author.trim().toLowerCase() === detail.artist.trim().toLowerCase();
  const isOngoing = detail.status === 'Ongoing';
  const scheduleLabel = formatCompactSchedule(detail.schedule, isOngoing);
  const ReadingIcon =
    detail.readingMode.toLowerCase().includes('vertical') ? ScrollText : BookOpen;

  const handleCopy = async (title: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(title);
      }
    } catch {
      // Clipboard may be restricted in sandboxed iframes; still provide tactile feedback
    }
    setCopiedTitle(title);
    onCopyTitle?.(title);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedTitle((curr) => (curr === title ? null : curr));
    }, 1500);
  };

  return (
    <div className="space-y-6 pt-1">
      {/* ================= 1. STORY — Open Borderless Editorial Prose ================= */}
      <section aria-labelledby="detail-story-heading">
        <h3
          id="detail-story-heading"
          className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
          style={{ color: '#C88A55' }}
        >
          Story
        </h3>

        <div
          className={`max-w-[68ch] space-y-3 text-[14.5px] leading-[1.72] ${
            expanded ? '' : 'line-clamp-4'
          }`}
          style={{ color: 'var(--text-secondary)' }}
        >
          {(expanded ? detail.fullSynopsis : [detail.fullSynopsis[0]]).map(
            (paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="mt-2.5 inline-flex items-center gap-1 bg-transparent border-none p-0 text-[13px] font-semibold hover:opacity-80"
          style={{ color: '#C88A55' }}
        >
          <span>{expanded ? 'Show less' : 'Read full story'}</span>
          <ChevronDown
            size={14}
            strokeWidth={2.2}
            style={{
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            aria-hidden="true"
          />
        </button>
      </section>

      {/* ================= 2. SERIES SNAPSHOT — 3-Tier Editorial Bento Grid ================= */}
      <section aria-labelledby="detail-snapshot-heading">
        <h3
          id="detail-snapshot-heading"
          className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
          style={{ color: '#C88A55' }}
        >
          Series Snapshot
        </h3>

        <div className="flex flex-col gap-[10px]">
          {/* Tier 1: 3-Column Quick-Fact Strip */}
          <div
            className="grid grid-cols-3 rounded-[16px] px-[8px] py-[14px]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'none',
            }}
          >
            <div className="flex flex-col items-center gap-[3px] px-1 text-center">
              <Layers
                size={15}
                strokeWidth={1.85}
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <span
                className="text-[11px] font-medium leading-tight"
                style={{ color: 'var(--text-muted)' }}
              >
                Format
              </span>
              <span
                className="text-[13px] font-bold leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {detail.format}
              </span>
            </div>

            <div
              className="flex flex-col items-center gap-[3px] px-1 text-center"
              style={{
                borderLeft: '1px solid var(--border-subtle)',
                borderRight: '1px solid var(--border-subtle)',
              }}
            >
              <CalendarDays
                size={15}
                strokeWidth={1.85}
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <span
                className="text-[11px] font-medium leading-tight"
                style={{ color: 'var(--text-muted)' }}
              >
                Published
              </span>
              <span
                className="text-[13px] font-bold leading-tight tabular-nums whitespace-nowrap"
                style={{ color: 'var(--text-primary)' }}
              >
                {detail.releaseYear} · {detail.chapterNumber} Chs
              </span>
            </div>

            <div className="flex flex-col items-center gap-[3px] px-1 text-center">
              <ShieldCheck
                size={15}
                strokeWidth={1.85}
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
              <span
                className="text-[11px] font-medium leading-tight"
                style={{ color: 'var(--text-muted)' }}
              >
                Age
              </span>
              <span
                className="text-[13px] font-bold leading-tight whitespace-nowrap"
                style={{ color: 'var(--text-primary)' }}
              >
                {detail.demographic}
              </span>
            </div>
          </div>

          {/* Desktop balanced Bento row combining Tier 2 + Tier 3; stacks vertically on mobile */}
          <div className="grid grid-cols-1 gap-[10px] lg:grid-cols-2">
            {/* Tier 2: 2-Column Side-by-Side Tiles (STATUS | READING) */}
            <div className="grid grid-cols-2 gap-[10px]">
              {/* Left Tile: STATUS */}
              <div
                className="rounded-[16px] px-[14px] py-[13px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'none',
                }}
              >
                <p
                  className="mb-[5px] text-[10px] font-bold uppercase leading-none tracking-[0.08em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Status
                </p>
                <p
                  className="flex items-center gap-1.5 text-[14px] font-bold leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-[6px] w-[6px] shrink-0 rounded-full"
                    style={{
                      backgroundColor: isOngoing ? '#22C55E' : 'var(--text-muted)',
                    }}
                  />
                  <span className="truncate">{detail.status}</span>
                </p>
                <p
                  className="mt-[2px] truncate text-[11.5px] font-medium leading-tight"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {scheduleLabel}
                </p>
              </div>

              {/* Right Tile: READING */}
              <div
                className="rounded-[16px] px-[14px] py-[13px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'none',
                }}
              >
                <p
                  className="mb-[5px] text-[10px] font-bold uppercase leading-none tracking-[0.08em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Reading
                </p>
                <p
                  className="flex items-center gap-1.5 text-[14px] font-bold leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <ReadingIcon
                    size={14}
                    strokeWidth={1.9}
                    className="shrink-0"
                    style={{ color: 'var(--text-primary)' }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{detail.readingMode}</span>
                </p>
                <p
                  className="mt-[2px] truncate text-[11.5px] font-medium leading-tight"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {detail.language} Edition
                </p>
              </div>
            </div>

            {/* Tier 3: Split Creator & Publisher Card (ZERO empty half!) */}
            {isSameCreator ? (
              <div
                className="grid grid-cols-2 items-center rounded-[16px] px-[14px] py-[13px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'none',
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5 pr-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[11.5px] font-extrabold"
                    style={{
                      backgroundColor: 'rgba(200, 138, 85, 0.14)',
                      color: '#C88A55',
                    }}
                  >
                    {getInitials(detail.author)}
                  </span>
                  <div className="min-w-0">
                    <p
                      className="truncate text-[13px] font-bold leading-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {detail.author}
                    </p>
                    <p
                      className="mt-[2px] truncate text-[11px] font-medium leading-none"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Story &amp; Art
                    </p>
                  </div>
                </div>

                <div
                  className="flex min-w-0 items-center gap-2.5 pl-[14px]"
                  style={{ borderLeft: '1px solid var(--border-subtle)' }}
                >
                  <Building2
                    size={16}
                    strokeWidth={1.85}
                    className="shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p
                      className="truncate text-[13px] font-bold leading-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {detail.publisher}
                    </p>
                    <p
                      className="mt-[2px] truncate text-[11px] font-medium leading-none"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Publisher
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="overflow-hidden rounded-[16px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'none',
                }}
              >
                <div className="grid grid-cols-2 items-center px-[14px] py-[11px]">
                  <div className="flex min-w-0 items-center gap-2.5 pr-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold"
                      style={{
                        backgroundColor: 'rgba(200, 138, 85, 0.14)',
                        color: '#C88A55',
                      }}
                    >
                      {getInitials(detail.author)}
                    </span>
                    <div className="min-w-0">
                      <p
                        className="truncate text-[12.5px] font-bold leading-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {detail.author}
                      </p>
                      <p
                        className="mt-[2px] truncate text-[11px] font-medium leading-none"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Story
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex min-w-0 items-center gap-2.5 pl-[14px]"
                    style={{ borderLeft: '1px solid var(--border-subtle)' }}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Palette size={14} strokeWidth={1.85} />
                    </span>
                    <div className="min-w-0">
                      <p
                        className="truncate text-[12.5px] font-bold leading-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {detail.artist}
                      </p>
                      <p
                        className="mt-[2px] truncate text-[11px] font-medium leading-none"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Art
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 px-[14px] py-[8px] text-[11.5px] font-medium"
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Building2 size={13} strokeWidth={1.85} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    Published by{' '}
                    <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {detail.publisher}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= 3. GENRES & THEMES — Open Canvas, 2 Distinct Rows ================= */}
      <section aria-labelledby="detail-genres-heading">
        <h3
          id="detail-genres-heading"
          className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
          style={{ color: '#C88A55' }}
        >
          Genres &amp; Themes
        </h3>

        <div className="flex flex-col gap-[10px]">
          {/* Row 1: Actionable Tappable Caramel-Outlined Genre Pills */}
          <div className="flex flex-wrap gap-2">
            {detail.genres.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => onSelectGenre(genre)}
                aria-label={`Explore more ${genre} titles`}
                className="inline-flex h-[30px] items-center gap-[5px] rounded-full px-[12px] text-[12px] font-semibold active:scale-[0.96] transition-transform hover:brightness-105"
                style={{
                  border: '1px solid rgba(200, 138, 85, 0.55)',
                  backgroundColor: 'rgba(200, 138, 85, 0.06)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>{genre}</span>
                <ArrowUpRight
                  size={11}
                  strokeWidth={2.4}
                  style={{ color: '#C88A55' }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>

          {/* Row 2: Non-Interactive #Theme Soft Borderless Chips */}
          <div className="flex flex-wrap gap-[7px]">
            {detail.themes.map((themeItem) => (
              <span
                key={themeItem}
                className="inline-flex h-[28px] items-center rounded-full border-none px-[11px] text-[11.5px] font-medium"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {formatThemeTag(themeItem)}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ================= 4. ALSO KNOWN AS — Quiet Hairline List + One-Tap Copy ================= */}
      <section aria-labelledby="detail-alt-heading">
        <h3
          id="detail-alt-heading"
          className="mb-[10px] text-[10.5px] font-bold uppercase tracking-[0.14em]"
          style={{ color: '#C88A55' }}
        >
          Also Known As
        </h3>

        <ul className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
          {detail.altTitles.map((title) => {
            const lang = detectAltTitleLang(title);
            const isCopied = copiedTitle === title;

            return (
              <li
                key={title}
                className="flex items-center gap-3 py-[10px]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-[22px] min-w-[26px] shrink-0 items-center justify-center rounded-[6px] px-1 text-[10px] font-bold leading-none"
                  style={{
                    backgroundColor: 'rgba(200, 138, 85, 0.13)',
                    color: '#C88A55',
                  }}
                >
                  {lang}
                </span>

                <span
                  className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug break-words"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {title}
                </span>

                <button
                  type="button"
                  onClick={() => void handleCopy(title)}
                  aria-label={isCopied ? `Copied ${title}` : `Copy ${title}`}
                  className="inline-flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] transition-colors hover:text-[#C88A55]"
                  style={{ color: isCopied ? '#C88A55' : 'var(--text-muted)' }}
                >
                  {isCopied ? (
                    <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                  ) : (
                    <Copy size={14.5} strokeWidth={1.9} aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
