import { RefreshCw, WifiOff } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface OfflineBlockerProps {
  onRetry: () => void;
}

export function OfflineBlocker({ onRetry }: OfflineBlockerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-blocker"
      className="fixed inset-0 z-[180] flex min-h-dvh w-full flex-col items-center justify-center px-6 py-12 text-center"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="mb-8">
        <BrandLogo tone="adaptive" size="header" />
      </div>

      <span
        className="inline-flex h-[72px] w-[72px] items-center justify-center rounded-full"
        style={{ backgroundColor: 'rgba(200, 138, 85, 0.08)' }}
        aria-hidden="true"
      >
        <span
          className="inline-flex h-[54px] w-[54px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'rgba(200, 138, 85, 0.16)',
            color: '#C88A55',
          }}
        >
          <WifiOff size={24} strokeWidth={1.9} />
        </span>
      </span>

      <h1
        className="mt-6 text-[23px] font-extrabold leading-[1.2] tracking-[-0.025em]"
        style={{ color: 'var(--text-primary)' }}
      >
        No Internet Connection
      </h1>

      <p
        className="mt-2.5 max-w-[340px] text-[14px] leading-[1.6]"
        style={{ color: 'var(--text-secondary)' }}
      >
        Connect to the internet to browse Koma, read chapters, and sync your shelves with the cloud.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-7 inline-flex h-[46px] items-center justify-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
        style={{
          backgroundColor: '#C88A55',
          color: '#141413',
        }}
      >
        <RefreshCw size={15} strokeWidth={2.2} aria-hidden="true" />
        <span>Retry Connection</span>
      </button>
    </div>
  );
}
