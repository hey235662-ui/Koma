import { AtSign, ChevronUp, Heart, Mail, MapPin, Share2 } from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import { useRevealOnce } from '../../hooks/useRevealOnce';
import type { ExploreGenre } from '../../types/manga';
import { BrandLogo } from '../common/BrandLogo';

const GENRE_LINKS: ExploreGenre[] = [
  'Action',
  'Fantasy',
  'Slice of Life',
  'Mystery',
  'Romance',
  'Sci-Fi',
];

async function copyToClipboardSafely(value: string): Promise<void> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    }
  } catch {
    // Ignore clipboard rejection in restricted preview contexts
  }
}

function XSocialIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231L18.244 2.25Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InstagramSocialIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.25" cy="6.75" r="1.2" fill="currentColor" />
    </svg>
  );
}

function DiscordSocialIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M19.27 5.33A16.5 16.5 0 0 0 15.2 4a11.3 11.3 0 0 0-.52 1.07 15.2 15.2 0 0 0-5.36 0A11.3 11.3 0 0 0 8.8 4a16.5 16.5 0 0 0-4.07 1.33C2.16 9.18 1.46 12.93 1.81 16.63a16.6 16.6 0 0 0 5 2.54 12.4 12.4 0 0 0 1.07-1.74 10.6 10.6 0 0 1-1.69-.82c.14-.1.28-.21.41-.32a11.8 11.8 0 0 0 10.8 0c.13.11.27.22.41.32-.54.33-1.11.6-1.69.82.31.61.67 1.19 1.07 1.74a16.6 16.6 0 0 0 5-2.54c.42-4.29-.71-8.01-2.92-11.3ZM9.25 14.35c-.97 0-1.77-.9-1.77-2s.78-2 1.77-2 1.79.9 1.77 2c0 1.1-.78 2-1.77 2Zm5.5 0c-.97 0-1.77-.9-1.77-2s.78-2 1.77-2 1.79.9 1.77 2c0 1.1-.78 2-1.77 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Footer() {
  const {
    navigateTo,
    openDownloadApp,
    openExploreShelfConcept,
    openExploreGenreConcept,
    openLegalSupportPage,
    showToast,
    footerData,
  } = useKoma();
  const { ref, isVisible } = useRevealOnce<HTMLElement>(0.08);

  const contactEmail = footerData?.contactEmail ?? '';
  const socialHandle = footerData?.socialHandle ?? '';
  const tagline =
    footerData?.tagline ?? 'Stories curated for quiet focus and daily reading.';
  const locationLabel =
    footerData?.locationLabel ?? 'Shibuya Digital Commons, Tokyo';
  const policyNote =
    footerData?.policyNote ??
    'Koma is designed as a calm, ad-light reading space that keeps every chapter free of visual clutter. We respect original creators and respond promptly to verified copyright or takedown requests.';
  const appPromoTitle = footerData?.appPromoTitle ?? 'Koma for Android';
  const appPromoSubtitle =
    footerData?.appPromoSubtitle ?? 'Offline reading · Zero ads';

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyEmail = async () => {
    if (!contactEmail) return;
    await copyToClipboardSafely(contactEmail);
    showToast(`Email copied: ${contactEmail}`, { variant: 'saved' });
  };

  const handleCopyHandle = async () => {
    if (!socialHandle) return;
    await copyToClipboardSafely(socialHandle);
    showToast(`Handle ${socialHandle} copied`, { variant: 'saved' });
  };

  const handleShareKoma = async () => {
    const shareUrl = window.location.origin;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Koma — Calm Manga Reader',
          text: 'Read curated manga in quiet focus.',
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    await copyToClipboardSafely(shareUrl);
    showToast('Koma link copied to clipboard', { variant: 'saved' });
  };

  const quickLinks: Array<{ label: string; onClick: () => void }> = [
    {
      label: 'Home',
      onClick: () => {
        navigateTo('home', { instantTop: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      label: 'Explore',
      onClick: () => {
        navigateTo('explore', { resetExplore: true, instantTop: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      label: 'Library',
      onClick: () => {
        navigateTo('library', { instantTop: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      label: 'Updates',
      onClick: () => {
        navigateTo('updates', { instantTop: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      label: 'Rankings',
      onClick: () => openExploreShelfConcept('shelf-trending'),
    },
    {
      label: 'News',
      onClick: () => {
        navigateTo('updates', { instantTop: true });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
  ];

  const supportLinks: Array<{ label: string; onClick: () => void }> = (
    footerData?.supportLinks?.length
      ? footerData.supportLinks
      : [
          { label: 'Help Center', pageId: 'help' as const },
          { label: 'Request Manga', pageId: 'request' as const },
          { label: 'Report Issue', pageId: 'report' as const },
          { label: 'FAQs', pageId: 'faq' as const },
        ]
  ).map((item) => ({
    label: item.label,
    onClick: () =>
      openLegalSupportPage(
        item.pageId,
        item.pageId === 'faq' ? { scrollToFaq: true } : undefined
      ),
  }));

  const legalLinks: Array<{ label: string; onClick: () => void }> = (
    footerData?.legalLinks?.length
      ? footerData.legalLinks
      : [
          { label: 'About', pageId: 'about' as const },
          { label: 'Privacy Policy', pageId: 'privacy' as const },
          { label: 'Terms of Service', pageId: 'terms' as const },
          { label: 'DMCA & Copyright', pageId: 'dmca' as const },
        ]
  ).map((item) => ({
    label: item.label,
    onClick: () => openLegalSupportPage(item.pageId),
  }));

  return (
    <footer
      ref={ref}
      data-visible={isVisible ? 'true' : 'false'}
      className="koma-reveal relative w-full overflow-hidden pt-12 pb-[84px] text-[#DCDAD5] lg:pt-14 lg:pb-[40px]"
      style={{
        backgroundColor: 'var(--footer-bg)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* Whisper-faint lower-right katakana watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 -right-2 select-none text-[108px] sm:-bottom-4 sm:-right-3 sm:text-[170px] font-extrabold leading-none tracking-[-0.04em]"
        style={{
          fontFamily: "'Noto Sans JP', sans-serif",
          color: '#FFFFFF',
          opacity: 0.035,
        }}
      >
        コマ
      </span>

      <div className="relative z-[1] mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_0.72fr_0.72fr_0.78fr_0.82fr_1.2fr] lg:gap-6">
          {/* 1. Brand, Click-to-Copy Contact & 4 Real Social/Share Buttons */}
          <div className="min-w-0">
            <BrandLogo tone="light-on-dark" size="footer" />
            <p className="mt-3 max-w-[280px] text-[13.5px] leading-[1.55] text-[#9E9B95]">
              {tagline}
            </p>

            <ul className="mt-5 space-y-2.5 text-[13px] text-[#A8A59F]">
              <li className="flex items-center gap-2.5">
                <MapPin
                  size={14}
                  strokeWidth={1.75}
                  className="shrink-0 text-[#C88A55]"
                  aria-hidden="true"
                />
                <span>{locationLabel}</span>
              </li>
              {contactEmail && (
                <li>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="group flex items-center gap-2.5 border-none bg-transparent p-0 text-left text-[13px] text-[#A8A59F] transition-colors hover:text-white active:opacity-80"
                  >
                    <Mail
                      size={14}
                      strokeWidth={1.75}
                      className="shrink-0 text-[#C88A55]"
                      aria-hidden="true"
                    />
                    <span className="transition-colors group-hover:text-[#F5F4F1]">
                      {contactEmail}
                    </span>
                  </button>
                </li>
              )}
              {socialHandle && (
                <li>
                  <button
                    type="button"
                    onClick={handleCopyHandle}
                    className="group flex items-center gap-2.5 border-none bg-transparent p-0 text-left text-[13px] text-[#A8A59F] transition-colors hover:text-white active:opacity-80"
                  >
                    <AtSign
                      size={14}
                      strokeWidth={1.75}
                      className="shrink-0 text-[#C88A55]"
                      aria-hidden="true"
                    />
                    <span className="transition-colors group-hover:text-[#F5F4F1]">
                      {socialHandle}
                    </span>
                  </button>
                </li>
              )}
            </ul>

            <div className="mt-5 flex items-center gap-2.5">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Koma on X"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-[#C8C5BE] border border-white/12 transition-colors hover:border-[#C88A55] hover:text-white active:scale-95"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
              >
                <XSocialIcon />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Koma on Instagram"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-[#C8C5BE] border border-white/12 transition-colors hover:border-[#C88A55] hover:text-white active:scale-95"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
              >
                <InstagramSocialIcon />
              </a>
              <a
                href="https://discord.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Koma on Discord"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-[#C8C5BE] border border-white/12 transition-colors hover:border-[#C88A55] hover:text-white active:scale-95"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
              >
                <DiscordSocialIcon />
              </a>
              <button
                type="button"
                onClick={handleShareKoma}
                aria-label="Share Koma"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-[#C8C5BE] border border-white/12 transition-colors hover:border-[#C88A55] hover:text-white active:scale-95"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
              >
                <Share2 size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 2. QUICK LINKS & GENRES (Mobile 2-Col Symmetrical Row; Desktop Columns) */}
          <div className="grid grid-cols-2 gap-8 lg:contents">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F4F1]">
                QUICK LINKS
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {quickLinks.map(({ label, onClick }) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={onClick}
                      className="border-none bg-transparent p-0 text-left text-[13.5px] font-normal text-[#9E9B95] transition-colors hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F4F1]">
                GENRES
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {GENRE_LINKS.map((genre) => (
                  <li key={genre}>
                    <button
                      type="button"
                      onClick={() => openExploreGenreConcept(genre)}
                      className="border-none bg-transparent p-0 text-left text-[13.5px] font-normal text-[#9E9B95] transition-colors hover:text-white"
                    >
                      {genre}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 3. SUPPORT & LEGAL & POLICY (Mobile 2-Col Symmetrical Row; Desktop Columns) */}
          <div className="grid grid-cols-2 gap-8 lg:contents">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F4F1]">
                SUPPORT
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {supportLinks.map(({ label, onClick }) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={onClick}
                      className="border-none bg-transparent p-0 text-left text-[13.5px] font-normal text-[#9E9B95] transition-colors hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F4F1]">
                LEGAL &amp; POLICY
              </h3>
              <ul className="mt-3.5 space-y-2.5">
                {legalLinks.map(({ label, onClick }) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={onClick}
                      className="border-none bg-transparent p-0 text-left text-[13.5px] font-normal text-[#9E9B95] transition-colors hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4. Reading & Content Policy Summary */}
          <div className="min-w-0">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5F4F1]">
              READING &amp; CONTENT POLICY
            </h3>
            <p className="mt-3 text-[13px] font-normal leading-[1.6] text-[#9E9B95]">
              {policyNote}
            </p>
          </div>
        </div>

        {/* 4B. Sleek Open-Canvas Editorial Android Promo Strip */}
        <div
          className="mt-10 flex flex-row items-center justify-between gap-3 rounded-[18px] px-4 py-3.5 sm:px-5"
          style={{
            background:
              'linear-gradient(90deg, rgba(200, 138, 85, 0.11) 0%, rgba(200, 138, 85, 0.03) 65%, transparent 100%)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              aria-hidden="true"
              className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[12px]"
              style={{
                background: 'linear-gradient(145deg, #211F1D 0%, #121211 100%)',
                boxShadow: '0 8px 18px -8px rgba(200, 138, 85, 0.45)',
              }}
            >
              <svg width="19" height="19" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
                  stroke="#C88A55"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>

            <div className="min-w-0">
              <p className="truncate text-[14.5px] font-extrabold leading-[1.25] tracking-[-0.015em] text-[#F7F6F3]">
                {appPromoTitle}
              </p>
              <p className="mt-0.5 truncate text-[12px] leading-[1.35] text-[#9E9B95]">
                {appPromoSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openDownloadApp}
            className="inline-flex h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-full border-none px-4 text-[12.5px] font-bold whitespace-nowrap transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
            style={{
              backgroundColor: '#C88A55',
              color: '#141413',
              boxShadow: '0 8px 20px -10px rgba(200, 138, 85, 0.5)',
            }}
          >
            <span>Get App</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        {/* 5. Centered Bottom Block (2027 · NO Admin Portal · NO Hairline · Back-to-Top · Signature End-Mark) */}
        <div className="mt-10 flex flex-col items-center gap-3.5 pt-2 text-center">
          <p className="text-[12.5px] text-[#8E8B85]">
            © 2027 Koma. All rights reserved.
          </p>

          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#9E9B95]">
            <span>Crafted with</span>
            <Heart
              size={12}
              fill="#C88A55"
              stroke="#C88A55"
              aria-hidden="true"
            />
            <span>for manga readers.</span>
          </p>

          <button
            type="button"
            onClick={handleScrollTop}
            aria-label="Back to top"
            className="group mt-1 inline-flex h-[42px] w-[42px] items-center justify-center rounded-full text-[#DCDAD5] hover:border-[#C88A55] hover:text-white active:scale-[0.93]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(200, 138, 85, 0.28)',
              transition:
                'border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), color 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 150ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ChevronUp
              size={18}
              strokeWidth={2}
              className="transition-transform duration-200 ease-out group-hover:-translate-y-[2px]"
              aria-hidden="true"
            />
          </button>

          {/* Profile-Style Closing Signature End-Mark */}
          <div
            aria-label="Koma colophon"
            className="mt-[26px] flex flex-col items-center pb-[12px] text-center select-none"
          >
            <div className="inline-flex items-center gap-2">
              <span
                className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px]"
                style={{ border: '1.25px solid #F7F6F3' }}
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
                    stroke="#F7F6F3"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="inline-flex items-baseline text-[14px] font-extrabold leading-none tracking-[-0.03em] text-[#F7F6F3]">
                Koma
                <span
                  className="ml-[1.5px] inline-block h-[3.5px] w-[3.5px] rounded-[1px]"
                  style={{ backgroundColor: '#C88A55' }}
                  aria-hidden="true"
                />
              </span>
              <span
                aria-hidden="true"
                className="text-[13px] font-bold leading-none text-[#A4A19B]"
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  opacity: 0.45,
                }}
              >
                コマ
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-[1.4] text-[#78756F]">
              Koma Reader · v2.4 · Cloud-synced archive
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
