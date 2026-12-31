import { useCallback, useEffect, useRef, useState } from 'react';

export const AUTO_HIDE_TOP_LOCK_Y = 56;
export const AUTO_HIDE_MIN_SCROLL_Y = 64;
export const AUTO_HIDE_HIDE_THRESHOLD_PX = 14;
export const AUTO_HIDE_REVEAL_THRESHOLD_PX = 8;
export const AUTO_HIDE_SHORT_PAGE_MIN_RANGE = 100;
export const AUTO_HIDE_BOTTOM_BOUNCE_GUARD_PX = 4;

export interface AutoHideState {
  isVisible: boolean;
  lastScrollY: number;
  deltaAccumulator: number;
}

export interface AutoHideSample {
  scrollY: number;
  scrollHeight: number;
  innerHeight: number;
  frozen?: boolean;
}

/**
 * Pure directional hysteresis step function for scroll-aware auto-hide UI.
 * Asymmetric thresholds (14px down to hide, 8px up to reveal) prevent jitter
 * while keeping navigation quick to summon.
 */
export function computeAutoHideStep(
  prev: AutoHideState,
  sample: AutoHideSample
): AutoHideState {
  const maxScrollY = Math.max(0, sample.scrollHeight - sample.innerHeight);

  if (maxScrollY < AUTO_HIDE_SHORT_PAGE_MIN_RANGE) {
    return {
      isVisible: true,
      lastScrollY: Math.max(0, Math.min(sample.scrollY, maxScrollY)),
      deltaAccumulator: 0,
    };
  }

  const clampedY = Math.max(0, Math.min(sample.scrollY, maxScrollY));

  if (sample.frozen) {
    return {
      isVisible: prev.isVisible,
      lastScrollY: clampedY,
      deltaAccumulator: 0,
    };
  }

  if (clampedY <= AUTO_HIDE_TOP_LOCK_Y) {
    return {
      isVisible: true,
      lastScrollY: clampedY,
      deltaAccumulator: 0,
    };
  }

  if (sample.scrollY >= maxScrollY - AUTO_HIDE_BOTTOM_BOUNCE_GUARD_PX) {
    return {
      isVisible: prev.isVisible,
      lastScrollY: clampedY,
      deltaAccumulator: 0,
    };
  }

  const delta = clampedY - prev.lastScrollY;
  if (delta === 0) {
    return prev;
  }

  const reversedDirection =
    (delta > 0 && prev.deltaAccumulator < 0) ||
    (delta < 0 && prev.deltaAccumulator > 0);
  const nextAccumulator = reversedDirection ? delta : prev.deltaAccumulator + delta;

  if (
    nextAccumulator >= AUTO_HIDE_HIDE_THRESHOLD_PX &&
    clampedY > AUTO_HIDE_MIN_SCROLL_Y
  ) {
    return {
      isVisible: false,
      lastScrollY: clampedY,
      deltaAccumulator: 0,
    };
  }

  if (nextAccumulator <= -AUTO_HIDE_REVEAL_THRESHOLD_PX) {
    return {
      isVisible: true,
      lastScrollY: clampedY,
      deltaAccumulator: 0,
    };
  }

  return {
    isVisible: prev.isVisible,
    lastScrollY: clampedY,
    deltaAccumulator: nextAccumulator,
  };
}

interface UseAutoHideOnScrollOptions {
  /** Whether auto-hide tracking is active (false on full-screen detail/reader routes). */
  enabled: boolean;
  /** Freeze visibility state while a modal or bottom sheet overlay is open. */
  frozen?: boolean;
  /** Changing this key immediately reveals the dock and resyncs lastScrollY. */
  resetKey?: string | number;
}

export function useAutoHideOnScroll({
  enabled,
  frozen = false,
  resetKey,
}: UseAutoHideOnScrollOptions) {
  const [isVisible, setIsVisible] = useState(true);
  const stateRef = useRef<AutoHideState>({
    isVisible: true,
    lastScrollY: 0,
    deltaAccumulator: 0,
  });
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;

  const resetVisibility = useCallback(() => {
    const currentY =
      typeof window !== 'undefined' ? Math.max(0, window.scrollY) : 0;
    stateRef.current = {
      isVisible: true,
      lastScrollY: currentY,
      deltaAccumulator: 0,
    };
    setIsVisible(true);
  }, []);

  useEffect(() => {
    resetVisibility();
  }, [enabled, resetKey, resetVisibility]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      return;
    }

    let rafId: number | null = null;

    const evaluate = () => {
      rafId = null;
      const next = computeAutoHideStep(stateRef.current, {
        scrollY: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        frozen: frozenRef.current,
      });
      const changed = next.isVisible !== stateRef.current.isVisible;
      stateRef.current = next;
      if (changed) {
        setIsVisible(next.isVisible);
      }
    };

    const handleScroll = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(evaluate);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled]);

  return { isVisible, resetVisibility };
}
