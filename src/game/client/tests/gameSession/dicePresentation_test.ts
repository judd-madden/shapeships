import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DICE_VISUAL_ROLL_DURATION_MS, getDiceFaceStepMs } from '../../gameSession/clienteffects/turnPhasePresentationTiming';

// Extract only the production hook body; its JSX return is replaced with the two state observations.
const source = readFileSync(new URL('../../../../components/ui/primitives/dice/Dice.tsx', import.meta.url), 'utf8');
const file = ts.createSourceFile('Dice.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const node = file.statements.find((entry): entry is ts.FunctionDeclaration => ts.isFunctionDeclaration(entry) && entry.name?.text === 'Dice')!;
const jsxReturn = node.body!.statements.filter(ts.isReturnStatement).at(-1)!;
const code = node.getText(file).slice(0, jsxReturn.getStart(file) - node.getStart(file)) + 'return { displayValue, isRolling }; }';
const javascript = ts.transpileModule(code.replace('export function', 'function'), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
type Props = { value: 1 | 2 | 3 | 4 | 5 | 6; animateKey?: number | string; animateOnMount?: boolean; rollDurationMs?: number; enableRotate?: boolean };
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
  const run = new Function('useState', 'useRef', 'useEffect', 'DICE_VISUAL_ROLL_DURATION_MS', 'getDiceFaceStepMs', javascript + '\nreturn Dice;')(
    useState, useRef, useEffect, DICE_VISUAL_ROLL_DURATION_MS, getDiceFaceStepMs) as (props: Props) => { displayValue: number; isRolling: boolean };
  const props: Props = { value: 4, animateKey: 0, enableRotate: false };
  const read = () => {
    let view: ReturnType<typeof run>, count = 0;
    do { dirty = false; index = 0; view = run(props); const queued = effects; effects = []; queued.forEach((effect) => effect());
      if (++count > 20) throw new Error('Dice did not settle'); } while (dirty);
    return view!;
  };
  return { props, read, dispose: () => cells.forEach((entry) => entry.cleanup?.()) };
}
const probes: ReturnType<typeof probe>[] = [];
beforeEach(() => {
  vi.useFakeTimers(); vi.stubGlobal('window', { setTimeout, clearTimeout });
  let serial = 0; vi.spyOn(Math, 'random').mockImplementation(() => ((serial++ % 6) + 0.1) / 6);
});
afterEach(() => { probes.splice(0).forEach((item) => item.dispose()); vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const setup = () => { const p = probe(); probes.push(p); return p; };
it.each([undefined, 1000, 500])('schedules six visible faces and settles using duration %s', (duration) => {
  const p = setup(); p.props.rollDurationMs = duration;
  expect(p.read()).toEqual({ displayValue: 4, isRolling: false }); p.props.animateKey = 1;
  const total = duration ?? 1000, step = getDiceFaceStepMs(total);
  const faces = [p.read().displayValue];
  for (let index = 1; index < 6; index++) { vi.advanceTimersByTime(step); faces.push(p.read().displayValue); }
  expect(faces.every((value, index) => value !== 4 && (index === 0 || value !== faces[index - 1]))).toBe(true);
  vi.advanceTimersByTime(total - step * 5 - 1); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read()).toEqual({ displayValue: 4, isRolling: false });
  expect(vi.getTimerCount()).toBe(0);
});
it('an active die keeps its captured duration when only the duration prop changes', () => {
  const p = setup(); p.props.rollDurationMs = 500; p.read(); p.props.animateKey = 1; p.read();
  vi.advanceTimersByTime(200); p.props.rollDurationMs = 1000; expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(299); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read().isRolling).toBe(false);
});
it('Welcome-style mount animation keeps the default duration and cleanup cancels faces', () => {
  const p = setup(); p.props.animateOnMount = true; p.props.animateKey = 'welcome-mount';
  expect(p.read().isRolling).toBe(true); vi.advanceTimersByTime(999); expect(p.read().isRolling).toBe(true);
  vi.advanceTimersByTime(1); expect(p.read().isRolling).toBe(false);
  p.props.animateKey = 'next'; p.read(); p.dispose(); expect(vi.getTimerCount()).toBe(0);
});
