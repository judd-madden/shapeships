import { expect, test } from 'vitest';
import { computeShipPowersLayout, SPECIES_NAMES } from '../../shipPowers/shipPowersLayout';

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
