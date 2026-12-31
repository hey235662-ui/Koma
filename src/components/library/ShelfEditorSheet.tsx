import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ImagePlus, Layers, Search, Sparkles, X } from 'lucide-react';
import {
  type CreateShelfInput,
  type Shelf,
  type ShelfCoverMode,
  type UpdateShelfPatch,
  compressCoverImageFile,
} from '../../data/shelves';
import { komaApi } from '../../services/komaApi';
import { useKoma } from '../../context/KomaContext';
import { useDraggableSheet } from '../../hooks/useDraggableSheet';
import { ShelfCoverVisual } from './ShelfCoverVisual';

interface ShelfEditorSheetProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialShelf?: Shelf | null;
  onClose: () => void;
  onCreate?: (input: CreateShelfInput) => void;
  onSaveEdit?: (shelfId: string, patch: UpdateShelfPatch) => void;
}

export function ShelfEditorSheet({
  isOpen,
  mode,
  initialShelf = null,
  onClose,
  onCreate,
  onSaveEdit,
}: ShelfEditorSheetProps) {
  const { catalog, catalogMap, acquireOverlayLock, showToast } = useKoma();
  const shelfPresetCovers = useMemo(() => komaApi.getShelfPresetCovers(), []);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverMode, setCoverMode] = useState<ShelfCoverMode>('auto');
  const [customCover, setCustomCover] = useState<string | undefined>(undefined);
  const [selectedMangaIds, setSelectedMangaIds] = useState<string[]>([]);
  const [seriesSearch, setSeriesSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    isMounted,
    sheetState,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    handleHandlers,
    bodyHandlers,
  } = useDraggableSheet({
    isOpen,
    onClose,
    acquireOverlayLock,
  });

  // Reset form cleanly when opening in create/edit mode
  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialShelf) {
      setName(initialShelf.name);
      setDescription(initialShelf.description);
      setCoverMode(initialShelf.coverMode);
      setCustomCover(initialShelf.customCover);
      setSelectedMangaIds(initialShelf.mangaIds);
    } else {
      setName('');
      setDescription('');
      setCoverMode('auto');
      setCustomCover(undefined);
      setSelectedMangaIds([]);
    }
    setSeriesSearch('');
    setIsUploading(false);
  }, [isOpen, mode, initialShelf]);

  const filteredCatalog = useMemo(() => {
    const q = seriesSearch.trim().toLowerCase();
    if (!q) return catalog.slice(0, 20);
    return catalog
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q) ||
          item.displayGenre.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [catalog, seriesSearch]);

  const handleToggleManga = (id: string) => {
    setSelectedMangaIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please pick an image file', { variant: 'warning' });
      return;
    }
    setIsUploading(true);
    try {
      const compressed = await compressCoverImageFile(file);
      setCustomCover(compressed);
      setCoverMode('upload');
    } catch {
      showToast('Could not process that image', { variant: 'error' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectMode = (nextMode: ShelfCoverMode) => {
    if (nextMode === 'upload') {
      fileInputRef.current?.click();
      return;
    }
    if (nextMode === 'preset') {
      setCoverMode('preset');
      if (
        !customCover ||
        (!customCover.startsWith('/assets/') && !customCover.startsWith('/demo/'))
      ) {
        setCustomCover(shelfPresetCovers[0]?.src);
      }
      return;
    }
    setCoverMode('auto');
  };

  const trimmedName = name.trim();
  const canSubmit = trimmedName.length > 0 && !isUploading;

  const ctaLabel =
    mode === 'edit'
      ? 'Save Changes'
      : selectedMangaIds.length > 0
        ? `Create Shelf (${selectedMangaIds.length})`
        : 'Create Empty Shelf';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    if (mode === 'edit' && initialShelf && onSaveEdit) {
      onSaveEdit(initialShelf.id, {
        name: trimmedName,
        description: description.trim(),
        coverMode,
        customCover: coverMode === 'auto' ? undefined : customCover,
      });
    } else if (onCreate) {
      onCreate({
        name: trimmedName,
        description: description.trim(),
        coverMode,
        customCover: coverMode === 'auto' ? undefined : customCover,
        mangaIds: selectedMangaIds,
      });
    }
    onClose();
  };

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-end justify-center md:items-center md:p-6"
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

      {/* Draggable Bottom Sheet (Mobile) / Centered Dialog (Desktop) */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shelf-editor-title"
        data-state={sheetState}
        className="koma-filter-sheet relative z-[1] flex max-h-[88svh] w-full flex-col overflow-hidden rounded-t-[24px] md:max-h-[82vh] md:max-w-[490px] md:rounded-[24px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          boxShadow: 'var(--filter-sheet-shadow)',
        }}
      >
        {/* Top Drag Handle (Mobile only) */}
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

        {/* Clean Borderless Header (ZERO harsh hairline border below!) */}
        <div
          className="flex items-center justify-between gap-3 px-5 pt-2 pb-3 md:pt-5"
          {...handleHandlers}
        >
          <h2
            id="shelf-editor-title"
            className="text-[19px] font-extrabold tracking-[-0.025em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {mode === 'edit' ? 'Edit Shelf' : 'New Shelf'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shelf editor"
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-[var(--filter-close-hover)] active:scale-[0.94]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={19} strokeWidth={2.1} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div
            ref={scrollBodyRef}
            className="no-scrollbar flex-1 overflow-y-auto px-5 pb-4"
            {...bodyHandlers}
          >
            {/* Cover Customizer Block */}
            <div className="flex items-center gap-4 pt-1">
              <div className="shrink-0">
                <ShelfCoverVisual
                  shelf={{
                    coverMode,
                    customCover,
                    mangaIds: mode === 'edit' && initialShelf ? initialShelf.mangaIds : selectedMangaIds,
                  }}
                  catalogMap={catalogMap}
                  size="md"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="text-[11px] font-bold uppercase tracking-[0.11em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Cover Style
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    { id: 'auto' as const, label: 'Auto Stack', Icon: Layers },
                    { id: 'upload' as const, label: isUploading ? 'Saving…' : 'Upload', Icon: ImagePlus },
                    ...(shelfPresetCovers.length > 0
                      ? [{ id: 'preset' as const, label: 'Pick Art', Icon: Sparkles }]
                      : []),
                  ].map(({ id, label, Icon }) => {
                    const active = coverMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectMode(id)}
                        className="inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-[12px] whitespace-nowrap transition-all active:scale-[0.96]"
                        style={{
                          backgroundColor: active ? '#C88A55' : 'var(--bg-subtle)',
                          color: active ? '#141413' : 'var(--text-secondary)',
                          fontWeight: active ? 700 : 600,
                          border: active ? '1px solid #C88A55' : '1px solid transparent',
                        }}
                      >
                        <Icon size={13} strokeWidth={2.1} aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Upload custom shelf cover"
                />
              </div>
            </div>

            {/* Preset Art Horizontal Strip (shown when Pick Art selected) */}
            {coverMode === 'preset' && shelfPresetCovers.length > 0 && (
              <div className="mt-4">
                <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                  {shelfPresetCovers.map((preset) => {
                    const selected = customCover === preset.src;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCustomCover(preset.src)}
                        aria-label={`Choose cover art from ${preset.label}`}
                        aria-pressed={selected}
                        className="relative h-[78px] w-[58px] shrink-0 overflow-hidden rounded-[10px] border-none p-0 transition-transform active:scale-[0.95]"
                        style={{
                          outline: selected ? '2px solid #C88A55' : '2px solid transparent',
                          outlineOffset: 2,
                        }}
                      >
                        <img
                          src={preset.src}
                          alt={preset.label}
                          className="h-full w-full object-cover object-[center_18%]"
                        />
                        {selected && (
                          <span
                            className="absolute right-1 bottom-1 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full"
                            style={{ backgroundColor: '#C88A55', color: '#141413' }}
                          >
                            <Check size={11} strokeWidth={3} aria-hidden="true" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shelf Name */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="shelf-name-input"
                  className="text-[12px] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Shelf Name
                </label>
                <span
                  className="text-[11px] tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {name.length}/40
                </span>
              </div>
              <input
                id="shelf-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 40))}
                placeholder="e.g., Late Night Dark Fantasy"
                maxLength={40}
                required
                className="mt-1.5 h-[44px] w-full rounded-[14px] px-3.5 text-[14px] font-medium outline-none transition-colors"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {/* Description */}
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="shelf-desc-input"
                  className="text-[12px] font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Description{' '}
                  <span
                    className="font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    (optional)
                  </span>
                </label>
                <span
                  className="text-[11px] tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {description.length}/160
                </span>
              </div>
              <textarea
                id="shelf-desc-input"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 160))}
                placeholder="What kind of series belong on this shelf?"
                maxLength={160}
                className="mt-1.5 w-full resize-none rounded-[14px] px-3.5 py-2.5 text-[13.5px] leading-[1.45] outline-none transition-colors"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {/* Optional Initial Series Picker (Create Mode ONLY) */}
            {mode === 'create' && (
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <p
                    className="text-[12px] font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Add series now{' '}
                    <span
                      className="font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      (optional)
                    </span>
                  </p>
                  {selectedMangaIds.length > 0 && (
                    <span
                      className="text-[11.5px] font-semibold tabular-nums"
                      style={{ color: '#C88A55' }}
                    >
                      {selectedMangaIds.length} selected
                    </span>
                  )}
                </div>

                <div
                  className="mt-2 flex h-[38px] items-center gap-2 rounded-full px-3.5"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Search
                    size={14}
                    strokeWidth={2}
                    style={{ color: 'var(--text-muted)' }}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={seriesSearch}
                    onChange={(e) => setSeriesSearch(e.target.value)}
                    placeholder="Filter catalog titles..."
                    aria-label="Filter series to add to new shelf"
                    className="h-full w-full bg-transparent text-[13px] outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                </div>

                {/* Hairline-Free Scrollable Checklist */}
                <div className="mt-2.5 flex max-h-[196px] flex-col gap-2 overflow-y-auto pr-1">
                  {filteredCatalog.map((series) => {
                    const checked = selectedMangaIds.includes(series.id);
                    return (
                      <button
                        key={series.id}
                        type="button"
                        onClick={() => handleToggleManga(series.id)}
                        aria-pressed={checked}
                        className="flex w-full items-center gap-3 rounded-[12px] px-1.5 py-1.5 text-left transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.99]"
                        style={{
                          backgroundColor: checked
                            ? 'rgba(200, 138, 85, 0.08)'
                            : 'transparent',
                          border: 'none',
                        }}
                      >
                        <img
                          src={series.cover}
                          alt=""
                          className="h-[46px] w-[35px] shrink-0 rounded-[8px] object-cover object-[center_18%]"
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-[13.5px] font-bold leading-[1.3]"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {series.title}
                          </p>
                          <p
                            className="truncate text-[11.5px]"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {series.displayGenre} · {series.latestChapter}
                          </p>
                        </div>
                        <span
                          className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full transition-colors"
                          style={{
                            backgroundColor: checked ? '#C88A55' : 'transparent',
                            border: checked
                              ? '1.5px solid #C88A55'
                              : '1.5px solid var(--border-strong)',
                            color: '#141413',
                          }}
                          aria-hidden="true"
                        >
                          {checked && <Check size={13} strokeWidth={2.8} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer Primary CTA (ZERO hairline border above) */}
          <div
            className="px-5 pt-2.5"
            style={{
              paddingBottom: 'calc(18px + env(safe-area-inset-bottom))',
            }}
          >
            <button
              type="submit"
              disabled={!canSubmit}
              className="h-[46px] w-full rounded-full border-none text-[14px] font-bold transition-all active:scale-[0.98] disabled:opacity-45"
              style={{
                backgroundColor: '#C88A55',
                color: '#141413',
              }}
            >
              {ctaLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
