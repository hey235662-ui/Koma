import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Loader2, Mail, X } from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import { type GoogleDemoAccount, validateEmail } from '../../data/auth';

interface GoogleAuthModalProps {
  open: boolean;
  onClose: () => void;
  onSelectAccount: (account: { name?: string; email: string }) => void | Promise<void>;
  acquireOverlayLock: () => () => void;
}

export function GoogleMark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

/**
 * Centered frosted Google Account Picker modal (NO drag handle).
 */
export function GoogleAuthModal({
  open,
  onClose,
  onSelectAccount,
  acquireOverlayLock,
}: GoogleAuthModalProps) {
  const { presets } = useKoma();
  const googleAccounts = presets.googleDemoAccounts;
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedEmail(null);
      setShowCustomForm(false);
      setCustomEmail('');
      setCustomError(null);
      return;
    }
    const release = acquireOverlayLock();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !selectedEmail) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      release();
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose, acquireOverlayLock, selectedEmail]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const pickAccount = (account: GoogleDemoAccount) => {
    if (selectedEmail) return;
    setSelectedEmail(account.email);
    window.setTimeout(() => {
      onSelectAccount({ name: account.name, email: account.email });
    }, 350);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (selectedEmail) return;
    const trimmed = customEmail.trim();
    if (!validateEmail(trimmed)) {
      setCustomError('Enter a valid Google email address.');
      return;
    }
    setCustomError(null);
    setSelectedEmail(trimmed);
    window.setTimeout(() => {
      onSelectAccount({ email: trimmed });
    }, 350);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-auth-modal-title"
      className="fixed inset-0 z-[150] flex items-center justify-center p-5"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.56)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
      onClick={() => {
        if (!selectedEmail) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="koma-modal-pop w-full max-w-[368px] rounded-[24px] p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <GoogleMark size={20} />
            </span>
            <div>
              <h2
                id="google-auth-modal-title"
                className="text-[17.5px] font-extrabold leading-[1.2] tracking-[-0.02em]"
                style={{ color: 'var(--text-primary)' }}
              >
                Choose an account
              </h2>
              <p
                className="mt-0.5 text-[12.5px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                to continue to Koma
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(selectedEmail)}
            aria-label="Close Google account picker"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-[var(--bg-subtle)] disabled:opacity-40"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={18} strokeWidth={1.85} />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {googleAccounts.map((account) => {
            const isPicking = selectedEmail === account.email;
            return (
              <button
                key={account.email}
                type="button"
                disabled={Boolean(selectedEmail)}
                onClick={() => pickAccount(account)}
                className="flex w-full items-center gap-3 rounded-[16px] px-3.5 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.985] disabled:opacity-70"
                style={{
                  backgroundColor: isPicking
                    ? 'rgba(200, 138, 85, 0.12)'
                    : 'transparent',
                  border: `1px solid ${
                    isPicking
                      ? 'rgba(200, 138, 85, 0.45)'
                      : 'var(--border-subtle)'
                  }`,
                }}
              >
                <span
                  className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold tracking-[-0.01em]"
                  style={{
                    backgroundColor: 'rgba(200, 138, 85, 0.16)',
                    color: '#C88A55',
                    border: '1px solid rgba(200, 138, 85, 0.32)',
                  }}
                >
                  {account.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-[14px] font-bold leading-[1.25]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {account.name}
                  </span>
                  <span
                    className="block truncate text-[12px] leading-[1.35]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {account.email}
                  </span>
                </span>
                {isPicking ? (
                  <Loader2
                    size={16}
                    strokeWidth={2}
                    className="koma-spinner shrink-0"
                    style={{ color: '#C88A55' }}
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronRight
                    size={16}
                    strokeWidth={1.85}
                    className="shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          {!showCustomForm ? (
            <button
              type="button"
              disabled={Boolean(selectedEmail)}
              onClick={() => setShowCustomForm(true)}
              className="flex w-full items-center gap-3 rounded-[16px] px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)] disabled:opacity-50"
              style={{
                backgroundColor: 'transparent',
                border: '1px dashed var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              <span
                className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <Mail size={15} strokeWidth={1.85} />
              </span>
              <span className="text-[13px] font-semibold">
                Use another Google email
              </span>
            </button>
          ) : (
            <form onSubmit={handleCustomSubmit} className="mt-1 space-y-2.5">
              <div className="relative">
                <Mail
                  size={16}
                  strokeWidth={1.8}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                <input
                  type="email"
                  autoFocus
                  value={customEmail}
                  onChange={(e) => {
                    setCustomEmail(e.target.value);
                    if (customError) setCustomError(null);
                  }}
                  placeholder="name@gmail.com"
                  data-invalid={customError ? 'true' : 'false'}
                  className="koma-auth-input h-[46px] w-full rounded-full pl-11 pr-4 text-[13.5px]"
                />
              </div>
              {customError && (
                <p
                  role="alert"
                  className="px-2 text-[11.5px] font-medium"
                  style={{ color: '#D96B5E' }}
                >
                  {customError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={Boolean(selectedEmail)}
                  onClick={() => {
                    setShowCustomForm(false);
                    setCustomError(null);
                  }}
                  className="h-[42px] rounded-full text-[13px] font-semibold transition-colors hover:bg-[var(--bg-subtle)]"
                  style={{
                    backgroundColor: 'transparent',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(selectedEmail)}
                  className="koma-auth-primary-btn inline-flex h-[42px] items-center justify-center gap-1.5 rounded-full border-none text-[13px] font-bold"
                >
                  {selectedEmail && selectedEmail === customEmail.trim() ? (
                    <Loader2 size={15} className="koma-spinner" aria-hidden="true" />
                  ) : (
                    'Continue'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
