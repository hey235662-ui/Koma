import { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import type { MangaChapter, ReaderCanvas } from '../../types/manga';
import { READER_CANVAS_TOKENS } from '../../utils/readerHelpers';

interface ReaderEndCardProps {
  chapter: MangaChapter;
  nextChapter: MangaChapter | null;
  canvas: ReaderCanvas;
  savedRating: number;
  onRateChapter: (stars: number) => void;
  onNextChapter: () => void;
  onBackToSeries: () => void;
}

export function ReaderEndCard({
  chapter,
  nextChapter,
  canvas,
  savedRating,
  onRateChapter,
  onNextChapter,
  onBackToSeries,
}: ReaderEndCardProps) {
  const [popKey, setPopKey] = useState(0);
  const [justRated, setJustRated] = useState(false);

  const tokens = READER_CANVAS_TOKENS[canvas];

  const handleStarClick = (stars: number) => {
    setPopKey((k) => k + 1);
    setJustRated(true);
    onRateChapter(stars);
  };

  return (
    <div className="w-full px-4 py-10">
      <div
        className="mx-auto w-full max-w-[360px] rounded-[22px] px-[22px] py-[28px] text-center"
        style={{
          backgroundColor: tokens.surface,
          border: `1px solid ${tokens.border}`,
          boxShadow: tokens.isLight
            ? '0 16px 40px -20px rgba(20,20,19,0.16)'
            : '0 20px 44px -22px rgba(0,0,0,0.65)',
        }}
      >
        <p
          className="text-[10.5px] font-bold uppercase tracking-[0.16em] leading-none"
          style={{ color: '#C88A55' }}
        >
          Chapter Complete
        </p>

        <h2
          className="mt-1.5 text-[22px] font-extrabold leading-[1.15] tracking-[-0.025em]"
          style={{ color: tokens.text }}
        >
          Chapter {chapter.number}
        </h2>

        <p
          className="mt-1 text-[13.5px] font-medium leading-[1.4]"
          style={{ color: tokens.textSecondary }}
        >
          {chapter.title}
        </p>

        {!nextChapter && (
          <p
            className="mt-4 inline-flex items-center rounded-full px-3 py-1 text-[11.5px] font-semibold"
            style={{
              backgroundColor: tokens.surfaceMuted,
              color: tokens.textSecondary,
            }}
          >
            You&apos;ve reached the latest chapter
          </p>
        )}

        <div className="mt-[22px] flex flex-col gap-2.5">
          {nextChapter ? (
            <>
              <button
                type="button"
                onClick={onNextChapter}
                className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full border-none px-5 text-[14px] font-bold active:scale-[0.98]"
                style={{
                  backgroundColor: '#C88A55',
                  color: '#141413',
                  boxShadow: '0 10px 24px -10px rgba(200, 138, 85, 0.5)',
                  transition: 'transform 140ms ease, background-color 180ms ease',
                }}
              >
                <span>Next: Chapter {nextChapter.number}</span>
                <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onBackToSeries}
                className="inline-flex h-[46px] w-full items-center justify-center rounded-full bg-transparent px-5 text-[13.5px] font-semibold active:scale-[0.98]"
                style={{
                  color: tokens.text,
                  border: `1px solid ${tokens.borderStrong}`,
                  transition: 'transform 140ms ease, border-color 180ms ease',
                }}
              >
                Back to Series
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onBackToSeries}
              className="inline-flex h-[48px] w-full items-center justify-center rounded-full border-none px-5 text-[14px] font-bold active:scale-[0.98]"
              style={{
                backgroundColor: '#C88A55',
                color: '#141413',
                boxShadow: '0 10px 24px -10px rgba(200, 138, 85, 0.5)',
                transition: 'transform 140ms ease, background-color 180ms ease',
              }}
            >
              Back to Series
            </button>
          )}
        </div>

        {/* Interactive 5-Star Chapter Rating */}
        <div className="mt-5 flex flex-col items-center gap-2">
          <p
            className="text-[12px] font-medium"
            style={{ color: justRated ? '#C88A55' : tokens.textMuted }}
          >
            {justRated ? 'Thanks for rating!' : 'Rate this chapter'}
          </p>

          <div
            className="flex items-center justify-center gap-1.5"
            role="radiogroup"
            aria-label="Rate this chapter"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= savedRating;
              return (
                <button
                  key={`${star}-${filled ? popKey : 0}`}
                  type="button"
                  role="radio"
                  aria-checked={savedRating === star}
                  aria-label={`Rate ${star} star${star === 1 ? '' : 's'}`}
                  onClick={() => handleStarClick(star)}
                  className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-transparent border-none active:scale-[0.9] ${
                    filled && popKey > 0 ? 'koma-bookmark-pop' : ''
                  }`}
                >
                  <Star
                    size={21}
                    strokeWidth={1.8}
                    fill={filled ? '#C88A55' : 'none'}
                    stroke={filled ? '#C88A55' : tokens.textMuted}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
