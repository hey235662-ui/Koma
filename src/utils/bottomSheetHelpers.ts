export type SmartSheetSnap = 'auto' | 'compact' | 'medium' | 'tall';
export type SmartSheetDetent = 'default' | 'full';
export type SmartSheetReleaseAction =
  | 'expand-full'
  | 'step-down'
  | 'spring-back'
  | 'dismiss';

export const SMART_SHEET_MOBILE_BREAKPOINT_PX = 768;
export const SMART_SHEET_EXPAND_DISTANCE_PX = 68;
export const SMART_SHEET_EXPAND_VELOCITY_PX_MS = 0.42;
export const SMART_SHEET_STEP_DOWN_DISTANCE_PX = 56;
export const SMART_SHEET_STEP_DOWN_VELOCITY_PX_MS = 0.38;
export const SMART_SHEET_DISMISS_DISTANCE_PX = 104;
export const SMART_SHEET_DISMISS_VELOCITY_PX_MS = 0.52;
export const SMART_SHEET_FULL_DISMISS_EXTRA_PX = 96;
export const SMART_SHEET_FULL_DISMISS_VELOCITY_PX_MS = 0.82;
export const SMART_SHEET_KEYBOARD_MIN_DELTA_PX = 120;

const SNAP_VH_RATIO: Record<Exclude<SmartSheetSnap, 'auto'>, number> = {
  compact: 0.54,
  medium: 0.66,
  tall: 0.78,
};

const SNAP_MAX_VH_RATIO: Record<SmartSheetSnap, number> = {
  auto: 0.78,
  compact: 0.6,
  medium: 0.72,
  tall: 0.82,
};

export function isSmartSheetMobileViewport(viewportWidth?: number): boolean {
  if (typeof viewportWidth === 'number') {
    return viewportWidth < SMART_SHEET_MOBILE_BREAKPOINT_PX;
  }
  return (
    typeof window !== 'undefined' &&
    window.innerWidth < SMART_SHEET_MOBILE_BREAKPOINT_PX
  );
}

/**
 * Computes the smart default cap in CSS `dvh` or pixel height for a given snap
 * preset so compact sheets never open taller than needed while taller sheets
 * comfortably display rich lists without stretching to 90% unconditionally.
 */
export function getSnapMaxHeightCss(snap: SmartSheetSnap): string {
  switch (snap) {
    case 'compact':
      return '56dvh';
    case 'medium':
      return '68dvh';
    case 'tall':
      return '78dvh';
    case 'auto':
    default:
      return '76dvh';
  }
}

export function resolveInitialSheetHeightPx(
  snap: SmartSheetSnap,
  viewportHeight: number,
  contentHeightPx?: number
): number {
  const safeVh = Math.max(320, Math.round(viewportHeight));
  const maxAllowed = Math.round(safeVh * SNAP_MAX_VH_RATIO[snap]);
  const minFloor = Math.min(260, Math.round(safeVh * 0.42));

  if (snap === 'auto') {
    const target =
      typeof contentHeightPx === 'number' && contentHeightPx > 0
        ? Math.round(contentHeightPx)
        : Math.round(safeVh * 0.62);
    return Math.max(minFloor, Math.min(maxAllowed, target));
  }

  const presetTarget = Math.round(safeVh * SNAP_VH_RATIO[snap]);
  if (typeof contentHeightPx === 'number' && contentHeightPx > 0) {
    return Math.max(
      Math.min(minFloor, Math.round(contentHeightPx)),
      Math.min(maxAllowed, presetTarget, Math.round(contentHeightPx))
    );
  }
  return Math.max(minFloor, Math.min(maxAllowed, presetTarget));
}

export interface DragVisualFrame {
  mode: 'resize' | 'translate';
  heightPx: number;
  translateYPx: number;
  cornerRadiusPx: number;
  backdropOpacity: number;
}

/**
 * Computes 60fps intermediate drag visual values for both `default` and `full`
 * detents:
 * - Dragging UP from `default` grows height smoothly toward `fullHeightPx`
 *   while softening top corners to 0px.
 * - Dragging DOWN from `default` translates the sheet downward and fades the backdrop.
 * - Dragging DOWN from `full` first shrinks height smoothly back toward
 *   `defaultHeightPx` (restoring 28px corners), then translates downward once
 *   below `defaultHeightPx`.
 */
export function computeSmartDragVisual({
  currentDetent,
  deltaY,
  defaultHeightPx,
  fullHeightPx,
  maxCornerRadiusPx = 28,
}: {
  currentDetent: SmartSheetDetent;
  deltaY: number;
  defaultHeightPx: number;
  fullHeightPx: number;
  maxCornerRadiusPx?: number;
}): DragVisualFrame {
  const safeDefault = Math.max(200, Math.min(defaultHeightPx, fullHeightPx));
  const safeFull = Math.max(safeDefault + 1, fullHeightPx);
  const stepRange = safeFull - safeDefault;

  if (currentDetent === 'default') {
    if (deltaY < 0) {
      const nextHeight = Math.min(safeFull, safeDefault + Math.abs(deltaY));
      const expandProgress = Math.max(
        0,
        Math.min(1, (nextHeight - safeDefault) / stepRange)
      );
      return {
        mode: 'resize',
        heightPx: Math.round(nextHeight),
        translateYPx: 0,
        cornerRadiusPx: Math.round(maxCornerRadiusPx * (1 - expandProgress)),
        backdropOpacity: 1,
      };
    }

    const downProgress = Math.max(0, Math.min(1, deltaY / 340));
    return {
      mode: 'translate',
      heightPx: safeDefault,
      translateYPx: Math.round(deltaY),
      cornerRadiusPx: maxCornerRadiusPx,
      backdropOpacity: Number(Math.max(0.06, 1 - downProgress * 0.9).toFixed(3)),
    };
  }

  // currentDetent === 'full'
  if (deltaY <= 0) {
    return {
      mode: 'resize',
      heightPx: safeFull,
      translateYPx: 0,
      cornerRadiusPx: 0,
      backdropOpacity: 1,
    };
  }

  if (deltaY <= stepRange) {
    const nextHeight = Math.max(safeDefault, safeFull - deltaY);
    const stepProgress = Math.max(0, Math.min(1, deltaY / stepRange));
    return {
      mode: 'resize',
      heightPx: Math.round(nextHeight),
      translateYPx: 0,
      cornerRadiusPx: Math.round(maxCornerRadiusPx * stepProgress),
      backdropOpacity: 1,
    };
  }

  const pastDefault = deltaY - stepRange;
  const downProgress = Math.max(0, Math.min(1, pastDefault / 320));
  return {
    mode: 'translate',
    heightPx: safeDefault,
    translateYPx: Math.round(pastDefault),
    cornerRadiusPx: maxCornerRadiusPx,
    backdropOpacity: Number(Math.max(0.06, 1 - downProgress * 0.9).toFixed(3)),
  };
}

/**
 * Resolves Instagram-style snap/step-down/dismiss behavior when the user
 * releases a drag gesture.
 */
export function resolveDragReleaseAction({
  currentDetent,
  deltaY,
  velocityY,
  defaultHeightPx,
  fullHeightPx,
}: {
  currentDetent: SmartSheetDetent;
  deltaY: number;
  velocityY: number;
  defaultHeightPx: number;
  fullHeightPx: number;
}): SmartSheetReleaseAction {
  const stepRange = Math.max(40, fullHeightPx - defaultHeightPx);

  if (currentDetent === 'default') {
    if (
      deltaY < -SMART_SHEET_EXPAND_DISTANCE_PX ||
      (deltaY < -24 && velocityY < -SMART_SHEET_EXPAND_VELOCITY_PX_MS)
    ) {
      return 'expand-full';
    }
    if (
      deltaY > SMART_SHEET_DISMISS_DISTANCE_PX ||
      (deltaY > 40 && velocityY > SMART_SHEET_DISMISS_VELOCITY_PX_MS)
    ) {
      return 'dismiss';
    }
    return 'spring-back';
  }

  // currentDetent === 'full': step down to default first unless strong continuous dismiss swipe
  if (
    deltaY > stepRange + SMART_SHEET_FULL_DISMISS_EXTRA_PX ||
    (deltaY > Math.max(150, stepRange + 42) &&
      velocityY > SMART_SHEET_FULL_DISMISS_VELOCITY_PX_MS)
  ) {
    return 'dismiss';
  }

  if (
    deltaY > SMART_SHEET_STEP_DOWN_DISTANCE_PX ||
    (deltaY > 24 && velocityY > SMART_SHEET_STEP_DOWN_VELOCITY_PX_MS)
  ) {
    return 'step-down';
  }

  return 'spring-back';
}

const TEXT_ENTRY_INPUT_TYPES = new Set([
  '',
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
]);

export function isTextEntryElement(el: Element | null): boolean {
  if (!el || typeof el !== 'object') {
    return false;
  }
  const htmlEl = el as HTMLElement;
  if (htmlEl.isContentEditable) {
    return true;
  }
  const tagName = (htmlEl.tagName || '').toUpperCase();
  if (tagName === 'TEXTAREA') {
    return !(htmlEl as HTMLTextAreaElement).readOnly && !(htmlEl as HTMLTextAreaElement).disabled;
  }
  if (tagName === 'INPUT') {
    const input = htmlEl as HTMLInputElement;
    if (input.readOnly || input.disabled) {
      return false;
    }
    const type = (input.type || 'text').toLowerCase();
    return TEXT_ENTRY_INPUT_TYPES.has(type);
  }
  return false;
}

export function detectVirtualKeyboardOpen({
  isMobile,
  expandOnKeyboard,
  hasFocusedTextInput,
  initialViewportHeight,
  currentVisualViewportHeight,
}: {
  isMobile: boolean;
  expandOnKeyboard: boolean;
  hasFocusedTextInput: boolean;
  initialViewportHeight: number;
  currentVisualViewportHeight?: number | null;
}): boolean {
  if (!isMobile || !expandOnKeyboard) {
    return false;
  }
  if (hasFocusedTextInput) {
    return true;
  }
  if (
    typeof currentVisualViewportHeight === 'number' &&
    initialViewportHeight > 0 &&
    initialViewportHeight - currentVisualViewportHeight >
      SMART_SHEET_KEYBOARD_MIN_DELTA_PX
  ) {
    return true;
  }
  return false;
}
