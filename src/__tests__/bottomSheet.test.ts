import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeSmartDragVisual,
  detectVirtualKeyboardOpen,
  getSnapMaxHeightCss,
  isSmartSheetMobileViewport,
  isTextEntryElement,
  resolveDragReleaseAction,
  resolveInitialSheetHeightPx,
} from '../utils/bottomSheetHelpers';

test('snap presets resolve compact/medium/tall caps and clamp compact content cleanly', () => {
  assert.equal(getSnapMaxHeightCss('compact'), '56dvh');
  assert.equal(getSnapMaxHeightCss('medium'), '68dvh');
  assert.equal(getSnapMaxHeightCss('tall'), '78dvh');
  assert.equal(getSnapMaxHeightCss('auto'), '76dvh');

  // Compact sheet on 844px mobile viewport hugs 340px content without awkward empty void
  assert.equal(resolveInitialSheetHeightPx('compact', 844, 340), 340);
  // Compact sheet with long list caps below medium/tall presets
  assert.equal(resolveInitialSheetHeightPx('compact', 844, 760), 456);
  // Tall sheet opens generously for rich filters/chapter lists
  assert.equal(resolveInitialSheetHeightPx('tall', 844, 780), 658);
  assert.equal(isSmartSheetMobileViewport(390), true);
  assert.equal(isSmartSheetMobileViewport(1440), false);
});

test('Instagram-style drag visual smoothly expands UP from default and steps DOWN from full before translating', () => {
  // Dragging UP 140px from default (520 -> 660) softens corners and keeps backdrop opaque
  const dragUp = computeSmartDragVisual({
    currentDetent: 'default',
    deltaY: -140,
    defaultHeightPx: 520,
    fullHeightPx: 844,
  });
  assert.equal(dragUp.mode, 'resize');
  assert.equal(dragUp.heightPx, 660);
  assert.equal(dragUp.translateYPx, 0);
  assert.ok(dragUp.cornerRadiusPx < 28 && dragUp.cornerRadiusPx > 0);
  assert.equal(dragUp.backdropOpacity, 1);

  // Dragging DOWN 120px from full (844) shrinks height first toward 520 instead of translating offscreen
  const dragDownFromFull = computeSmartDragVisual({
    currentDetent: 'full',
    deltaY: 120,
    defaultHeightPx: 520,
    fullHeightPx: 844,
  });
  assert.equal(dragDownFromFull.mode, 'resize');
  assert.equal(dragDownFromFull.heightPx, 724);
  assert.equal(dragDownFromFull.translateYPx, 0);
  assert.ok(dragDownFromFull.cornerRadiusPx > 0 && dragDownFromFull.cornerRadiusPx < 28);

  // Dragging DOWN past default height (deltaY = 420 > stepRange 324) starts translating down & fading backdrop
  const dragPastDefault = computeSmartDragVisual({
    currentDetent: 'full',
    deltaY: 420,
    defaultHeightPx: 520,
    fullHeightPx: 844,
  });
  assert.equal(dragPastDefault.mode, 'translate');
  assert.equal(dragPastDefault.heightPx, 520);
  assert.equal(dragPastDefault.translateYPx, 96);
  assert.equal(dragPastDefault.cornerRadiusPx, 28);
  assert.ok(dragPastDefault.backdropOpacity < 1);
});

test('release physics enforce drag-up -> full, drag-down from full -> step-down first, strong swipe -> dismiss', () => {
  // From default: strong upward drag or quick upward flick expands to full
  assert.equal(
    resolveDragReleaseAction({
      currentDetent: 'default',
      deltaY: -85,
      velocityY: -0.1,
      defaultHeightPx: 520,
      fullHeightPx: 844,
    }),
    'expand-full'
  );
  assert.equal(
    resolveDragReleaseAction({
      currentDetent: 'default',
      deltaY: -32,
      velocityY: -0.6,
      defaultHeightPx: 520,
      fullHeightPx: 844,
    }),
    'expand-full'
  );

  // From default: mild drag springs back; downward swipe dismisses
  assert.equal(
    resolveDragReleaseAction({
      currentDetent: 'default',
      deltaY: 42,
      velocityY: 0.1,
      defaultHeightPx: 520,
      fullHeightPx: 844,
    }),
    'spring-back'
  );
  assert.equal(
    resolveDragReleaseAction({
      currentDetent: 'default',
      deltaY: 120,
      velocityY: 0.2,
      defaultHeightPx: 520,
      fullHeightPx: 844,
    }),
    'dismiss'
  );

  // From full: moderate downward drag steps down to default first (does NOT abruptly close)
  assert.equal(
    resolveDragReleaseAction({
      currentDetent: 'full',
      deltaY: 140,
      velocityY: 0.35,
      defaultHeightPx: 520,
      fullHeightPx: 844,
    }),
    'step-down'
  );

  // From full: strong full-height downward sweep dismisses cleanly
  assert.equal(
    resolveDragReleaseAction({
      currentDetent: 'full',
      deltaY: 440,
      velocityY: 0.95,
      defaultHeightPx: 520,
      fullHeightPx: 844,
    }),
    'dismiss'
  );
});

test('virtual keyboard detection activates only on mobile with expandOnKeyboard enabled', () => {
  assert.equal(
    detectVirtualKeyboardOpen({
      isMobile: true,
      expandOnKeyboard: true,
      hasFocusedTextInput: true,
      initialViewportHeight: 844,
      currentVisualViewportHeight: 844,
    }),
    true
  );

  // visualViewport shrink > 120px also detects open keyboard
  assert.equal(
    detectVirtualKeyboardOpen({
      isMobile: true,
      expandOnKeyboard: true,
      hasFocusedTextInput: false,
      initialViewportHeight: 844,
      currentVisualViewportHeight: 520,
    }),
    true
  );

  // Desktop never triggers mobile keyboard auto-fullscreen
  assert.equal(
    detectVirtualKeyboardOpen({
      isMobile: false,
      expandOnKeyboard: true,
      hasFocusedTextInput: true,
      initialViewportHeight: 900,
      currentVisualViewportHeight: 500,
    }),
    false
  );

  // Sliders / file inputs are ignored as text-entry keyboard triggers
  assert.equal(
    isTextEntryElement({ tagName: 'INPUT', type: 'text' } as unknown as Element),
    true
  );
  assert.equal(
    isTextEntryElement({ tagName: 'TEXTAREA' } as unknown as Element),
    true
  );
  assert.equal(
    isTextEntryElement({ tagName: 'INPUT', type: 'range' } as unknown as Element),
    false
  );
  assert.equal(
    isTextEntryElement({ tagName: 'INPUT', type: 'file' } as unknown as Element),
    false
  );
});
