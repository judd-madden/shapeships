import { expect, it } from 'vitest';
import { computeHealthDeltaPulseScale, HEALTH_DELTA_PULSE_CONFIG } from '../healthBars/healthDeltaPulse';

it('uses the shared square-root curve, minimum and maximum for either delta sign', () => {
  expect(HEALTH_DELTA_PULSE_CONFIG).toEqual({ k: 0.08, min: 1.10, max: 1.50, durationMs: 400 });
  for (const [delta, peak] of [[0, 1.10], [0.25, 1.10], [1, 1.10], [4, 1.16], [9, 1.24],
    [16, 1.32], [25, 1.40], [36, 1.48], [40, 1.50], [10000, 1.50], [Number.MAX_VALUE, 1.50]]) {
    for (const sign of [1, -1]) expect(computeHealthDeltaPulseScale(sign * delta)).toBeCloseTo(peak);
  }
});
