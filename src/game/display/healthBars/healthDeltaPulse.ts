/** Shared, owner-tunable presentation values for desktop and mobile delta pills. */
export const HEALTH_DELTA_PULSE_CONFIG = Object.freeze({
  k: 0.08,
  min: 1.10,
  max: 1.50,
  durationMs: 400,
});

export function computeHealthDeltaPulseScale(delta: number): number {
  const { k, min, max } = HEALTH_DELTA_PULSE_CONFIG;
  return Math.max(min, Math.min(max, 1 + k * Math.sqrt(Math.abs(delta))));
}
