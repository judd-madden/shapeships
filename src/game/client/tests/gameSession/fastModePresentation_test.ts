import { getPhaseHold, getTurnNumber } from '../../gameSession/selectors';
import { prepareResolvedHealthCapture, captureResolvedHealthSnapshot, buildSettledHealthPresentation,
  isTerminalHealthBarPresentationPending } from '../../gameSession/resolvedHealth';
import { createHealthBarAnimationController } from '../../../display/healthBars/healthBarAnimationController';
import { syncSessionHealthBarController } from '../../../display/healthBars/useSessionHealthBarPresentation';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { FAST, NORMAL } from '../../gameSession/clienteffects/turnPhasePresentationTiming';
import { isNormalDrawingInteractionHeld, syncTurnStartStatPresentation, createTurnStartStatPresentationState } from '../../gameSession/clienteffects/turnStartPresentationGates';
import { getDeferredBugDrawingSpendCountByInstanceId } from '../../gameSession/fleetPresentation';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useEndOfTurnPresentation } from '../../gameSession/clienteffects/useEndOfTurnPresentation';
import { useTurnPhasePresentation } from '../../gameSession/clienteffects/useTurnPhasePresentation';
import type { HealthResolutionPresentationVm, TurnPhaseVm } from '../../gameSession/types';

// Production hooks, fake deadlines and layout-effect flushes; no DOM or layout assertions.
const harness = vi.hoisted(() => {
  type Cell = { value?: any; deps?: readonly unknown[]; cleanup?: () => void };
  const cells: Cell[] = []; let index = 0; let dirty = false;
  const work: Array<() => void> = [];
  const cell = () => cells[index++] ?? (cells[index - 1] = {});
  const effect = (setup: () => void | (() => void), deps?: readonly unknown[]) => {
    const entry = cell();
    if (entry.deps && deps && deps.length === entry.deps.length && deps.every((v, i) => Object.is(v, entry.deps![i]))) return;
    entry.deps = deps; work.push(() => { entry.cleanup?.(); entry.cleanup = setup() || undefined; });
  };
  return {
    reset: () => { cells.splice(0).forEach((entry) => entry.cleanup?.()); work.length = 0; },
    render: <T,>(read: () => T): T => {
      let value: T; let count = 0;
      do { dirty = false; index = 0; value = read(); work.splice(0).forEach((run) => run());
        if (++count > 40) throw new Error('Hook did not settle'); } while (dirty);
      return value!;
    },
    useState: (initial: any) => {
      const entry = cell(); if (!('value' in entry)) entry.value = typeof initial === 'function' ? initial() : initial;
      return [entry.value, (update: any) => { const next = typeof update === 'function' ? update(entry.value) : update;
        if (!Object.is(next, entry.value)) { entry.value = next; dirty = true; } }];
    },
    useRef: (initial: any) => { const entry = cell(); return entry.value ?? (entry.value = { current: initial }); },
    useEffect: effect, useLayoutEffect: effect,
  };
});
vi.mock('react', async (original) => ({ ...await original<typeof import('react')>(),
  useState: harness.useState, useRef: harness.useRef,
  useEffect: harness.useEffect, useLayoutEffect: harness.useLayoutEffect }));
let reducedMotion = false;
beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(0);
  vi.stubGlobal('window', { setTimeout, clearTimeout,
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16), cancelAnimationFrame: clearTimeout,
    matchMedia: () => ({ matches: reducedMotion, addEventListener: vi.fn(), removeEventListener: vi.fn() }) });
});
afterEach(() => { harness.reset(); reducedMotion = false; vi.useRealTimers(); vi.unstubAllGlobals(); });
const phases = (turnNumber: number, milestone: 'drawing' | null = 'drawing'): TurnPhaseVm => ({
  context: milestone ? 'turn' : 'species_selection', turnNumber, currentMilestone: milestone, milestones: [],
});
const overlay = (): HealthResolutionPresentationVm => ({ presentationKey: 'g::1', resolvedTurnNumber: 1,
  displayTurnNumber: 2, isTerminalTurn: false,
  left: { nameText: 'A', prefixText: '', valueText: '1', suffixText: '', valueTone: 'damage' },
  right: { nameText: 'B', prefixText: '', valueText: '1', suffixText: '', valueTone: 'damage' } });

const economy = (count: number) => ({ myBonusLines: count, opponentBonusLines: count,
  myBonusLinesOnEven: 0, opponentBonusLinesOnEven: 0, myDisplayedSavedLines: count, opponentDisplayedSavedLines: count,
  myDisplayedSavedJoiningLines: 0, opponentDisplayedSavedJoiningLines: 0, mySavedJoiningLines: 0, opponentSavedJoiningLines: 0,
  myJoiningBonusLines: 0, opponentJoiningBonusLines: 0, myBonusBreakdownRows: [], opponentBonusBreakdownRows: [] });
type EndInput = Parameters<typeof useEndOfTurnPresentation>[0];
function endInput(fastModeEnabled: boolean): EndInput {
  return { effectiveGameId: 'g', hasMatchingAuthoritativeGameId: true,
    phaseKey: 'build.drawing', turnNumber: 1, isFinished: false, isBootstrapping: false,
    authoritativeHoldPhaseKey: null, authoritativeHoldReason: null, authoritativeHoldUntilMs: null,
    economyPresentation: null, fastModeEnabled,
    healthPresentation: { boardMode: 'board', viewerRole: 'player', meName: 'A', opponentName: 'B',
      myHealth: 20, opponentHealth: 20, myMaxHealth: 30, opponentMaxHealth: 30,
      hasExplicitProjectedMaxHealth: true, myLastTurnNet: -2, opponentLastTurnNet: -1,
      spectatorHasTwoPlayers: false, spectatorLeftName: '', spectatorRightName: '', spectatorLeftNet: 0, spectatorRightNet: 0 },
    leftRail: { authoritativeDiceValue: 1, authoritativeDiceSignature: 'g:1',
      authoritativeChronoswarmRolls: undefined, authoritativeCubeDiceValueByPlayerId: {} },
    continueAuthoritativePhaseHold: async () => 'released' };
}
function chain(fast: boolean, first = false, viewerRole: 'player' | 'spectator' = 'player') {
  const input = endInput(fast);
  input.healthPresentation.viewerRole = viewerRole;
  input.healthPresentation.spectatorHasTwoPlayers = viewerRole === 'spectator';
  input.healthPresentation.spectatorLeftName = 'A'; input.healthPresentation.spectatorRightName = 'B';
  input.economyPresentation = economy(1);
  if (first) { input.phaseKey = 'setup.species_selection'; input.leftRail.authoritativeDiceSignature = null; }
  const read = () => harness.render(() => {
    const end = useEndOfTurnPresentation(input);
    const settled = end.presentedTurnDiceSettledTurnNumber === input.turnNumber;
    const indicator = useTurnPhasePresentation({ gameId: input.effectiveGameId,
      turnPresentation: end.turnPresentation, vm: phases(input.turnNumber, input.phaseKey === 'setup.species_selection' ? null : 'drawing'),
      healthResolutionOverlay: end.healthResolutionOverlay, presentedTurnReleaseKey: end.presentedTurnReleaseKey,
      presentedTurnReleaseTurnNumber: end.presentedTurnReleaseTurnNumber, currentTurnDicePresentationSettled: settled,
      isBootstrapping: input.isBootstrapping, isFinished: input.isFinished });
    return { ...end, indicator, settled, held: isNormalDrawingInteractionHeld({ phaseKey: input.phaseKey,
      drawingStageKind: 'normal', currentTurnDicePresentationSettled: settled }) };
  });
  read();
  if (!first) input.turnNumber = 2;
  input.economyPresentation = economy(input.turnNumber);
  input.phaseKey = 'build.drawing'; input.leftRail.authoritativeDiceSignature = 'g:' + input.turnNumber;
  input.leftRail.authoritativeDiceValue = 4;
  input.leftRail.authoritativeChronoswarmRolls = [2, 3];
  input.leftRail.authoritativeCubeDiceValueByPlayerId = { p1: 5 };
  if (!first) input.healthResolutionPresentationTrigger = { signature: 'health:1', resolvedTurnKey: '1',
    displayTurnNumber: 2, isTerminalTurn: false, healthPresentation: input.healthPresentation };
  const initial = read();
  return { input, initial, read, at: (time: number) => { vi.advanceTimersByTime(time - Date.now()); return read(); } };
}

it.each([false, true])('uses captured deadlines for roll, settle, card, gates and indicator (Fast=%s)', (fast) => {
  const c = chain(fast), profile = fast ? FAST : NORMAL;
  expect(c.initial.healthResolutionOverlay?.timingProfile).toBe(profile);
  expect(c.at(profile.diceStartDelayMs - 1).leftRailDiceAnimateKey).toBe(0);
  const rolling = c.at(profile.diceStartDelayMs);
  expect(rolling.leftRailDiceAnimateKey).toBe(1);
  expect(rolling.leftRailChronoswarmAnimateKey).toBe(1);
  expect(rolling.leftRailCubeAnimateKey).toBe(1);
  expect(rolling.diceRollDurationMs).toBe(profile.diceRollMs);
  const before = c.at(profile.diceSettledDelayMs - 1);
  expect(before.held).toBe(true); expect(before.healthResolutionOverlay).toBeDefined();
  if (fast) { expect(before.indicator.presentedMilestone).toBe('dice_roll'); expect(before.indicator.slabPositionIndex).toBe(1); }
  const settled = c.at(profile.diceSettledDelayMs);
  expect(settled.settled).toBe(true); expect(settled.held).toBe(false);
  if (fast) {
    expect(settled.healthResolutionOverlay).toBeUndefined(); expect(settled.indicator.presentedMilestone).toBe('drawing');
    expect(settled.myFleetHealthDeltaFlash).toBeDefined(); // D4 survives the shorter card.
    expect(vi.getTimerCount()).toBe(0); // R1 fallback cancelled, not left to race later work.
  } else { expect(settled.healthResolutionOverlay).toBeDefined(); }
  expect(c.at(4000).healthResolutionOverlay).toBeUndefined();
  expect(c.at(4052).indicator.presentedMilestone).toBe('drawing');
  expect(c.at(5000).held).toBe(false);
});

it.each([false, true])('turn 1 captures its own pre-roll and settle (Fast=%s)', (fast) => {
  const c = chain(fast, true), profile = fast ? FAST : NORMAL;
  expect(c.initial.turnPresentation?.profile).toBe(profile);
  expect(c.at(profile.diceStartDelayMs - 1).leftRailDiceAnimateKey).toBe(0);
  expect(c.at(profile.diceStartDelayMs).leftRailDiceAnimateKey).toBe(1);
  expect(c.at(profile.diceSettledDelayMs - 1).held).toBe(true);
  const settled = c.at(profile.diceSettledDelayMs);
  expect(settled.held).toBe(false); expect(settled.indicator.presentedMilestone).toBe('drawing');
});

it.each([false, true])('mid-presentation toggles apply only at the next release (started Fast=%s)', (fast) => {
  const c = chain(fast), captured = c.initial.turnPresentation;
  c.at(200); c.input.fastModeEnabled = !fast;
  expect(c.read().turnPresentation).toBe(captured);
  c.at((fast ? FAST : NORMAL).diceStartDelayMs + 100);
  expect(c.read().diceRollDurationMs).toBe((fast ? FAST : NORMAL).diceRollMs);
  c.at(5000); c.input.turnNumber = 3; c.input.leftRail.authoritativeDiceSignature = 'g:3';
  c.input.healthResolutionPresentationTrigger = { signature: 'health:2', resolvedTurnKey: '2', displayTurnNumber: 3,
    isTerminalTurn: false, healthPresentation: c.input.healthPresentation };
  const next = c.read(); expect(next.turnPresentation?.profile).toBe(fast ? NORMAL : FAST);
  expect(next.turnPresentation?.releasedAtMs).toBe(5000);
});

it('R1 clears a matching nonterminal Fast card at 4000 when its settle is cancelled', () => {
  const c = chain(true); c.at(1000);
  c.input.leftRail.authoritativeDiceSignature = null; c.read();
  expect(c.at(1400).healthResolutionOverlay).toBeDefined();
  expect(c.at(3999).healthResolutionOverlay).toBeDefined();
  const expired = c.at(4000);
  expect(expired.healthResolutionOverlay).toBeUndefined(); expect(expired.settled).toBe(false);
  expect(expired.held).toBe(true); // Expiry cannot invent a settle or enable gameplay.
});

it('replacement and unmount cancel obsolete card safety callbacks', () => {
  const c = chain(true); c.at(1000); c.input.leftRail.authoritativeDiceSignature = null; c.read();
  c.at(2000); c.input.turnNumber = 3;
  c.input.healthResolutionPresentationTrigger = { signature: 'health:2', resolvedTurnKey: '2', displayTurnNumber: 3,
    isTerminalTurn: false, healthPresentation: c.input.healthPresentation };
  const key = c.read().healthResolutionOverlay?.presentationKey;
  expect(c.at(4000).healthResolutionOverlay?.presentationKey).toBe(key);
  harness.reset(); expect(vi.getTimerCount()).toBe(0);
});

it('terminal Fast retains its captured profile and card deadline, preserving terminal indicator timing', () => {
  const input = endInput(true);
  const read = () => harness.render(() => {
    const end = useEndOfTurnPresentation(input);
    const indicator = useTurnPhasePresentation({ gameId: 'g', vm: phases(1), turnPresentation: end.turnPresentation,
      healthResolutionOverlay: end.healthResolutionOverlay, presentedTurnReleaseKey: end.presentedTurnReleaseKey,
      presentedTurnReleaseTurnNumber: end.presentedTurnReleaseTurnNumber, currentTurnDicePresentationSettled: true,
      isBootstrapping: false, isFinished: input.isFinished });
    return { ...end, indicator };
  });
  read(); input.isFinished = true; input.healthResolutionPresentationTrigger = { signature: 'terminal', resolvedTurnKey: '1',
    displayTurnNumber: 1, isTerminalTurn: true, healthPresentation: input.healthPresentation };
  read(); vi.advanceTimersByTime(1399); expect(read().healthResolutionOverlay).toBeDefined();
  vi.advanceTimersByTime(1); const final = read(); expect(final.healthResolutionOverlay).toBeUndefined();
  expect(final.indicator.presentedMilestone).toBe('turn_resolution'); expect(final.diceSoundSchedule).toBeNull();
});

it.each([false, true])('reduced motion is independent of Fast and does not change release deadlines (%s)', (fast) => {
  reducedMotion = true; const c = chain(fast); const deadline = (fast ? FAST : NORMAL).diceSettledDelayMs;
  expect(c.at(deadline - 1).held).toBe(true); expect(c.at(deadline).held).toBe(false);
  expect(c.read().indicator.reducedMotion).toBe(true);
});

// Exercise the actual session suppression expressions, rather than a duplicate of their predicates.
function expression(name: string, scope: Record<string, unknown>) {
  const source = readFileSync(new URL('../../useGameSession.ts', import.meta.url), 'utf8');
  const file = ts.createSourceFile('session.ts', source, ts.ScriptTarget.Latest, true);
  let code = '';
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === name) code = node.initializer!.getText(file);
    ts.forEachChild(node, visit);
  };
  visit(file); if (!code) throw new Error('Missing production expression: ' + name);
  const javascript = ts.transpileModule('const value = (' + code + ');', { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(scope), javascript + '\nreturn value;')(...Object.values(scope));
}
it.each([false, true])('fleet suppression and deferred Bug charges share the real settle event (%s)', (fast) => {
  const c = chain(fast); const deadline = (fast ? FAST : NORMAL).diceSettledDelayMs;
  const evaluate = () => {
    const end = c.read();
    const scope = { board: { mode: 'board' }, me: { id: 'p1', role: 'player' },
      hasMatchingAuthoritativeGameId: true, isBootstrapping: false, isFinished: false,
      turnStartFleetMaterialisationHoldActive: end.turnStartFleetMaterialisationHoldActive };
    const suppressed = expression('shouldSuppressCurrentTurnCreatedLocalShips', scope);
    const charges = expression('deferredBugDrawingSpendCountByInstanceId', { ...scope,
      shouldSuppressCurrentTurnCreatedLocalShips: suppressed, getDeferredBugDrawingSpendCountByInstanceId,
      getPlayerIdentityKey: (p: { id: string }) => p.id, turnNumber: 2,
      ships: [], myShips: [{ shipDefId: 'BUG', instanceId: 'bug', chargesCurrent: 2 }],
      rawActivationCueBatches: [{ key: 'breed', turnNumber: 2, phaseKey: 'build.drawing', sources: [{ playerId: 'p1', sourceInstanceId: 'bug' }] }] });
    return { held: end.turnStartFleetMaterialisationHoldActive, suppressed, charges };
  };
  c.at(deadline - 1); expect(evaluate()).toEqual({ held: true, suppressed: true, charges: { bug: 1 } });
  c.at(deadline); expect(evaluate()).toEqual({ held: false, suppressed: false, charges: {} });
});

it.each([false, true])('spectators capture their own profile and settle with the same chain (%s)', (fast) => {
  const c = chain(fast, false, 'spectator'); expect(c.initial.turnPresentation?.profile).toBe(fast ? FAST : NORMAL);
  expect(c.initial.healthResolutionOverlay).toBeDefined();
  expect(c.at((fast ? FAST : NORMAL).diceSettledDelayMs).settled).toBe(true);
});
it.each([false, true])('new lines and This Turn stats release from the actual settled turn (%s)', (fast) => {
  const c = chain(fast); const deadline = (fast ? FAST : NORMAL).diceSettledDelayMs;
  const stats = (turnNumber: number) => {
    const metric = { state: 'value' as const, turnNumber, source: 'estimated' as const, total: turnNumber, rows: [] };
    const player = (playerId: string) => ({ playerId, damage: { current: metric, last: metric }, healing: { current: metric, last: metric } });
    return { turnNumber, phaseKey: 'build.drawing', liveLog: null, me: player('p1'), opponent: player('p2'), archiveHandoff: null,
      mobile: { pairKey: 'g::' + turnNumber, opponentDetail: 'this_turn' as const } };
  };
  const first = stats(1), next = stats(2);
  let state = createTurnStartStatPresentationState({ gameId: 'g', orientationKey: 'p1:p2', turnNumber: 1,
    presentation: first, firstTurnRollPresentationActive: false });
  const update = () => { state = syncTurnStartStatPresentation(state, { gameId: 'g', orientationKey: 'p1:p2', turnNumber: 2,
    presentation: next, firstTurnRollPresentationActive: false, settledTurnNumber: c.read().presentedTurnDiceSettledTurnNumber }); };
  c.at(deadline - 1); update(); expect(state.presented).toEqual(first);
  expect(c.read().presentedEconomy!.myDisplayedSavedLines).toBe(1);
  c.at(deadline); update(); expect(state.presented).toEqual(next);
  expect(c.read().presentedEconomy!.myDisplayedSavedLines).toBe(2);
});

it('equivalent action/poll deliveries cannot restart a completed Fast presentation', () => {
  const c = chain(true); c.at(1400); const capture = c.read().turnPresentation;
  c.input.fastModeEnabled = false;
  c.input.healthResolutionPresentationTrigger = { ...c.input.healthResolutionPresentationTrigger!, signature: 'same-turn-from-poll' };
  c.input.leftRail.authoritativeChronoswarmRolls = [2, 3];
  const view = c.read(); expect(view.turnPresentation).toBe(capture);
  expect(view.healthResolutionOverlay).toBeUndefined(); expect(view.leftRailDiceAnimateKey).toBe(1);
  expect(view.held).toBe(false); expect(vi.getTimerCount()).toBe(0);
});
it('a newer resolved-health candidate receives its own capture before a stale card trigger', () => {
  const c = chain(true); c.at(5000); c.input.fastModeEnabled = false;
  c.input.turnNumber = 3; c.input.leftRail.authoritativeDiceSignature = 'g:3';
  const side = (playerId: string) => ({ playerId, startHealth: 20, damageTaken: 1, damageStageHealth: 19,
    grossHealingReceived: 0, finalHealth: 19, actualNetDelta: -1, maxHealth: 30 });
  c.input.resolvedHealthCandidate = { identity: { gameId: 'g', viewerId: 'p1', viewerRole: 'player', leftPlayerId: 'p1', rightPlayerId: 'p2' },
    continuityKey: 'c', presentationKey: 'g::health::2', resolvedTurnNumber: 2, source: 'intent', eligibility: 'live',
    outcome: { isTerminal: false, winnerPlayerId: null, resultReason: null }, left: side('p1'), right: side('p2') };
  const next = c.read(); expect(next.resolutionPresentation?.resolvedTurnNumber).toBe(2);
  expect(next.resolutionPresentation?.profile).toBe(NORMAL);
  c.input.fastModeEnabled = true; expect(c.read().resolutionPresentation).toBe(next.resolutionPresentation);
});
it('game replacement cancels old settle and safety deadlines', () => {
  const c = chain(true); c.at(1000); c.input.effectiveGameId = 'replacement';
  c.input.healthResolutionPresentationTrigger = null; c.input.leftRail.authoritativeDiceSignature = null;
  const replacement = c.read(); expect(replacement.healthResolutionOverlay).toBeUndefined();
  expect(replacement.diceSoundSchedule).toBeNull(); expect(vi.getTimerCount()).toBe(0);
  expect(c.at(5000).presentedTurnDiceSettledTurnNumber).toBeNull();
});

it('preserves the inspected Normal indicator timestamps including its two animation frames', () => {
  const input: Parameters<typeof useTurnPhasePresentation>[0] = { gameId: 'g', vm: phases(1),
    presentedTurnReleaseKey: 0, presentedTurnReleaseTurnNumber: null, currentTurnDicePresentationSettled: true,
    isBootstrapping: false, isFinished: false };
  const read = () => harness.render(() => useTurnPhasePresentation(input));
  read(); input.vm = phases(2); input.healthResolutionOverlay = overlay();
  input.presentedTurnReleaseKey = 1; input.presentedTurnReleaseTurnNumber = 2;
  input.currentTurnDicePresentationSettled = false;
  const trace: unknown[] = [];
  for (const time of [0, 420, 2420, 2720, 2752, 3052, 3600, 4000, 4052]) {
    vi.advanceTimersByTime(time - Date.now());
    if (time === 3600) input.currentTurnDicePresentationSettled = true;
    const view = read(); trace.push([time, view.presentedMilestone, view.slabPositionIndex, view.wrapStage, view.movementDurationMs]);
  }
  expect(trace).toEqual([
    [0, 'turn_resolution', 4, 'idle', 420], [420, 'turn_resolution', 4, 'idle', 420],
    [2420, 'turn_resolution', 5, 'exit', 300], [2720, 'dice_roll', -1, 'reposition', 0],
    [2752, 'dice_roll', 0, 'enter', 300], [3052, 'dice_roll', 0, 'idle', 0],
    [3600, 'dice_roll', 0, 'idle', 0], [4000, 'dice_roll', 0, 'idle', 0], [4052, 'drawing', 1, 'idle', 300],
  ]);
});

// Exercise the production synchronous claim before its queued capture state renders.
it.each([false, true].flatMap(fast => (['intent', 'poll'] as const).map(source => ({ fast, source }))))(
  'terminal $source capture forwards the frozen Fast=$fast scale on first acceptance', ({ fast, source }) => {
    const identity = { gameId: 'g', viewerId: 'p1', viewerRole: 'player' as const, leftPlayerId: 'p1', rightPlayerId: 'p2' };
    const state = { gameId: 'g', turnNumber: 2, phaseKey: 'battle.end_of_turn_resolution', status: 'finished',
      result: 'win', resultReason: 'decisive', winnerPlayerId: 'p1',
      players: [{ id: 'p1', role: 'player', health: 20, maxHealth: 30 }, { id: 'p2', role: 'player', health: -5, maxHealth: 30 }],
      gameData: { lastTurnHealthResolution: { resolvedTurnNumber: 2,
        finalHealthByPlayerId: { p1: 20, p2: -5 }, maxHealthByPlayerId: { p1: 30, p2: 30 } },
        lastTurnDamageByPlayerId: { p1: 5, p2: 30 }, lastTurnHealByPlayerId: { p1: 0, p2: 0 },
        lastTurnNetByPlayerId: { p1: -5, p2: -30 } } };
    const scope: Record<string, any> = { resolvedHealthIdentity: identity, resolvedHealthContinuityKey: 'c',
      resolvedHealthContinuityKeyRef: { current: 'c' }, rawState: { gameId: 'g', turnNumber: 2 },
      isBootstrapping: false, untimedPollingMode: 'active', resumeSyncLocked: false,
      setObservedResolvedHealthTurn: vi.fn(), getTurnNumber, getPhaseHold, prepareResolvedHealthCapture, captureResolvedHealthSnapshot,
      terminalHealthBarCandidateRef: { current: null }, pendingResolvedHealthCapture: null,
      setResolvedHealthRecoveryVersion: vi.fn(), setPendingResolvedHealthCapture: vi.fn() };
    const production = ts.createSourceFile('session.ts', readFileSync(new URL('../../useGameSession.ts', import.meta.url), 'utf8'),
      ts.ScriptTarget.Latest, true);
    let selected: ts.FunctionDeclaration | undefined;
    const visit = (node: ts.Node) => { if (ts.isFunctionDeclaration(node) && node.name?.text === 'captureHealthResolution') selected = node;
      ts.forEachChild(node, visit); };
    visit(production);
    const compiled = ts.transpileModule('const selected = (' + selected!.getText(production) + ');',
      { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
    const capture = new Function(...Object.keys(scope), compiled + '\nreturn selected;')(...Object.values(scope));
    capture(state, 2, source);
    const claimed = scope.terminalHealthBarCandidateRef.current;
    expect(claimed?.outcome.isTerminal).toBe(true);
    expect(claimed?.source).toBe(source); expect(scope.setPendingResolvedHealthCapture).toHaveBeenCalledOnce();
    expect(isTerminalHealthBarPresentationPending({ enabled: true, continuityKey: 'c', snapshot: claimed, completion: null })).toBe(true);
    const args = endInput(fast); args.turnNumber = 2;
    const read = () => harness.render(() => useEndOfTurnPresentation(args)); read();
    args.isFinished = true; args.resolvedHealthCandidate = claimed;
    args.resolvedHealthContinuityKey = 'c'; args.resolvedHealthPendingTurnNumber = 2;
    const end = read(), profile = end.resolutionPresentation ?? end.turnPresentation;
    expect(profile?.profile).toBe(fast ? FAST : NORMAL);
    let now = 0, serial = 0; const frames = new Map<number, () => void>();
    const advance = (ms: number) => { now += ms; const work = [...frames.values()]; frames.clear(); work.forEach(run => run()); };
    const controller = createHealthBarAnimationController({ animateSettledNumbers: true,
      scheduler: { now: () => now, request: cb => { frames.set(++serial, cb); return serial; }, cancel: id => { frames.delete(id); } } });
    const session = { identity, continuityKey: 'c', observedResolvedTurnNumber: 2,
      settled: buildSettledHealthPresentation(state, identity) };
    syncSessionHealthBarController(controller, { mode: 'live', snapshot: claimed }, session, true, undefined, profile);
    const sequence = controller.getSnapshot().sequence!;
    expect(sequence.durationScale).toBe(fast ? 0.45 : 0.65);
    args.fastModeEnabled = !fast;
    expect(read().resolutionPresentation).toBe(end.resolutionPresentation);
    advance(sequence.durationMs); advance(300 * sequence.durationScale);
    expect(isTerminalHealthBarPresentationPending({ enabled: true, continuityKey: 'c', snapshot: claimed,
      completion: controller.getSnapshot().presentationCompletion })).toBe(false);
    controller.dispose();
  });
