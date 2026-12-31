import { type CSSProperties, useState } from 'react';
import { Play } from 'lucide-react';
import { useRevealOnce } from '../../hooks/useRevealOnce';
import type { ContinueReadingItem } from '../../types/manga';
import { computeProgressPercent } from '../../utils/catalogHelpers';

interface ContinueReadingProps {
  items: ContinueReadingItem[];
  onSelectSeries: (id: string) => void;
}

export function ContinueReading({
  items,
  onSelectSeries,
}: ContinueReadingProps) {
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});
  const { ref, isVisible } = useRevealOnce<HTMLElement>(0.12);

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      ref={ref}
      id="continue-reading-section"
      aria-labelledby="continue-reading-heading"
      data-visible={isVisible ? 'true' : 'false'}
      className="koma-reveal mx-auto w-full max-w-[1380px] pt-8 sm:pt-10 lg:pt-12"
    >
      {/* Open-canvas heading block (ZERO outer wrapper card) */}
      <div className="px-4 sm:px-6 lg:px-8">
        <p
          className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.14em] leading-none"
          style={{ color: 'var(--accent)' }}
        >
          RESUME
        </p>
        <h2
          id="continue-reading-heading"
          className="mt-1.5 text-[22px] lg:text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em]"
          style={{ color: 'var(--text-primary)' }}
        >
          Continue Reading
        </h2>
        <p
          className="mt-1 text-[13px] font-normal leading-[1.45]"
          style={{ color: 'var(--text-secondary)' }}
        >
          Pick up right where you paused.
        </p>
      </div>

      {/* Horizontal swipeable row on mobile / 3-column grid on desktop */}
      <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto snap-x snap-mandatory px-4 pb-1 sm:px-6 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-8">
        {items.map((item, idx) => {
          const pct = computeProgressPercent(item.readPages, item.totalPages);
          const isLoaded = Boolean(loadedMap[item.id]);
          const progressStyle = {
            '--progress-scale': `${pct / 100}`,
            backgroundColor: 'var(--accent)',
            transitionDelay: `${140 + idx * 70}ms`,
          } as CSSProperties;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSeries(item.id)}
              className="snap-start flex w-[292px] shrink-0 lg:w-full items-stretch gap-3 rounded-[18px] p-[12px] text-left border border-[var(--border-subtle)] hover:border-[var(--border-strong)] active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                boxShadow: 'var(--shadow-card)',
                transition:
                  'background-color 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Portrait thumbnail */}
              <div
                className="relative h-[96px] w-[68px] shrink-0 overflow-hidden rounded-[12px]"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                {!isLoaded && (
                  <div
                    className="absolute inset-0 koma-skeleton"
                    aria-hidden="true"
                  />
                )}
                <img
                  src={item.cover}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onLoad={() =>
                    setLoadedMap((prev) =>
                      prev[item.id] ? prev : { ...prev, [item.id]: true }
                    )
                  }
                  className="h-full w-full object-cover object-[center_20%] transition-opacity duration-300"
                  style={{ opacity: isLoaded ? 1 : 0 }}
                />
              </div>

              {/* Card details */}
              <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                <div>
                  <h3
                    className="text-[14.5px] font-bold leading-[1.22] tracking-[-0.015em] truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.title}
                  </h3>
                  <div
                    className="mt-1 flex items-center justify-between gap-2 text-[11.5px] font-medium tabular-nums"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>{item.chapterLabel}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {item.lastReadLabel}
                    </span>
                  </div>
                </div>

                {/* Progress bar + page ratio (animates scaleX on reveal) */}
                <div className="mt-2 flex items-center gap-2">
                  <div
                    className="h-[3px] flex-1 overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                    aria-hidden="true"
                  >
                    <div
                      data-visible={isVisible ? 'true' : 'false'}
                      className="koma-progress-fill h-full w-full rounded-full"
                      style={progressStyle}
                    />
                  </div>
                  <span
                    className="text-[11px] font-medium tabular-nums shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {item.readPages}/{item.totalPages}
                  </span>
                </div>

                {/* Bottom row */}
                <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px]">
                  <span
                    className="font-medium truncate tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {item.statusNote}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0"
                    style={{ color: 'var(--accent)' }}
                  >
                    <Play
                      size={10}
                      fill="#C88A55"
                      stroke="#C88A55"
                      aria-hidden="true"
                    />
                    Resume
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
