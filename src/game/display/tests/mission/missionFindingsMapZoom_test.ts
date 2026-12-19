import { expect, test } from 'vitest';
import { computeMissionMapZoom, MISSION_MAP_ZOOM_DESIGN_WIDTH } from '../../../../components/panels/lore/missionFindingsMapZoom';
import { unscaleMissionMapCardHeight } from '../../../../components/panels/lore/MissionFindingsMap';

test.each([
  [1108, 1.0653846153846154],
  [1252, 1.2038461538461538],
  [1386, 1.3326923076923076],
])('magnifies the 1040px composition to fit %s pixels', (width, expected) => {
  expect(MISSION_MAP_ZOOM_DESIGN_WIDTH).toBe(1040);
  expect(computeMissionMapZoom(width)).toBeCloseTo(expected, 12);
});

test.each([0, -1, 0.9, NaN, Infinity, -Infinity])('rejects an unmeasurable width %s', (width) => {
  expect(computeMissionMapZoom(width)).toBeNull();
});

test('floors the available width without imposing an upper scale cap', () => {
  expect(computeMissionMapZoom(1252.9)).toBe(computeMissionMapZoom(1252));
  expect(computeMissionMapZoom(2080)).toBe(2);
});

test('keeps inline card heights unchanged and removes CSS zoom from measured heights', () => {
  expect(unscaleMissionMapCardHeight(80)).toBe(80);
  expect(unscaleMissionMapCardHeight(120, 1.5)).toBe(80);
  for (const width of [1108, 1252, 1386]) {
    const scale = computeMissionMapZoom(width)!;
    expect(unscaleMissionMapCardHeight(80 * scale, scale)).toBeCloseTo(80, 12);
  }
});
