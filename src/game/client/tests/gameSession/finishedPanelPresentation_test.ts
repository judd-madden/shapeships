import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, it, vi } from 'vitest';

// Execute the production effects and spectator fallback with controlled inputs.
// No React host, DOM, class checks, or duplicate routing implementation.
const source = ts.createSourceFile('session.ts', readFileSync(new URL('../../useGameSession.ts', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true);
function production(scope: Record<string, unknown>, match: (node: ts.Node) => ts.Node | undefined): any {
  const matches: ts.Node[] = [];
  const visit = (node: ts.Node) => { const found = match(node); if (found) matches.push(found); ts.forEachChild(node, visit); };
  visit(source);
  expect(matches).toHaveLength(1);
  const code = ts.transpileModule(`const selected = (${matches[0].getText(source)});`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(scope), code + '\nreturn selected;')(...Object.values(scope));
}
function effect(scope: Record<string, unknown>, hook: string, marker: string) {
  return production(scope, node => ts.isCallExpression(node) && node.expression.getText(source) === hook &&
    node.arguments[0]?.getText(source).includes(marker) ? node.arguments[0] : undefined);
}
function declaration(scope: Record<string, unknown>, name: string) {
  return production(scope, node => ts.isFunctionDeclaration(node) && node.name?.text === name ? node : undefined);
}
function runtime(isViewerSpectator = false) {
  let bars = true;
  const scope: Record<string, any> = {
    effectiveGameId: 'g', isOrdinaryFinished: true, terminalHealthBarPresentationPending: true,
    terminalShipEffectPresentationPending: true, terminalHealthBarPending: () => bars,
    finishedRedirectHandledGameIdRef: { current: null }, finishedBlankHandledGameIdRef: { current: null },
    activePanelId: 'ap.build.drawing.human', isViewerSpectator,
    p1Species: 'human', spectatorCataloguePanelIds: ['ap.catalog.ships.human'],
    menuTargetPanelId: 'ap.menu.root', speciesToCataloguePanelId: () => 'ap.catalog.ships.human',
    isCataloguePanel: (id: string) => id.startsWith('ap.catalog.'),
  };
  const writes: string[] = [];
  scope.setActivePanelId = vi.fn((id: string) => { writes.push(id); scope.activePanelId = id; });
  const render = () => {
    // Capture all closures for the same commit, so passive spectator routing
    // sees the previous panel even after the before-paint blank was scheduled.
    scope.isSpectatorSafePassivePanel = declaration(scope, 'isSpectatorSafePassivePanel');
    scope.getSpectatorActionPanelFallback = declaration(scope, 'getSpectatorActionPanelFallback');
    const blank = effect(scope, 'useLayoutEffect', "setActivePanelId('ap.idle.blank')");
    const redirect = effect(scope, 'useLayoutEffect', 'finishedRedirectHandledGameIdRef.current = effectiveGameId');
    const spectator = effect(scope, 'useEffect', 'isSpectatorSafePassivePanel(activePanelId)');
    blank(); redirect(); spectator();
  };
  return { scope, writes, render, settleBars: () => { bars = false; scope.terminalHealthBarPresentationPending = false; } };
}

it.each([false, true])('blanks before paint, stays blank across the card ending, then shows results (spectator %s)', spectator => {
  const test = runtime(spectator);
  test.render();
  expect(test.scope.activePanelId).toBe('ap.idle.blank');
  expect(test.writes.every(id => id === 'ap.idle.blank')).toBe(true);
  test.scope.healthResolutionPresentationActive = false;
  test.render();
  expect(test.scope.activePanelId).toBe('ap.idle.blank');
  const count = test.writes.length;
  test.render();
  expect(test.writes).toHaveLength(count);
  test.settleBars(); test.render();
  expect(test.scope.activePanelId).toBe('ap.idle.blank');
  test.scope.terminalShipEffectPresentationPending = false; test.render();
  expect(test.scope.activePanelId).toBe('ap.end_of_game.result');
  test.render();
  expect(test.writes.filter(id => id === 'ap.end_of_game.result')).toHaveLength(1);
});

it.each(['bars', 'ships'] as const)('uses the blank interim when only %s are pending', gate => {
  const test = runtime();
  if (gate === 'ships') test.settleBars();
  else test.scope.terminalShipEffectPresentationPending = false;
  test.render();
  expect(test.writes).toEqual(['ap.idle.blank']);
});

it('retains the existing immediate result redirect when gates are already settled, without adding a card gate', () => {
  const test = runtime();
  test.settleBars(); test.scope.terminalShipEffectPresentationPending = false;
  test.scope.healthResolutionPresentationActive = true;
  test.render();
  expect(test.writes).toEqual(['ap.end_of_game.result']);
});

it.each(['active', 'restart', 'no-game', 'already-redirected'] as const)('does not blank %s sessions', mode => {
  const test = runtime();
  if (mode === 'active' || mode === 'restart') test.scope.isOrdinaryFinished = false;
  if (mode === 'no-game') test.scope.effectiveGameId = null;
  if (mode === 'already-redirected') test.scope.finishedRedirectHandledGameIdRef.current = 'g';
  test.render();
  expect(test.writes).toEqual([]);
});

it('allows later panel choices and starts a fresh one-shot for a different game', () => {
  const test = runtime(); test.render();
  test.scope.activePanelId = 'ap.catalog.ships.human'; test.render();
  expect(test.scope.activePanelId).toBe('ap.catalog.ships.human');
  test.scope.effectiveGameId = 'next'; test.render();
  expect(test.scope.activePanelId).toBe('ap.idle.blank');
});
