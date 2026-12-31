import { RefreshCw, WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  onRetry: () => void;
  hasFixedHeaderAbove?: boolean;
}

/**
 * Subtle editorial inline/top offline notice explaining local library & cached items remain ready.
 */
export function OfflineBanner({
  onRetry,
  hasFixedHeaderAbove = false,
}: OfflineBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full ${
        hasFixedHeaderAbove
          ? 'pt-[calc(70px+env(safe-area-inset-top))] lg:pt-[76px]'
          : 'pt-[calc(10px+env(safe-area-inset-top))] lg:pt-[76px]'
      } pb-2`}
    >
      <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <div
          className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-[18px] px-4 py-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[140px]"
            style={{
              background:
                'radial-gradient(ellipse 100% 130% at 0% 50%, rgba(212, 148, 74, 0.14) 0%, transparent 72%)',
            }}
          />

          <div className="relative z-[1] flex min-w-0 flex-1 items-center gap-3">
            <span
              className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'rgba(212, 148, 74, 0.16)',
                color: '#C88A55',
              }}
              aria-hidden="true"
            >
              <WifiOff size={16} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <p
                className="text-[13px] font-bold leading-[1.3]"
                style={{ color: 'var(--text-primary)' }}
              >
                You are offline
              </p>
              <p
                className="mt-0.5 text-[12px] leading-[1.4]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Your local library, shelves, favorites, and cached reads remain accessible.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="relative z-[1] inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full border-none px-4 text-[12.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.96]"
            style={{
              backgroundColor: '#C88A55',
              color: '#141413',
            }}
          >
            <RefreshCw size={13} strokeWidth={2.2} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface OfflineScreenProps {
  onRetry: () => void;
  onOpenLibrary?: () => void;
}

/**
 * Full-canvas editorial offline fallback screen (box-free, hairline-free).
 */
export function OfflineScreen({ onRetry, onOpenLibrary }: OfflineScreenProps) {
  return (
    <section
      aria-label="Offline"
      className="koma-page-enter flex min-h-[70dvh] w-full flex-col items-center justify-center px-6 py-16 text-center lg:pt-[84px]"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <span
        className="inline-flex h-[58px] w-[58px] items-center justify-center rounded-full"
        style={{
          backgroundColor: 'rgba(200, 138, 85, 0.14)',
          color: '#C88A55',
        }}
        aria-hidden="true"
      >
        <WifiOff size={24} strokeWidth={1.9} />
      </span>

      <h1
        className="mt-5 text-[24px] sm:text-[28px] font-extrabold leading-[1.18] tracking-[-0.025em]"
        style={{ color: 'var(--text-primary)' }}
      >
        Connection unavailable
      </h1>

      <p
        className="mt-2 max-w-[38ch] text-[14.5px] leading-[1.6]"
        style={{ color: 'var(--text-secondary)' }}
      >
        Your local library, custom shelves, and cached chapters remain saved and ready to read on this device.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-[42px] items-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
          style={{
            backgroundColor: '#C88A55',
            color: '#141413',
          }}
        >
          <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Retry</span>
        </button>
        {onOpenLibrary && (
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex h-[42px] items-center rounded-full border-none px-5 text-[13.5px] font-semibold transition-colors hover:opacity-85 active:scale-[0.97]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            Open Library
          </button>
        )}
      </div>
    </section>
  );
}
