import { describe, expect, it } from 'vitest';
import { getHoverTextLabelPosition } from '../shared/HoverTextLabel';

const gap = 8 + 12 / Math.sqrt(2);
const anchor = { left: 180, width: 40, top: 300, bottom: 320 };
const card = { width: 160, height: 36 };
const viewport = { width: 400, height: 800 };

describe('hover text label placement', () => {
  it.each(['top', 'bottom'] as const)('centres a %s label and its tail', (placement) => {
    const result = getHoverTextLabelPosition(anchor, card, viewport, placement);
    expect(result.left).toBe(120);
    expect(result.tailOffset).toBe(80);
    expect(result.top).toBeCloseTo(placement === 'top' ? 300 - gap - 36 : 320 + gap);
  });

  it('uses measured height when a top label wraps', () => {
    const single = getHoverTextLabelPosition(anchor, card, viewport, 'top');
    const wrapped = getHoverTextLabelPosition(anchor, { ...card, height: 60 }, viewport, 'top');
    expect(wrapped.top).toBeCloseTo(single.top - 24);
    expect(wrapped.top + 60).toBeCloseTo(single.top + 36);
  });

  it.each([
    { left: 0, expectedLeft: 12, expectedTail: 12 },
    { left: 360, expectedLeft: 228, expectedTail: 148 },
  ])('clamps the body and tail near the $left viewport edge', ({ left, expectedLeft, expectedTail }) => {
    const result = getHoverTextLabelPosition({ ...anchor, left }, card, viewport, 'bottom');
    expect(result.left).toBe(expectedLeft);
    expect(result.tailOffset).toBe(expectedTail);
  });

  it('keeps the tail aimed at the anchor after clamping the body', () => {
    const result = getHoverTextLabelPosition({ ...anchor, left: 20 }, card, viewport, 'top');
    expect(result.left).toBe(12);
    expect(result.left + result.tailOffset).toBe(40);
  });

  it('fits a viewport-width mobile label within both margins', () => {
    const result = getHoverTextLabelPosition(
      { left: 318, width: 28, top: 467, bottom: 487 },
      { width: 336, height: 60 },
      { width: 360, height: 800 },
      'top'
    );
    expect(result.left).toBe(12);
    expect(result.left + 336).toBe(348);
    expect(result.tailOffset).toBe(320);
    expect(result.top).toBeCloseTo(467 - gap - 60);
  });

  it.each([
    { placement: 'top' as const, top: 0, bottom: 20, expectedTop: 12 },
    { placement: 'bottom' as const, top: 770, bottom: 790, expectedTop: 752 },
  ])('clamps a $placement label vertically without flipping', ({ placement, top, bottom, expectedTop }) => {
    const result = getHoverTextLabelPosition({ ...anchor, top, bottom }, card, viewport, placement);
    expect(result.top).toBe(expectedTop);
  });

  it.each([
    { placement: 'left' as const, expectedLeft: 280 - gap - 160 },
    { placement: 'right' as const, expectedLeft: 320 + gap },
  ])('centres a $placement label beside the anchor', ({ placement, expectedLeft }) => {
    const result = getHoverTextLabelPosition(
      { ...anchor, left: 280 }, card, { width: 600, height: 800 }, placement, 'bottom'
    );
    expect(result.placement).toBe(placement);
    expect(result.left).toBeCloseTo(expectedLeft);
    expect(result.top + card.height / 2).toBeCloseTo(310);
    expect(result.tailOffset).toBeCloseTo(18 - 1.76);
  });

  it.each([
    { placement: 'left' as const, left: 100, fallback: 'top' as const },
    { placement: 'left' as const, left: 100, fallback: 'bottom' as const },
    { placement: 'right' as const, left: 260, fallback: 'top' as const },
  ])('uses the $fallback fallback when a $placement label does not fit', ({ placement, left, fallback }) => {
    const moved = { ...anchor, left };
    expect(getHoverTextLabelPosition(moved, card, viewport, placement, fallback))
      .toEqual(getHoverTextLabelPosition(moved, card, viewport, fallback));
  });

  it('clamps a side label vertically and keeps its tail on the anchor', () => {
    const result = getHoverTextLabelPosition(
      { left: 180, width: 40, top: 6, bottom: 26 }, card, { width: 600, height: 800 }, 'right'
    );
    expect(result.top).toBe(12);
    expect(result.tailOffset).toBeCloseTo(12 - 1.76);
  });
});
