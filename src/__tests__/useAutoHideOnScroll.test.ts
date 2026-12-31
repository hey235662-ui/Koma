import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAutoHideStep,
  type AutoHideState,
} from '../hooks/useAutoHideOnScroll';

const BASE_PAGE = { scrollHeight: 2400, innerHeight: 844 };

function initState(scrollY = 0, isVisible = true): AutoHideState {
  return { isVisible, lastScrollY: scrollY, deltaAccumulator: 0 };
}

test('keeps dock visible on short pages and near top (<= 56px)', () => {
  const short = computeAutoHideStep(initState(40, false), {
    scrollY: 70,
    scrollHeight: 900,
    innerHeight: 844,
  });
  assert.equal(short.isVisible, true);

  const topLock = computeAutoHideStep(initState(120, false), {
    scrollY: 56,
    ...BASE_PAGE,
  });
  assert.equal(topLock.isVisible, true);
  assert.equal(topLock.deltaAccumulator, 0);

  const negativeBounce = computeAutoHideStep(initState(120, false), {
    scrollY: -24,
    ...BASE_PAGE,
  });
  assert.equal(negativeBounce.isVisible, true);
});

test('uses asymmetric dead-zone hysteresis: 14px down to hide, 8px up to reveal', () => {
  // Micro downward nudge (10px < 14px) stays visible
  let s = computeAutoHideStep(initState(100, true), {
    scrollY: 110,
    ...BASE_PAGE,
  });
  assert.equal(s.isVisible, true);
  assert.equal(s.deltaAccumulator, 10);

  // Additional 4px downward crosses 14px threshold and hides dock
  s = computeAutoHideStep(s, {
    scrollY: 114,
    ...BASE_PAGE,
  });
  assert.equal(s.isVisible, false);
  assert.equal(s.deltaAccumulator, 0);

  // Tiny upward nudge (5px < 8px) stays hidden
  s = computeAutoHideStep(s, {
    scrollY: 109,
    ...BASE_PAGE,
  });
  assert.equal(s.isVisible, false);
  assert.equal(s.deltaAccumulator, -5);

  // Additional 3px upward crosses 8px threshold and immediately reveals dock
  s = computeAutoHideStep(s, {
    scrollY: 106,
    ...BASE_PAGE,
  });
  assert.equal(s.isVisible, true);
  assert.equal(s.deltaAccumulator, 0);
});

test('does not hide until scrollY > 64px even with large delta from top', () => {
  const s = computeAutoHideStep(initState(0, true), {
    scrollY: 64,
    ...BASE_PAGE,
  });
  assert.equal(s.isVisible, true);
});

test('resets accumulated delta when scroll direction reverses', () => {
  let s = computeAutoHideStep(initState(200, true), {
    scrollY: 212,
    ...BASE_PAGE,
  });
  assert.equal(s.deltaAccumulator, 12);

  s = computeAutoHideStep(s, {
    scrollY: 208,
    ...BASE_PAGE,
  });
  assert.equal(s.isVisible, true);
  assert.equal(s.deltaAccumulator, -4);
});

test('ignores bottom overscroll bounce and freezes while overlay is open', () => {
  const maxScrollY = BASE_PAGE.scrollHeight - BASE_PAGE.innerHeight;
  const atBottom = computeAutoHideStep(initState(maxScrollY - 20, false), {
    scrollY: maxScrollY + 40,
    ...BASE_PAGE,
  });
  assert.equal(atBottom.isVisible, false);
  assert.equal(atBottom.lastScrollY, maxScrollY);

  const frozenStep = computeAutoHideStep(initState(300, true), {
    scrollY: 420,
    ...BASE_PAGE,
    frozen: true,
  });
  assert.equal(frozenStep.isVisible, true);
  assert.equal(frozenStep.lastScrollY, 420);
  assert.equal(frozenStep.deltaAccumulator, 0);
});
