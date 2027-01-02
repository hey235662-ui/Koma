import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  type SmartSheetDetent,
  type SmartSheetSnap,
  computeSmartDragVisual,
  detectVirtualKeyboardOpen,
  isSmartSheetMobileViewport,
  isTextEntryElement,
  resolveDragReleaseAction,
  resolveInitialSheetHeightPx,
} from '../utils/bottomSheetHelpers';

export type SmartSheetState = 'entering' | 'open' | 'closing' | 'springback';

const EXIT_DURATION_MS = 230;
const SNAP_DURATION_MS = 320;

export interface UseSmartBottomSheetOptions {
  isOpen: boolean;
  onClose: () => void;
  acquireOverlayLock?: () => () => void;
  initialSnap?: SmartSheetSnap;
  expandOnKeyboard?: boolean;
  closeDisabled?: boolean;
  externalScrollBodyRef?: RefObject<HTMLDivElement | null>;
}

export function useSmartBottomSheet({
  isOpen,
  onClose,
  acquireOverlayLock,
  initialSnap = 'medium',
  expandOnKeyboard = false,
  closeDisabled = false,
  externalScrollBodyRef,
}: UseSmartBottomSheetOptions) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [sheetState, setSheetState] = useState<SmartSheetState>('entering');
  const [detent, setDetent] = useState<SmartSheetDetent>('default');
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    isSmartSheetMobileViewport()
  );
  const [hasFocusedTextInput, setHasFocusedTextInput] = useState(false);
  const [visualViewportHeight, setVisualViewportHeight] = useState<number | null>(
    null
  );
  const [isViewportShrunk, setIsViewportShrunk] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const springTimerRef = useRef<number | null>(null);
  const blurTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const closingViaDragRef = useRef(false);
  const isMountedRef = useRef(isOpen);

  const detentRef = useRef<SmartSheetDetent>('default');
  const initialViewportHeightRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerHeight : 844
  );
  const lastDefaultHeightPxRef = useRef<number>(0);
  const manualFullRef = useRef(false);
  const wasKeyboardAutoExpandedRef = useRef(false);

  const dragRef = useRef<{
    active: boolean;
    decided: boolean;
    startY: number;
    startX: number;
    currentY: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    pointerId: number | null;
    fromBody: boolean;
    defaultHeightPx: number;
    fullHeightPx: number;
    startDetent: SmartSheetDetent;
  }>({
    active: false,
    decided: false,
    startY: 0,
    startX: 0,
    currentY: 0,
    lastY: 0,
    lastTime: 0,
    velocity: 0,
    pointerId: null,
    fromBody: false,
    defaultHeightPx: 480,
    fullHeightPx: 844,
    startDetent: 'default',
  });

  useEffect(() => {
    detentRef.current = detent;
  }, [detent]);

  const assignScrollBodyRef = useCallback(
    (node: HTMLDivElement | null) => {
      scrollBodyRef.current = node;
      if (externalScrollBodyRef) {
        externalScrollBodyRef.current = node;
      }
    },
    [externalScrollBodyRef]
  );

  const clearInlineDragStyles = useCallback(() => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.transform = '';
      sheet.style.transition = '';
      sheet.style.height = '';
      sheet.style.maxHeight = '';
      sheet.style.borderTopLeftRadius = '';
      sheet.style.borderTopRightRadius = '';
      sheet.removeAttribute('data-dragging');
    }
    if (backdrop) {
      backdrop.style.opacity = '';
      backdrop.style.transition = '';
      backdrop.removeAttribute('data-dragging');
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (springTimerRef.current !== null) {
      window.clearTimeout(springTimerRef.current);
      springTimerRef.current = null;
    }
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // Track viewport mobile breakpoint + visualViewport height for keyboard detection
  useEffect(() => {
    if (!isMounted) return;

    const updateMetrics = () => {
      const mobile = isSmartSheetMobileViewport();
      setIsMobile(mobile);
      const vv = window.visualViewport;
      if (!vv) {
        setVisualViewportHeight(null);
        setIsViewportShrunk(false);
        return;
      }
      const currentVv = Math.round(vv.height);
      setVisualViewportHeight(currentVv);
      const delta = initialViewportHeightRef.current - currentVv;
      setIsViewportShrunk(mobile && delta > 120);
      if (mobile && delta <= 40 && Math.abs(window.innerHeight - initialViewportHeightRef.current) > 40) {
        initialViewportHeightRef.current = window.innerHeight;
      }
    };

    initialViewportHeightRef.current = window.innerHeight;
    updateMetrics();

    window.addEventListener('resize', updateMetrics);
    window.visualViewport?.addEventListener('resize', updateMetrics);
    return () => {
      window.removeEventListener('resize', updateMetrics);
      window.visualViewport?.removeEventListener('resize', updateMetrics);
    };
  }, [isMounted]);

  // Overlay lock
  useEffect(() => {
    if (!isOpen || !acquireOverlayLock) return;
    return acquireOverlayLock();
  }, [isOpen, acquireOverlayLock]);

  // Mount & animate entrance / exit
  useEffect(() => {
    if (isOpen) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      if (springTimerRef.current !== null) {
        window.clearTimeout(springTimerRef.current);
        springTimerRef.current = null;
      }
      closingViaDragRef.current = false;
      manualFullRef.current = false;
      wasKeyboardAutoExpandedRef.current = false;
      lastDefaultHeightPxRef.current = 0;
      setDetent('default');
      detentRef.current = 'default';
      setHasFocusedTextInput(false);
      setIsViewportShrunk(false);

      isMountedRef.current = true;
      setIsMounted(true);
      setSheetState('entering');

      const frame1 = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          clearInlineDragStyles();
          setSheetState('open');
        });
      });
      return () => {
        window.cancelAnimationFrame(frame1);
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }

    if (isMountedRef.current) {
      setSheetState('closing');
      setHasFocusedTextInput(false);
      if (!closingViaDragRef.current) {
        clearInlineDragStyles();
      }
      exitTimerRef.current = window.setTimeout(() => {
        closingViaDragRef.current = false;
        isMountedRef.current = false;
        clearInlineDragStyles();
        setDetent('default');
        detentRef.current = 'default';
        setIsMounted(false);
        exitTimerRef.current = null;
      }, EXIT_DURATION_MS);
    }
    return undefined;
  }, [isOpen, clearInlineDragStyles]);

  useEffect(() => clearTimers, [clearTimers]);

  // Lock background body scroll while mounted
  useEffect(() => {
    if (!isMounted) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [isMounted]);

  // Escape key close
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !closeDisabled) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, closeDisabled]);

  // Focus tracking for mobile virtual keyboard detection
  useEffect(() => {
    if (!isMounted || !isOpen || !expandOnKeyboard) {
      setHasFocusedTextInput(false);
      return;
    }
    const sheet = sheetRef.current;
    if (!sheet) return;

    const handleFocusIn = (e: FocusEvent) => {
      if (!isSmartSheetMobileViewport()) return;
      const target = e.target as Element | null;
      if (!isTextEntryElement(target)) return;

      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }

      if (
        detentRef.current === 'default' &&
        sheetRef.current &&
        lastDefaultHeightPxRef.current <= 0
      ) {
        lastDefaultHeightPxRef.current =
          sheetRef.current.getBoundingClientRect().height;
      }
      setHasFocusedTextInput(true);

      // Keep focused field comfortably visible after expansion
      window.setTimeout(() => {
        if (target && sheetRef.current?.contains(target)) {
          target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }, 140);
    };

    const handleFocusOut = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      // Grace period ensures Save/Submit tap fires cleanly before un-expanding
      blurTimerRef.current = window.setTimeout(() => {
        blurTimerRef.current = null;
        const active = document.activeElement;
        const sheetEl = sheetRef.current;
        if (
          sheetEl &&
          active &&
          sheetEl.contains(active) &&
          isTextEntryElement(active)
        ) {
          return;
        }
        setHasFocusedTextInput(false);
      }, 170);
    };

    sheet.addEventListener('focusin', handleFocusIn);
    sheet.addEventListener('focusout', handleFocusOut);
    return () => {
      sheet.removeEventListener('focusin', handleFocusIn);
      sheet.removeEventListener('focusout', handleFocusOut);
    };
  }, [isMounted, isOpen, expandOnKeyboard]);

  const isKeyboardOpen = detectVirtualKeyboardOpen({
    isMobile,
    expandOnKeyboard,
    hasFocusedTextInput,
    initialViewportHeight: initialViewportHeightRef.current,
    currentVisualViewportHeight: isViewportShrunk ? visualViewportHeight : null,
  });

  const animateToDetent = useCallback(
    (targetDetent: SmartSheetDetent, explicitDefaultHeightPx?: number) => {
      const sheet = sheetRef.current;
      const backdrop = backdropRef.current;
      if (!sheet) {
        setDetent(targetDetent);
        detentRef.current = targetDetent;
        return;
      }

      if (springTimerRef.current !== null) {
        window.clearTimeout(springTimerRef.current);
        springTimerRef.current = null;
      }

      const vh = window.innerHeight || 844;
      const currentRectHeight = sheet.getBoundingClientRect().height;
      const defaultHeightPx =
        explicitDefaultHeightPx ||
        lastDefaultHeightPxRef.current ||
        resolveInitialSheetHeightPx(initialSnap, vh);

      // Anchor starting height cleanly before transitioning
      if (targetDetent === 'full' && !sheet.style.height) {
        if (currentRectHeight > 0 && currentRectHeight < vh - 4) {
          lastDefaultHeightPxRef.current = currentRectHeight;
        }
        sheet.style.transition = 'none';
        sheet.style.height = `${Math.round(currentRectHeight || defaultHeightPx)}px`;
        sheet.style.maxHeight = `${Math.round(currentRectHeight || defaultHeightPx)}px`;
        sheet.style.borderTopLeftRadius = '28px';
        sheet.style.borderTopRightRadius = '28px';
        void sheet.offsetHeight;
      } else if (targetDetent === 'default' && !sheet.style.height) {
        sheet.style.transition = 'none';
        sheet.style.height = `${Math.round(currentRectHeight || vh)}px`;
        sheet.style.maxHeight = `${Math.round(currentRectHeight || vh)}px`;
        sheet.style.borderTopLeftRadius = '0px';
        sheet.style.borderTopRightRadius = '0px';
        void sheet.offsetHeight;
      }

      sheet.removeAttribute('data-dragging');
      sheet.style.transition = [
        `height ${SNAP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        `max-height ${SNAP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        `transform ${SNAP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        `border-top-left-radius ${SNAP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        `border-top-right-radius ${SNAP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      ].join(', ');

      if (targetDetent === 'full') {
        sheet.style.height = '100dvh';
        sheet.style.maxHeight = '100dvh';
        sheet.style.borderTopLeftRadius = '0px';
        sheet.style.borderTopRightRadius = '0px';
      } else {
        sheet.style.height = `${Math.round(defaultHeightPx)}px`;
        sheet.style.maxHeight = `${Math.round(defaultHeightPx)}px`;
        sheet.style.borderTopLeftRadius = '28px';
        sheet.style.borderTopRightRadius = '28px';
      }
      sheet.style.transform = 'translateY(0)';

      if (backdrop) {
        backdrop.removeAttribute('data-dragging');
        backdrop.style.transition = 'opacity 240ms ease';
        backdrop.style.opacity = '1';
      }

      setDetent(targetDetent);
      detentRef.current = targetDetent;
      setSheetState('springback');

      springTimerRef.current = window.setTimeout(() => {
        clearInlineDragStyles();
        setSheetState('open');
        springTimerRef.current = null;
      }, SNAP_DURATION_MS + 20);
    },
    [clearInlineDragStyles, initialSnap]
  );

  // Keyboard auto-expand / restore effect
  useEffect(() => {
    if (!isMounted || !isOpen || !expandOnKeyboard || !isMobile) return;

    if (isKeyboardOpen) {
      if (detentRef.current !== 'full') {
        wasKeyboardAutoExpandedRef.current = true;
        animateToDetent('full');
      }
    } else if (wasKeyboardAutoExpandedRef.current && !manualFullRef.current) {
      wasKeyboardAutoExpandedRef.current = false;
      animateToDetent('default');
    }
  }, [isMounted, isOpen, expandOnKeyboard, isMobile, isKeyboardOpen, animateToDetent]);

  const applyDragVisuals = useCallback((deltaY: number) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    const drag = dragRef.current;
    if (!sheet) return;

    const frame = computeSmartDragVisual({
      currentDetent: drag.startDetent,
      deltaY,
      defaultHeightPx: drag.defaultHeightPx,
      fullHeightPx: drag.fullHeightPx,
      maxCornerRadiusPx: 28,
    });

    sheet.setAttribute('data-dragging', 'true');
    sheet.style.transition = 'none';
    sheet.style.height = `${frame.heightPx}px`;
    sheet.style.maxHeight = `${frame.heightPx}px`;
    sheet.style.borderTopLeftRadius = `${frame.cornerRadiusPx}px`;
    sheet.style.borderTopRightRadius = `${frame.cornerRadiusPx}px`;
    sheet.style.transform =
      frame.translateYPx !== 0 ? `translateY(${frame.translateYPx}px)` : 'translateY(0)';

    if (backdrop) {
      backdrop.setAttribute('data-dragging', 'true');
      backdrop.style.transition = 'none';
      backdrop.style.opacity = String(frame.backdropOpacity);
    }
  }, []);

  const beginDrag = useCallback(
    (
      clientY: number,
      clientX: number,
      fromBody: boolean,
      pointerId: number | null
    ) => {
      if (!isSmartSheetMobileViewport() || !isOpen || sheetState === 'closing') {
        return;
      }
      if (fromBody && scrollBodyRef.current && scrollBodyRef.current.scrollTop > 2) {
        return;
      }
      const sheet = sheetRef.current;
      if (!sheet) return;

      if (springTimerRef.current !== null) {
        window.clearTimeout(springTimerRef.current);
        springTimerRef.current = null;
      }

      const vh = window.innerHeight || 844;
      const measuredHeight = Math.round(sheet.getBoundingClientRect().height);
      const currentDetent = detentRef.current;

      if (currentDetent === 'default' && measuredHeight > 0) {
        lastDefaultHeightPxRef.current = measuredHeight;
      }

      const defaultHeightPx =
        currentDetent === 'default'
          ? measuredHeight || resolveInitialSheetHeightPx(initialSnap, vh)
          : lastDefaultHeightPxRef.current ||
            resolveInitialSheetHeightPx(initialSnap, vh);

      const now = performance.now();
      dragRef.current = {
        active: true,
        decided: !fromBody,
        startY: clientY,
        startX: clientX,
        currentY: 0,
        lastY: clientY,
        lastTime: now,
        velocity: 0,
        pointerId,
        fromBody,
        defaultHeightPx,
        fullHeightPx: vh,
        startDetent: currentDetent,
      };
    },
    [initialSnap, isOpen, sheetState]
  );

  const moveDrag = useCallback(
    (clientY: number, clientX: number, preventDefault?: () => void) => {
      const drag = dragRef.current;
      if (!drag.active) return;

      const deltaY = clientY - drag.startY;
      const deltaX = clientX - drag.startX;

      if (!drag.decided) {
        if (Math.abs(deltaY) < 6 && Math.abs(deltaX) < 6) return;
        if (Math.abs(deltaX) > Math.abs(deltaY) * 1.15) {
          drag.active = false;
          return;
        }

        const body = scrollBodyRef.current;
        const atTop = !body || body.scrollTop <= 2;
        const hasScrollableOverflow =
          Boolean(body) && body!.scrollHeight > body!.clientHeight + 4;

        // Body drag only hijacks downward pull when at scroll top (never fighting list scrolling)
        if (drag.fromBody) {
          if (deltaY > 0 && atTop) {
            drag.decided = true;
          } else if (
            deltaY < 0 &&
            drag.startDetent === 'default' &&
            !hasScrollableOverflow
          ) {
            drag.decided = true;
          } else {
            drag.active = false;
            return;
          }
        } else {
          drag.decided = true;
        }
      }

      if (preventDefault && (drag.decided || !drag.fromBody)) {
        preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      const instantVelocity = (clientY - drag.lastY) / dt;
      drag.velocity = drag.velocity * 0.4 + instantVelocity * 0.6;
      drag.lastY = clientY;
      drag.lastTime = now;
      drag.currentY = deltaY;

      applyDragVisuals(deltaY);
    },
    [applyDragVisuals]
  );

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    if (!drag.active) return;

    const deltaY = drag.currentY;
    const velocity = drag.velocity;
    const wasDecided = drag.decided;
    const timeSinceLastMove = performance.now() - drag.lastTime;
    const effectiveVelocity = timeSinceLastMove > 90 ? 0 : velocity;

    drag.active = false;
    drag.decided = false;
    drag.pointerId = null;

    if (!wasDecided || (Math.abs(deltaY) < 2 && Math.abs(effectiveVelocity) < 0.05)) {
      clearInlineDragStyles();
      return;
    }

    let action = resolveDragReleaseAction({
      currentDetent: drag.startDetent,
      deltaY,
      velocityY: effectiveVelocity,
      defaultHeightPx: drag.defaultHeightPx,
      fullHeightPx: drag.fullHeightPx,
    });

    if (action === 'dismiss' && closeDisabled) {
      action = 'spring-back';
    }

    if (action === 'dismiss') {
      closingViaDragRef.current = true;
      const sheet = sheetRef.current;
      const backdrop = backdropRef.current;
      if (sheet) {
        sheet.removeAttribute('data-dragging');
        sheet.style.transition = `transform ${EXIT_DURATION_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`;
        sheet.style.transform = 'translateY(104%)';
      }
      if (backdrop) {
        backdrop.removeAttribute('data-dragging');
        backdrop.style.transition = `opacity ${EXIT_DURATION_MS}ms ease`;
        backdrop.style.opacity = '0';
      }
      onClose();
      return;
    }

    if (action === 'expand-full') {
      manualFullRef.current = true;
      animateToDetent('full', drag.defaultHeightPx);
      return;
    }

    if (action === 'step-down') {
      manualFullRef.current = false;
      wasKeyboardAutoExpandedRef.current = false;
      if (
        document.activeElement instanceof HTMLElement &&
        sheetRef.current?.contains(document.activeElement) &&
        isTextEntryElement(document.activeElement)
      ) {
        document.activeElement.blur();
      }
      animateToDetent('default', drag.defaultHeightPx);
      return;
    }

    // spring-back to current detent
    animateToDetent(drag.startDetent, drag.defaultHeightPx);
  }, [animateToDetent, clearInlineDragStyles, closeDisabled, onClose]);

  // Attach native non-passive touch listeners on scrollable body so scroll vs drag never conflicts
  useEffect(() => {
    if (!isMounted) return;
    const bodyEl = scrollBodyRef.current;
    if (!bodyEl) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      beginDrag(t.clientY, t.clientX, true, null);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      moveDrag(t.clientY, t.clientX, () => {
        if (e.cancelable) e.preventDefault();
      });
    };

    const onTouchEnd = () => endDrag();

    bodyEl.addEventListener('touchstart', onTouchStart, { passive: true });
    bodyEl.addEventListener('touchmove', onTouchMove, { passive: false });
    bodyEl.addEventListener('touchend', onTouchEnd, { passive: true });
    bodyEl.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      bodyEl.removeEventListener('touchstart', onTouchStart);
      bodyEl.removeEventListener('touchmove', onTouchMove);
      bodyEl.removeEventListener('touchend', onTouchEnd);
      bodyEl.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isMounted, beginDrag, moveDrag, endDrag]);

  const handleHandlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, select, [role="button"]')) {
        return;
      }
      if (!isSmartSheetMobileViewport()) return;
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore synthetic event environments lacking pointer capture
      }
      beginDrag(e.clientY, e.clientX, false, e.pointerId);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) {
        return;
      }
      moveDrag(e.clientY, e.clientX);
    },
    onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (dragRef.current.pointerId !== e.pointerId) return;
      endDrag();
    },
    onPointerCancel: () => endDrag(),
  };

  return {
    isMounted,
    sheetState,
    detent,
    isFullScreen: isMobile && detent === 'full',
    isKeyboardOpen,
    isMobile,
    visualViewportHeight:
      isViewportShrunk && visualViewportHeight ? visualViewportHeight : null,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    assignScrollBodyRef,
    handleHandlers,
  };
}
