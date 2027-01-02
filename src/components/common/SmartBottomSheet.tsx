import {
  useId,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useSmartBottomSheet } from '../../hooks/useSmartBottomSheet';
import {
  type SmartSheetSnap,
  getSnapMaxHeightCss,
} from '../../utils/bottomSheetHelpers';

export interface SmartBottomSheetFooterContext {
  isKeyboardOpen: boolean;
  isFullScreen: boolean;
}

export interface SmartBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  acquireOverlayLock?: () => () => void;
  initialSnap?: SmartSheetSnap;
  expandOnKeyboard?: boolean;
  closeDisabled?: boolean;
  title: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  titleExtra?: ReactNode;
  headerRight?: ReactNode;
  showCloseButton?: boolean;
  closeAriaLabel?: string;
  subHeader?: ReactNode;
  footer?:
    | ReactNode
    | ((ctx: SmartBottomSheetFooterContext) => ReactNode);
  onFormSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  maxWidthClassName?: string;
  zIndexClassName?: string;
  backdropClassName?: string;
  sheetClassName?: string;
  sheetStyle?: CSSProperties;
  handleColor?: string;
  headerStyle?: CSSProperties;
  headerClassName?: string;
  bodyClassName?: string;
  bodyStyle?: CSSProperties;
  footerClassName?: string;
  footerStyle?: CSSProperties;
  scrollBodyRef?: RefObject<HTMLDivElement | null>;
  dragHandleTestId?: string;
  ariaLabelledBy?: string;
  extraOverlayContent?: ReactNode;
  children: ReactNode;
}

export function SmartBottomSheet({
  isOpen,
  onClose,
  acquireOverlayLock,
  initialSnap = 'medium',
  expandOnKeyboard = false,
  closeDisabled = false,
  title,
  eyebrow,
  subtitle,
  titleExtra,
  headerRight,
  showCloseButton = true,
  closeAriaLabel = 'Close sheet',
  subHeader,
  footer,
  onFormSubmit,
  maxWidthClassName = 'md:max-w-[480px]',
  zIndexClassName = 'z-[135]',
  backdropClassName = 'koma-filter-backdrop',
  sheetClassName = '',
  sheetStyle,
  handleColor,
  headerStyle,
  headerClassName = '',
  bodyClassName = 'px-5 pb-4 pt-1 md:px-6',
  bodyStyle,
  footerClassName = 'px-5 pt-3 md:px-6 md:pb-5',
  footerStyle,
  scrollBodyRef: externalScrollBodyRef,
  dragHandleTestId,
  ariaLabelledBy,
  extraOverlayContent,
  children,
}: SmartBottomSheetProps) {
  const generatedTitleId = useId();
  const titleId = ariaLabelledBy || generatedTitleId;

  const {
    isMounted,
    sheetState,
    detent,
    isFullScreen,
    isKeyboardOpen,
    isMobile,
    visualViewportHeight,
    sheetRef,
    backdropRef,
    assignScrollBodyRef,
    handleHandlers,
  } = useSmartBottomSheet({
    isOpen,
    onClose,
    acquireOverlayLock,
    initialSnap,
    expandOnKeyboard,
    closeDisabled,
    externalScrollBodyRef,
  });

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  const resolvedFooter =
    typeof footer === 'function'
      ? footer({ isKeyboardOpen, isFullScreen })
      : footer;

  const snapCapCss = getSnapMaxHeightCss(initialSnap);

  const computedMobileSheetStyle: CSSProperties = isMobile
    ? ({
        '--smart-sheet-default-max-h': snapCapCss,
        '--smart-sheet-full-h': visualViewportHeight
          ? `${visualViewportHeight}px`
          : '100dvh',
        paddingTop: detent === 'full' ? 'env(safe-area-inset-top)' : undefined,
        borderColor: detent === 'full' ? 'transparent' : undefined,
      } as CSSProperties)
    : {};

  const scrollBodyNode = (
    <div
      ref={assignScrollBodyRef}
      className={`no-scrollbar flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}
      style={bodyStyle}
    >
      {children}

      {/* Keyboard-Smart Un-Pinned Footer: flows inline at end of scroll area while typing */}
      {resolvedFooter && isKeyboardOpen && (
        <div
          data-testid="smart-sheet-inline-footer"
          className="mt-5 pb-3"
        >
          {resolvedFooter}
        </div>
      )}
    </div>
  );

  const stickyFooterNode =
    resolvedFooter && !isKeyboardOpen ? (
      <div
        data-testid="smart-sheet-sticky-footer"
        className={`shrink-0 ${footerClassName}`}
        style={{
          paddingBottom: 'calc(18px + env(safe-area-inset-bottom))',
          backgroundColor: sheetStyle?.backgroundColor || 'var(--bg-surface)',
          ...footerStyle,
        }}
      >
        {resolvedFooter}
      </div>
    ) : null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClassName} flex items-end justify-center md:items-center md:p-6`}
      role="presentation"
    >
      <div
        ref={backdropRef}
        data-state={sheetState}
        onClick={() => {
          if (!closeDisabled) onClose();
        }}
        className={`${backdropClassName} fixed inset-0`}
        aria-hidden="true"
      />

      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-state={sheetState}
        data-snap={initialSnap}
        data-detent={detent}
        data-keyboard-open={isKeyboardOpen ? 'true' : 'false'}
        className={`koma-smart-sheet relative z-[1] flex w-full flex-col overflow-hidden ${maxWidthClassName} ${sheetClassName}`}
        style={{
          ...sheetStyle,
          ...computedMobileSheetStyle,
        }}
      >
        {extraOverlayContent}

        {/* Top Draggable Chrome (Generous Touch Handle + Header) */}
        <div
          data-testid={dragHandleTestId}
          {...handleHandlers}
          className="shrink-0 select-none touch-none"
        >
          {/* Mobile Tactile Drag Handle with generous vertical hit target */}
          <div className="flex min-h-[26px] w-full cursor-grab items-center justify-center pt-2.5 pb-1 active:cursor-grabbing md:hidden">
            <span
              aria-hidden="true"
              className="block h-[4px] w-10 rounded-full transition-opacity"
              style={{
                backgroundColor: handleColor || 'var(--filter-handle)',
              }}
            />
          </div>

          {/* Header */}
          <div
            className={`flex items-center justify-between gap-3 px-5 pb-3 pt-1.5 md:px-6 md:pt-5 ${headerClassName}`}
            style={headerStyle}
          >
            <div className="min-w-0 flex-1">
              {eyebrow && (
                <p
                  className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: '#C88A55' }}
                >
                  {eyebrow}
                </p>
              )}
              <div className="flex items-center gap-2.5">
                <h2
                  id={titleId}
                  className="truncate text-[19px] font-extrabold leading-[1.2] tracking-[-0.02em]"
                  style={{ color: sheetStyle?.color || 'var(--text-primary)' }}
                >
                  {title}
                </h2>
                {titleExtra}
              </div>
              {subtitle && (
                <p
                  className="mt-0.5 truncate text-[12.5px] font-medium"
                  style={{
                    color: sheetStyle?.color
                      ? 'currentColor'
                      : 'var(--text-secondary)',
                    opacity: sheetStyle?.color ? 0.72 : 1,
                  }}
                >
                  {subtitle}
                </p>
              )}
            </div>

            {headerRight ? (
              <div className="flex shrink-0 items-center gap-2">
                {headerRight}
              </div>
            ) : showCloseButton ? (
              <button
                type="button"
                onClick={() => {
                  if (!closeDisabled) onClose();
                }}
                disabled={closeDisabled}
                aria-label={closeAriaLabel}
                className="koma-filter-close-btn inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border-none active:scale-[0.92] disabled:opacity-40"
                style={
                  sheetStyle?.color
                    ? { color: 'currentColor', opacity: 0.75 }
                    : undefined
                }
              >
                <X size={18.5} strokeWidth={1.9} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Optional Fixed Sub-Header (e.g. Tabs, Format Switcher, Search Toolbar) */}
        {subHeader && <div className="shrink-0">{subHeader}</div>}

        {/* Form-aware Scrollable Body + Smart Sticky/Inline Footer */}
        {onFormSubmit ? (
          <form
            onSubmit={onFormSubmit}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            {scrollBodyNode}
            {stickyFooterNode}
          </form>
        ) : (
          <>
            {scrollBodyNode}
            {stickyFooterNode}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
