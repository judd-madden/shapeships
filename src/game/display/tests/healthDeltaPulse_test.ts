import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  computeHealthDeltaPulseScale, computeHealthDeltaPulseDurationMs, HEALTH_DELTA_PULSE_CONFIG,
  createHealthDeltaTransition, reduceHealthDeltaTransition, useHealthDeltaTransition, type HealthDeltaInput,
} from '../healthBars/healthDeltaPulse';
import { computeActivationScale } from '../graphics/animation';

// Exercise the shared timer owner without browser/layout or cosmetic assertions.
const hooks = vi.hoisted(() => {
  const cells: Array<{ value?: any; deps?: readonly unknown[]; cleanup?: () => void }> = [];
  const effects: Array<() => void> = [];
  let index = 0;
  let dirty = false;
  const cell = () => cells[index++] ?? (cells[index - 1] = {});
  const effect = (setup: () => void | (() => void), deps?: readonly unknown[]) => {
    const entry = cell();
    if (entry.deps && deps && deps.length === entry.deps.length && deps.every((v, i) => Object.is(v, entry.deps![i]))) return;
    entry.deps = deps;
    effects.push(() => { entry.cleanup?.(); entry.cleanup = setup() || undefined; });
  };
  return {
    read: <T,>(render: () => T): T => {
      let value: T;
      let attempts = 0;
      do { dirty = false; index = 0; value = render(); effects.splice(0).forEach(run => run());
        if (++attempts > 20) throw new Error('Delta hook did not settle'); } while (dirty);
      return value!;
    },
    reset: () => { cells.splice(0).forEach(entry => entry.cleanup?.()); effects.length = 0; },
    useState: (initial: any) => {
      const entry = cell();
      if (!('value' in entry)) entry.value = typeof initial === 'function' ? initial() : initial;
      return [entry.value, (update: any) => {
        const next = typeof update === 'function' ? update(entry.value) : update;
        if (!Object.is(next, entry.value)) { entry.value = next; dirty = true; }
      }];
    },
    useEffect: effect, useLayoutEffect: effect,
  };
});
vi.mock('react', async original => ({ ...await original<typeof import('react')>(), ...hooks }));
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { hooks.reset(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const input = (value: number, key = 'resolution:1', visible = true, animate = true): HealthDeltaInput =>
  ({ value, key, visible, animate });
const present = (value: HealthDeltaInput, reducedMotion = false) =>
  ({ type: 'present' as const, input: value, reducedMotion });

it('uses the shared linear curve, minimum and maximum for either delta sign', () => {
  expect(HEALTH_DELTA_PULSE_CONFIG).toMatchObject({
    k: 0.04, min: 1.10, max: 2.00, minDurationMs: 400, maxDurationMs: 500,
  });
  for (const [delta, peak] of [[0, 1.10], [2, 1.10], [5, 1.20], [10, 1.40], [15, 1.60],
    [20, 1.80], [25, 2.00], [40, 2.00], [Number.MAX_VALUE, 2.00]]) {
    for (const sign of [1, -1]) expect(computeHealthDeltaPulseScale(sign * delta)).toBeCloseTo(peak);
  }
});

it('scales pulse duration linearly from 400ms to 500ms with the clamped peak', () => {
  for (const [delta, duration] of [[0, 400], [2, 400], [10, 433.333333], [13.75, 450], [25, 500], [40, 500]]) {
    for (const sign of [1, -1]) expect(computeHealthDeltaPulseDurationMs(sign * delta)).toBeCloseTo(duration);
  }
});

it('uses the tuned square-root ship activation curve and cap', () => {
  for (const [ships, peak] of [[1, 1.20], [4, 1.49], [16, 2.07], [25, 2.36], [50, 2.50]]) {
    expect(computeActivationScale(ships)).toBeCloseTo(peak);
  }
});

it('keeps the old signed value through pending capture and exit, then swaps at completion', () => {
  const old = createHealthDeltaTransition(input(-3, 'stable', true, false), false);
  expect(reduceHealthDeltaTransition(old, present(input(8, 'hidden', false, false)))).toBe(old);
  const out = reduceHealthDeltaTransition(old, present(input(8)));
  expect(out).toMatchObject({ value: -3, visible: true, phase: 'out', incoming: { value: 8 } });
  const incoming = reduceHealthDeltaTransition(out, { type: 'complete', key: 'resolution:1' });
  expect(incoming).toMatchObject({ value: 8, visible: true, phase: 'in', incoming: null });
  expect(reduceHealthDeltaTransition(incoming, { type: 'complete', key: 'resolution:1' }).phase).toBe('stable');
});

it.each(['hidden', 'resolution:1'])('uses only the entrance for the first available delta after hidden key %s', key => {
  const hidden = createHealthDeltaTransition(input(0, key, false, false), false);
  expect(reduceHealthDeltaTransition(hidden, present(input(-5)))).toMatchObject({ value: -5, phase: 'in', visible: true });
});

it.each([-3, 0])('swaps repeated %s on each new resolution key, without replaying duplicate publications', value => {
  const old = createHealthDeltaTransition(input(value, 'resolution:1'), true);
  expect(reduceHealthDeltaTransition(old, present(input(value)))).toBe(old);
  const out = reduceHealthDeltaTransition(old, present(input(value, 'resolution:2')));
  expect(out.phase).toBe('out');
  expect(reduceHealthDeltaTransition(out, present(input(value, 'resolution:2')))).toBe(out);
  expect(reduceHealthDeltaTransition(out, { type: 'complete', key: 'resolution:2' }))
    .toMatchObject({ value, key: 'resolution:2', phase: 'in' });
});

it('reduced motion swaps instantly, including when enabled during an exit', () => {
  const old = createHealthDeltaTransition(input(-3), true);
  const out = reduceHealthDeltaTransition(old, present(input(7, 'resolution:2')));
  for (const state of [old, out]) {
    expect(reduceHealthDeltaTransition(state, present(input(7, 'resolution:2'), true)))
      .toMatchObject({ value: 7, key: 'resolution:2', phase: 'stable', incoming: null });
  }
});

it('settled reload/recovery snaps to the current value and rejects stale completions', () => {
  const recovered = { ...input(12, 'stable', true, false), settled: true };
  expect(createHealthDeltaTransition(recovered, false).phase).toBe('stable');
  const out = reduceHealthDeltaTransition(createHealthDeltaTransition(input(-3), true), present(input(7, 'resolution:2')));
  const stable = reduceHealthDeltaTransition(out, present(recovered));
  expect(stable).toMatchObject({ value: 12, phase: 'stable', incoming: null });
  expect(reduceHealthDeltaTransition(stable, { type: 'complete', key: 'resolution:2' })).toBe(stable);
});

it('supersedes a queued value without allowing an older exit callback to publish it', () => {
  const old = createHealthDeltaTransition(input(-3), true);
  const first = reduceHealthDeltaTransition(old, present(input(7, 'resolution:2')));
  const latest = reduceHealthDeltaTransition(first, present(input(-8, 'resolution:3')));
  expect(reduceHealthDeltaTransition(latest, { type: 'complete', key: 'resolution:2' })).toBe(latest);
  expect(reduceHealthDeltaTransition(latest, { type: 'complete', key: 'resolution:3' })).toMatchObject({ value: -8, phase: 'in' });
});

it('the shared hook holds the previous value for 120ms and settles a maximum entrance after 500ms', () => {
  let current = input(-3, 'stable', true, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  expect(read().value).toBe(-3);
  current = input(25, 'hidden', false, false);
  expect(read()).toMatchObject({ value: -3, visible: true, phase: 'stable' });
  expect(vi.getTimerCount()).toBe(0);
  current = input(25);
  expect(read()).toMatchObject({ value: -3, phase: 'out' });
  vi.advanceTimersByTime(119);
  expect(read().value).toBe(-3);
  vi.advanceTimersByTime(1);
  expect(read()).toMatchObject({ value: 25, phase: 'in' });
  vi.advanceTimersByTime(499);
  expect(read().phase).toBe('in');
  vi.advanceTimersByTime(1);
  expect(read().phase).toBe('stable');
  expect(vi.getTimerCount()).toBe(0);
});

it.each([-2, 0, 25])('pulses the first live value %s immediately even when its key was captured while hidden', value => {
  let current = input(0, 'resolution:1', false, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  expect(read().visible).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
  current = input(value);
  expect(read()).toMatchObject({ value, visible: true, phase: 'in', incoming: null });
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(computeHealthDeltaPulseDurationMs(value) - 1);
  expect(read().phase).toBe('in');
  vi.advanceTimersByTime(1);
  expect(read().phase).toBe('stable');
  expect(read().phase).toBe('stable');
  expect(vi.getTimerCount()).toBe(0);
});

it.each(['recovery', 'reduced motion'])('keeps first appearance unanimated for %s', mode => {
  const hidden = createHealthDeltaTransition(input(0, 'resolution:1', false, false), false);
  const first = input(-5, 'resolution:1', true, mode !== 'recovery');
  expect(reduceHealthDeltaTransition(hidden, present(first, mode === 'reduced motion')))
    .toMatchObject({ value: -5, visible: true, phase: 'stable', incoming: null });
});

it('recovery and unmount cancel the pending swap timer', () => {
  let current = input(-3, 'stable', true, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  read(); current = input(8); read();
  expect(vi.getTimerCount()).toBe(1);
  current = { ...input(4, 'stable', true, false), settled: true };
  expect(read()).toMatchObject({ value: 4, phase: 'stable' });
  expect(vi.getTimerCount()).toBe(0);
  current = input(8, 'resolution:2'); read();
  expect(vi.getTimerCount()).toBe(1);
  hooks.reset();
  expect(vi.getTimerCount()).toBe(0);
});

it('changing the reduced-motion preference during exit commits the new value immediately and cancels its timer', () => {
  let onChange = () => {};
  const media = { matches: false,
    addEventListener: (_event: string, callback: () => void) => { onChange = callback; },
    removeEventListener: vi.fn() };
  vi.stubGlobal('window', { matchMedia: () => media });
  let current = input(-3, 'stable', true, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  read(); current = input(8); read();
  expect(vi.getTimerCount()).toBe(1);
  media.matches = true; onChange();
  expect(read()).toMatchObject({ value: 8, phase: 'stable', incoming: null });
  expect(vi.getTimerCount()).toBe(0);
});

it.each([false, true])('holds a newer raw value before capture, including reduced motion %s', reducedMotion => {
  const old = createHealthDeltaTransition(input(-3, 'stable', true, false), false);
  const raw = input(8, 'stable', true, false);
  expect(reduceHealthDeltaTransition(old, present(raw, reducedMotion))).toBe(old);
  expect(reduceHealthDeltaTransition(old, present({ ...raw, visible: false }, reducedMotion))).toBe(old);
  const triggered = reduceHealthDeltaTransition(old, present(input(8), reducedMotion));
  expect(triggered).toMatchObject(reducedMotion
    ? { value: 8, phase: 'stable', incoming: null }
    : { value: -3, phase: 'out', incoming: { value: 8 } });
});

it.each(['out', 'in', 'stable'] as const)('capture cleanup preserves the %s phase, key and completion timer', phase => {
  let current = input(-3, 'stable', true, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  read(); current = input(25); read();
  if (phase !== 'out') { vi.advanceTimersByTime(120); read(); }
  if (phase === 'stable') { vi.advanceTimersByTime(500); read(); }
  const captured = read();
  current = { ...input(25, 'stable', true, false), settled: true };
  expect(read()).toMatchObject({ value: captured.value, key: captured.key, phase, incoming: captured.incoming });
  expect(vi.getTimerCount()).toBe(phase === 'stable' ? 0 : 1);
  if (phase === 'out') {
    vi.advanceTimersByTime(120);
    expect(read()).toMatchObject({ value: 25, key: 'resolution:1', phase: 'in' });
  }
  if (phase !== 'stable') {
    vi.advanceTimersByTime(499); expect(read().phase).toBe('in');
    vi.advanceTimersByTime(1); expect(read().phase).toBe('stable');
  }
  expect(read().key).toBe('resolution:1');
  expect(vi.getTimerCount()).toBe(0);
});

it.each([false, true])('mount/reload shows the current value without animation even with a visible capture (%s)', animate => {
  const current = input(8, 'resolution:1', true, animate);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  expect(read()).toMatchObject({ value: 8, visible: true, phase: 'stable', incoming: null });
  expect(vi.getTimerCount()).toBe(0);
});

it('recovery publishes once when selected numbers settle, with no animation or sequence', () => {
  let current = input(-3, 'stable', true, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  read(); current = input(8, 'stable', true, false);
  expect(read().value).toBe(-3);
  current = { ...current, settled: true };
  const settled = read();
  expect(settled).toMatchObject({ value: 8, phase: 'stable', incoming: null });
  expect(read()).toMatchObject(settled);
  expect(vi.getTimerCount()).toBe(0);
});

it('a context-keyed owner remount cancels the old pulse and displays the current value immediately', () => {
  let current = input(-3, 'stable', true, false);
  const read = () => hooks.read(() => useHealthDeltaTransition(current));
  read(); current = input(8); read();
  expect(vi.getTimerCount()).toBe(1);
  hooks.reset();
  current = input(-9, 'resolution:other-seat');
  expect(read()).toMatchObject({ value: -9, phase: 'stable', incoming: null });
  vi.advanceTimersByTime(1000);
  expect(read().value).toBe(-9);
  expect(vi.getTimerCount()).toBe(0);
});
