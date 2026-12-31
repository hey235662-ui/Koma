import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2 } from 'lucide-react';

interface DeleteShelfModalProps {
  open: boolean;
  shelfName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Centered confirmation modal matching ClearHistoryModal 1:1
 * (true viewport center, double-ring Trash badge, ZERO drag handle).
 */
export function DeleteShelfModal({
  open,
  shelfName,
  onCancel,
  onConfirm,
}: DeleteShelfModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-shelf-title"
      className="fixed inset-0 z-[150] flex items-center justify-center p-5"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.56)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="koma-modal-pop w-full max-w-[336px] rounded-[24px] px-[22px] pt-[26px] pb-[22px] text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div className="flex justify-center">
          <span
            className="inline-flex h-[56px] w-[56px] items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(200, 138, 85, 0.08)' }}
            aria-hidden="true"
          >
            <span
              className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full"
              style={{
                backgroundColor: 'rgba(200, 138, 85, 0.16)',
                color: '#C88A55',
              }}
            >
              <Trash2 size={20} strokeWidth={1.9} />
            </span>
          </span>
        </div>

        <h2
          id="delete-shelf-title"
          className="mt-4 text-[18.5px] font-extrabold leading-[1.25] tracking-[-0.02em] text-balance"
          style={{ color: 'var(--text-primary)' }}
        >
          Delete {shelfName}?
        </h2>

        <p
          className="mt-2 text-[13px] leading-[1.55]"
          style={{ color: 'var(--text-secondary)' }}
        >
          This removes the shelf from your Library. The series inside will remain
          in the catalog and your Saved bookmarks.
        </p>

        <div className="mt-[22px] grid grid-cols-2 gap-[10px]">
          <button
            type="button"
            onClick={onCancel}
            className="h-[44px] rounded-full text-[13.5px] font-semibold transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98]"
            style={{
              backgroundColor: 'transparent',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-[44px] rounded-full border-none text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.98]"
            style={{ backgroundColor: '#C88A55', color: '#141413' }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
