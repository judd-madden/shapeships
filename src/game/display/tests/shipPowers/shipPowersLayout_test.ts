import { expect, test } from 'vitest';
import {
  computeShipPowersLayout,
  computeShipPowersTop,
  isShipPowersButtonShown,
  SPECIES_NAMES,
} from '../../shipPowers/shipPowersLayout';
import { shouldCloseOverlayOnClick as shouldCloseShipPowersOnClick } from '../../../../components/ui/overlay/overlayClickToClose';

test.each([1229, 1389, 1521, 1844, 2000, 2144, 2496])('fits available width %s with equal spaces', (available) => {
  const layout = computeShipPowersLayout(available)!;
  expect(layout.scale).toBeGreaterThan(0);
  expect(layout.scale).toBeLessThanOrEqual(1);
  expect(layout.layoutWidth * layout.scale).toBeCloseTo(available);
  expect(layout.columnWidth).toBeLessThanOrEqual(1000);
  if (layout.scale < 1) expect(layout.columnWidth).toBeCloseTo(850);
  const left = layout.space;
  const right = 2 * layout.space + layout.columnWidth;
  expect(right - left - layout.columnWidth).toBeCloseTo(left);
  expect(layout.layoutWidth - right - layout.columnWidth).toBeCloseTo(left);
  expect(left).toBeGreaterThanOrEqual(48);
});

test.each([0, -1, NaN, Infinity, -Infinity])('has no layout for an unmeasurable width %s', (width) => {
  expect(computeShipPowersLayout(width)).toBeNull();
});

test('maps every supported species to the existing Rules name', () => {
  expect(SPECIES_NAMES).toEqual({ human: 'Human', xenite: 'Xenite', centaur: 'Centaur', ancient: 'Ancient' });
});

test.each([
  [undefined, false],
  ['setup.species_selection', false], ['setup.loading', false],
  ['build.drawing', true], ['battle.end_of_turn_resolution', true],
])('shows the powers button in %s: %s', (phaseKey, shown) => {
  expect(isShipPowersButtonShown(phaseKey)).toBe(shown);
});

test.each([
  [{ top: 172, height: 120 }, 76],
  [{ top: 190, height: 200 }, 94],
] as const)('aligns with the collapsed rail slot %j', (slot, top) => {
  expect(computeShipPowersTop({ rowTop: 100, slot, hud: { top: 120, firstTrackHeight: 68 } })).toBe(top);
  expect(computeShipPowersTop({ rowTop: 100, slot, hud: null })).toBe(top);
});

test.each([null, { top: 0, height: 0 }])('falls back to the live HUD row for an absent or hidden slot %j', (slot) => {
  expect(computeShipPowersTop({ rowTop: 100, slot, hud: { top: 120, firstTrackHeight: 68 } })).toBe(96);
});

test.each([
  { rowTop: NaN, slot: null, hud: { top: 120, firstTrackHeight: 68 } },
  { rowTop: Infinity, slot: { top: 172, height: 120 }, hud: null },
  { rowTop: 100, slot: { top: NaN, height: 120 }, hud: { top: 120, firstTrackHeight: 68 } },
  { rowTop: 100, slot: { top: 172, height: NaN }, hud: { top: 120, firstTrackHeight: 68 } },
  { rowTop: 100, slot: { top: 172, height: -1 }, hud: { top: 120, firstTrackHeight: 68 } },
  { rowTop: 100, slot: null, hud: { top: NaN, firstTrackHeight: 68 } },
  { rowTop: 100, slot: null, hud: { top: 120, firstTrackHeight: 0 } },
  { rowTop: 100, slot: null, hud: { top: 120, firstTrackHeight: NaN } },
  { rowTop: 100, slot: null, hud: { top: 120, firstTrackHeight: Infinity } },
  { rowTop: 100, slot: null, hud: null },
  { rowTop: 100, slot: { top: 0, height: 120 }, hud: null },
])('keeps the overlay hidden for invalid top measurements %j', (input) => {
  expect(computeShipPowersTop(input)).toBeNull();
});

test('ignores the opening click without a pointerdown recorded after open', () => {
  expect(shouldCloseShipPowersOnClick(null, { clientX: 100, clientY: 100 })).toBe(false);
});

test('a subsequent click closes wherever its eligible press began', () => {
  expect(shouldCloseShipPowersOnClick({
    clientX: 100, clientY: 100, startedOnScrollbar: false,
  }, { clientX: 100, clientY: 100 })).toBe(true);
});

test('a press in the body scrollbar never closes', () => {
  expect(shouldCloseShipPowersOnClick({
    clientX: 100, clientY: 100, startedOnScrollbar: true,
  }, { clientX: 100, clientY: 100 })).toBe(false);
});

test('a six-pixel drag does not close but five pixels of movement can', () => {
  const press = { clientX: 100, clientY: 100, startedOnScrollbar: false };
  expect(shouldCloseShipPowersOnClick(press, { clientX: 106, clientY: 100 })).toBe(false);
  expect(shouldCloseShipPowersOnClick(press, { clientX: 103, clientY: 104 })).toBe(true);
});

test('a text-selection drag that returns to its start still does not close', () => {
  expect(shouldCloseShipPowersOnClick({
    clientX: 100, clientY: 100, startedOnScrollbar: false, movedBeyondThreshold: true,
  }, { clientX: 100, clientY: 100 })).toBe(false);
});
