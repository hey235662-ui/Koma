import { type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useDraggableSheet } from '../../hooks/useDraggableSheet';
import type {
  ReaderCanvas,
  ReaderFitMode,
  ReaderMode,
  ReaderSettings,
} from '../../types/manga';
import {
  READER_CANVAS_TOKENS,
  clampBrightness,
  clampDesktopWidth,
} from '../../utils/readerHelpers';

interface ReaderSettingsSheetProps {
  isOpen: boolean;
  settings: ReaderSettings;
  onUpdate: (partial: Partial<ReaderSettings>) => void;
  onClose: () => void;
}

const MODE_OPTIONS: Array<{ value: ReaderMode; label: string }> = [
  { value: 'vertical', label: 'Vertical' },
  { value: 'rtl', label: 'RTL' },
  { value: 'ltr', label: 'LTR' },
];

const CANVAS_OPTIONS: Array<{
  value: ReaderCanvas;
  label: string;
  swatch: string;
  swatchBorder: string;
}> = [
  {
    value: 'amoled',
    label: 'AMOLED',
    swatch: '#000000',
    swatchBorder: 'rgba(255,255,255,0.22)',
  },
  {
    value: 'obsidian',
    label: 'Obsidian',
    swatch: '#0E0E0D',
    swatchBorder: 'rgba(255,255,255,0.2)',
  },
  {
    value: 'paper',
    label: 'Paper',
    swatch: '#F7F4EF',
    swatchBorder: 'rgba(20,20,19,0.2)',
  },
];

const FIT_OPTIONS: Array<{ value: ReaderFitMode; label: string }> = [
  { value: 'width', label: 'Fit Width' },
  { value: 'screen', label: 'Fit Screen' },
];

function ReaderToggle({
  label,
  checked,
  onToggle,
  tokens,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  tokens: (typeof READER_CANVAS_TOKENS)[ReaderCanvas];
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-4 bg-transparent border-none py-1 text-left active:scale-[0.99]"
    >
      <span
        className="text-[13.5px] font-semibold"
        style={{ color: tokens.text }}
      >
        {label}
      </span>
      <span
        aria-hidden="true"
        className="relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full p-[3px]"
        style={{
          backgroundColor: checked ? '#C88A55' : tokens.surfaceMuted,
          border: checked ? '1px solid #C88A55' : `1px solid ${tokens.borderStrong}`,
          transition: 'background-color 200ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease',
        }}
      >
        <span
          className="block h-[18px] w-[18px] rounded-full shadow-sm"
          style={{
            backgroundColor: checked ? '#141413' : tokens.isLight ? '#FFFFFF' : '#F7F6F3',
            transform: checked ? 'translateX(20px)' : 'translateX(0)',
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </span>
    </button>
  );
}

export function ReaderSettingsSheet({
  isOpen,
  settings,
  onUpdate,
  onClose,
}: ReaderSettingsSheetProps) {
  const {
    isMounted,
    sheetState,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    handleChromePointerDown,
    handleChromePointerMove,
    handleChromePointerUp,
  } = useDraggableSheet(isOpen, onClose);

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  const tokens = READER_CANVAS_TOKENS[settings.canvas];
  const activeModeIndex = Math.max(
    0,
    MODE_OPTIONS.findIndex((o) => o.value === settings.mode)
  );
  const brightnessPct = ((settings.brightness - 55) / (100 - 55)) * 100;
  const widthPct = ((settings.desktopWidth - 600) / (1000 - 600)) * 100;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6"
      role="presentation"
    >
      {/* Light translucent backdrop so live Brightness/Sepia/Canvas changes stay visible behind */}
      <div
        ref={backdropRef}
        data-state={sheetState}
        onClick={onClose}
        aria-hidden="true"
        className="koma-reader-sheet-backdrop fixed inset-0 z-[60]"
      />

      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="koma-reader-settings-title"
        data-state={sheetState}
        className="koma-reader-sheet relative z-[61] flex flex-col overflow-hidden"
        style={
          {
            backgroundColor: tokens.surface,
            borderColor: tokens.borderStrong,
            color: tokens.text,
            '--reader-thumb-border': tokens.isLight ? '#FFFFFF' : '#141413',
          } as CSSProperties
        }
      >
        {/* Drag Handle + Header */}
        <div
          data-testid="reader-settings-drag-handle"
          onPointerDown={handleChromePointerDown}
          onPointerMove={handleChromePointerMove}
          onPointerUp={handleChromePointerUp}
          onPointerCancel={handleChromePointerUp}
          className="shrink-0 select-none touch-none"
        >
          <div className="flex justify-center pt-2.5 pb-1 md:hidden">
            <span
              aria-hidden="true"
              className="block h-[4px] w-[38px] rounded-full"
              style={{
                backgroundColor: tokens.isLight
                  ? 'rgba(20, 20, 19, 0.2)'
                  : 'rgba(247, 246, 243, 0.22)',
              }}
            />
          </div>

          <div
            className="flex items-center justify-between px-5 pt-2 pb-3.5 md:px-6 md:pt-5 md:pb-4"
            style={{ borderBottom: `1px solid ${tokens.border}` }}
          >
            <h2
              id="koma-reader-settings-title"
              className="text-[20px] font-extrabold leading-none tracking-[-0.025em]"
              style={{ color: tokens.text }}
            >
              Reader Settings
            </h2>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader settings"
              className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-transparent border-none hover:opacity-75 active:scale-[0.92] transition-all"
              style={{ color: tokens.textSecondary }}
            >
              <X size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Settings Body */}
        <div
          ref={scrollBodyRef}
          className="no-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5 md:px-6"
          style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
        >
          {/* 1. READING MODE */}
          <section aria-labelledby="reader-sec-mode">
            <p
              id="reader-sec-mode"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: '#C88A55' }}
            >
              Reading Mode
            </p>
            <div
              role="group"
              aria-label="Reading mode"
              className="relative grid grid-cols-3 rounded-full p-1"
              style={{
                backgroundColor: tokens.surfaceMuted,
                border: `1px solid ${tokens.border}`,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full"
                style={{
                  backgroundColor: '#C88A55',
                  transform: `translateX(${activeModeIndex * 100}%)`,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {MODE_OPTIONS.map((opt) => {
                const active = settings.mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdate({ mode: opt.value })}
                    className="relative z-[1] inline-flex h-[36px] items-center justify-center rounded-full bg-transparent border-none text-[13px] whitespace-nowrap active:scale-[0.96]"
                    style={{
                      color: active ? '#141413' : tokens.textSecondary,
                      fontWeight: active ? 700 : 600,
                      transition: 'color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. CANVAS */}
          <section aria-labelledby="reader-sec-canvas">
            <p
              id="reader-sec-canvas"
              className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: '#C88A55' }}
            >
              Canvas
            </p>
            <div className="grid grid-cols-3 gap-2">
              {CANVAS_OPTIONS.map((opt) => {
                const active = settings.canvas === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdate({ canvas: opt.value })}
                    className="inline-flex h-[42px] items-center justify-center gap-2 rounded-full px-3 text-[12.5px] font-semibold whitespace-nowrap active:scale-[0.96]"
                    style={{
                      backgroundColor: active
                        ? 'rgba(200, 138, 85, 0.14)'
                        : 'transparent',
                      border: active
                        ? '1.5px solid #C88A55'
                        : `1px solid ${tokens.borderStrong}`,
                      color: tokens.text,
                      transition:
                        'background-color 180ms ease, border-color 180ms ease, transform 140ms ease',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-[14px] w-[14px] shrink-0 rounded-full"
                      style={{
                        backgroundColor: opt.swatch,
                        border: `1px solid ${opt.swatchBorder}`,
                      }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. EYE COMFORT */}
          <section aria-labelledby="reader-sec-comfort" className="flex flex-col gap-3.5">
            <p
              id="reader-sec-comfort"
              className="text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: '#C88A55' }}
            >
              Eye Comfort
            </p>

            {/* Brightness Slider */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="koma-reader-brightness"
                  className="text-[13.5px] font-semibold"
                  style={{ color: tokens.text }}
                >
                  Brightness
                </label>
                <span
                  className="text-[12px] font-semibold tabular-nums"
                  style={{ color: tokens.textSecondary }}
                >
                  {settings.brightness}%
                </span>
              </div>
              <input
                id="koma-reader-brightness"
                type="range"
                min={55}
                max={100}
                step={1}
                value={settings.brightness}
                onChange={(e) =>
                  onUpdate({ brightness: clampBrightness(Number(e.target.value)) })
                }
                className="koma-reader-slider w-full"
                style={{
                  background: `linear-gradient(to right, #C88A55 0%, #C88A55 ${brightnessPct}%, ${tokens.hudTrack} ${brightnessPct}%, ${tokens.hudTrack} 100%)`,
                }}
              />
            </div>

            <ReaderToggle
              label="Warm Sepia"
              checked={settings.warmSepia}
              onToggle={() => onUpdate({ warmSepia: !settings.warmSepia })}
              tokens={tokens}
            />
          </section>

          {/* 4. LAYOUT */}
          <section aria-labelledby="reader-sec-layout" className="flex flex-col gap-3.5">
            <p
              id="reader-sec-layout"
              className="text-[10.5px] font-bold uppercase tracking-[0.14em] leading-none"
              style={{ color: '#C88A55' }}
            >
              Layout
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {FIT_OPTIONS.map((opt) => {
                const active = settings.fitMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdate({ fitMode: opt.value })}
                    className="inline-flex h-[40px] items-center justify-center rounded-full px-4 text-[13px] font-semibold active:scale-[0.96]"
                    style={{
                      backgroundColor: active
                        ? 'rgba(200, 138, 85, 0.14)'
                        : 'transparent',
                      border: active
                        ? '1.5px solid #C88A55'
                        : `1px solid ${tokens.borderStrong}`,
                      color: tokens.text,
                      transition:
                        'background-color 180ms ease, border-color 180ms ease, transform 140ms ease',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Desktop Page Width Slider */}
            <div className="hidden lg:flex flex-col gap-2 pt-0.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="koma-reader-width"
                  className="text-[13.5px] font-semibold"
                  style={{ color: tokens.text }}
                >
                  Page Width
                </label>
                <span
                  className="text-[12px] font-semibold tabular-nums"
                  style={{ color: tokens.textSecondary }}
                >
                  {settings.desktopWidth}px
                </span>
              </div>
              <input
                id="koma-reader-width"
                type="range"
                min={600}
                max={1000}
                step={20}
                value={settings.desktopWidth}
                onChange={(e) =>
                  onUpdate({
                    desktopWidth: clampDesktopWidth(Number(e.target.value)),
                  })
                }
                className="koma-reader-slider w-full"
                style={{
                  background: `linear-gradient(to right, #C88A55 0%, #C88A55 ${widthPct}%, ${tokens.hudTrack} ${widthPct}%, ${tokens.hudTrack} 100%)`,
                }}
              />
            </div>

            <ReaderToggle
              label="Seamless Scroll"
              checked={settings.seamlessScroll}
              onToggle={() =>
                onUpdate({ seamlessScroll: !settings.seamlessScroll })
              }
              tokens={tokens}
            />

            <ReaderToggle
              label="Mini Page Indicator"
              checked={settings.miniIndicator}
              onToggle={() =>
                onUpdate({ miniIndicator: !settings.miniIndicator })
              }
              tokens={tokens}
            />
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}
