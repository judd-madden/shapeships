import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runReadyToggleFlow } from '../../gameSession/intents';
import { useDestroyTargetingRuntime } from '../../gameSession/destroyTargeting';
import { projectExactTargetFleetPresentation } from '../../gameSession/fleetPresentation';
import {
  captureSubmittedBattleTargets, matchSubmittedBattleTargets, reduceSubmittedBattleTargets,
} from '../../gameSession/submittedBattleTargets';
import type { BoardFleetSummary } from '../../gameSession/types';

// Same node-only hook technique as fastModePresentation_test; never starts Vite or a browser.
const hooks = vi.hoisted(() => {
  const cells: any[] = []; let index = 0, dirty = false;
  const work: Array<() => void> = [];
  const cell = () => cells[index++] ?? (cells[index - 1] = {});
  return {
    reset: () => { cells.length = 0; work.length = 0; },
    render: <T,>(read: () => T): T => {
      let value: T, renders = 0;
      do { index = 0; dirty = false; value = read(); work.splice(0).forEach(run => run());
        if (++renders > 40) throw new Error('Hook did not settle'); } while (dirty);
      return value!;
    },
    useRef: (initial: any) => { const entry = cell(); return entry.value ?? (entry.value = { current: initial }); },
    useState: (initial: any) => {
      const entry = cell(); if (!('value' in entry)) entry.value = typeof initial === 'function' ? initial() : initial;
      return [entry.value, (update: any) => { const next = typeof update === 'function' ? update(entry.value) : update;
        if (!Object.is(next, entry.value)) { entry.value = next; dirty = true; } }];
    },
    useEffect: (setup: () => void, deps: unknown[]) => {
      const entry = cell();
      if (entry.deps && deps.every((value, i) => Object.is(value, entry.deps[i]))) return;
      entry.deps = deps; work.push(setup);
    },
  };
});
vi.mock('react', async original => ({ ...await original<typeof import('react')>(), ...hooks }));

const source = readFileSync(new URL('../../useGameSession.ts', import.meta.url), 'utf8');
const parsed = ts.createSourceFile('production.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function production(name: string, scope: Record<string, any>) {
  const matches: ts.Node[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) matches.push(node);
    if (name === 'cleanup' && ts.isCallExpression(node) && node.expression.getText(parsed) === 'useEffect' &&
        node.arguments[0].getText(parsed).includes('if (submittedBattleTargets && !activeSubmittedBattleTargets)')) matches.push(node.arguments[0]);
    ts.forEachChild(node, visit);
  };
  visit(parsed); expect(matches).toHaveLength(1);
  const code = ts.transpileModule(`const selected = (${matches[0].getText(parsed)});`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  // Dynamic scope lets the actual callbacks observe the next render's test bindings.
  return new Function('scope', `with (scope) { ${code}; return selected; }`)(scope);
}
beforeEach(() => { for (const method of ['log', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation(() => {}); });
afterEach(() => { hooks.reset(); vi.restoreAllMocks(); });

function runtime(phase = 'battle.charge_declaration', computer = true) {
  const firstStrike = phase === 'battle.first_strike', power = firstStrike ? 'GUA' : 'EQU';
  const action = { kind: firstStrike ? 'destroy_target' : 'paired_destroy_target', actionId: power + '#0', shipDefId: power,
    sourceInstanceId: 'source', choices: [{ choiceId: 'destroy' }, { choiceId: 'hold' }], requiredTargetCount: firstStrike ? 1 : 2,
    validTargets: [{ instanceId: 'victim' }, { instanceId: 'safe' }], validOwnTargets: [{ instanceId: 'own' }],
    validOpponentTargets: [{ instanceId: 'victim' }, { instanceId: 'safe' }] };
  const identity = { gameId: 'g', participantId: 'p1', sessionId: 'p1', phaseInstanceKey: `3::${phase}`, isPlayer: true };
  const input = { phaseKey: phase, phaseInstanceKey: identity.phaseInstanceKey, availableActions: [action] as any[],
    shipChoiceSelectionByInstanceId: { source: 'destroy' }, myPlayerId: 'p1', opponentPlayerId: 'p2',
    myShips: [{ instanceId: 'own', shipDefId: 'DEF' }],
    opponentShipsVisible: [{ instanceId: 'victim', shipDefId: 'DEF' }, { instanceId: 'safe', shipDefId: 'DEF' }],
    frigateTriggerByInstanceId: {} };
  const render = () => hooks.render(() => useDestroyTargetingRuntime(input));
  let targeting = render(); targeting.consumePendingDestroyTargetReset();
  if (!firstStrike) {
    const key = Object.keys(targeting.boardDestroyTargeting.targetStatesBySide.my)[0];
    targeting.onDestroyTargetStackMouseDown('my', key); targeting = render();
  }
  targeting.onDestroyTargetStackMouseDown('opponent', Object.keys(targeting.boardDestroyTargeting.targetStatesBySide.opponent)[0]);
  targeting = render();
  expect(targeting.exactTargetPresentationEntries).toHaveLength(firstStrike ? 1 : 2);
  const summary = (ids: string[], stackKey: string): BoardFleetSummary => ({ shipDefId: 'DEF', stackKey,
    renderKey: stackKey, count: ids.length, memberInstanceIds: ids, currentCharges: null, caption: null });
  const project = (side: 'my' | 'opponent', ids: string[]) => projectExactTargetFleetPresentation({ side,
    fleet: [summary(ids, Object.keys(targeting.boardDestroyTargeting.targetStatesBySide[side])[0] ?? 'DEF')], renderOrder: [],
    exactTargets: targeting.exactTargetPresentationEntries,
    targetStatesByStackKey: targeting.boardDestroyTargeting.targetStatesBySide[side],
    previewShipDefIdByStackKey: targeting.boardDestroyTargeting.previewShipDefIdBySide[side] });
  const my = project('my', ['own']), opponent = project('opponent', ['victim', 'safe']);
  const view = (landed = false) => ({ gameId: 'g', stateRevision: 1, requester: { playerId: 'p1',
    availableActions: landed && !firstStrike ? [] : [action] },
    publicState: { phaseReadiness: [] }, gameData: { turnData: {
      pendingFirstStrikeSelectionsByPlayerId: landed && firstStrike ? { p1: { source: { targetInstanceId: 'victim' } } } : {},
    } } });
  const scope: Record<string, any> = {
    current: true, healthResolutionPresentationActive: false, normalDrawingInteractionHeld: false,
    activeAncientChargeDeclarationWorkflow: null, activeAncientChargeDeclarationAttempt: null,
    ancientChargesDirectSubmissionEligible: false, phaseKey: phase, phaseInstanceKey: identity.phaseInstanceKey,
    readyEnabled: true, readyDisabledReason: null, isFinished: false, isNonInputBattleTransitionPhase: false,
    myRole: 'player', mySessionId: 'p1', effectiveGameId: 'g', turnNumber: 3, meReadyKey: 'p1', me: { id: 'p1' },
    drawingStage: { kind: 'normal' }, drawingParticipation: 'participant', normalizedDrawingPrelude: {},
    carrierPreludeActionValidation: { ok: false }, drawingPreludeSubmissionGuardRef: { current: null },
    getActiveBuildPreviewCountsRefForTurn: () => ({}), makeCanonicalBuildPayload: () => ({ builds: [] }),
    buildGroupOrderRef: { current: [] }, frigateSelectedTriggersRef: { current: [] }, quantumMysticSelectedNumbersRef: { current: [] },
    evolverChoiceSourceRowIds: [], evolverChoicesByRowIdRef: { current: {} }, buildServerKey: 'BUILD_3',
    shipChoiceSelectionByInstanceId: input.shipChoiceSelectionByInstanceId, explicitShipChoiceBySourceRef: { current: {} },
    allocatedDestroyTargetIdsBySourceInstanceId: targeting.allocatedDestroyTargetIdsBySourceInstanceId,
    allocatedDestroyTargetIdBySourceInstanceId: targeting.allocatedDestroyTargetIdBySourceInstanceId,
    destroyTargetSatisfiedBySourceInstanceId: targeting.destroyTargetSatisfiedBySourceInstanceId,
    ordinaryExactTargetPresentationEntries: targeting.exactTargetPresentationEntries,
    presentedLocalFleet: my.fleet, presentedOpponentFleet: opponent.fleet,
    projectedBoardDestroyTargeting: { activeSourceInstanceId: 'source',
      targetStatesBySide: { my: my.targetStatesByStackKey, opponent: opponent.targetStatesByStackKey },
      previewShipDefIdBySide: { my: my.previewShipDefIdByStackKey, opponent: opponent.previewShipDefIdByStackKey } },
    submittedBattleTargets: null, submittedBattleTargetsRef: { current: null }, submittedBattleTargetSequenceRef: { current: 0 },
    submittedBattleTargetRecoveryReadRef: { current: null }, submittedBattleTargetIdentity: identity,
    latestStartedGameStateRequestSeqRef: { current: 0 }, latestAppliedGameStateRequestSeqRef: { current: 0 },
    rawStateRef: { current: view() }, rawState: view(), lastAcceptedFullFingerprintRef: { current: null },
    lastAcceptedFullSyncAtMsRef: { current: 0 },
    extractAcceptedFullStateFingerprint: (next: any) => ({ stateRevision: next.stateRevision }),
    enqueueWinStreakObservation: vi.fn(),
    captureSubmittedBattleTargets, matchSubmittedBattleTargets, reduceSubmittedBattleTargets, runReadyToggleFlow,
    reducedComputerPolling: computer, availableActions: [action], resumeSyncLocked: false,
    generateNonce: () => 'nonce', setBuildSubmittedByTurn: vi.fn(), appendEventsToTape: vi.fn(), setEventTape: vi.fn(),
    setDiceRollSeq: vi.fn(), setReadyUxByPhaseInstanceKey: vi.fn(), handleIntentResultForHealthPresentation: vi.fn(),
    setSubmittedBattleTargets: vi.fn((update: any) => { scope.submittedBattleTargets = update(scope.submittedBattleTargets); }),
    setRawState: (next: any) => { scope.rawState = next; },
    submitIntent: vi.fn(async () => new Response(JSON.stringify({ ok: true, events: [] }))),
  };
  scope.isCurrentLoadScope = () => scope.current;
  scope.captureFullStateRequestContext = () => ({ isCurrent: scope.isCurrentLoadScope });
  scope.getLatestAvailableActions = () => scope.availableActions;
  scope.updateSubmittedBattleTargets = production('updateSubmittedBattleTargets', scope);
  scope.applyAuthoritativeRawState = production('applyAuthoritativeRawState', scope);
  scope.reconcileAcceptedIntentView = vi.fn(() => true);
  const accept = (next: any) => scope.applyAuthoritativeRawState(next, { source: 'game_state',
    requestSeq: ++scope.latestStartedGameStateRequestSeqRef.current });
  scope.refreshGameStateOnce = vi.fn(async () => { accept(view()); });
  const active = () => matchSubmittedBattleTargets(scope.submittedBattleTargets, scope.submittedBattleTargetIdentity,
    scope.rawState, scope.submittedBattleTargetRecoveryReadRef.current);
  const cleanup = () => { scope.activeSubmittedBattleTargets = active(); production('cleanup', scope)(); };
  return { scope, input, render, view, accept, active, cleanup, ready: production('handleReadyToggle', scope) };
}

describe('READY target capture runtime', () => {
  it.each(['battle.charge_declaration', 'battle.first_strike'])('%s computer finally read releases a batch that did not land', async phase => {
    const ctx = runtime(phase), { scope } = ctx;
    scope.submitIntent.mockRejectedValue(new TypeError('network reply lost'));
    scope.refreshGameStateOnce.mockImplementation(async () => {
      expect(scope.submittedBattleTargets.status).toBe('uncertain');
      expect(scope.submittedBattleTargets.uncertainAfterRequestSeq).toBe(0);
      ctx.accept(ctx.view());
      expect(ctx.active()).not.toBeNull(); // Still sending; read evidence survives until finally settles.
    });
    await ctx.ready('manual');
    expect(scope.refreshGameStateOnce).toHaveBeenCalledOnce();
    expect(ctx.active()).toBeNull(); ctx.cleanup();
    expect(scope.submittedBattleTargetsRef.current).toBeNull();
  });
  it.each(['battle.charge_declaration', 'battle.first_strike'])('%s computer finally read keeps a batch that landed', async phase => {
    const ctx = runtime(phase), { scope } = ctx;
    scope.submitIntent.mockRejectedValue(new TypeError('network reply lost'));
    scope.refreshGameStateOnce.mockImplementation(async () => { ctx.accept(ctx.view(true)); });
    await ctx.ready('manual');
    expect(scope.refreshGameStateOnce).toHaveBeenCalledOnce();
    expect(ctx.active()?.exactTargets).toHaveLength(phase === 'battle.first_strike' ? 1 : 2);
  });
  it('multiplayer uncertainty waits for the next accepted full view without adding a read', async () => {
    const ctx = runtime('battle.charge_declaration', false);
    ctx.scope.submitIntent.mockRejectedValue(new TypeError('network reply lost'));
    await ctx.ready('manual');
    expect(ctx.scope.refreshGameStateOnce).not.toHaveBeenCalled();
    expect(ctx.active()?.status).toBe('uncertain');
    ctx.accept(ctx.view()); expect(ctx.active()).toBeNull();
  });
  it.each(['battle.charge_declaration', 'battle.first_strike'])('%s keeps accepted targets after READY rejection and recovery', async phase => {
    const ctx = runtime(phase), { scope } = ctx;
    scope.submitIntent.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, events: [] })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, rejected: { code: 'STALE_PHASE' } })));
    scope.refreshGameStateOnce.mockImplementation(async () => { ctx.accept(ctx.view(true)); });
    await ctx.ready('manual');
    expect(scope.refreshGameStateOnce).toHaveBeenCalledOnce();
    expect(ctx.active()?.status).toBe('accepted');
    expect(ctx.active()?.inFlight).toBe(false);
  });
  it('one click captures all First Strike families and both Guardians', async () => {
    const ctx = runtime('battle.first_strike'), { scope } = ctx;
    const additions = [
      { id: 'guardian2', ship: 'GUA', targets: ['victim'] },
      { id: 'domination', ship: 'DOM', targets: ['dom1', 'dom2'] },
      { id: 'pool', ship: 'SAC', targets: ['sac1'] },
      { id: 'spiral', ship: 'SPI', targets: ['spi1'] },
    ];
    for (const source of additions) {
      scope.availableActions.push({ kind: 'destroy_target', actionId: source.ship + '#0', shipDefId: source.ship,
        sourceInstanceId: source.id, choices: [{ choiceId: 'destroy' }], requiredTargetCount: source.targets.length,
        validTargets: source.targets.map(instanceId => ({ instanceId })) });
      scope.shipChoiceSelectionByInstanceId[source.id] = 'destroy';
      scope.allocatedDestroyTargetIdsBySourceInstanceId[source.id] = source.targets;
      scope.destroyTargetSatisfiedBySourceInstanceId[source.id] = true;
      for (const instanceId of source.targets) {
        scope.ordinaryExactTargetPresentationEntries.push({ instanceId, side: 'opponent',
          selectedTone: source.ship === 'DOM' ? 'purple' : 'red', previewShipDefId: source.ship });
      }
    }
    await ctx.ready('manual');
    expect(console.error).not.toHaveBeenCalled();
    expect(ctx.active()?.sourceInstanceIds).toEqual(['source', ...additions.map(source => source.id)]);
    expect(ctx.active()?.exactTargets).toHaveLength(6);
    expect(scope.submitIntent.mock.calls[0][0].payload.actions).toHaveLength(5);
  });
  it('captures click-time IDs before a poll clears the actual targeting hook', async () => {
    const ctx = runtime(), { scope } = ctx;
    const submittedIds = [...scope.allocatedDestroyTargetIdsBySourceInstanceId.source].sort();
    scope.submitIntent.mockImplementation(async (body: any) => {
      if (body.intentType === 'ACTIONS_SUBMIT') {
        const capture = ctx.active()!;
        expect(body.payload.actions[0].targetInstanceIds).toEqual(submittedIds);
        ctx.input.availableActions = []; scope.availableActions = [];
        const cleared = ctx.render();
        expect(cleared.exactTargetPresentationEntries).toEqual([]);
        scope.allocatedDestroyTargetIdsBySourceInstanceId.source.length = 0;
        expect(body.payload.actions[0].targetInstanceIds).toEqual(submittedIds);
        expect(ctx.active()).toBe(capture);
      }
      return new Response(JSON.stringify({ ok: true, events: [] }));
    });
    await ctx.ready('manual');
    expect(console.error).not.toHaveBeenCalled();
    const captured = ctx.active(); expect(captured?.status).toBe('accepted');
    const writes = scope.setSubmittedBattleTargets.mock.calls.length;
    for (let i = 0; i < 20; i++) ctx.cleanup();
    expect(scope.setSubmittedBattleTargets).toHaveBeenCalledTimes(writes);
    await ctx.ready('manual'); // No actions now; retry READY preserves the original capture.
    expect(ctx.active()?.exactTargets).toBe(captured?.exactTargets);
    scope.submittedBattleTargetIdentity = { ...scope.submittedBattleTargetIdentity, phaseInstanceKey: '4::build.dice_roll' };
    ctx.cleanup(); const afterCleanup = scope.setSubmittedBattleTargets.mock.calls.length;
    for (let i = 0; i < 20; i++) ctx.cleanup();
    expect(scope.setSubmittedBattleTargets).toHaveBeenCalledTimes(afterCleanup);
    expect(scope.submittedBattleTargetsRef.current).toBeNull();
  });
  it('equivalent capture writes never dispatch and functional updates preserve identity', () => {
    const ctx = runtime(), { scope } = ctx;
    scope.updateSubmittedBattleTargets({ type: 'release', id: 1 });
    expect(scope.setSubmittedBattleTargets).not.toHaveBeenCalled();
    const capture = captureSubmittedBattleTargets({ id: 1, identity: scope.submittedBattleTargetIdentity,
      isCurrent: scope.isCurrentLoadScope, allocatedTargetIdsBySourceInstanceId: scope.allocatedDestroyTargetIdsBySourceInstanceId,
      exactTargets: scope.ordinaryExactTargetPresentationEntries, targeting: scope.projectedBoardDestroyTargeting,
      fleet: { my: scope.presentedLocalFleet, opponent: scope.presentedOpponentFleet } })!;
    scope.updateSubmittedBattleTargets({ type: 'capture', capture });
    for (let i = 0; i < 20; i++) scope.updateSubmittedBattleTargets({ type: 'capture', capture: { ...capture } });
    expect(scope.setSubmittedBattleTargets).toHaveBeenCalledOnce();
    expect(scope.setSubmittedBattleTargets.mock.calls[0][0](capture)).toBe(capture);
  });
});
