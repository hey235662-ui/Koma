import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

/**
 * Reusable box-free, hairline-free open-canvas editorial empty state.
 */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`koma-tab-settle flex flex-col items-center justify-center px-6 text-center ${
        compact ? 'py-10' : 'py-16'
      }`}
    >
      <span
        className="inline-flex h-[52px] w-[52px] items-center justify-center rounded-full"
        style={{
          backgroundColor: 'rgba(200, 138, 85, 0.13)',
          color: '#C88A55',
        }}
        aria-hidden="true"
      >
        {icon}
      </span>

      <h2
        className="mt-4 text-[18px] font-extrabold leading-[1.25] tracking-[-0.02em]"
        style={{ color: 'var(--text-primary)' }}
      >
        {title}
      </h2>

      <p
        className="mt-1.5 max-w-[34ch] text-[13.5px] leading-[1.55]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {description}
      </p>

      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex h-[40px] items-center justify-center rounded-full border-none px-5 text-[13px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
              style={{
                backgroundColor: '#C88A55',
                color: '#141413',
              }}
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex h-[40px] items-center justify-center rounded-full border-none px-5 text-[13px] font-semibold transition-colors hover:opacity-85 active:scale-[0.97]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
