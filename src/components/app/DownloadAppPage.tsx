import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BellRing,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  Share2,
  Smartphone,
  Star,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import {
  type ApkWaitlistEntry,
  type AppStoreReview,
  computeAppRatingSummary,
  deleteUserAppReview,
  upsertUserAppReview,
  validateWaitlistEmail,
} from '../../data/appStore';
import { type AppReleaseBundle, komaApi } from '../../services/komaApi';

interface AppPreviewFrame {
  id: string;
  label: string;
  coverSrc: string;
}

function AppScreenshotPreviewCard({
  frame,
  size = 'thumb',
}: {
  frame: AppPreviewFrame;
  size?: 'thumb' | 'lightbox';
}) {
  const isLarge = size === 'lightbox';
  return (
    <div
      className={`relative overflow-hidden rounded-2xl select-none ${
        isLarge
          ? 'w-[280px] sm:w-[310px] aspect-[9/16]'
          : 'w-[172px] sm:w-full aspect-[9/16]'
      }`}
    >
      {/* Full-Bleed Portrait Preview */}
      {frame.coverSrc ? (
        <img
          src={frame.coverSrc}
          alt={`${frame.label} screen preview`}
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          {frame.label}
        </div>
      )}

      {/* Soft Top Gradient Scrim (~28% height) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-black/55 via-black/20 to-transparent"
      />

      {/* Top-Left Minimal Page Label */}
      <span className="pointer-events-none absolute top-3 left-3.5 text-xs font-semibold tracking-wide text-white">
        {frame.label}
      </span>
    </div>
  );
}

export function DownloadAppPage() {
  const {
    goBack,
    currentUser,
    catalog,
    heroSlides,
    presets,
    siteControls,
    openLegalSupportPage,
    showToast,
    acquireOverlayLock,
  } = useKoma();

  const [releaseBundle, setReleaseBundle] = useState<AppReleaseBundle | null>(null);
  const [isLoadingRelease, setIsLoadingRelease] = useState(true);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [isHeaderStuck, setIsHeaderStuck] = useState(false);
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState(currentUser?.email ?? '');
  const [waitlistError, setWaitlistError] = useState('');
  const [isSubmittingWaitlist, setIsSubmittingWaitlist] = useState(false);
  const [waitlistEntries, setWaitlistEntries] = useState<ApkWaitlistEntry[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [userReviews, setUserReviews] = useState<AppStoreReview[]>([]);
  const [helpfulIds, setHelpfulIds] = useState<string[]>([]);

  // Play-Store "Rate this app" composer state
  const [draftRating, setDraftRating] = useState<number>(0);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [draftAuthor, setDraftAuthor] = useState(currentUser?.name ?? '');
  const [draftBody, setDraftBody] = useState('');
  const [isSavingReview, setIsSavingReview] = useState(false);

  // Hydrate APK release metadata & reviews from Koma Cloud / Demo Store
  useEffect(() => {
    let cancelled = false;
    setIsLoadingRelease(true);
    setReleaseError(null);

    komaApi
      .getAppRelease()
      .then((bundle) => {
        if (cancelled) return;
        setReleaseBundle(bundle);
        setUserReviews(bundle.userReviews);
        setHelpfulIds(bundle.helpfulReviewIds);
        setWaitlistEntries(bundle.waitlist);
      })
      .catch((err) => {
        if (cancelled) return;
        setReleaseBundle(null);
        setReleaseError(
          err instanceof Error
            ? err.message
            : 'Unable to load Android release details right now.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingRelease(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const release = releaseBundle?.release ?? null;
  const seededReviews = useMemo(
    () => releaseBundle?.seededReviews ?? [],
    [releaseBundle]
  );
  const baselineCounts = useMemo(
    () =>
      release?.baselineCounts ?? {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0,
      },
    [release]
  );

  const bannerSrc =
    presets.profileBanners[1]?.src || presets.defaultProfileBanner || '';

  const previewFrames = useMemo<AppPreviewFrame[]>(() => {
    if (release?.screenshots && release.screenshots.length > 0) {
      return release.screenshots.map((shot) => ({
        id: shot.id,
        label: shot.label,
        coverSrc: shot.src,
      }));
    }
    return [
      {
        id: 'prev-home',
        label: 'Home',
        coverSrc: heroSlides[0]?.mobileBanner ?? catalog[0]?.cover ?? '',
      },
      {
        id: 'prev-explore',
        label: 'Explore',
        coverSrc: catalog[1]?.cover ?? '',
      },
      {
        id: 'prev-reader',
        label: 'Reader',
        coverSrc: catalog[2]?.cover ?? '',
      },
      {
        id: 'prev-library',
        label: 'Library',
        coverSrc: catalog[3]?.cover ?? '',
      },
      {
        id: 'prev-offline',
        label: 'Offline',
        coverSrc: catalog[4]?.cover ?? heroSlides[1]?.mobileBanner ?? '',
      },
    ];
  }, [release, heroSlides, catalog]);

  useEffect(() => {
    const onScroll = () => setIsHeaderStuck(window.scrollY > 72);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (lightboxIndex === null && !isWaitlistOpen) return;
    const releaseLock = acquireOverlayLock();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
        setIsWaitlistOpen(false);
      } else if (lightboxIndex !== null && e.key === 'ArrowRight') {
        setLightboxIndex((idx) =>
          idx === null || previewFrames.length === 0
            ? null
            : (idx + 1) % previewFrames.length
        );
      } else if (lightboxIndex !== null && e.key === 'ArrowLeft') {
        setLightboxIndex((idx) =>
          idx === null || previewFrames.length === 0
            ? null
            : (idx - 1 + previewFrames.length) % previewFrames.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      releaseLock();
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxIndex, isWaitlistOpen, acquireOverlayLock, previewFrames.length]);

  const allReviews = useMemo(
    () => [...userReviews, ...seededReviews],
    [userReviews, seededReviews]
  );

  const ratingSummary = useMemo(
    () => computeAppRatingSummary(allReviews, baselineCounts),
    [allReviews, baselineCounts]
  );

  const alreadyJoinedWaitlist = waitlistEntries.length > 0;

  const handleDownloadApkClick = () => {
    if (!release) return;
    if (release.hasDirectApk) {
      if (!siteControls.allowDownloads) {
        showToast('Downloads are currently paused.', { variant: 'warning' });
        return;
      }
      const anchor = document.createElement('a');
      anchor.href = release.apkUrl;
      anchor.download = `koma-reader-v${release.version}.apk`;
      anchor.rel = 'noopener';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      showToast(`Downloading Koma v${release.version} APK`, {
        variant: 'success',
      });
      return;
    }
    setWaitlistError('');
    setIsWaitlistOpen(true);
  };

  const handleWaitlistSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingWaitlist) return;
    const trimmed = waitlistEmail.trim();
    if (!validateWaitlistEmail(trimmed)) {
      setWaitlistError('Please enter a valid email address.');
      return;
    }
    setWaitlistError('');
    setIsSubmittingWaitlist(true);
    try {
      const updated = await komaApi.submitApkWaitlist(trimmed);
      setWaitlistEntries(updated);
      setIsWaitlistOpen(false);
      showToast('Added to Android release waitlist', { variant: 'information' });
    } catch (err) {
      setWaitlistError(
        err instanceof Error
          ? err.message
          : 'Could not join waitlist right now. Please try again.'
      );
    } finally {
      setIsSubmittingWaitlist(false);
    }
  };

  const handleSharePage = async () => {
    const shareUrl = `${window.location.origin}/download-app`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Koma for Android — Calm Manga Reader',
          text: 'Download Koma for Android with offline chapters and AMOLED dark mode.',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
    showToast('Download link copied to clipboard', { variant: 'success' });
  };

  const handleSelectStarRating = (stars: number) => {
    if (!siteControls.allowPublicReviews) {
      showToast('Public reviews are currently paused.', { variant: 'warning' });
      return;
    }
    setDraftRating(stars);
    setEditingReviewId(null);
    if (!draftAuthor && currentUser?.name) {
      setDraftAuthor(currentUser.name);
    }
    setIsComposerOpen(true);
  };

  const handlePostReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!siteControls.allowPublicReviews || isSavingReview) return;
    if (draftRating < 1 || !draftBody.trim()) return;
    const { nextReviews } = upsertUserAppReview(userReviews, {
      id: editingReviewId ?? undefined,
      author: draftAuthor.trim() || currentUser?.name || 'You',
      rating: draftRating,
      body: draftBody,
    });
    const prevReviews = userReviews;
    setIsSavingReview(true);
    setUserReviews(nextReviews);
    try {
      await komaApi.setUserAppReviews(nextReviews);
      setIsComposerOpen(false);
      setEditingReviewId(null);
      setDraftBody('');
      showToast(editingReviewId ? 'Review updated' : 'Thanks for rating Koma', {
        variant: 'success',
      });
    } catch {
      setUserReviews(prevReviews);
      showToast('Could not save review right now', { variant: 'error' });
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleEditReview = (review: AppStoreReview) => {
    if (!siteControls.allowPublicReviews) return;
    setEditingReviewId(review.id);
    setDraftRating(review.rating);
    setDraftAuthor(review.author);
    setDraftBody(review.body);
    setIsComposerOpen(true);
  };

  const handleDeleteReview = async (reviewId: string) => {
    const prevReviews = userReviews;
    const nextReviews = deleteUserAppReview(prevReviews, reviewId);
    setUserReviews(nextReviews);
    if (editingReviewId === reviewId) {
      setIsComposerOpen(false);
      setEditingReviewId(null);
      setDraftBody('');
    }
    try {
      await komaApi.setUserAppReviews(nextReviews);
      showToast('Review removed', { variant: 'removed' });
    } catch {
      setUserReviews(prevReviews);
      showToast('Could not remove review right now', { variant: 'error' });
    }
  };

  const toggleHelpful = async (reviewId: string) => {
    const prevIds = helpfulIds;
    const nextIds = prevIds.includes(reviewId)
      ? prevIds.filter((id) => id !== reviewId)
      : [...prevIds, reviewId];
    setHelpfulIds(nextIds);
    try {
      await komaApi.setHelpfulAppReviewIds(nextIds);
    } catch {
      setHelpfulIds(prevIds);
      showToast('Could not update helpful vote', { variant: 'warning' });
    }
  };

  const activeLightboxFrame =
    lightboxIndex !== null ? previewFrames[lightboxIndex] ?? null : null;

  return (
    <div
      className="koma-page-enter min-h-dvh w-full pb-16 lg:pt-[64px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Profile-Style Seamless Banner + Gradient Dissolve */}
      <div className="relative w-full">
        {/* Top Floating / Sticky Actions */}
        <header
          className="fixed inset-x-0 top-0 z-30 lg:absolute"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            backgroundColor: isHeaderStuck
              ? 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)'
              : 'transparent',
            backdropFilter: isHeaderStuck ? 'blur(18px)' : 'none',
            WebkitBackdropFilter: isHeaderStuck ? 'blur(18px)' : 'none',
            transition: 'background-color 220ms ease',
          }}
        >
          <div className="mx-auto flex h-[56px] w-full max-w-[960px] items-center justify-between px-4 sm:px-6">
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="koma-profile-edit-btn inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:scale-[0.93]"
            >
              <ArrowLeft size={17.5} strokeWidth={2.1} aria-hidden="true" />
            </button>

            <div className="min-w-0 px-3 text-center">
              {isHeaderStuck && (
                <p
                  className="truncate text-[15px] font-bold tracking-[-0.015em] transition-opacity duration-200 lg:hidden"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {release?.appName ?? 'Koma'}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSharePage}
              aria-label="Share Koma app download page"
              className="koma-profile-edit-btn inline-flex h-[38px] w-[38px] items-center justify-center rounded-full active:scale-[0.93]"
            >
              <Share2 size={16.5} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Full-Bleed Atmospheric Banner with Profile Veil + Gradient Fade */}
        <div className="relative h-[calc(168px+env(safe-area-inset-top))] w-full overflow-hidden lg:h-[224px]">
          {bannerSrc ? (
            <img
              src={bannerSrc}
              alt=""
              draggable={false}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center select-none"
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-full w-full"
              style={{
                background:
                  'radial-gradient(circle at 28% 25%, rgba(200, 138, 85, 0.28), rgba(20, 20, 19, 0.85))',
              }}
            />
          )}
          <div
            aria-hidden="true"
            className="koma-profile-banner-veil pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="koma-profile-banner-fade pointer-events-none absolute inset-x-0 top-0"
            style={{ bottom: '-2px' }}
          />
        </div>
      </div>

      {isLoadingRelease ? (
        <div className="mx-auto flex w-full max-w-[960px] flex-col items-center justify-center px-4 py-20 text-center">
          <Loader2
            size={24}
            className="koma-spinner"
            style={{ color: '#C88A55' }}
            aria-hidden="true"
          />
          <p
            className="mt-3 text-[13.5px] font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            Loading Android release…
          </p>
        </div>
      ) : releaseError || !release ? (
        <div className="mx-auto w-full max-w-[520px] px-4 py-16 text-center">
          <h1
            className="text-[22px] font-extrabold tracking-[-0.02em]"
            style={{ color: 'var(--text-primary)' }}
          >
            Unable to load Android app release
          </h1>
          <p
            className="mt-2 text-[14px] leading-[1.6]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {releaseError ?? 'Release information is temporarily unavailable.'}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-6 inline-flex h-[42px] items-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
            style={{ backgroundColor: '#C88A55', color: '#141413' }}
          >
            <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-[960px] px-4 sm:px-6">
          {/* Responsive Editorial Grid: Hero (left) + Release Highlights */}
          <div className="relative z-[2] -mt-[42px] grid grid-cols-1 gap-x-12 sm:-mt-[48px] lg:grid-cols-[1fr_340px] lg:items-end">
            {/* 1–3. Overlapping App Identity + Metrics + Primary CTA */}
            <div className="order-1 min-w-0">
              <section
                aria-label="Koma Android App Summary"
                className="flex items-end gap-4 sm:gap-5"
              >
                <div
                  aria-hidden="true"
                  className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[20px] sm:h-[78px] sm:w-[78px]"
                  style={{
                    background:
                      'linear-gradient(145deg, #1E1D1B 0%, #0E0E0D 100%)',
                    border: '1.5px solid rgba(200, 138, 85, 0.5)',
                    boxShadow: '0 14px 32px -12px rgba(0, 0, 0, 0.55)',
                  }}
                >
                  <svg
                    width="34"
                    height="34"
                    viewBox="0 0 14 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
                      stroke="#C88A55"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div className="min-w-0 flex-1 pb-0.5">
                  <h1
                    className="text-[24px] font-extrabold leading-[1.15] tracking-[-0.025em] sm:text-[28px]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.appName}
                  </h1>
                  <p
                    className="mt-1 text-[13.5px] font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {release.developerName} · Official APK · v{release.version}
                  </p>
                </div>
              </section>

              {/* Airy 3-Column Metrics Strip */}
              <section
                aria-label="App store metrics"
                className="mt-6 grid grid-cols-3 gap-4 py-1 text-center sm:max-w-[500px]"
              >
                <div>
                  <p
                    className="inline-flex items-center justify-center gap-1 text-[16px] font-extrabold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span>{ratingSummary.average.toFixed(1)}</span>
                    <Star
                      size={13.5}
                      fill="#C88A55"
                      stroke="#C88A55"
                      aria-hidden="true"
                    />
                  </p>
                  <p
                    className="mt-1 text-[11.5px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {ratingSummary.totalCount} reviews
                  </p>
                </div>

                <div>
                  <p
                    className="text-[16px] font-extrabold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.sizeLabel}
                  </p>
                  <p
                    className="mt-1 text-[11.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Size
                  </p>
                </div>

                <div>
                  <p
                    className="text-[16px] font-extrabold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.downloadsLabel}
                  </p>
                  <p
                    className="mt-1 text-[11.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Downloads
                  </p>
                </div>
              </section>

              {/* Primary APK CTA + Single Quiet Row */}
              <section className="mt-6 sm:max-w-[500px]">
                <button
                  type="button"
                  onClick={handleDownloadApkClick}
                  className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full border-none px-6 text-[14.5px] font-bold transition-colors active:scale-[0.985]"
                  style={
                    alreadyJoinedWaitlist && !release.hasDirectApk
                      ? {
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                        }
                      : {
                          backgroundColor: '#C88A55',
                          color: '#141413',
                          boxShadow: '0 14px 30px -12px rgba(200, 138, 85, 0.5)',
                        }
                  }
                >
                  {alreadyJoinedWaitlist && !release.hasDirectApk ? (
                    <>
                      <Check
                        size={16.5}
                        strokeWidth={2.3}
                        style={{ color: '#C88A55' }}
                        aria-hidden="true"
                      />
                      <span>Download APK · v{release.version} · Alert On</span>
                    </>
                  ) : (
                    <>
                      <Download size={17} strokeWidth={2.2} aria-hidden="true" />
                      <span>Download APK · v{release.version}</span>
                    </>
                  )}
                </button>

                <div
                  className="mt-3 flex items-center justify-between text-xs"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>{release.minAndroid} · Ad-Free</span>

                  <button
                    type="button"
                    aria-expanded={isInstallGuideOpen}
                    onClick={() => setIsInstallGuideOpen((v) => !v)}
                    className="inline-flex min-h-[36px] items-center gap-1 border-none bg-transparent p-0 text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>Install guide</span>
                    <ChevronDown
                      size={14}
                      strokeWidth={2}
                      style={{
                        transform: isInstallGuideOpen
                          ? 'rotate(180deg)'
                          : 'rotate(0deg)',
                        transition: 'transform 200ms ease',
                      }}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {isInstallGuideOpen && release.installSteps.length > 0 && (
                  <ol className="mt-4 space-y-3.5">
                    {release.installSteps.map((stepText, idx) => (
                      <li key={`${idx}-${stepText.slice(0, 16)}`} className="flex items-start gap-3">
                        <span
                          className="inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full text-[11.5px] font-extrabold tabular-nums"
                          style={{
                            backgroundColor: 'rgba(200, 138, 85, 0.16)',
                            color: '#C88A55',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <p
                          className="text-[13px] leading-[1.55]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {stepText}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>

            {/* 3B. Clean Release Highlights Companion */}
            {release.releaseHighlights.length > 0 && (
              <aside
                aria-label={`What is new in version ${release.version}`}
                className="order-3 mt-9 border-t border-[var(--border-subtle)] pt-6 lg:order-2 lg:mt-0 lg:border-t-0 lg:pt-0 lg:pb-2"
              >
                <div className="flex items-center justify-between">
                  <p
                    className="text-[11px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: '#C88A55' }}
                  >
                    What&apos;s in v{release.version}
                  </p>
                  <span
                    className="text-[11.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Updated {release.updatedLabel}
                  </span>
                </div>

                <ul className="mt-3.5 space-y-3">
                  {release.releaseHighlights.map((item) => (
                    <li key={item.title} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full"
                        style={{ backgroundColor: '#C88A55' }}
                      />
                      <div className="min-w-0">
                        <p
                          className="text-[13px] font-bold leading-[1.35]"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.title}
                        </p>
                        <p
                          className="mt-0.5 text-[12px] leading-[1.45]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </aside>
            )}

            {/* 4. Interactive 5-Screen Preview (Full-Bleed Borderless Cards) */}
            <section
              aria-label="App screen previews"
              className="order-2 mt-9 lg:order-3 lg:col-span-2 lg:mt-12"
            >
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2
                    className="text-[17px] font-extrabold tracking-[-0.02em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Preview
                  </h2>
                  <p
                    className="mt-0.5 text-[12px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {previewFrames.length} views from the Android reader
                  </p>
                </div>
                <span
                  className="shrink-0 text-[12px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Tap to zoom
                </span>
              </div>

              <div className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
                {previewFrames.map((frame, index) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Zoom preview: ${frame.label}`}
                    className="shrink-0 snap-start border-none bg-transparent p-0 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:w-full"
                  >
                    <AppScreenshotPreviewCard frame={frame} size="thumb" />
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* 5. About This App + Balanced Release Details Grid */}
          <section
            aria-label="About this app"
            className="mt-10 grid grid-cols-1 gap-8 pt-8 sm:mt-12 lg:grid-cols-[1fr_340px] lg:gap-12"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div>
              <h2
                className="text-[17px] font-extrabold tracking-[-0.02em]"
                style={{ color: 'var(--text-primary)' }}
              >
                About this app
              </h2>
              <div className="mt-2.5 max-w-[66ch] space-y-2.5">
                {release.aboutSummary.map((paragraph, idx) => (
                  <p
                    key={`${idx}-${paragraph.slice(0, 16)}`}
                    className="text-[14.5px] leading-[1.68]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {release.highlightPills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {release.highlightPills.map((pill) => (
                    <span
                      key={pill}
                      className="inline-flex h-[32px] items-center rounded-full px-3.5 text-[12px] font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3
                className="text-[11px] font-bold uppercase tracking-[0.12em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Release details
              </h3>
              <dl className="mt-3.5 grid grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <dt
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Version
                  </dt>
                  <dd
                    className="mt-0.5 text-[13.5px] font-bold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.version}
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Updated
                  </dt>
                  <dd
                    className="mt-0.5 text-[13.5px] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.updatedLabel}
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Requires
                  </dt>
                  <dd
                    className="mt-0.5 text-[13.5px] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.minAndroid}
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    License
                  </dt>
                  <dd
                    className="mt-0.5 text-[13.5px] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Free · No Ads
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Package
                  </dt>
                  <dd
                    className="mt-0.5 truncate text-[13px] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    app.koma.reader
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11px] font-bold uppercase tracking-[0.08em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Rating
                  </dt>
                  <dd
                    className="mt-0.5 text-[13px] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {release.contentRating} · PDF · CBZ · ZIP
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* 6 & 7. Balanced 2-Column Ratings & Data Safety */}
          <div
            className="mt-10 grid grid-cols-1 gap-10 pt-8 sm:mt-12 lg:grid-cols-[1fr_340px] lg:items-start lg:gap-12"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <section aria-label="Ratings and reviews" className="min-w-0">
              <h2
                className="text-[17px] font-extrabold tracking-[-0.02em]"
                style={{ color: 'var(--text-primary)' }}
              >
                Ratings and reviews
              </h2>

              {/* Rate this app interactive star bar */}
              <div className="mt-4">
                <p
                  className="text-[14px] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Rate this app
                </p>
                {siteControls.allowPublicReviews ? (
                  <>
                    <p
                      className="mt-0.5 text-[12.5px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Tell readers what works well offline or in the mobile reader.
                    </p>

                    <div
                      role="radiogroup"
                      aria-label="Rate Koma Android app from 1 to 5 stars"
                      className="mt-3 flex items-center gap-2"
                    >
                      {[1, 2, 3, 4, 5].map((starVal) => {
                        const filled = draftRating >= starVal;
                        return (
                          <button
                            key={starVal}
                            type="button"
                            role="radio"
                            aria-checked={draftRating === starVal}
                            aria-label={`Rate ${starVal} ${starVal === 1 ? 'star' : 'stars'}`}
                            onClick={() => handleSelectStarRating(starVal)}
                            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border-none transition-transform hover:scale-105 active:scale-95"
                            style={{ backgroundColor: 'var(--bg-subtle)' }}
                          >
                            <Star
                              size={20}
                              fill={filled ? '#C88A55' : 'none'}
                              stroke={filled ? '#C88A55' : 'var(--text-muted)'}
                              strokeWidth={1.9}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {isComposerOpen && (
                      <form
                        onSubmit={handlePostReview}
                        className="mt-4 max-w-[540px] space-y-3 rounded-[20px] p-4"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="text-[13px] font-bold"
                            style={{ color: '#C88A55' }}
                          >
                            {editingReviewId
                              ? 'Edit your review'
                              : `Your ${draftRating}-star review`}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setIsComposerOpen(false);
                              setEditingReviewId(null);
                            }}
                            className="border-none bg-transparent text-[12px] font-semibold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Cancel
                          </button>
                        </div>

                        <input
                          type="text"
                          value={draftAuthor}
                          onChange={(e) => setDraftAuthor(e.target.value)}
                          placeholder="Your display name"
                          aria-label="Your name"
                          className="h-[42px] w-full rounded-[12px] border-none px-3.5 text-[13.5px] font-medium outline-none"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        />

                        <textarea
                          rows={3}
                          value={draftBody}
                          onChange={(e) => setDraftBody(e.target.value)}
                          placeholder="Share your thoughts on offline reading, downloads, and reader speed..."
                          aria-label="Your review text"
                          required
                          className="w-full resize-none rounded-[12px] border-none p-3.5 text-[13.5px] leading-[1.5] outline-none"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-primary)',
                          }}
                        />

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={!draftBody.trim() || isSavingReview}
                            className="inline-flex h-[40px] items-center gap-1.5 rounded-full border-none px-5 text-[13px] font-bold transition-colors hover:bg-[#B87A45] disabled:opacity-45"
                            style={{ backgroundColor: '#C88A55', color: '#141413' }}
                          >
                            {isSavingReview && (
                              <Loader2 size={14} className="koma-spinner" aria-hidden="true" />
                            )}
                            <span>
                              {editingReviewId ? 'Save Review' : 'Post Review'}
                            </span>
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                ) : (
                  <p
                    className="mt-1 text-[12.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Public reviews are currently paused.
                  </p>
                )}
              </div>

              {/* Live 5->1 Rating Histogram */}
              <div className="mt-7 grid grid-cols-[auto_1fr] items-center gap-6 sm:gap-9">
                <div className="text-left">
                  <p
                    className="text-[44px] font-extrabold leading-none tracking-[-0.04em] tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {ratingSummary.average.toFixed(1)}
                  </p>
                  <div className="mt-2 flex items-center gap-0.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={13}
                        fill="#C88A55"
                        stroke="#C88A55"
                      />
                    ))}
                  </div>
                  <p
                    className="mt-1.5 text-[11.5px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {ratingSummary.totalCount} ratings
                  </p>
                </div>

                <div className="space-y-1.5">
                  {ratingSummary.bars.map((bar) => (
                    <div
                      key={bar.stars}
                      className="flex items-center gap-2.5 text-[11.5px] tabular-nums"
                    >
                      <span
                        className="w-[10px] font-bold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {bar.stars}
                      </span>
                      <div
                        className="h-[7px] flex-1 overflow-hidden rounded-full"
                        style={{ backgroundColor: 'var(--bg-subtle)' }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${bar.percent}%`,
                            backgroundColor: '#C88A55',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reader Reviews Feed */}
              {allReviews.length === 0 ? (
                <p
                  className="mt-8 text-[13.5px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  No reader reviews yet. Be the first to share feedback.
                </p>
              ) : (
                <div className="mt-8 space-y-8">
                  {allReviews.map((review) => {
                    const markedHelpful = helpfulIds.includes(review.id);
                    const helpfulDisplay =
                      review.helpfulCount + (markedHelpful ? 1 : 0);

                    return (
                      <article key={review.id} className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold"
                              style={{
                                backgroundColor: review.isUserReview
                                  ? '#C88A55'
                                  : 'var(--bg-subtle)',
                                color: review.isUserReview
                                  ? '#141413'
                                  : 'var(--text-primary)',
                              }}
                            >
                              {review.avatarInitials}
                            </span>
                            <div className="min-w-0">
                              <p
                                className="truncate text-[13.5px] font-bold"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {review.author}
                              </p>
                              <p
                                className="truncate text-[11.5px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {review.deviceTag} · {review.dateLabel}
                              </p>
                            </div>
                          </div>

                          {review.isUserReview && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditReview(review)}
                                aria-label="Edit your review"
                                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border-none bg-transparent hover:bg-[var(--bg-subtle)]"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <Pencil size={14} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteReview(review.id)}
                                aria-label="Delete your review"
                                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border-none bg-transparent hover:bg-[var(--bg-subtle)]"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-1"
                          aria-label={`Rated ${review.rating} out of 5`}
                        >
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              size={12}
                              fill={s <= review.rating ? '#C88A55' : 'none'}
                              stroke={
                                s <= review.rating
                                  ? '#C88A55'
                                  : 'var(--text-muted)'
                              }
                              aria-hidden="true"
                            />
                          ))}
                        </div>

                        <p
                          className="text-[13.5px] leading-[1.58]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {review.body}
                        </p>

                        <div className="flex items-center gap-3 pt-0.5">
                          <span
                            className="text-[11.5px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {helpfulDisplay}{' '}
                            {helpfulDisplay === 1 ? 'person' : 'people'} found this
                            helpful
                          </span>
                          <button
                            type="button"
                            onClick={() => void toggleHelpful(review.id)}
                            aria-pressed={markedHelpful}
                            className="inline-flex h-[28px] items-center gap-1.5 rounded-full border-none px-3 text-[11.5px] font-semibold transition-colors active:scale-[0.96]"
                            style={{
                              backgroundColor: markedHelpful
                                ? 'rgba(200, 138, 85, 0.16)'
                                : 'var(--bg-subtle)',
                              color: markedHelpful
                                ? '#C88A55'
                                : 'var(--text-secondary)',
                            }}
                          >
                            <ThumbsUp
                              size={11.5}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>Helpful? {markedHelpful ? 'Yes ✓' : 'Yes'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 7. Data Safety Summary & Quiet Support Links */}
            <aside className="space-y-6 lg:sticky lg:top-[88px]">
              <section
                aria-label="Data safety"
                className="rounded-[20px] p-5"
                style={{ backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: 'rgba(200, 138, 85, 0.14)',
                      color: '#C88A55',
                    }}
                  >
                    <Lock size={17} strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2
                      className="text-[16px] font-extrabold tracking-[-0.015em]"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Data safety
                    </h2>
                    <p
                      className="mt-1.5 text-[13.5px] leading-[1.6]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Your bookmarks, custom shelves, and reading progress stay synced to your Koma Cloud account while downloaded chapters stay private on your device. Zero ad SDKs or behavioral tracking.
                    </p>
                    <button
                      type="button"
                      onClick={() => openLegalSupportPage('privacy')}
                      className="mt-3 inline-flex items-center gap-1 border-none bg-transparent p-0 text-[13px] font-bold transition-opacity hover:opacity-80"
                      style={{ color: '#C88A55' }}
                    >
                      <span>Read Privacy Policy</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              </section>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-[12.5px] font-medium">
                <button
                  type="button"
                  onClick={() => openLegalSupportPage('help')}
                  className="border-none bg-transparent p-0 transition-opacity hover:opacity-80"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Help Center →
                </button>
                <button
                  type="button"
                  onClick={() => openLegalSupportPage('report')}
                  className="border-none bg-transparent p-0 transition-opacity hover:opacity-80"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Report Issue →
                </button>
              </div>
            </aside>
          </div>

          {/* 8. Minimalist Signature End-Mark */}
          <footer
            aria-label="Koma colophon"
            className="mt-14 flex flex-col items-center pb-8 text-center select-none"
          >
            <div className="inline-flex items-center gap-2">
              <span
                className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px]"
                style={{ border: '1.25px solid var(--text-primary)' }}
                aria-hidden="true"
              >
                <svg
                  width="9"
                  height="9"
                  viewBox="0 0 14 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
                    stroke="var(--text-primary)"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span
                className="inline-flex items-baseline text-[14px] font-extrabold leading-none tracking-[-0.03em]"
                style={{ color: 'var(--text-primary)' }}
              >
                Koma
                <span
                  className="ml-[1.5px] inline-block h-[3.5px] w-[3.5px] rounded-[1px]"
                  style={{ backgroundColor: '#C88A55' }}
                  aria-hidden="true"
                />
              </span>
              <span
                aria-hidden="true"
                className="text-[13px] font-bold leading-none"
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  color: 'var(--text-secondary)',
                  opacity: 0.45,
                }}
              >
                コマ
              </span>
            </div>
            <p
              className="mt-1.5 text-[11px] leading-[1.4]"
              style={{ color: 'var(--text-muted)' }}
            >
              Koma Reader · Android v{release.version} · Cloud-synced archive
            </p>
          </footer>
        </div>
      )}

      {/* Launching Soon Release Waitlist Modal (when APK URL is blank) */}
      {isWaitlistOpen &&
        release &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apk-waitlist-title"
            className="fixed inset-0 z-[150] flex items-center justify-center p-5"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.56)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
            }}
            onClick={() => setIsWaitlistOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="koma-modal-pop w-full max-w-[368px] rounded-[24px] p-6 text-center"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
              }}
            >
              <div className="flex justify-center">
                <span
                  aria-hidden="true"
                  className="inline-flex h-[54px] w-[54px] items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'rgba(200, 138, 85, 0.14)',
                    color: '#C88A55',
                  }}
                >
                  <Smartphone size={24} strokeWidth={1.9} />
                </span>
              </div>

              <h2
                id="apk-waitlist-title"
                className="mt-4 text-[18.5px] font-extrabold leading-[1.22] tracking-[-0.02em]"
                style={{ color: 'var(--text-primary)' }}
              >
                Official Android App Launching Soon
              </h2>

              <p
                className="mt-2 text-[13px] leading-[1.55]"
                style={{ color: 'var(--text-secondary)' }}
              >
                We are putting final polish on the v{release.version} signed APK.
                Leave your email and we will notify you the moment it drops.
              </p>

              <form onSubmit={handleWaitlistSubmit} className="mt-5 space-y-3 text-left">
                <input
                  type="email"
                  value={waitlistEmail}
                  onChange={(e) => {
                    setWaitlistEmail(e.target.value);
                    if (waitlistError) setWaitlistError('');
                  }}
                  placeholder="reader@domain.com"
                  aria-label="Email for APK release notification"
                  className="h-[44px] w-full rounded-[14px] border-none px-4 text-[13.5px] font-medium outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                {waitlistError && (
                  <p className="text-[12px] font-semibold text-[#D96B5E]">
                    {waitlistError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsWaitlistOpen(false)}
                    className="h-[44px] rounded-full text-[13.5px] font-semibold hover:bg-[var(--bg-subtle)]"
                    style={{
                      backgroundColor: 'transparent',
                      border: '1px solid var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingWaitlist}
                    className="inline-flex h-[44px] items-center justify-center gap-1.5 rounded-full border-none px-3 text-[13px] font-bold hover:bg-[#B87A45] disabled:opacity-60"
                    style={{ backgroundColor: '#C88A55', color: '#141413' }}
                  >
                    {isSubmittingWaitlist ? (
                      <Loader2 size={14} className="koma-spinner" aria-hidden="true" />
                    ) : (
                      <BellRing size={14} strokeWidth={2.1} aria-hidden="true" />
                    )}
                    <span>{isSubmittingWaitlist ? 'Saving…' : 'Notify Me'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Fullscreen Screenshot Lightbox */}
      {activeLightboxFrame &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeLightboxFrame.label} preview`}
            className="fixed inset-0 z-[155] flex flex-col items-center justify-center p-5"
            style={{
              backgroundColor: 'rgba(8, 8, 8, 0.86)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
            onClick={() => setLightboxIndex(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close screenshot preview"
              className="absolute right-5 top-5 inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border-none bg-white/12 text-white hover:bg-white/20"
            >
              <X size={19} strokeWidth={2} aria-hidden="true" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center"
            >
              <div className="flex items-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((idx) =>
                      idx === null
                        ? 0
                        : (idx - 1 + previewFrames.length) % previewFrames.length
                    )
                  }
                  aria-label="Previous screenshot"
                  className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border-none bg-white/12 text-white hover:bg-white/22"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>

                <AppScreenshotPreviewCard frame={activeLightboxFrame} size="lightbox" />

                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((idx) =>
                      idx === null ? 0 : (idx + 1) % previewFrames.length
                    )
                  }
                  aria-label="Next screenshot"
                  className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border-none bg-white/12 text-white hover:bg-white/22"
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
