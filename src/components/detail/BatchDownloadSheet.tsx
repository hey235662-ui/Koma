import { useEffect, useMemo, useState } from 'react';
import { Check, Download, FileDown } from 'lucide-react';
import type { DownloadFormat } from '../../data/settings';
import {
  estimateChapterSizeMb,
  formatEstimatedSizeLabel,
  type DownloadProgressInfo,
} from '../../services/downloadEngine';
import type { MangaChapter, ReadingProgressEntry } from '../../types/manga';
import { isChapterMarkedRead } from '../../utils/readerHelpers';
import { SmartBottomSheet } from '../common/SmartBottomSheet';

interface BatchDownloadSheetProps {
  isOpen: boolean;
  mangaTitle: string;
  chapters: MangaChapter[];
  lastReadChapter: number | null;
  progress?: ReadingProgressEntry;
  format: DownloadFormat;
  onChangeFormat: (next: DownloadFormat) => void;
  onDownloadBatch: (
    selectedChapters: MangaChapter[],
    format: DownloadFormat,
    onProgress: (info: DownloadProgressInfo) => void
  ) => Promise<void>;
  onClose: () => void;
  acquireOverlayLock: () => () => void;
}

const FORMAT_OPTIONS: Array<{ value: DownloadFormat; label: string }> = [
  { value: 'pdf', label: 'PDF' },
  { value: 'cbz', label: 'CBZ' },
  { value: 'zip', label: 'ZIP' },
];

export function BatchDownloadSheet({
  isOpen,
  mangaTitle,
  chapters,
  lastReadChapter,
  progress,
  format,
  onChangeFormat,
  onDownloadBatch,
  onClose,
  acquireOverlayLock,
}: BatchDownloadSheetProps) {
  const orderedChapters = useMemo(
    () => [...chapters].sort((a, b) => a.number - b.number),
    [chapters]
  );

  const unreadChapterNumbers = useMemo(
    () =>
      orderedChapters
        .filter((ch) => !isChapterMarkedRead(ch.number, lastReadChapter, progress))
        .map((ch) => ch.number),
    [orderedChapters, lastReadChapter, progress]
  );

  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [progressInfo, setProgressInfo] = useState<DownloadProgressInfo | null>(null);

  // Pre-select unread chapters if any, otherwise first 3 chapters when opening
  useEffect(() => {
    if (!isOpen) return;
    setIsDownloading(false);
    setProgressInfo(null);
    if (unreadChapterNumbers.length > 0) {
      setSelectedNumbers(unreadChapterNumbers);
    } else {
      setSelectedNumbers(orderedChapters.slice(0, 3).map((ch) => ch.number));
    }
  }, [isOpen, unreadChapterNumbers, orderedChapters]);

  const selectedSet = useMemo(() => new Set(selectedNumbers), [selectedNumbers]);

  const selectedChapters = useMemo(
    () => orderedChapters.filter((ch) => selectedSet.has(ch.number)),
    [orderedChapters, selectedSet]
  );

  const totalEstimatedMb = useMemo(
    () =>
      selectedChapters.reduce(
        (sum, ch) => sum + estimateChapterSizeMb(ch.pageCount, format),
        0
      ),
    [selectedChapters, format]
  );

  const toggleChapter = (chapterNumber: number) => {
    if (isDownloading) return;
    setSelectedNumbers((prev) =>
      prev.includes(chapterNumber)
        ? prev.filter((n) => n !== chapterNumber)
        : [...prev, chapterNumber]
    );
  };

  const handleSelectAll = () => {
    if (isDownloading) return;
    setSelectedNumbers(orderedChapters.map((ch) => ch.number));
  };

  const handleSelectUnread = () => {
    if (isDownloading) return;
    setSelectedNumbers(unreadChapterNumbers);
  };

  const handleClear = () => {
    if (isDownloading) return;
    setSelectedNumbers([]);
  };

  const handleStartBatch = async () => {
    if (selectedChapters.length === 0 || isDownloading) return;
    setIsDownloading(true);
    setProgressInfo({
      percent: 2,
      completedChapters: 0,
      totalChapters: selectedChapters.length,
      currentLabel: `Preparing ${selectedChapters.length} chapters…`,
    });
    try {
      await onDownloadBatch(selectedChapters, format, (info) => {
        setProgressInfo(info);
      });
      window.setTimeout(() => {
        setIsDownloading(false);
        onClose();
      }, 280);
    } catch {
      setIsDownloading(false);
      setProgressInfo(null);
    }
  };

  const count = selectedChapters.length;
  const ctaText =
    count === 0
      ? 'Select Chapters to Download'
      : `Download ${count} ${count === 1 ? 'Chapter' : 'Chapters'} (.zip)`;

  const formatSubHeader = (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 pb-3.5 md:px-6">
      <div
        role="radiogroup"
        aria-label="Batch download format"
        className="inline-flex items-center gap-1 rounded-full p-[3px]"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <span
          className="inline-flex items-center gap-1 pl-2 pr-1 text-[11px] font-bold uppercase tracking-[0.06em]"
          style={{ color: 'var(--text-muted)' }}
        >
          <FileDown size={12} strokeWidth={2} aria-hidden="true" />
          <span>Format</span>
        </span>
        {FORMAT_OPTIONS.map((opt) => {
          const active = format === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={isDownloading}
              onClick={() => onChangeFormat(opt.value)}
              className="h-[26px] rounded-full border-none px-2.5 text-[11.5px] transition-colors"
              style={{
                backgroundColor: active ? '#C88A55' : 'transparent',
                color: active ? '#141413' : 'var(--text-secondary)',
                fontWeight: active ? 700 : 600,
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-[12px] font-semibold">
        <button
          type="button"
          onClick={handleSelectAll}
          disabled={isDownloading}
          className="rounded-full border-none px-2.5 py-1 transition-colors hover:opacity-80"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          Select All
        </button>
        <button
          type="button"
          onClick={handleSelectUnread}
          disabled={isDownloading || unreadChapterNumbers.length === 0}
          className="rounded-full border-none px-2.5 py-1 transition-colors hover:opacity-80 disabled:opacity-45"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            color: '#C88A55',
          }}
        >
          Unread ({unreadChapterNumbers.length})
        </button>
        {selectedNumbers.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            disabled={isDownloading}
            className="rounded-full border-none bg-transparent px-2 py-1 transition-opacity hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );

  return (
    <SmartBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      acquireOverlayLock={acquireOverlayLock}
      initialSnap="tall"
      closeDisabled={isDownloading}
      title="Download Chapters"
      subtitle={mangaTitle}
      ariaLabelledBy="batch-download-title"
      closeAriaLabel="Close download sheet"
      dragHandleTestId="batch-download-drag-handle"
      zIndexClassName="z-[135]"
      maxWidthClassName="md:max-w-[490px]"
      subHeader={formatSubHeader}
      bodyClassName="px-5 py-1.5 md:px-6"
      footerClassName="px-5 pt-3 md:px-6 md:pb-5"
      footer={
        <>
          {count > 0 && !isDownloading && (
            <div
              className="mb-2.5 flex items-center justify-between text-[12px] font-semibold tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>
                {count} {count === 1 ? 'chapter' : 'chapters'} · {format.toUpperCase()} inside ZIP
              </span>
              <span style={{ color: '#C88A55' }}>~{totalEstimatedMb.toFixed(1)} MB est.</span>
            </div>
          )}

          {isDownloading && progressInfo && (
            <div className="mb-3">
              <div className="flex items-center justify-between text-[12px] font-semibold">
                <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                  {progressInfo.currentLabel}
                </span>
                <span className="tabular-nums" style={{ color: '#C88A55' }}>
                  {progressInfo.percent}%
                </span>
              </div>
              <div
                className="mt-1.5 h-[6px] w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${progressInfo.percent}%`,
                    backgroundColor: '#C88A55',
                  }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleStartBatch}
            disabled={count === 0 || isDownloading}
            className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full border-none px-5 text-[14px] font-bold transition-all hover:bg-[#B87A45] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor: '#C88A55',
              color: '#141413',
              boxShadow: count > 0 ? '0 10px 24px -10px rgba(200, 138, 85, 0.5)' : 'none',
            }}
          >
            <Download size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>
              {isDownloading
                ? `Bundling Archive… ${progressInfo?.percent ?? 0}%`
                : ctaText}
            </span>
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5 pb-3">
        {orderedChapters.map((ch) => {
          const checked = selectedSet.has(ch.number);
          const isRead = isChapterMarkedRead(ch.number, lastReadChapter, progress);
          return (
            <button
              key={ch.id}
              type="button"
              role="checkbox"
              aria-checked={checked}
              disabled={isDownloading}
              onClick={() => toggleChapter(ch.number)}
              className="flex min-h-[52px] w-full items-center gap-3 rounded-[14px] border-none px-3 py-2.5 text-left transition-colors active:scale-[0.99]"
              style={{
                backgroundColor: checked
                  ? 'rgba(200, 138, 85, 0.11)'
                  : 'var(--bg-subtle)',
              }}
            >
              <span
                aria-hidden="true"
                className="inline-flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[6px] transition-colors"
                style={{
                  backgroundColor: checked ? '#C88A55' : 'transparent',
                  border: checked
                    ? '1.5px solid #C88A55'
                    : '1.5px solid var(--border-strong)',
                  color: '#141413',
                }}
              >
                {checked && <Check size={13} strokeWidth={2.8} />}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[13px] font-bold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Ch. {ch.number}
                  </span>
                  <span
                    className="truncate text-[13px] font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {ch.title}
                  </span>
                </div>
                <p
                  className="mt-0.5 text-[11.5px] tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {ch.pageCount} pages · {formatEstimatedSizeLabel(ch.pageCount, format)}
                  {isRead ? ' · Read' : ''}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </SmartBottomSheet>
  );
}
