import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useClockPresentation } from '../../gameSession/clienteffects/useClockPresentation';

// Run the real hook with local ticks and layout effects, without a browser.
const hooks = vi.hoisted(() => {
  type Cell = { value?: any; deps?: readonly unknown[]; cleanup?: () => void };
  const cells: Cell[] = []; let index = 0, dirty = false;
  const work: Array<() => void> = [];
  const cell = () => cells[index++] ?? (cells[index - 1] = {});
  const effect = (setup: () => void | (() => void), deps: readonly unknown[]) => {
    const entry = cell();
    if (entry.deps && deps.every((value, i) => Object.is(value, entry.deps![i]))) return;
    entry.deps = deps; work.push(() => { entry.cleanup?.(); entry.cleanup = setup() || undefined; });
  };
  return {
    reset: () => { cells.splice(0).forEach(entry => entry.cleanup?.()); work.length = 0; },
    render: <T,>(read: () => T): T => {
      let result: T, count = 0;
      do { dirty = false; index = 0; result = read(); work.splice(0).forEach(run => run());
        if (++count > 20) throw new Error('Clock hook did not settle'); } while (dirty);
      return result!;
    },
    useState: (initial: any) => {
      const entry = cell(); if (!('value' in entry)) entry.value = typeof initial === 'function' ? initial() : initial;
      return [entry.value, (update: any) => {
        const next = typeof update === 'function' ? update(entry.value) : update;
        if (!Object.is(next, entry.value)) { entry.value = next; dirty = true; }
      }];
    },
    useCallback: (callback: any) => callback, useLayoutEffect: effect, useEffect: effect,
  };
});
vi.mock('react', async original => ({ ...await original<typeof import('react')>(), ...hooks }));
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(100_000);
  vi.stubGlobal('window', { setInterval, clearInterval }); });
afterEach(() => { hooks.reset(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function input(boundaries: Record<string, number> | undefined = { p1: 102_400, p2: 105_000 }) {
  return { effectiveGameId: 'g', isFinished: false,
    rawState: { gameId: 'g', clock: { remainingMsByPlayerId: { p1: 60_000, p2: 60_000 },
      clocksAreLive: true, serverNowMs: 100_000,
      ...(boundaries ? { chargeStartsAtMsByPlayerId: boundaries } : {}) } } };
}

it.each([-20_000, 0, 20_000])('holds and counts per player with client clock offset %s', skew => {
  vi.setSystemTime(100_000 + skew);
  const args = input(); const read = () => hooks.render(() => useClockPresentation(args));
  expect(read().formatPlayerClock('p1')).toBe('01:00');
  vi.advanceTimersByTime(2_000); expect(read().formatPlayerClock('p1')).toBe('01:00');
  vi.advanceTimersByTime(1_000);
  expect(read().formatPlayerClock('p1')).toBe('00:59');
  expect(read().formatPlayerClock('p2')).toBe('01:00');
  vi.advanceTimersByTime(3_000);
  expect(read().formatPlayerClock('p1')).toBe('00:56');
  expect(read().formatPlayerClock('p2')).toBe('00:59');
  expect(vi.getTimerCount()).toBe(1);
});

it('missing boundaries count from application and past boundaries do not double charge', () => {
  for (const boundaries of [undefined, { p1: 90_000 }]) {
    hooks.reset();
    const args = input(boundaries); if (!boundaries) delete args.rawState.clock.chargeStartsAtMsByPlayerId;
    const read = () => hooks.render(() => useClockPresentation(args));
    expect(read().formatPlayerClock('p1')).toBe('01:00');
    vi.advanceTimersByTime(2_000); expect(read().formatPlayerClock('p1')).toBe('00:58');
  }
});

it.each(['ready', 'finished', 'paused'] as const)('%s clocks remain flat', mode => {
  const args = input({ p1: 100_000 }); args.isFinished = mode === 'finished';
  args.rawState.clock.clocksAreLive = mode !== 'paused';
  const read = () => hooks.render(() => useClockPresentation(args));
  read(); vi.advanceTimersByTime(10_000);
  expect(read().formatPlayerClock('p1', mode === 'ready')).toBe('01:00');
  expect(vi.getTimerCount()).toBe(mode === 'ready' ? 1 : 0);
});

it('reanchors accepted full snapshots and clears on game mismatch or missing clock', () => {
  const args = input({ p1: 100_000 }); const read = () => hooks.render(() => useClockPresentation(args));
  read(); vi.advanceTimersByTime(2_000); expect(read().formatPlayerClock('p1')).toBe('00:58');
  args.rawState = { gameId: 'g', clock: { remainingMsByPlayerId: { p1: 50_000, p2: 60_000 },
    clocksAreLive: true, serverNowMs: 110_000 } };
  expect(read().formatPlayerClock('p1')).toBe('00:50');
  vi.advanceTimersByTime(1_000); expect(read().formatPlayerClock('p1')).toBe('00:49');
  args.effectiveGameId = 'replacement';
  expect(read().formatPlayerClock('p1')).toBe('--:--'); expect(vi.getTimerCount()).toBe(0);
  args.effectiveGameId = 'g'; args.rawState = { gameId: 'g', clock: null } as any;
  expect(read().formatPlayerClock('p1')).toBe('--:--');
  expect(read().formatPlayerClock()).toBe('--:--');
});
