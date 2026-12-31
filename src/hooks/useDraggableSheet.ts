import { useCallback, useEffect, useRef, useState } from 'react';

type SheetState = 'entering' | 'open' | 'closing' | 'springback';

const EXIT_DURATION_MS = 230;
const DISMISS_DISTANCE_PX = 105;
const DISMISS_VELOCITY_PX_MS = 0.55;

function isMobileSheetViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

interface UseDraggableSheetOptions {
  isOpen: boolean;
  onClose: () => void;
  acquireOverlayLock?: () => () => void;
}

/**
 * Reusable spring slide-up & swipe-down-to-dismiss hook matching Koma's
 * Explore Filter Bottom Sheet physics across Mobile & Desktop.
 */
export function useDraggableSheet(
  isOpenOrOptions: boolean | UseDraggableSheetOptions,
  onCloseArg?: () => void
) {
  const isOpen =
    typeof isOpenOrOptions === 'boolean' ? isOpenOrOptions : isOpenOrOptions.isOpen;
  const onClose =
    typeof isOpenOrOptions === 'boolean'
      ? (onCloseArg as () => void)
      : isOpenOrOptions.onClose;
  const acquireOverlayLock =
    typeof isOpenOrOptions === 'boolean' ? undefined : isOpenOrOptions.acquireOverlayLock;

  const [isMounted, setIsMounted] = useState(isOpen);
  const [sheetState, setSheetState] = useState<SheetState>('entering');

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const springTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const closingViaDragRef = useRef(false);
  const isMountedRef = useRef(isOpen);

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
  });

  const clearInlineDragStyles = useCallback(() => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.transform = '';
      sheet.style.transition = '';
      sheet.removeAttribute('data-dragging');
    }
    if (backdrop) {
      backdrop.style.opacity = '';
      backdrop.style.transition = '';
      backdrop.removeAttribute('data-dragging');
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !acquireOverlayLock) return;
    return acquireOverlayLock();
  }, [isOpen, acquireOverlayLock]);

  useEffect(() => {
    if (isOpen) {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      closingViaDragRef.current = false;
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
      if (!closingViaDragRef.current) {
        clearInlineDragStyles();
      }
      exitTimerRef.current = window.setTimeout(() => {
        closingViaDragRef.current = false;
        isMountedRef.current = false;
        clearInlineDragStyles();
        setIsMounted(false);
        exitTimerRef.current = null;
      }, EXIT_DURATION_MS);
    }
    return undefined;
  }, [isOpen, clearInlineDragStyles]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      if (springTimerRef.current !== null) window.clearTimeout(springTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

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

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const applyDragTransform = useCallback((rawDeltaY: number) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (!sheet) return;
    const visualY = rawDeltaY >= 0 ? rawDeltaY : rawDeltaY * 0.14;
    sheet.setAttribute('data-dragging', 'true');
    sheet.style.transition = 'none';
    sheet.style.transform = `translateY(${visualY}px)`;

    if (backdrop) {
      backdrop.setAttribute('data-dragging', 'true');
      backdrop.style.transition = 'none';
      const progress = Math.max(0, Math.min(1, rawDeltaY / 360));
      backdrop.style.opacity = String(Math.max(0.05, 1 - progress * 0.92));
    }
  }, []);

  const beginDrag = useCallback(
    (clientY: number, clientX: number, fromBody: boolean, pointerId: number | null) => {
      if (!isMobileSheetViewport() || !isOpen) return;
      if (fromBody && scrollBodyRef.current && scrollBodyRef.current.scrollTop > 2) {
        return;
      }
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
      };
    },
    [isOpen]
  );

  const moveDrag = useCallback(
    (clientY: number, clientX: number) => {
      const drag = dragRef.current;
      if (!drag.active) return;

      const deltaY = clientY - drag.startY;
      const deltaX = clientX - drag.startX;

      if (!drag.decided) {
        if (Math.abs(deltaY) < 6 && Math.abs(deltaX) < 6) return;
        if (deltaY <= 0 || Math.abs(deltaX) > deltaY * 1.15) {
          drag.active = false;
          return;
        }
        if (drag.fromBody && scrollBodyRef.current && scrollBodyRef.current.scrollTop > 2) {
          drag.active = false;
          return;
        }
        drag.decided = true;
      }

      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      drag.velocity = (clientY - drag.lastY) / dt;
      drag.lastY = clientY;
      drag.lastTime = now;
      drag.currentY = deltaY;
      applyDragTransform(deltaY);
    },
    [applyDragTransform]
  );

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    if (!drag.active) return;
    const deltaY = drag.currentY;
    const velocity = drag.velocity;
    drag.active = false;
    drag.decided = false;
    drag.pointerId = null;

    if (deltaY > DISMISS_DISTANCE_PX || (deltaY > 36 && velocity > DISMISS_VELOCITY_PX_MS)) {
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

    if (Math.abs(deltaY) > 1) {
      setSheetState('springback');
      const sheet = sheetRef.current;
      const backdrop = backdropRef.current;
      if (sheet) {
        sheet.removeAttribute('data-dragging');
        sheet.style.transition = '';
        sheet.style.transform = 'translateY(0)';
      }
      if (backdrop) {
        backdrop.removeAttribute('data-dragging');
        backdrop.style.transition = '';
        backdrop.style.opacity = '1';
      }
      if (springTimerRef.current !== null) window.clearTimeout(springTimerRef.current);
      springTimerRef.current = window.setTimeout(() => {
        clearInlineDragStyles();
        setSheetState('open');
        springTimerRef.current = null;
      }, 280);
    } else {
      clearInlineDragStyles();
    }
  }, [clearInlineDragStyles, onClose]);

  const handleHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, textarea, select, [role="button"]')) {
        return;
      }
      (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
      beginDrag(e.clientY, e.clientX, false, e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragRef.current.pointerId === e.pointerId) {
        moveDrag(e.clientY, e.clientX);
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragRef.current.pointerId === e.pointerId) {
        endDrag();
      }
    },
    onPointerCancel: () => endDrag(),
  };

  const bodyHandlers = {
    onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => {
      const t = e.touches[0];
      if (t) beginDrag(t.clientY, t.clientX, true, null);
    },
    onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => {
      const t = e.touches[0];
      if (t) moveDrag(t.clientY, t.clientX);
    },
    onTouchEnd: () => endDrag(),
    onTouchCancel: () => endDrag(),
  };

  return {
    isMounted,
    sheetState,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    handleChromePointerDown: handleHandlers.onPointerDown,
    handleChromePointerMove: handleHandlers.onPointerMove,
    handleChromePointerUp: handleHandlers.onPointerUp,
    handleHandlers,
    bodyHandlers,
  };
}
