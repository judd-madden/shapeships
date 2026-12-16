import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DICE_VISUAL_ROLL_DURATION_MS, getDiceFaceFlashCount, getDiceFaceStepMs } from '../../gameSession/clienteffects/turnPhasePresentationTiming';
import { DICE_ROLL_SPIN_CONFIG, getDiceFaceSchedule, getDiceRollSwellKeyframes, getDiceRollTargetDeg } from '../../../../components/ui/primitives/dice/Dice';

// Exercise the production hook body, attaching animation doubles before effects as React does.
const source = readFileSync(new URL('../../../../components/ui/primitives/dice/Dice.tsx', import.meta.url), 'utf8');
const file = ts.createSourceFile('Dice.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const node = file.statements.find((entry): entry is ts.FunctionDeclaration => ts.isFunctionDeclaration(entry) && entry.name?.text === 'Dice')!;
const jsxReturn = node.body!.statements.filter(ts.isReturnStatement).at(-1)!;
const code = node.getText(file).slice(0, jsxReturn.getStart(file) - node.getStart(file)) + 'return { displayValue, isRolling, restAngleDeg, spinLayerRef, swellLayerRef }; }';
const javascript = ts.transpileModule(code.replace('export function', 'function'), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
type Props = { value: 1 | 2 | 3 | 4 | 5 | 6; animateKey?: number | string; animateOnMount?: boolean; rollDurationMs?: number; rollSpin?: boolean };
class AnimationDouble {
  progress = 0;
  cancel = vi.fn();
  effect = { getComputedTiming: () => ({ progress: this.progress }) };
}
function motionLayer() {
  const animations: AnimationDouble[] = [];
  return { style: { transform: '' }, animations, animate: vi.fn(() => {
    const animation = new AnimationDouble(); animations.push(animation); return animation;
  }) };
}
function probe() {
  type Cell = { value?: any; deps?: unknown[]; cleanup?: () => void };
  const cells: Cell[] = []; let index = 0, dirty = false; let effects: (() => void)[] = [];
  const cell = () => cells[index++] ?? (cells[index - 1] = {});
  const useState = (initial: unknown) => {
    const entry = cell(); if (!('value' in entry)) entry.value = initial;
    return [entry.value, (value: unknown) => { if (!Object.is(entry.value, value)) { entry.value = value; dirty = true; } }];
  };
  const useRef = (initial: unknown) => { const entry = cell(); return entry.value ?? (entry.value = { current: initial }); };
  const useEffect = (setup: () => (() => void) | undefined, deps: unknown[]) => {
    const entry = cell(); if (entry.deps && deps.every((value, i) => Object.is(value, entry.deps![i]))) return;
    entry.deps = deps; effects.push(() => { entry.cleanup?.(); entry.cleanup = setup(); });
  };
  let reducedMotion = false;
  const spin = motionLayer(), swell = motionLayer();
  type View = { displayValue: number; isRolling: boolean; restAngleDeg: number;
    spinLayerRef: { current: unknown }; swellLayerRef: { current: unknown } };
  const bindings = { useState, useRef, useEffect, usePrefersReducedMotion: () => reducedMotion,
    DICE_VISUAL_ROLL_DURATION_MS, DICE_ROLL_SPIN_CONFIG, getDiceFaceSchedule, getDiceRollTargetDeg, getDiceRollSwellKeyframes };
  const run = new Function(...Object.keys(bindings), javascript + '\nreturn Dice;')(...Object.values(bindings)) as (props: Props) => View;
  const props: Props = { value: 4, animateKey: 0, rollSpin: false };
  const read = () => {
    let view: ReturnType<typeof run>, count = 0;
    do { dirty = false; index = 0; view = run(props);
      view.spinLayerRef.current = spin; view.swellLayerRef.current = swell;
      const queued = effects; effects = []; queued.forEach((effect) => effect());
      if (++count > 20) throw new Error('Dice did not settle'); } while (dirty);
    return { displayValue: view!.displayValue, isRolling: view!.isRolling, restAngleDeg: view!.restAngleDeg };
  };
  return { props, read, spin, swell, setReducedMotion: (value: boolean) => { reducedMotion = value; },
    dispose: () => cells.forEach((entry) => entry.cleanup?.()) };
}
const probes: ReturnType<typeof probe>[] = [];
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(0); vi.stubGlobal('window', { setTimeout, clearTimeout });
  let serial = 0; vi.spyOn(Math, 'random').mockImplementation(() => ((serial++ % 6) + 0.1) / 6);
});
afterEach(() => { probes.splice(0).forEach((item) => item.dispose()); vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const setup = () => { const p = probe(); probes.push(p); return p; };
it.each([undefined, 1000, 500])('schedules even flashes and settles using duration %s', (duration) => {
  const p = setup(); p.props.rollDurationMs = duration;
  expect(p.read()).toMatchObject({ displayValue: 4, isRolling: false, restAngleDeg: 0 }); p.props.animateKey = 1;
  const total = duration ?? 1000, step = getDiceFaceStepMs(total), count = getDiceFaceFlashCount(total);
  const faces = [p.read().displayValue];
  for (let index = 1; index < count; index++) {
    vi.advanceTimersByTime(Math.ceil(index * step) - Date.now()); faces.push(p.read().displayValue);
  }
  expect(faces.every((value, index) => value !== 4 && (index === 0 || value !== faces[index - 1]))).toBe(true);
  vi.advanceTimersByTime(total - Date.now() - 1); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read()).toMatchObject({ displayValue: 4, isRolling: false });
  expect(vi.getTimerCount()).toBe(0);
});
it('an active die keeps its captured duration when only the duration prop changes', () => {
  const p = setup(); p.props.rollDurationMs = 500; p.read(); p.props.animateKey = 1; p.read();
  vi.advanceTimersByTime(200); p.props.rollDurationMs = 1000; expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(299); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read().isRolling).toBe(false);
});
it.each(['welcome-mount', 'login-mount'])('%s rolls once with the Normal duration and cleanup cancels faces', (key) => {
  const p = setup(); p.props.animateOnMount = true; p.props.animateKey = key;
  expect(p.read().isRolling).toBe(true); vi.advanceTimersByTime(999); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read().isRolling).toBe(false);
  p.read(); expect(vi.getTimerCount()).toBe(0);
  p.props.animateKey = 'next'; p.read(); p.dispose(); expect(vi.getTimerCount()).toBe(0);
});

it.each([1000, 500])('builds a complete equal-interval face schedule for %s ms', (duration) => {
  const count = getDiceFaceFlashCount(duration);
  const schedule = getDiceFaceSchedule(4, 3, duration, () => 0);
  expect(schedule).toHaveLength(count + 1);
  expect(schedule.at(-1)).toEqual({ face: 4, atMs: duration });
  schedule.slice(0, -1).forEach(({ face, atMs }, index) => {
    expect(atMs).toBeCloseTo(index * duration / count);
    expect(face).not.toBe(4);
    expect(face).not.toBe(index === 0 ? 3 : schedule[index - 1].face);
    expect(schedule[index + 1].atMs - atMs).toBeCloseTo(duration / count);
  });
});

it('chooses bounded quarter-turn targets with optional small tilts from carried resting angles', () => {
  let seed = 17, current = 0;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 2 ** 32; };
  const directions = new Set<number>(), turns = new Set<number>(), tilts = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const target = getDiceRollTargetDeg(current, random);
    const delta = target - current, tilt = target - Math.round(target / 90) * 90;
    expect(Math.abs(delta)).toBeGreaterThanOrEqual(20);
    expect(Math.abs(delta)).toBeLessThanOrEqual(200);
    expect(tilt === 0 || (Math.abs(tilt) >= 2 && Math.abs(tilt) <= 7)).toBe(true);
    directions.add(Math.sign(delta)); turns.add(Math.round(Math.abs(delta) / 90));
    tilts.add(tilt === 0 ? 'zero' : tilt < 0 ? 'negative' : 'positive');
    current = target;
  }
  expect(directions).toEqual(new Set([-1, 1]));
  expect(turns).toEqual(new Set([1, 2]));
  expect(tilts).toEqual(new Set(['zero', 'negative', 'positive']));
});

it('falls back to the other direction when the preferred direction has no target', () => {
  const samples = [0, 0.75, 0];
  expect(getDiceRollTargetDeg(25, () => samples.shift()!, { ...DICE_ROLL_SPIN_CONFIG, maxDeg: 30 })).toBe(0);
});

it('derives the swell peak, offsets and segment easing from the frozen config', () => {
  expect(Object.isFrozen(DICE_ROLL_SPIN_CONFIG)).toBe(true);
  expect(getDiceRollSwellKeyframes()).toEqual([
    { transform: 'scale(1)', offset: 0, easing: DICE_ROLL_SPIN_CONFIG.enterEasing },
    { transform: `scale(${DICE_ROLL_SPIN_CONFIG.swellPeak})`, offset: DICE_ROLL_SPIN_CONFIG.swellPeakAt,
      easing: DICE_ROLL_SPIN_CONFIG.returnEasing },
    { transform: 'scale(1)', offset: 1 },
  ]);
});

it.each([1000, 500])('spin and swell use the captured %s ms duration and land with the final face', (duration) => {
  const p = setup(); p.props.rollSpin = true; p.props.rollDurationMs = duration; p.read();
  p.props.animateKey = 1; p.read();
  expect(p.spin.animate).toHaveBeenLastCalledWith(expect.any(Array), {
    duration, easing: DICE_ROLL_SPIN_CONFIG.enterEasing, fill: 'forwards',
  });
  expect(p.swell.animate).toHaveBeenLastCalledWith(getDiceRollSwellKeyframes(), { duration, fill: 'forwards' });
  const target = Number.parseFloat((p.spin.animate.mock.calls[0] as any)[0][1].transform.slice(7));
  p.props.rollDurationMs = duration === 500 ? 1000 : 500; p.read();
  expect(p.spin.animate).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(duration - 1); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1);
  expect(p.read()).toEqual({ displayValue: 4, isRolling: false, restAngleDeg: target });
  expect(p.spin.animations[0].cancel).toHaveBeenCalledOnce();
  expect(p.swell.animations[0].cancel).toHaveBeenCalledOnce();
  p.props.animateKey = 2; p.read();
  expect((p.spin.animate.mock.calls[1] as any)[0][0].transform).toBe(`rotate(${target}deg)`);
});

it('interrupts a roll from its visible eased angle and cleans up both animations', () => {
  const p = setup(); p.props.rollSpin = true; p.read(); p.props.animateKey = 1; p.read();
  const target = Number.parseFloat((p.spin.animate.mock.calls[0] as any)[0][1].transform.slice(7));
  p.spin.animations[0].progress = 0.37;
  vi.advanceTimersByTime(200); p.props.rollDurationMs = 500; p.props.animateKey = 2; p.read();
  expect((p.spin.animate.mock.calls[1] as any)[0][0].transform).toBe(`rotate(${target * 0.37}deg)`);
  expect((p.spin.animate.mock.calls[1] as any)[1].duration).toBe(500);
  expect(p.spin.animations[0].cancel).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(499); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read().isRolling).toBe(false);
  p.props.animateKey = 3; p.read(); p.dispose();
  expect(vi.getTimerCount()).toBe(0);
  expect(p.spin.animations[2].cancel).toHaveBeenCalledOnce();
  expect(p.swell.animations[2].cancel).toHaveBeenCalledOnce();
});

it('reduced motion freezes the visible angle while faces keep their captured schedule', () => {
  const p = setup(); p.props.rollSpin = true; p.read(); p.props.animateKey = 1; p.read();
  const target = Number.parseFloat((p.spin.animate.mock.calls[0] as any)[0][1].transform.slice(7));
  p.spin.animations[0].progress = 0.4;
  vi.advanceTimersByTime(200); p.setReducedMotion(true);
  expect(p.read().restAngleDeg).toBe(target * 0.4);
  vi.advanceTimersByTime(799); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read()).toEqual({ displayValue: 4, isRolling: false, restAngleDeg: target * 0.4 });
  p.props.animateKey = 2; p.read(); expect(p.spin.animate).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(1000); p.setReducedMotion(false); p.read(); expect(p.spin.animate).toHaveBeenCalledOnce();
});

it('an upright die and a reduced-motion spin die never start transform animations', () => {
  for (const spin of [false, true]) {
    const p = setup(); p.props.rollSpin = spin; p.setReducedMotion(spin); p.read(); p.props.animateKey = 1;
    expect(p.read().isRolling).toBe(true); expect(p.read().restAngleDeg).toBe(0);
    expect(p.spin.animate).not.toHaveBeenCalled(); expect(p.swell.animate).not.toHaveBeenCalled();
  }
});
