import { useMemo, useState } from 'react';
import {
  ArrowDown,
  Eye,
  PenLine,
  ShieldAlert,
  Star,
  ThumbsUp,
} from 'lucide-react';
import type { MangaReview, MangaSeriesDetail } from '../../types/manga';
import {
  computeAverageRating,
  getInitials,
  sortReviews,
} from '../../utils/detailHelpers';

interface DetailReviewsTabProps {
  detail: MangaSeriesDetail;
  userReviews: MangaReview[];
  helpfulReviewIds: string[];
  allowPublicReviews?: boolean;
  onAddReview: (payload: { rating: number; body: string; hasSpoiler: boolean }) => void;
  onToggleHelpful: (reviewId: string) => void;
}

export function DetailReviewsTab({
  detail,
  userReviews,
  helpfulReviewIds,
  allowPublicReviews = true,
  onAddReview,
  onToggleHelpful,
}: DetailReviewsTabProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftRating, setDraftRating] = useState(5);
  const [draftBody, setDraftBody] = useState('');
  const [draftSpoiler, setDraftSpoiler] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'helpful' | 'newest'>('helpful');
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  const allReviews = useMemo(
    () => sortReviews([...userReviews, ...detail.reviews], helpfulReviewIds, sortBy),
    [userReviews, detail.reviews, helpfulReviewIds, sortBy]
  );

  const ratingSummary = useMemo(
    () => computeAverageRating(detail.rating, detail.ratingCount, userReviews),
    [detail.rating, detail.ratingCount, userReviews]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allowPublicReviews) {
      return;
    }
    if (draftBody.trim().length < 8) {
      setDraftError('Please write at least a short sentence (8+ characters).');
      return;
    }
    onAddReview({
      rating: draftRating,
      body: draftBody,
      hasSpoiler: draftSpoiler,
    });
    setDraftBody('');
    setDraftRating(5);
    setDraftSpoiler(false);
    setDraftError(null);
    setComposerOpen(false);
    setSortBy('newest');
  };

  return (
    <div className="space-y-5">
      {/* Rating Summary Card */}
      <div
        className="rounded-[20px] p-4 sm:p-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* 2-Column Upper Summary: Score Block + 5 Breakdown Bars */}
        <div className="flex items-center gap-5">
          <div className="min-w-[104px] shrink-0 pr-4 border-r border-[var(--border-subtle)] sm:min-w-[126px] sm:pr-5">
            <p
              className="text-[40px] font-extrabold leading-none tracking-[-0.04em] tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {ratingSummary.average.toFixed(1)}
            </p>
            <div className="mt-2 flex items-center gap-0.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={13}
                  strokeWidth={1.8}
                  fill={star <= Math.round(ratingSummary.average) ? '#C88A55' : 'none'}
                  stroke="#C88A55"
                />
              ))}
            </div>
            <p
              className="mt-1.5 text-[11.5px] font-medium tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {ratingSummary.totalLabel} Ratings
            </p>
          </div>

          {/* 5★..1★ Distribution Bars */}
          <div className="min-w-0 flex-1 space-y-2">
            {detail.ratingBreakdown.map((row) => (
              <div key={row.stars} className="flex items-center gap-2 text-[11.5px] tabular-nums sm:gap-2.5">
                <span
                  className="inline-flex w-[22px] items-center justify-end gap-0.5 font-semibold shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {row.stars}
                  <Star size={10} fill="#C88A55" stroke="#C88A55" aria-hidden="true" />
                </span>
                <div
                  className="h-[6px] flex-1 overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                  aria-hidden="true"
                >
                  <div
                    className="koma-rating-bar h-full rounded-full"
                    style={{
                      width: `${row.percent}%`,
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                </div>
                <span
                  className="w-[30px] text-right font-medium shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {row.percent}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Full-Width Subtle Outlined Write a Review Button (hidden when paused) */}
        {allowPublicReviews ? (
          <button
            type="button"
            onClick={() => setComposerOpen((prev) => !prev)}
            className="mt-4 inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-full bg-transparent text-[13px] font-semibold hover:border-[#C88A55] active:scale-[0.985]"
            style={{
              color: 'var(--text-primary)',
              border: '1px solid var(--border-strong)',
              transition: 'border-color 180ms ease, color 180ms ease, transform 140ms ease',
            }}
          >
            <PenLine size={14} strokeWidth={2} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span>{composerOpen ? 'Cancel' : 'Write a Review'}</span>
          </button>
        ) : (
          <p
            className="mt-4 text-center text-[12px] font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Public reviews are currently paused.
          </p>
        )}

        {/* Collapsible Inline Composer */}
        {allowPublicReviews && composerOpen && (
          <form
            onSubmit={handleSubmit}
            className="koma-chapter-search-enter mt-5 border-t pt-4"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className="text-[12px] font-bold uppercase tracking-[0.1em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Your Rating
              </span>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="Select star rating">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= draftRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={draftRating === star}
                      aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                      onClick={() => setDraftRating(star)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-transparent border-none active:scale-90 transition-transform"
                    >
                      <Star
                        size={20}
                        strokeWidth={1.8}
                        fill={active ? '#C88A55' : 'none'}
                        stroke={active ? '#C88A55' : 'var(--text-muted)'}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              value={draftBody}
              onChange={(e) => {
                setDraftBody(e.target.value);
                if (draftError) {
                  setDraftError(null);
                }
              }}
              rows={3}
              placeholder="Share what stood out about the story, pacing, or art…"
              aria-label="Review text"
              className="mt-3 w-full resize-none rounded-[14px] p-3.5 text-[13.5px] leading-relaxed outline-none placeholder:text-[var(--text-muted)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            />

            {draftError && (
              <p className="mt-1.5 text-[12px] font-medium" style={{ color: 'var(--accent)' }}>
                {draftError}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                aria-pressed={draftSpoiler}
                onClick={() => setDraftSpoiler((prev) => !prev)}
                className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold active:scale-[0.96]"
                style={{
                  backgroundColor: draftSpoiler ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  color: draftSpoiler ? 'var(--accent)' : 'var(--text-secondary)',
                  border: draftSpoiler
                    ? '1px solid rgba(200, 138, 85, 0.35)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                <ShieldAlert size={13.5} strokeWidth={2} aria-hidden="true" />
                <span>Contains Spoilers</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(false);
                    setDraftError(null);
                  }}
                  className="inline-flex h-[38px] items-center rounded-full px-4 text-[12.5px] font-semibold bg-transparent"
                  style={{
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-[38px] items-center rounded-full px-5 text-[12.5px] font-bold active:scale-[0.96]"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: '#141413',
                  }}
                >
                  Post Review
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Reviews Count + Sort Toggle */}
      <div className="flex items-center justify-between gap-3">
        <p
          className="text-[13.5px] font-bold tabular-nums"
          style={{ color: 'var(--text-primary)' }}
        >
          {allReviews.length} {allReviews.length === 1 ? 'Review' : 'Reviews'}
        </p>

        <button
          type="button"
          onClick={() => setSortBy((prev) => (prev === 'helpful' ? 'newest' : 'helpful'))}
          aria-label={`Sort reviews, currently ${sortBy === 'helpful' ? 'most helpful' : 'newest'}`}
          className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold active:scale-[0.96]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <span>{sortBy === 'helpful' ? 'Most Helpful' : 'Newest'}</span>
          <ArrowDown
            size={13}
            strokeWidth={2.2}
            style={{ color: 'var(--accent)' }}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Review Cards */}
      <div className="space-y-3">
        {allReviews.map((review) => {
          const isHelpful = helpfulReviewIds.includes(review.id);
          const count = review.helpfulCount + (isHelpful ? 1 : 0);
          const isHiddenSpoiler = review.hasSpoiler && !revealedSpoilers[review.id];

          return (
            <article
              key={review.id}
              className="rounded-[18px] p-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[11.5px] font-extrabold"
                    style={{
                      backgroundColor: review.isUserReview
                        ? 'var(--accent-soft)'
                        : 'var(--bg-subtle)',
                      color: review.isUserReview
                        ? 'var(--accent)'
                        : 'var(--text-primary)',
                    }}
                  >
                    {getInitials(review.author)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p
                        className="truncate text-[13.5px] font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {review.author}
                      </p>
                      {review.isUserReview && (
                        <span
                          className="rounded-full px-1.5 py-[2px] text-[9.5px] font-bold leading-none"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent)',
                          }}
                        >
                          You
                        </span>
                      )}
                    </div>
                    <p
                      className="text-[11px] font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {review.dateLabel}
                    </p>
                  </div>
                </div>

                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-bold tabular-nums shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Star size={11} fill="#C88A55" stroke="#C88A55" aria-hidden="true" />
                  {review.rating.toFixed(1)}
                </span>
              </div>

              {/* Body with Spoiler Shield */}
              <div className="relative mt-3">
                <p
                  className={`text-[13.5px] leading-[1.6] transition-[filter,opacity] duration-200 ${
                    isHiddenSpoiler ? 'select-none blur-[6px] opacity-55' : ''
                  }`}
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden={isHiddenSpoiler}
                >
                  {review.body}
                </p>

                {isHiddenSpoiler && (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedSpoilers((prev) => ({ ...prev, [review.id]: true }))
                    }
                    className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-[12px] bg-transparent border-none text-[12.5px] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-strong)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <Eye size={13.5} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                      <span>Spoiler — Tap to reveal</span>
                    </span>
                  </button>
                )}
              </div>

              {/* Footer — Helpful Toggle */}
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  aria-pressed={isHelpful}
                  onClick={() => onToggleHelpful(review.id)}
                  className="inline-flex h-[32px] items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold tabular-nums active:scale-[0.95]"
                  style={{
                    backgroundColor: isHelpful ? 'var(--accent-soft)' : 'transparent',
                    color: isHelpful ? 'var(--accent)' : 'var(--text-muted)',
                    border: isHelpful
                      ? '1px solid rgba(200, 138, 85, 0.34)'
                      : '1px solid var(--border-subtle)',
                    transition: 'background-color 180ms ease, color 180ms ease, border-color 180ms ease',
                  }}
                >
                  <ThumbsUp
                    size={12.5}
                    strokeWidth={2}
                    fill={isHelpful ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                  <span>Helpful ({count})</span>
                </button>

                {review.hasSpoiler && !isHiddenSpoiler && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <ShieldAlert size={12} aria-hidden="true" />
                    Spoiler shown
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
