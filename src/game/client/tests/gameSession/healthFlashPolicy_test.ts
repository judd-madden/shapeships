import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NORMAL } from '../../gameSession/clienteffects/turnPhasePresentationTiming';

// Execute the production effect and visibility predicate, excluding all JSX/layout.
const source = readFileSync(new URL('../../../display/layout/boardStage/FleetAreaHealthDeltaFlash.tsx', import.meta.url), 'utf8');
const file = ts.createSourceFile('flash.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const component = file.statements.find((node): node is ts.FunctionDeclaration => ts.isFunctionDeclaration(node) && node.name?.text === 'FleetAreaHealthDeltaFlash')!;
let effect = '';
const visit = (node: ts.Node) => {
  if (ts.isCallExpression(node) && node.expression.getText(file) === 'useEffect') effect = node.getText(file);
  ts.forEachChild(node, visit);
};
visit(component);
const guard = component.body!.statements.find((node): node is ts.IfStatement => ts.isIfStatement(node))!.expression.getText(file);
const javascript = ts.transpileModule(effect, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
let cleanup: (() => void) | undefined;
beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', { setTimeout, clearTimeout,
  requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16), cancelAnimationFrame: clearTimeout }); });
afterEach(() => { cleanup?.(); cleanup = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); });
function flash() {
  let visible = false; const suppressedKey = { current: null };
  const run = (reduced: boolean, key = 'health') => {
    cleanup?.();
    const vm = { presentationKey: key };
    new Function('useEffect', 'setIsVisible', 'vm', 'prefersReducedMotion', 'suppressedKey', 'window', 'EXIT_START_MS', javascript)(
      (setup: () => (() => void) | undefined) => { cleanup = setup(); }, (value: boolean) => { visible = value; },
      vm, reduced, suppressedKey, window, NORMAL.fleetFlash.holdMs);
    return new Function('vm', 'prefersReducedMotion', 'return (' + guard + ');')(vm, reduced);
  };
  return { run, visible: () => visible };
}
it.each(['NORMAL', 'FAST'])('reduced motion suppresses the flash and all queued work in %s', () => {
  const f = flash(); expect(f.run(true)).toBe(true); expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(3000); expect(f.visible()).toBe(false);
  expect(f.run(false)).toBe(false); expect(vi.getTimerCount()).toBe(0); // No replay of the old event.
  f.run(false, 'next'); vi.advanceTimersByTime(32); expect(f.visible()).toBe(true);
});
it('retains the original two frames, 2000ms hold and 400ms fade timing', () => {
  const f = flash(); f.run(false); vi.advanceTimersByTime(31); expect(f.visible()).toBe(false);
  vi.advanceTimersByTime(1); expect(f.visible()).toBe(true);
  vi.advanceTimersByTime(1999); expect(f.visible()).toBe(true);
  vi.advanceTimersByTime(1); expect(f.visible()).toBe(false); expect(NORMAL.fleetFlash.fadeMs).toBe(400);
});
it('effect reattachment still starts Normal flashes and reduced motion cancels active frames', () => {
  const f = flash(); f.run(false); f.run(false); vi.advanceTimersByTime(32); expect(f.visible()).toBe(true);
  f.run(true); expect(f.visible()).toBe(false); expect(vi.getTimerCount()).toBe(0);
});
