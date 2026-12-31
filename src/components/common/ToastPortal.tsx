import { createPortal } from 'react-dom';
import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';

export type CanonicalToastVariant = 'information' | 'success' | 'warning' | 'error';

export type ToastVariant =
  | CanonicalToastVariant
  | 'saved'
  | 'removed'
  | 'cleared'
  | 'copied'
  | 'info';

export interface ToastOptions {
  variant?: ToastVariant;
  title?: string;
  onUndo?: () => void;
  durationMs?: number;
}

interface ToastPortalProps {
  message: string | null;
  toastKey: number;
  variant?: ToastVariant;
  title?: string;
  onUndo?: () => void;
  durationMs: number;
  isDockVisible?: boolean;
  onDismiss: () => void;
}

export function normalizeToastVariant(
  variant: ToastVariant | undefined,
  message: string
): CanonicalToastVariant {
  if (variant === 'information' || variant === 'info' || variant === 'removed') {
    return 'information';
  }
  if (
    variant === 'success' ||
    variant === 'saved' ||
    variant === 'copied' ||
    variant === 'cleared'
  ) {
    return 'success';
  }
  if (variant === 'warning') {
    return 'warning';
  }
  if (variant === 'error') {
    return 'error';
  }

  const lower = message.toLowerCase();
  if (
    lower.includes('error') ||
    lower.includes('failed') ||
    lower.includes('invalid') ||
    lower.includes('could not')
  ) {
    return 'error';
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('warning')) {
    return 'warning';
  }
  if (
    lower.includes('saved') ||
    lower.includes('bookmarked') ||
    lower.includes('copied') ||
    lower.includes('created') ||
    lower.includes('restored') ||
    lower.includes('exported') ||
    lower.includes('updated') ||
    lower.includes('submitted') ||
    lower.includes('sent')
  ) {
    return 'success';
  }
  return 'information';
}

export function resolveDefaultToastTitle(
  canonical: CanonicalToastVariant,
  rawVariant?: ToastVariant
): string {
  if (rawVariant === 'saved') return 'Saved';
  if (rawVariant === 'copied') return 'Copied';
  if (rawVariant === 'cleared') return 'Cleared';
  if (rawVariant === 'removed') return 'Updated';
  if (canonical === 'success') return 'Success';
  if (canonical === 'warning') return 'Heads up';
  if (canonical === 'error') return 'Action failed';
  return 'Notice';
}

interface VariantVisualConfig {
  accentColor: string;
  leftTint: string;
  iconBg: string;
}

const VARIANT_VISUALS: Record<CanonicalToastVariant, VariantVisualConfig> = {
  information: {
    accentColor: '#C88A55',
    leftTint: 'rgba(200, 138, 85, 0.14)',
    iconBg: 'rgba(200, 138, 85, 0.16)',
  },
  success: {
    accentColor: '#3E8E63',
    leftTint: 'rgba(62, 142, 99, 0.13)',
    iconBg: 'rgba(62, 142, 99, 0.15)',
  },
  warning: {
    accentColor: '#D4944A',
    leftTint: 'rgba(212, 148, 74, 0.15)',
    iconBg: 'rgba(212, 148, 74, 0.18)',
  },
  error: {
    accentColor: '#D96B5E',
    leftTint: 'rgba(217, 107, 94, 0.15)',
    iconBg: 'rgba(217, 107, 94, 0.18)',
  },
};

function ToastBadgeIcon({
  canonical,
  rawVariant,
  visual,
}: {
  canonical: CanonicalToastVariant;
  rawVariant?: ToastVariant;
  visual: VariantVisualConfig;
}) {
  const Icon =
    rawVariant === 'saved'
      ? Bookmark
      : canonical === 'success'
        ? CheckCircle2
        : canonical === 'warning'
          ? AlertTriangle
          : canonical === 'error'
            ? AlertCircle
            : Info;

  return (
    <span
      className="relative z-[1] inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full"
      style={{
        backgroundColor: visual.iconBg,
        color: visual.accentColor,
      }}
      aria-hidden="true"
    >
      <Icon
        size={15}
        strokeWidth={2.1}
        fill={rawVariant === 'saved' ? visual.accentColor : 'none'}
      />
    </span>
  );
}

export function ToastPortal({
  message,
  toastKey,
  variant,
  title,
  onUndo,
  durationMs,
  isDockVisible = true,
  onDismiss,
}: ToastPortalProps) {
  if (!message || typeof document === 'undefined') {
    return null;
  }

  const canonical = normalizeToastVariant(variant, message);
  const visual = VARIANT_VISUALS[canonical];
  const resolvedTitle = title?.trim() || resolveDefaultToastTitle(canonical, variant);

  return createPortal(
    <div
      key={toastKey}
      role={canonical === 'error' ? 'alert' : 'status'}
      aria-live={canonical === 'error' ? 'assertive' : 'polite'}
      data-dock-visible={isDockVisible ? 'true' : 'false'}
      data-toast-variant={canonical}
      className="koma-toast-position pointer-events-none fixed inset-x-0 z-[130] flex justify-center px-4"
    >
      <div
        className="koma-toast-pill pointer-events-auto relative flex w-auto min-w-[260px] max-w-[min(92vw,420px)] items-center gap-2.5 overflow-hidden rounded-[20px] px-3 py-2.5"
        style={{
          backgroundColor: 'var(--toast-bg)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--toast-shadow)',
          backdropFilter: 'blur(20px) saturate(145%)',
          WebkitBackdropFilter: 'blur(20px) saturate(145%)',
          animationDuration: `${durationMs}ms`,
        }}
      >
        {/* Subtle editorial left radial wash (no harsh neon border or bar) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[120px]"
          style={{
            background: `radial-gradient(ellipse 100% 120% at 0% 50%, ${visual.leftTint} 0%, transparent 72%)`,
          }}
        />

        <ToastBadgeIcon
          canonical={canonical}
          rawVariant={variant}
          visual={visual}
        />

        <div className="relative z-[1] min-w-0 flex-1 pr-1">
          <p
            className="truncate text-[11px] font-bold uppercase leading-[1.2] tracking-[0.08em]"
            style={{ color: visual.accentColor }}
          >
            {resolvedTitle}
          </p>
          <p
            className="mt-0.5 truncate text-[13px] font-medium leading-[1.35]"
            style={{ color: 'var(--text-primary)' }}
          >
            {message}
          </p>
        </div>

        {onUndo && (
          <button
            type="button"
            onClick={() => {
              onUndo();
              onDismiss();
            }}
            className="relative z-[1] shrink-0 rounded-full border-none px-2.5 py-1 text-[12px] font-bold leading-none transition-opacity hover:opacity-80 active:scale-[0.95]"
            style={{
              backgroundColor: 'rgba(200, 138, 85, 0.14)',
              color: '#C88A55',
            }}
          >
            Undo
          </button>
        )}

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="relative z-[1] inline-flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.92]"
          style={{ color: 'var(--text-muted)' }}
        >
          <X size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>

        <span
          aria-hidden="true"
          className="koma-toast-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
          style={{
            backgroundColor: visual.accentColor,
            opacity: 0.68,
            animationDuration: `${durationMs}ms`,
          }}
        />
      </div>
    </div>,
    document.body
  );
}
