import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import { usePrefersReducedMotion } from '../shared/usePrefersReducedMotion';

/** Shared, owner-tunable presentation values for desktop and mobile delta pills. */
export const HEALTH_DELTA_PULSE_CONFIG = Object.freeze({
  k: 0.04,
  min: 1.10,
  max: 2.00,
  minDurationMs: 400,
  maxDurationMs: 500,
  outDurationMs: 120,
  outScale: 0.85,
  inFadeDurationMs: 100,
});

export function computeHealthDeltaPulseScale(delta: number): number {
  const { k, min, max } = HEALTH_DELTA_PULSE_CONFIG;
  return Math.max(min, Math.min(max, 1 + k * Math.abs(delta)));
}

export function computeHealthDeltaPulseDurationMs(delta: number): number {
  const { min, max, minDurationMs, maxDurationMs } = HEALTH_DELTA_PULSE_CONFIG;
  const peak = computeHealthDeltaPulseScale(delta);
  return minDurationMs + (maxDurationMs - minDurationMs) * (peak - min) / (max - min);
}

export interface HealthDeltaInput {
  value: number;
  visible: boolean;
  key: string;
  animate: boolean;
  /** Only a fallback selected with the settled health numbers may replace a shown value. */
  settled?: boolean;
}

export interface HealthDeltaTransition {
  value: number;
  visible: boolean;
  key: string;
  phase: 'stable' | 'out' | 'in';
  incoming: HealthDeltaInput | null;
}

type HealthDeltaAction =
  | { type: 'present'; input: HealthDeltaInput; reducedMotion: boolean }
  | { type: 'complete'; key: string };

export function createHealthDeltaTransition(input: HealthDeltaInput, reducedMotion: boolean): HealthDeltaTransition {
  return { value: input.value, visible: input.visible, key: input.key,
    phase: input.visible && input.animate && !reducedMotion ? 'in' : 'stable', incoming: null };
}

/** Pending captures never replace the last displayed value, including its accessible text. */
export function reduceHealthDeltaTransition(state: HealthDeltaTransition, action: HealthDeltaAction): HealthDeltaTransition {
  if (action.type === 'complete') {
    if (state.phase === 'out' && state.incoming?.key === action.key) {
      return { ...createHealthDeltaTransition(state.incoming, false), phase: 'in' };
    }
    return state.phase === 'in' && state.key === action.key ? { ...state, phase: 'stable' } : state;
  }
  const { input, reducedMotion } = action;
  if (!input.visible) {
    return reducedMotion && state.phase !== 'stable'
      ? createHealthDeltaTransition(state.incoming ?? { ...state, animate: false }, true) : state;
  }
  if (!input.animate) {
    // Raw publications are not a release trigger. Source cleanup must also leave
    // the captured key/timer alone, including during the exit or entrance.
    if (state.visible && (!input.settled || (state.incoming?.value ?? state.value) === input.value)) return state;
    return createHealthDeltaTransition(input, true);
  }
  if (reducedMotion) {
    return state.visible && state.value === input.value && state.key === input.key && state.phase === 'stable'
      ? state : createHealthDeltaTransition(input, true);
  }
  // A captured key is not an already-shown pill until its visibility is released.
  if (!state.visible) return createHealthDeltaTransition(input, false);
  if (state.incoming?.key === input.key || (state.key === input.key && !state.incoming)) return state;
  return { ...state, phase: 'out', incoming: input };
}

/** One lifecycle and timer owner for both responsive layouts. */
export function useHealthDeltaTransition(input: HealthDeltaInput) {
  const reducedMotion = usePrefersReducedMotion();
  // Mount/reload starts at the current value; subsequent releases own animation.
  const [state, setState] = useState(() => createHealthDeltaTransition(input, true));
  useLayoutEffect(() => {
    setState(current => reduceHealthDeltaTransition(current, { type: 'present', input, reducedMotion }));
  }, [input.value, input.visible, input.key, input.animate, input.settled, reducedMotion]);
  const completionKey = state.incoming?.key ?? state.key;
  useEffect(() => {
    if (state.phase === 'stable') return;
    const timer = setTimeout(() => setState(current => reduceHealthDeltaTransition(current,
      { type: 'complete', key: completionKey })), state.phase === 'out'
      ? HEALTH_DELTA_PULSE_CONFIG.outDurationMs : computeHealthDeltaPulseDurationMs(state.value));
    return () => clearTimeout(timer);
  }, [state.phase, state.value, completionKey]);
  return { ...state,
    animationClassName: state.phase === 'out' ? 'ss-health-delta-out'
      : state.phase === 'in' ? 'ss-health-delta-pulse' : '',
    style: {
      '--ss-health-delta-pulse-scale': computeHealthDeltaPulseScale(state.value),
      '--ss-health-delta-pulse-duration': computeHealthDeltaPulseDurationMs(state.value) + 'ms',
      '--ss-health-delta-out-duration': HEALTH_DELTA_PULSE_CONFIG.outDurationMs + 'ms',
      '--ss-health-delta-out-scale': HEALTH_DELTA_PULSE_CONFIG.outScale,
      '--ss-health-delta-in-fade-duration': HEALTH_DELTA_PULSE_CONFIG.inFadeDurationMs + 'ms',
    } as CSSProperties,
  };
}
