import { readFile } from 'node:fs/promises';
import * as React from 'react';
import type { Root } from 'react-dom/client';
import ts from 'typescript';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { useCurrentTurnPreview } from '../../gameSession/clienteffects/useCurrentTurnPreview';
import {
  createTurnStartStatPresentationState, syncTurnStartStatPresentation,
  type TurnStartStatPresentationState,
} from '../../gameSession/clienteffects/turnStartPresentationGates';
import type { CurrentTurnPreviewCandidateInput, CurrentTurnPreviewState, CurrentTurnPreviewTransport } from '../../gameSession/currentTurnPreview';
import type {
  ResolvedHealthCompletionIdentity, ResolvedHealthPresentation, ResolvedHealthSessionPresentation,
  ResolvedHealthSnapshot, ThisTurnPresentationVm,
} from '../../gameSession/types';
import { useSessionHealthBarPresentation } from '../../../display/healthBars/useSessionHealthBarPresentation';
import type { HealthBarAnimationScheduler } from '../../../display/healthBars/healthBarAnimationController';
import { useBoardStatHover } from '../../../display/layout/boardStage/useBoardStatHover';
import { useTurnPhasePresentation } from '../../gameSession/clienteffects/useTurnPhasePresentation';
import { useEndOfTurnPresentation } from '../../gameSession/clienteffects/useEndOfTurnPresentation';
import { buildResolvedThisTurnSnapshot } from '../../gameSession/thisTurnPresentation';
import { historyContainsTurn, type HistoryRecoveryExpectation } from '../../gameSession/historyRecovery';
import { TURN_START_DICE_PRESENTATION_DELAY_MS } from '../../gameSession/clienteffects/turnPhasePresentationTiming';
import type { ThisTurnResolutionSnapshot } from '../../gameSession/types';

// Actual ReactDOM scheduling and external-store subscriptions; no mocked hooks.
// This host supports null-rendering hook probes only, not layout or browser APIs.
let createRoot: typeof import('react-dom/client').createRoot;
let flushSync: typeof import('react-dom').flushSync;
let hostDocument: Record<string, any>;
let reducedMotion = true;
const roots: Root[] = [];
let consoleError: ReturnType<typeof vi.spyOn>;

interface StatsInput {
  gameId: string;
  orientationKey: string;
  turnNumber: number;
  presentation: ThisTurnPresentationVm;
  settledTurnNumber: number | null;
  firstTurnRollPresentationActive: boolean;
  resolvedPresentationTurnNumber?: number | null;
}
interface StatsScope {
  useLayoutEffect: typeof React.useLayoutEffect;
  setTurnStartStatPresentationState: React.Dispatch<React.SetStateAction<TurnStartStatPresentationState>>;
  syncTurnStartStatPresentation: typeof syncTurnStartStatPresentation;
  effectiveGameId: string;
  thisTurnStatOrientationKey: string;
  turnNumber: number;
  thisTurnPresentation: ThisTurnPresentationVm;
  presentedTurnDiceSettledTurnNumber: number | null;
  firstTurnRollStatPresentationActive: boolean;
  thisTurnResolutionSnapshot: { resolvedTurnNumber: number } | null;
  turnStartStatPresentationState: TurnStartStatPresentationState;
}
const statsBindings: Array<keyof StatsScope> = [
  'useLayoutEffect', 'setTurnStartStatPresentationState', 'syncTurnStartStatPresentation',
  'effectiveGameId', 'thisTurnStatOrientationKey', 'turnNumber', 'thisTurnPresentation',
  'presentedTurnDiceSettledTurnNumber', 'firstTurnRollStatPresentationActive',
  'thisTurnResolutionSnapshot', 'turnStartStatPresentationState',
];
let statsEffect: (scope: StatsScope) => void;
let unguardedStatsEffect: (scope: StatsScope) => void;

interface RecoveryScope {
  useEffect: typeof React.useEffect;
  hardRefreshThisTurnResolutionSnapshot: ThisTurnResolutionSnapshot | null;
  battleLogHistory: Parameters<typeof historyContainsTurn>[0];
  historyContainsTurn: typeof historyContainsTurn;
  historyRecoveryExpectation: HistoryRecoveryExpectation | null;
  setHistoryRecoveryExpectation: React.Dispatch<React.SetStateAction<HistoryRecoveryExpectation | null>>;
}
let recoveryEffect: (scope: RecoveryScope) => void;

function extractRecoveryEffect(source: string) {
  const file = ts.createSourceFile('useGameSession.ts', source, ts.ScriptTarget.Latest, true);
  const matches: ts.CallExpression[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(file) === 'useEffect' &&
      node.arguments[0]?.getText(file).includes('hardRefreshThisTurnResolutionSnapshot')) matches.push(node);
    ts.forEachChild(node, visit);
  };
  visit(file);
  if (matches.length !== 1) throw new Error('Expected one production fallback history-recovery effect');
  const bindings: Array<keyof RecoveryScope> = ['useEffect', 'hardRefreshThisTurnResolutionSnapshot',
    'battleLogHistory', 'historyContainsTurn', 'historyRecoveryExpectation', 'setHistoryRecoveryExpectation'];
  const javascript = ts.transpileModule(matches[0].getText(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const evaluate = new Function(...bindings, javascript);
  return (scope: RecoveryScope) => evaluate(...bindings.map((name) => scope[name]));
}

// Execute the production call site, including its dependencies and dispatch guard.
// Removing only the pre-dispatch return supplies the known failing scheduling control.
function extractStatsEffect(source: string, removeGuard = false) {
  const file = ts.createSourceFile('useGameSession.ts', source, ts.ScriptTarget.Latest, true);
  const matches: ts.CallExpression[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText(file) === 'useLayoutEffect' &&
      node.arguments[0]?.getText(file).includes('setTurnStartStatPresentationState')) matches.push(node);
    ts.forEachChild(node, visit);
  };
  visit(file);
  if (matches.length !== 1) throw new Error('Expected one production stats synchronization effect');
  let code = matches[0].getText(file);
  if (removeGuard) {
    const effect = ts.createSourceFile('effect.ts', code, ts.ScriptTarget.Latest, true);
    const guards: ts.IfStatement[] = [];
    const findGuard = (node: ts.Node) => {
      if (ts.isIfStatement(node) && node.expression.getText(effect).includes('turnStartStatPresentationState') &&
        ts.isReturnStatement(node.thenStatement)) guards.push(node);
      ts.forEachChild(node, findGuard);
    };
    findGuard(effect);
    for (const guard of guards.reverse()) code = code.slice(0, guard.getStart(effect)) + code.slice(guard.end);
  }
  const javascript = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const evaluate = new Function(...statsBindings, javascript);
  return (scope: StatsScope) => evaluate(...statsBindings.map((name) => scope[name]));
}

beforeAll(async () => {
  hostDocument = { nodeType: 9, addEventListener() {}, removeEventListener() {} };
  hostDocument.createElement = (name: string) => ({
    nodeType: 1, nodeName: name.toUpperCase(), tagName: name.toUpperCase(), ownerDocument: hostDocument,
    style: {}, setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {},
  });
  hostDocument.body = hostDocument.createElement('body');
  hostDocument.documentElement = hostDocument.createElement('html');
  hostDocument.activeElement = hostDocument.body;
  vi.stubGlobal('document', hostDocument);
  vi.stubGlobal('window', {
    document: hostDocument, HTMLIFrameElement: class {},
    addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout,
    matchMedia: () => ({ matches: reducedMotion, addEventListener() {}, removeEventListener() {} }),
  });
  vi.stubGlobal('navigator', { userAgent: 'node' });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // Import after installing the host, so ReactDOM sees a consistent environment.
  ({ createRoot } = await import('react-dom/client'));
  ({ flushSync } = await import('react-dom'));
  const source = await readFile(new URL('../../useGameSession.ts', import.meta.url), 'utf8');
  statsEffect = extractStatsEffect(source);
  unguardedStatsEffect = extractStatsEffect(source, true);
  recoveryEffect = extractRecoveryEffect(source);
});
beforeEach(() => {
  reducedMotion = true;
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  try {
    await React.act(async () => { roots.splice(0).forEach((root) => root.unmount()); });
  } finally {
    vi.useRealTimers();
    consoleError.mockRestore();
  }
});
afterAll(() => { vi.unstubAllGlobals(); });

class ProbeBoundary extends React.Component<{
  children?: React.ReactNode; onError: (error: Error) => void;
}, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { this.props.onError(error); }
  render() { return this.state.failed ? null : this.props.children; }
}
function mountProbe(Probe: () => React.ReactElement | null, errors: Error[], strict = false) {
  const root = createRoot(hostDocument.createElement('div') as HTMLElement);
  roots.push(root);
  return () => React.act(async () => {
    const content = React.createElement(Probe);
    root.render(React.createElement(ProbeBoundary, { onError: (error: Error) => errors.push(error) },
      strict ? React.createElement(React.StrictMode, null, content) : content));
  });
}
function assertHealthy(errors: Error[]) {
  expect(errors).toEqual([]);
  expect(consoleError).not.toHaveBeenCalled();
}
function statInput(turnNumber = 18, total = 3, phaseKey = 'build.drawing'): StatsInput {
  const metric = (turn: number) => ({ state: 'value' as const, turnNumber: turn,
    source: 'estimated' as const, total, rows: [] });
  const player = (playerId: string) => ({ playerId, damage: { current: metric(turnNumber), last: metric(turnNumber - 1) },
    healing: { current: metric(turnNumber), last: metric(turnNumber - 1) } });
  return { gameId: 'g', orientationKey: 'player:p1:p2', turnNumber, settledTurnNumber: turnNumber,
    firstTurnRollPresentationActive: false,
    presentation: { turnNumber, phaseKey, liveLog: null, me: player('p1'), opponent: player('p2'),
      archiveHandoff: null, mobile: { pairKey: `g::${turnNumber}`, opponentDetail: 'this_turn' } } };
}
function statsProbe(initial: StatsInput, unguarded = false) {
  let input = initial;
  const trace = { renders: 0, commits: 0, dispatches: 0, changes: 0, errors: [] as Error[],
    state: null as TurnStartStatPresentationState | null, overlap: () => {} };
  function Probe() {
    if (++trace.renders > 200) throw new Error('Stats probe did not settle');
    const [, setDraft] = React.useState({ count: 0 });
    const [, setHover] = React.useState<string | null>(null);
    const [state, setState] = React.useState(() => createTurnStartStatPresentationState(input));
    trace.state = state;
    (unguarded ? unguardedStatsEffect : statsEffect)({
      useLayoutEffect: React.useLayoutEffect,
      setTurnStartStatPresentationState: (action) => { trace.dispatches += 1; setState(action); },
      syncTurnStartStatPresentation: (current, args) => {
        const next = syncTurnStartStatPresentation(current, args);
        if (next !== current) trace.changes += 1;
        return next;
      },
      effectiveGameId: input.gameId, thisTurnStatOrientationKey: input.orientationKey,
      turnNumber: input.turnNumber, thisTurnPresentation: structuredClone(input.presentation),
      presentedTurnDiceSettledTurnNumber: input.settledTurnNumber,
      firstTurnRollStatPresentationActive: input.firstTurnRollPresentationActive,
      thisTurnResolutionSnapshot: input.resolvedPresentationTurnNumber == null
        ? null : { resolvedTurnNumber: input.resolvedPresentationTurnNumber },
      turnStartStatPresentationState: state,
    });
    React.useLayoutEffect(() => { trace.commits += 1; });
    trace.overlap = () => {
      // Controlled lane overlap, not historical click timing or authoritative game state.
      React.startTransition(() => { setDraft((current) => current); setHover('pending'); });
      flushSync(() => setDraft((current) => ({ ...current, count: 1 })));
    };
    return null;
  }
  const render = mountProbe(Probe, trace.errors);
  return { trace, render, update: async (next: StatsInput) => { input = next; await render(); } };
}

it.each(['build.drawing', 'finished'])('settles equivalent stats during controlled overlap in %s without targeting', async (phase) => {
  const probe = statsProbe(statInput(19, 3, phase));
  await probe.render();
  await React.act(async () => { probe.trace.overlap(); });
  assertHealthy(probe.trace.errors);
  expect(probe.trace.dispatches).toBe(0);
  expect(probe.trace.changes).toBe(0);
  expect(probe.trace.commits).toBeLessThan(10);
});

it('reproduces update-depth failure when only the production stats pre-dispatch return is removed', async () => {
  const probe = statsProbe(statInput(19), true);
  await probe.render();
  await React.act(async () => { probe.trace.overlap(); });
  expect(probe.trace.errors.some((error) => error.message.includes('Maximum update depth exceeded'))).toBe(true);
  expect(probe.trace.changes).toBe(0);
  expect(probe.trace.commits).toBeGreaterThan(50);
  expect(consoleError).toHaveBeenCalled();
});

it('preserves the dice hold, releases changed stats, and presents terminal stats once', async () => {
  const initial = statInput();
  const probe = statsProbe(initial);
  await probe.render();
  const rollover = { ...statInput(19, 7), settledTurnNumber: 18 };
  await probe.update(rollover);
  expect(probe.trace.state?.presented).toEqual(initial.presentation);
  expect(probe.trace.state?.pendingTurnNumber).toBe(19);
  const dispatches = probe.trace.dispatches;
  for (let index = 0; index < 20; index += 1) await probe.update(structuredClone(rollover));
  expect(probe.trace.dispatches).toBe(dispatches);
  await probe.update({ ...rollover, settledTurnNumber: 19 });
  expect(probe.trace.state?.presented).toEqual(rollover.presentation);
  expect(probe.trace.state?.pendingTurnNumber).toBeNull();
  const terminal = { ...statInput(19, 11, 'finished'), resolvedPresentationTurnNumber: 19 };
  await probe.update(terminal);
  expect(probe.trace.state?.presented).toEqual(terminal.presentation);
  const terminalDispatches = probe.trace.dispatches;
  await probe.update(structuredClone(terminal));
  expect(probe.trace.dispatches).toBe(terminalDispatches);
  assertHealthy(probe.trace.errors);
});

it('keeps the first-turn neutral stats until dice settle', async () => {
  const input = { ...statInput(1, 9), settledTurnNumber: null, firstTurnRollPresentationActive: true };
  const probe = statsProbe(input);
  await probe.render();
  expect(probe.trace.state?.presented?.me.damage.current).toMatchObject({ total: 0, source: 'turn_start_baseline' });
  expect(probe.trace.dispatches).toBe(0);
  await probe.update({ ...input, settledTurnNumber: 1, firstTurnRollPresentationActive: false });
  expect(probe.trace.state?.presented).toEqual(input.presentation);
  assertHealthy(probe.trace.errors);
});

function resolutionSnapshot(total = 3, terminal = false, turn = 18): ThisTurnResolutionSnapshot {
  const actual = { damage: { total, rows: [] }, healing: { total: 0, rows: [] } };
  return buildResolvedThisTurnSnapshot({ gameId: 'g', resolvedTurnNumber: turn, isTerminalTurn: terminal,
    mePlayerId: 'p1', opponentPlayerId: 'p2', actualMe: actual, actualOpponent: actual,
    previous: statInput(turn, total).presentation });
}

function snapshotCaptureProbe(freshFallback = false) {
  let input: Parameters<typeof useEndOfTurnPresentation>[0] = {
    effectiveGameId: 'g', hasMatchingAuthoritativeGameId: true,
    phaseKey: 'battle.end_of_turn_resolution', turnNumber: 18, isFinished: false, isBootstrapping: false,
    authoritativeHoldPhaseKey: null, authoritativeHoldReason: null, authoritativeHoldUntilMs: null,
    thisTurnResolutionTrigger: null, economyPresentation: null, fastModeEnabled: false,
    healthPresentation: { boardMode: 'board', viewerRole: 'player', meName: 'p1', opponentName: 'p2',
      myHealth: 20, opponentHealth: 20, myMaxHealth: 30, opponentMaxHealth: 30,
      hasExplicitProjectedMaxHealth: true, myLastTurnNet: 0, opponentLastTurnNet: 0,
      spectatorHasTwoPlayers: false, spectatorLeftName: '', spectatorRightName: '',
      spectatorLeftNet: 0, spectatorRightNet: 0 },
    leftRail: { authoritativeDiceValue: 1, authoritativeDiceSignature: null,
      authoritativeChronoswarmRolls: undefined, authoritativeCubeDiceValueByPlayerId: {} },
    continueAuthoritativePhaseHold: async () => 'released',
  };
  const trace = { renders: 0, commits: 0, errors: [] as Error[], overlap: () => {},
    snapshot: null as ThisTurnResolutionSnapshot | null, publishedTurns: [] as number[] };
  function Probe() {
    if (++trace.renders > 200) throw new Error('Snapshot capture probe did not settle');
    const [, setDraft] = React.useState({ count: 0 });
    const [, setHover] = React.useState<string | null>(null);
    const view = useEndOfTurnPresentation({ ...input,
      thisTurnResolutionTrigger: freshFallback && input.thisTurnResolutionTrigger
        ? resolutionSnapshot() : input.thisTurnResolutionTrigger,
      onReactDiagnostic: (label, read) => {
        if (label === 'resolution.dice.publish.dispatch') trace.publishedTurns.push(Number(read().publishedTurn));
      },
    });
    trace.snapshot = view.thisTurnResolutionSnapshot;
    React.useLayoutEffect(() => { trace.commits += 1; });
    trace.overlap = () => {
      React.startTransition(() => { setDraft((current) => current); setHover('pending'); });
      flushSync(() => setDraft((current) => ({ ...current, count: 1 })));
    };
    return null;
  }
  const render = mountProbe(Probe, trace.errors);
  return { trace, render, update: async (next: Partial<typeof input>) => { input = { ...input, ...next }; await render(); } };
}

it('settles fresh equivalent legacy fallback captures under overlapping work', async () => {
  const probe = snapshotCaptureProbe(true);
  await probe.render();
  await probe.update({ thisTurnResolutionTrigger: resolutionSnapshot() });
  const captured = probe.trace.snapshot;
  const commits = probe.trace.commits;
  await React.act(async () => { probe.trace.overlap(); });
  assertHealthy(probe.trace.errors);
  expect(probe.trace.snapshot).toBe(captured);
  expect(probe.trace.commits - commits).toBeLessThan(10);
});

it('accepts changed eligible resolution snapshots while rejecting another game', async () => {
  const probe = snapshotCaptureProbe();
  await probe.render();
  await probe.update({ thisTurnResolutionTrigger: resolutionSnapshot() });
  const changed = resolutionSnapshot(7);
  await probe.update({ thisTurnResolutionTrigger: changed });
  expect(probe.trace.snapshot).toBe(changed);
  await probe.update({ thisTurnResolutionTrigger: { ...resolutionSnapshot(9), gameId: 'other' } });
  expect(probe.trace.snapshot).toBe(changed);
  assertHealthy(probe.trace.errors);
});

it.each([false, true])('releases N on actual N+1 publication without recapturing its unchanged trigger (delayed %s)', async (delayed) => {
  vi.useFakeTimers();
  const probe = snapshotCaptureProbe();
  await probe.render();
  if (delayed) await probe.update({ leftRail: { authoritativeDiceValue: 1, authoritativeDiceSignature: 'g::18',
    authoritativeChronoswarmRolls: undefined, authoritativeCubeDiceValueByPlayerId: {} } });
  const trigger = resolutionSnapshot();
  await probe.update({ thisTurnResolutionTrigger: trigger });
  expect(probe.trace.snapshot).toBe(trigger);
  await probe.update({ turnNumber: 19, phaseKey: 'build.drawing' });
  expect(probe.trace.snapshot).toBe(trigger); // DTO arrival alone does not release N.
  await probe.update({ leftRail: { authoritativeDiceValue: 2, authoritativeDiceSignature: 'g::19',
    authoritativeChronoswarmRolls: undefined, authoritativeCubeDiceValueByPlayerId: {} } });
  if (delayed) {
    expect(probe.trace.snapshot).toBe(trigger);
    await React.act(async () => { vi.advanceTimersByTime(TURN_START_DICE_PRESENTATION_DELAY_MS); });
  }
  expect(probe.trace.publishedTurns).toContain(19);
  expect(probe.trace.snapshot).toBeNull();
  for (let index = 0; index < 5; index += 1) await probe.render();
  expect(probe.trace.snapshot).toBeNull();
  assertHealthy(probe.trace.errors);
});

it('retains a terminal resolution across publication, finish and subsequent renders', async () => {
  const probe = snapshotCaptureProbe();
  await probe.render();
  const terminal = resolutionSnapshot(7, true);
  await probe.update({ thisTurnResolutionTrigger: terminal });
  // A terminal intent capture can precede the finished DTO; exercise publication too.
  await probe.update({ turnNumber: 19, leftRail: { authoritativeDiceValue: 2,
    authoritativeDiceSignature: 'g::19', authoritativeChronoswarmRolls: undefined,
    authoritativeCubeDiceValueByPlayerId: {} } });
  expect(probe.trace.publishedTurns).toContain(19);
  await probe.update({ isFinished: true, phaseKey: 'finished' });
  for (let index = 0; index < 5; index += 1) await probe.render();
  expect(probe.trace.snapshot).toBe(terminal);
  assertHealthy(probe.trace.errors);
});

function historyRecoveryProbe(initial: HistoryRecoveryExpectation | null) {
  let turn = 18;
  let history: RecoveryScope['battleLogHistory'] = null;
  const trace = { renders: 0, commits: 0, dispatches: 0, errors: [] as Error[], overlap: () => {},
    expectation: initial };
  function Probe() {
    if (++trace.renders > 200) throw new Error('History recovery probe did not settle');
    const [, setDraft] = React.useState({ count: 0 });
    const [, setHover] = React.useState<string | null>(null);
    const [expectation, setExpectation] = React.useState(initial);
    trace.expectation = expectation;
    // Isolate this consumer from capture while retaining fresh fallback identities.
    recoveryEffect({ useEffect: React.useEffect, hardRefreshThisTurnResolutionSnapshot: resolutionSnapshot(3, false, turn),
      battleLogHistory: history, historyContainsTurn, historyRecoveryExpectation: expectation,
      setHistoryRecoveryExpectation: (action) => { trace.dispatches += 1; setExpectation(action); } });
    React.useLayoutEffect(() => { trace.commits += 1; });
    trace.overlap = () => {
      React.startTransition(() => { setDraft((current) => current); setHover('pending'); });
      flushSync(() => setDraft((current) => ({ ...current, count: 1 })));
    };
    return null;
  }
  const render = mountProbe(Probe, trace.errors);
  return { trace, render, update: async (nextTurn: number, nextHistory: typeof history = null) => {
    turn = nextTurn; history = nextHistory; await render();
  } };
}

it('settles an already-matching legacy history expectation independently under overlapping work', async () => {
  const probe = historyRecoveryProbe({ gameId: 'g', missingTurnNumber: 18 });
  await probe.render();
  const commits = probe.trace.commits;
  await React.act(async () => { probe.trace.overlap(); });
  assertHealthy(probe.trace.errors);
  expect(probe.trace.dispatches).toBe(0);
  expect(probe.trace.commits - commits).toBeLessThan(10);
});

it('requests genuinely missing history and suppresses turns already present in history', async () => {
  const probe = historyRecoveryProbe(null);
  await probe.render();
  expect(probe.trace.expectation).toEqual({ gameId: 'g', missingTurnNumber: 18 });
  const dispatches = probe.trace.dispatches;
  await probe.update(19, { turns: [{ turnNumber: 19 }] });
  expect(probe.trace.dispatches).toBe(dispatches);
  await probe.update(19);
  expect(probe.trace.expectation).toEqual({ gameId: 'g', missingTurnNumber: 19 });
  for (let index = 0; index < 5; index += 1) await probe.render();
  assertHealthy(probe.trace.errors);
});

const chargeCandidate: CurrentTurnPreviewCandidateInput = {
  gameId: 'g', playerId: 'p1', turnNumber: 18, phaseKey: 'battle.charge_declaration', safeContextFingerprint: 'safe',
  declaration: { contractVersion: 1, declarationId: 'g:p1:18:preview', ordinaryChargeActions: [], solarCasts: [], autocastEnabled: false },
};
it.each([false, true])('settles fresh equivalent paused Charge candidates with no targets (Strict Mode %s)', async (strict) => {
  let reason: string | null = 'submission_pending';
  let candidate: CurrentTurnPreviewCandidateInput | null = chargeCandidate;
  let state: CurrentTurnPreviewState | undefined;
  let renders = 0;
  const errors: Error[] = [];
  const transport = vi.fn<CurrentTurnPreviewTransport>(async () => { throw new Error('paused preview launched'); });
  function Probe() {
    if (++renders > 80) throw new Error('Paused preview probe did not settle');
    state = useCurrentTurnPreview({ gameId: 'g', candidate: structuredClone(candidate), pausedReason: reason,
      recoveryKey: 0, transport });
    return null;
  }
  const render = mountProbe(Probe, errors, strict);
  await render();
  expect(state).toMatchObject({ kind: 'paused', reason });
  const paused = state;
  for (let index = 0; index < 10; index += 1) await render();
  expect(state).toBe(paused);
  reason = 'session_sync_pending';
  await render();
  expect(state).toMatchObject({ kind: 'paused', reason });
  // Rollover/finish makes the candidate ineligible, then releases the pause.
  candidate = null;
  reason = null;
  await render();
  expect(state).toEqual({ kind: 'idle' });
  expect(transport).not.toHaveBeenCalled();
  expect(renders).toBeLessThan(50);
  assertHealthy(errors);
});

it.each([false, true])('Fast card/settle updates commit together under actual React scheduling (reduced=%s)', async (reduce) => {
  vi.useFakeTimers(); vi.setSystemTime(0); reducedMotion = reduce;
  Object.assign(window, { requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16), cancelAnimationFrame: clearTimeout });
  const input: Parameters<typeof useEndOfTurnPresentation>[0] = {
    effectiveGameId: 'g', hasMatchingAuthoritativeGameId: true, phaseKey: 'build.drawing', turnNumber: 1,
    isFinished: false, isBootstrapping: true, authoritativeHoldPhaseKey: null, authoritativeHoldReason: null,
    authoritativeHoldUntilMs: null, economyPresentation: null, fastModeEnabled: true,
    healthPresentation: { boardMode: 'board', viewerRole: 'player', meName: 'A', opponentName: 'B', myHealth: 20,
      opponentHealth: 20, myMaxHealth: 30, opponentMaxHealth: 30, hasExplicitProjectedMaxHealth: true,
      myLastTurnNet: -2, opponentLastTurnNet: -1, spectatorHasTwoPlayers: false, spectatorLeftName: '',
      spectatorRightName: '', spectatorLeftNet: 0, spectatorRightNet: 0 },
    leftRail: { authoritativeDiceValue: 1, authoritativeDiceSignature: 'g:1',
      authoritativeChronoswarmRolls: undefined, authoritativeCubeDiceValueByPlayerId: {} },
    continueAuthoritativePhaseHold: async () => 'released',
  };
  const trace: Array<{ time: number; card: boolean; settled: boolean; milestone: string | null }> = [];
  const errors: Error[] = [];
  function Probe() {
    const end = useEndOfTurnPresentation(input), settled = end.presentedTurnDiceSettledTurnNumber === input.turnNumber;
    const indicator = useTurnPhasePresentation({ gameId: 'g', turnPresentation: end.turnPresentation,
      vm: { context: 'turn', turnNumber: input.turnNumber, currentMilestone: 'drawing', milestones: [] },
      healthResolutionOverlay: end.healthResolutionOverlay, presentedTurnReleaseKey: end.presentedTurnReleaseKey,
      presentedTurnReleaseTurnNumber: end.presentedTurnReleaseTurnNumber, currentTurnDicePresentationSettled: settled,
      isBootstrapping: input.isBootstrapping, isFinished: false });
    React.useLayoutEffect(() => { trace.push({ time: Date.now(), card: !!end.healthResolutionOverlay,
      settled, milestone: indicator.presentedMilestone }); });
    return null;
  }
  const render = mountProbe(Probe, errors); await render();
  input.isBootstrapping = false; await render();
  input.turnNumber = 2; input.leftRail.authoritativeDiceSignature = 'g:2';
  input.healthResolutionPresentationTrigger = { signature: 'health:1', resolvedTurnKey: '1', displayTurnNumber: 2,
    isTerminalTurn: false, healthPresentation: input.healthPresentation };
  await render();
  await React.act(async () => { await vi.advanceTimersByTimeAsync(1399); });
  expect(trace.at(-1)).toMatchObject({ card: true, settled: false });
  await React.act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(trace.at(-1)).toEqual({ time: 1400, card: false, settled: true, milestone: 'drawing' });
  const captured = trace.findIndex((entry) => entry.card);
  expect(trace.slice(captured).every((entry) => entry.card !== entry.settled)).toBe(true);
  await React.act(async () => { await vi.advanceTimersByTimeAsync(2600); });
  expect(trace.at(-1)).toMatchObject({ card: false, settled: true, milestone: 'drawing' });
  expect(vi.getTimerCount()).toBe(0); assertHealthy(errors);
});

it('settles an unchanged observer measurement followed by one anchor movement during health playback', async () => {
  reducedMotion = false;
  const clock = new FrameClock();
  const motionClock = new FrameClock();
  vi.stubGlobal('requestAnimationFrame', motionClock.request);
  vi.stubGlobal('cancelAnimationFrame', motionClock.cancel);
  vi.stubGlobal('HTMLButtonElement', class {});
  let measureAnchor: (() => void) | undefined;
  vi.stubGlobal('ResizeObserver', class {
    constructor(notify: () => void) { measureAnchor = notify; }
    observe() {}
    disconnect() {}
  });

  // Minimal Turn 8 health facts from NTFOGW's Turn 9 / revision 36 capture.
  const identity = { gameId: 'NTFOGW', viewerId: 'p1', viewerRole: 'player' as const,
    leftPlayerId: 'p1', rightPlayerId: 'p2' };
  const outcome = { isTerminal: false, winnerPlayerId: null, resultReason: null };
  const snapshot: ResolvedHealthSnapshot = {
    identity, outcome, continuityKey: 'ctx', presentationKey: 'NTFOGW::health::8',
    resolvedTurnNumber: 8, source: 'poll', eligibility: 'live',
    left: { playerId: 'p1', startHealth: 20, damageTaken: 7, damageStageHealth: 13,
      grossHealingReceived: 14, finalHealth: 27, actualNetDelta: 7, maxHealth: 45 },
    right: { playerId: 'p2', startHealth: 16, damageTaken: 0, damageStageHealth: 16,
      grossHealingReceived: 1, finalHealth: 17, actualNetDelta: 1, maxHealth: 35 },
  };
  const presentation: ResolvedHealthPresentation = { mode: 'live', snapshot };
  const session: ResolvedHealthSessionPresentation = {
    identity, continuityKey: 'ctx', observedResolvedTurnNumber: 8,
    settled: { mode: 'settled', identity, outcome,
      left: { playerId: 'p1', health: 27, previousHealth: 27, maxHealth: 45 },
      right: { playerId: 'p2', health: 17, previousHealth: 17, maxHealth: 35 } },
  };
  let top = 100;
  const anchor = { isConnected: true,
    getBoundingClientRect: () => ({ left: 100, top, width: 70, height: 80 } as DOMRect),
  } as HTMLElement;
  let hover!: ReturnType<typeof useBoardStatHover>;
  let view: ReturnType<typeof useSessionHealthBarPresentation>;
  let commits = 0;
  const errors: Error[] = [];
  const complete = vi.fn();
  function HoverProbe() {
    const boardRootRef = React.useRef<HTMLElement | null>(null);
    const barRegionRef = React.useRef<HTMLElement | null>(null);
    hover = useBoardStatHover({ boardRootRef, barRegionRef });
    React.useLayoutEffect(() => { commits += 1; });
    return null;
  }
  function Probe() {
    view = useSessionHealthBarPresentation({ presentation, session, canAccept: true,
      scheduler: clock, onComplete: complete });
    return React.createElement(HoverProbe);
  }
  await mountProbe(Probe, errors)();
  await React.act(async () => { hover.onEnter('my-health', anchor); });
  await React.act(async () => { motionClock.advance(16); });
  expect(hover.motionState).toBe('active');
  expect(measureAnchor).toBeDefined();
  const beforeMovement = commits;

  await React.act(async () => {
    // Leave the equivalent observer update queued at default priority, then let
    // the real health external store drive a sync render after one movement.
    measureAnchor!();
    top = 101;
    clock.advance(16);
  });
  assertHealthy(errors);
  expect(commits - beforeMovement).toBeLessThan(10);
  expect(hover.state.activeKey).toBe('my-health');
  expect(hover.state.anchorRect?.top).toBe(101);
  await React.act(async () => { motionClock.advance(16); });
  expect(hover.motionState).toBe('active');

  await React.act(async () => { clock.advance(60_000); });
  await React.act(async () => { clock.advance(60_000); });
  expect(view!.presentationComplete).toBe(true);
  expect(complete).toHaveBeenCalledOnce();
  expect(clock.frames.size).toBe(0);
  expect(hover.state.anchorRect?.top).toBe(101);
  assertHealthy(errors);
});

class FrameClock implements HealthBarAnimationScheduler {
  time = 0;
  serial = 0;
  frames = new Map<number, () => void>();
  now = () => this.time;
  request = (callback: () => void) => { this.frames.set(++this.serial, callback); return this.serial; };
  cancel = (handle: number) => { this.frames.delete(handle); };
  advance(ms: number) {
    this.time += ms;
    const callbacks = [...this.frames.values()];
    this.frames.clear();
    callbacks.forEach((callback) => callback());
  }
}
function healthInput(turn: number, terminal = false) {
  const identity = { gameId: 'g', viewerId: 'p1', viewerRole: 'player' as const, leftPlayerId: 'p1', rightPlayerId: 'p2' };
  const outcome = { isTerminal: terminal, winnerPlayerId: terminal ? 'p1' : null, resultReason: terminal ? 'decisive' : null };
  const side = (playerId: string) => {
    const startHealth = turn === 17 ? 35 : turn === 18 ? 30 : 25;
    const finalHealth = terminal && playerId === 'p2' ? -5 : startHealth - 5;
    return { playerId, startHealth, damageTaken: startHealth - finalHealth, damageStageHealth: finalHealth,
      grossHealingReceived: 0, finalHealth, actualNetDelta: finalHealth - startHealth, maxHealth: 35 };
  };
  const snapshot: ResolvedHealthSnapshot = { identity, outcome, continuityKey: 'ctx', presentationKey: `g::health::${turn}`,
    resolvedTurnNumber: turn, source: 'poll', eligibility: 'live', left: side('p1'), right: side('p2') };
  const session: ResolvedHealthSessionPresentation = { identity, continuityKey: 'ctx', observedResolvedTurnNumber: turn,
    settled: { mode: 'settled', identity, outcome, left: { playerId: 'p1', health: snapshot.left.finalHealth, previousHealth: snapshot.left.startHealth, maxHealth: 35 },
      right: { playerId: 'p2', health: snapshot.right.finalHealth, previousHealth: snapshot.right.startHealth, maxHealth: 35 } } };
  return { presentation: { mode: 'live', snapshot } as ResolvedHealthPresentation | null, session };
}

it.each([false, true])('settles health capture, release and terminal completion with equivalent inputs (reduced motion %s)', async (reduced) => {
  reducedMotion = reduced;
  const clock = new FrameClock();
  let input = healthInput(17);
  let renders = 0;
  let receipt: ResolvedHealthCompletionIdentity | null = null;
  let view: ReturnType<typeof useSessionHealthBarPresentation>;
  const errors: Error[] = [];
  const completionKeys = new Set<string>();
  function Probe() {
    if (++renders > 200) throw new Error('Health probe did not settle');
    const [completion, setCompletion] = React.useState<ResolvedHealthCompletionIdentity | null>(null);
    receipt = completion;
    if (completion) completionKeys.add(completion.presentationKey);
    view = useSessionHealthBarPresentation({ ...structuredClone(input), canAccept: true, onComplete: setCompletion, scheduler: clock });
    return null;
  }
  const render = mountProbe(Probe, errors);
  for (const [turn, terminal] of [[17, false], [18, false], [19, true]] as const) {
    input = healthInput(turn, terminal);
    await render();
    await React.act(async () => { clock.advance(60_000); });
    await React.act(async () => { clock.advance(60_000); });
    expect(view!.presentationComplete).toBe(true);
    expect(receipt).toMatchObject({ presentationKey: `g::health::${turn}` });
    const completed = receipt;
    input.presentation = null;
    for (let repeat = 0; repeat < 5; repeat += 1) await render();
    expect(receipt).toBe(completed);
    if (terminal) expect(view!.outcome).toMatchObject({ left: { letters: 'V' }, right: { letters: 'L' }, opacity: 1 });
  }
  expect(completionKeys.size).toBe(3);
  expect(clock.frames.size).toBe(0);
  assertHealthy(errors);
});
