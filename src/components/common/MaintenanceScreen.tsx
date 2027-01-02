import { useState } from 'react';
import { Clock, RefreshCw, Wrench } from 'lucide-react';
import type { SiteControlsConfig } from '../../types/manga';
import { BrandLogo } from './BrandLogo';

interface MaintenanceScreenProps {
  controls: SiteControlsConfig;
  onCheckAgain: () => Promise<void>;
}

export function MaintenanceScreen({
  controls,
  onCheckAgain,
}: MaintenanceScreenProps) {
  const [isChecking, setIsChecking] = useState(false);

  const handleCheck = async () => {
    if (isChecking) return;
    setIsChecking(true);
    try {
      await onCheckAgain();
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="maintenance-screen"
      className="fixed inset-0 z-[170] flex min-h-dvh w-full flex-col items-center justify-center px-6 py-12 text-center"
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
          <Wrench size={24} strokeWidth={1.9} />
        </span>
      </span>

      <h1
        className="mt-6 max-w-[440px] text-[24px] font-extrabold leading-[1.2] tracking-[-0.025em]"
        style={{ color: 'var(--text-primary)' }}
      >
        {controls.maintenanceTitle || 'Scheduled Maintenance'}
      </h1>

      <p
        className="mt-3 max-w-[380px] text-[14.5px] leading-[1.6]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {controls.maintenanceMessage ||
          'Koma is undergoing a brief scheduled upgrade. Please check back shortly.'}
      </p>

      {controls.maintenanceEta && (
        <p
          className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: '#C88A55',
          }}
        >
          <Clock size={13} strokeWidth={2} aria-hidden="true" />
          <span>{controls.maintenanceEta}</span>
        </p>
      )}

      <button
        type="button"
        onClick={() => void handleCheck()}
        disabled={isChecking}
        className="mt-7 inline-flex h-[46px] items-center justify-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97] disabled:opacity-65"
        style={{
          backgroundColor: '#C88A55',
          color: '#141413',
        }}
      >
        <RefreshCw
          size={15}
          strokeWidth={2.2}
          className={isChecking ? 'koma-spinner' : undefined}
          aria-hidden="true"
        />
        <span>{isChecking ? 'Checking…' : 'Check Again'}</span>
      </button>
    </div>
  );
}
