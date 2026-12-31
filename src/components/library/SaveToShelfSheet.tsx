import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Plus } from 'lucide-react';
import {
  type CreateShelfInput,
  formatShelfCountLabel,
  getShelfIdsForManga,
} from '../../data/shelves';
import { useKoma } from '../../context/KomaContext';
import { useDraggableSheet } from '../../hooks/useDraggableSheet';
import { ShelfCoverVisual } from './ShelfCoverVisual';
import { ShelfEditorSheet } from './ShelfEditorSheet';

interface SaveToShelfSheetProps {
  isOpen: boolean;
  mangaId: string;
  mangaTitle: string;
  onClose: () => void;
}

/**
 * Hairline-free draggable "Save to Shelf" bottom sheet for Manga Detail Page.
 * Supports multi-select checkboxes, inline "+ New" shelf creation (returning
 * straight here with the new shelf pre-checked), and Apply persistence.
 */
export function SaveToShelfSheet({
  isOpen,
  mangaId,
  mangaTitle,
  onClose,
}: SaveToShelfSheetProps) {
  const {
    shelves,
    catalogMap,
    createNewShelf,
    applyMangaShelves,
    acquireOverlayLock,
    showToast,
  } = useKoma();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const {
    isMounted,
    sheetState,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    handleHandlers,
    bodyHandlers,
  } = useDraggableSheet({
    isOpen: isOpen && !isCreateOpen,
    onClose,
    acquireOverlayLock,
  });

  // Sync checked shelves each time the sheet opens for a manga
  useEffect(() => {
    if (isOpen && !isCreateOpen) {
      setSelectedIds(getShelfIdsForManga(shelves, mangaId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mangaId]);

  const handleToggle = (shelfId: string) => {
    setSelectedIds((prev) =>
      prev.includes(shelfId) ? prev.filter((id) => id !== shelfId) : [...prev, shelfId]
    );
  };

  const handleInlineCreate = (input: CreateShelfInput) => {
    const created = createNewShelf(input);
    // Pre-check the newly created shelf immediately
    setSelectedIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    showToast(`Created ${created.name}`, { variant: 'saved' });
  };

  const handleApply = () => {
    const result = applyMangaShelves(mangaId, selectedIds);
    onClose();

    if (result.addedCount === 0 && result.removedCount === 0) {
      return;
    }
    if (result.addedCount === 1 && result.removedCount === 0) {
      showToast(`Saved to ${result.addedShelfNames[0]}`, { variant: 'saved' });
      return;
    }
    if (result.addedCount > 1 && result.removedCount === 0) {
      showToast(`Saved to ${result.addedCount} shelves`, { variant: 'saved' });
      return;
    }
    if (result.addedCount === 0 && result.removedCount > 0) {
      showToast('Removed from shelves', { variant: 'removed' });
      return;
    }
    showToast(`Updated shelves (${selectedIds.length})`, { variant: 'saved' });
  };

  return (
    <>
      {isMounted && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[135] flex items-end justify-center md:items-center md:p-6"
            role="presentation"
          >
            {/* Dimmed Blurred Backdrop */}
            <div
              ref={backdropRef}
              data-state={sheetState}
              onClick={onClose}
              className="koma-filter-backdrop absolute inset-0"
              aria-hidden="true"
            />

            {/* Sheet Panel */}
            <div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="save-to-shelf-title"
              data-state={sheetState}
              className="koma-filter-sheet relative z-[1] flex max-h-[82svh] w-full flex-col overflow-hidden rounded-t-[24px] md:max-w-[440px] md:rounded-[24px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                boxShadow: 'var(--filter-sheet-shadow)',
              }}
            >
              {/* Centered Drag Handle */}
              <div
                className="flex touch-none items-center justify-center pt-2.5 pb-1 md:hidden cursor-grab active:cursor-grabbing"
                {...handleHandlers}
              >
                <span
                  className="block h-[4px] w-[40px] rounded-full"
                  style={{ backgroundColor: 'var(--filter-handle)' }}
                  aria-hidden="true"
                />
              </div>

              {/* Header — Bold title + Manga subtitle + "+ New" pill */}
              <div
                className="flex items-center justify-between gap-3 px-5 pt-2.5 pb-1 md:pt-5"
                {...handleHandlers}
              >
                <div className="min-w-0">
                  <h2
                    id="save-to-shelf-title"
                    className="text-[18px] font-extrabold leading-[1.2] tracking-[-0.02em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Save to Shelf
                  </h2>
                  <p
                    className="mt-0.5 truncate text-[12.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {mangaTitle}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full border-none px-[13px] text-[12px] font-bold transition-transform active:scale-[0.95]"
                  style={{
                    backgroundColor: 'rgba(200, 138, 85, 0.16)',
                    color: '#C88A55',
                  }}
                >
                  <Plus size={13} strokeWidth={2.6} aria-hidden="true" />
                  <span>New</span>
                </button>
              </div>

              {/* Hairline-Free Shelf Checklist (ZERO border-b / divide-y!) */}
              <div
                ref={scrollBodyRef}
                className="no-scrollbar my-4 flex flex-1 flex-col gap-[10px] overflow-y-auto px-4"
                {...bodyHandlers}
              >
                {shelves.length === 0 ? (
                  <p
                    className="py-8 text-center text-[13.5px]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    No shelves yet — tap <strong style={{ color: '#C88A55' }}>+ New</strong> above to create one.
                  </p>
                ) : (
                  shelves.map((shelf) => {
                    const checked = selectedIds.includes(shelf.id);
                    return (
                      <button
                        key={shelf.id}
                        type="button"
                        onClick={() => handleToggle(shelf.id)}
                        aria-pressed={checked}
                        className="flex w-full items-center gap-3 rounded-[14px] border-none px-[6px] py-[8px] text-left transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.99]"
                        style={{
                          backgroundColor: checked
                            ? 'rgba(200, 138, 85, 0.08)'
                            : 'transparent',
                        }}
                      >
                        <ShelfCoverVisual
                          shelf={shelf}
                          catalogMap={catalogMap}
                          size="sm"
                        />

                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-[14.5px] font-bold leading-[1.3]"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {shelf.name}
                          </p>
                          <p
                            className="mt-0.5 text-[12px] tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatShelfCountLabel(shelf.mangaIds.length)}
                          </p>
                        </div>

                        <span
                          className="inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full transition-colors"
                          style={{
                            backgroundColor: checked ? '#C88A55' : 'transparent',
                            border: checked
                              ? '1.5px solid #C88A55'
                              : '1.5px solid var(--border-strong)',
                            color: '#141413',
                          }}
                          aria-hidden="true"
                        >
                          {checked && <Check size={14} strokeWidth={2.8} />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Sticky Apply Action */}
              <div
                className="px-5 pt-1"
                style={{
                  paddingBottom: 'calc(18px + env(safe-area-inset-bottom))',
                }}
              >
                <button
                  type="button"
                  onClick={handleApply}
                  className="h-[46px] w-full rounded-full border-none text-[14px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.98]"
                  style={{
                    backgroundColor: '#C88A55',
                    color: '#141413',
                  }}
                >
                  Apply
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Inline Create Shelf Sheet (returns cleanly to Save to Shelf with new shelf checked) */}
      <ShelfEditorSheet
        isOpen={isCreateOpen}
        mode="create"
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleInlineCreate}
      />
    </>
  );
}
