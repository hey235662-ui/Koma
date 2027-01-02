export interface AppStoreReview {
  id: string;
  author: string;
  avatarInitials: string;
  rating: number;
  dateLabel: string;
  timestamp: number;
  deviceTag: string;
  body: string;
  helpfulCount: number;
  isUserReview?: boolean;
}

export interface RatingHistogramBar {
  stars: number;
  count: number;
  percent: number;
}

export interface AppRatingSummary {
  average: number;
  totalCount: number;
  bars: RatingHistogramBar[];
}

export interface ApkWaitlistEntry {
  email: string;
  submittedAt: string;
}

/**
 * Normalizes an array of user app store reviews.
 */
export function parseStoredAppReviews(raw: string | null): AppStoreReview[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: AppStoreReview[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.id !== 'string' || typeof rec.body !== 'string') continue;
      const ratingRaw = Number(rec.rating);
      const rating = Number.isFinite(ratingRaw)
        ? Math.max(1, Math.min(5, Math.round(ratingRaw)))
        : 5;
      const author =
        typeof rec.author === 'string' && rec.author.trim()
          ? rec.author.trim()
          : 'You';
      result.push({
        id: rec.id,
        author,
        avatarInitials:
          typeof rec.avatarInitials === 'string' && rec.avatarInitials.trim()
            ? rec.avatarInitials.trim().slice(0, 2).toUpperCase()
            : author.slice(0, 2).toUpperCase(),
        rating,
        dateLabel:
          typeof rec.dateLabel === 'string' && rec.dateLabel.trim()
            ? rec.dateLabel
            : 'Just now',
        timestamp: typeof rec.timestamp === 'number' ? rec.timestamp : Date.now(),
        deviceTag:
          typeof rec.deviceTag === 'string' && rec.deviceTag.trim()
            ? rec.deviceTag
            : 'Android Reader',
        body: rec.body.trim(),
        helpfulCount:
          typeof rec.helpfulCount === 'number' && rec.helpfulCount >= 0
            ? Math.round(rec.helpfulCount)
            : 0,
        isUserReview: Boolean(rec.isUserReview ?? true),
      });
    }
    return result;
  } catch {
    return [];
  }
}

export function parseHelpfulAppReviewIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0))
    );
  } catch {
    return [];
  }
}

export function parseApkWaitlist(raw: string | null): ApkWaitlistEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is ApkWaitlistEntry =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof (entry as Record<string, unknown>).email === 'string' &&
        typeof (entry as Record<string, unknown>).submittedAt === 'string'
    );
  } catch {
    return [];
  }
}

export function validateWaitlistEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

/**
 * Computes Play-Store-style 5->1 histogram and live average rating by blending
 * historical baseline ratings + visible reviews (so adding/editing/deleting a review
 * immediately updates both the average and percentage bars).
 */
export function computeAppRatingSummary(
  reviews: AppStoreReview[],
  baselineCounts: Record<1 | 2 | 3 | 4 | 5, number> = {
    5: 84,
    4: 11,
    3: 3,
    2: 1,
    1: 1,
  }
): AppRatingSummary {
  const counts: Record<number, number> = {
    5: Math.max(0, baselineCounts[5] ?? 0),
    4: Math.max(0, baselineCounts[4] ?? 0),
    3: Math.max(0, baselineCounts[3] ?? 0),
    2: Math.max(0, baselineCounts[2] ?? 0),
    1: Math.max(0, baselineCounts[1] ?? 0),
  };

  for (const rev of reviews) {
    const stars = Math.max(1, Math.min(5, Math.round(rev.rating)));
    counts[stars] = (counts[stars] ?? 0) + 1;
  }

  const totalCount = counts[5] + counts[4] + counts[3] + counts[2] + counts[1];
  const weightedSum =
    counts[5] * 5 + counts[4] * 4 + counts[3] * 3 + counts[2] * 2 + counts[1] * 1;
  const average =
    totalCount > 0 ? Number((weightedSum / totalCount).toFixed(1)) : 4.9;

  const bars: RatingHistogramBar[] = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars],
    percent: totalCount > 0 ? Math.round((counts[stars] / totalCount) * 100) : 0,
  }));

  return {
    average,
    totalCount,
    bars,
  };
}

export function upsertUserAppReview(
  existingUserReviews: AppStoreReview[],
  input: {
    id?: string;
    author: string;
    rating: number;
    body: string;
    deviceTag?: string;
  },
  now = Date.now()
): { nextReviews: AppStoreReview[]; saved: AppStoreReview } {
  const cleanBody = input.body.trim();
  const cleanAuthor = input.author.trim() || 'You';
  const initials = cleanAuthor
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'YO';
  const safeRating = Math.max(1, Math.min(5, Math.round(input.rating)));

  if (input.id) {
    const found = existingUserReviews.find((r) => r.id === input.id);
    if (found) {
      const updated: AppStoreReview = {
        ...found,
        author: cleanAuthor,
        avatarInitials: initials,
        rating: safeRating,
        body: cleanBody,
        dateLabel: 'Edited just now',
        timestamp: now,
      };
      return {
        nextReviews: existingUserReviews.map((r) => (r.id === input.id ? updated : r)),
        saved: updated,
      };
    }
  }

  const created: AppStoreReview = {
    id: `app-rev-${now}`,
    author: cleanAuthor,
    avatarInitials: initials,
    rating: safeRating,
    dateLabel: 'Just now',
    timestamp: now,
    deviceTag: input.deviceTag?.trim() || 'Android 14 · Mobile',
    body: cleanBody,
    helpfulCount: 0,
    isUserReview: true,
  };

  return {
    nextReviews: [created, ...existingUserReviews],
    saved: created,
  };
}

export function deleteUserAppReview(
  existingUserReviews: AppStoreReview[],
  reviewId: string
): AppStoreReview[] {
  return existingUserReviews.filter((r) => r.id !== reviewId);
}
