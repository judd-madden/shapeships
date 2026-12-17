import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getGameStatus, getPhaseHold, getPhaseKey, getTurnNumber } from '../../gameSession/selectors';
import { isValidPhaseKey } from '../../../../engine/phase/PhaseTable';
import { buildPhaseHoldSignature } from '../../gameSession/clienteffects/useEndOfTurnPresentation';
import { SessionRequestError } from '../../gameSession/accountSessionWiring';
import { getPlayerPreference, setPreference } from '../../preferences/playerPreferences';
import { claimMissionAcknowledgement, createMissionAutoAckState, normalizeRequesterMissionChallenge } from '../../gameSession/mission/missionChallenge';
import { runReadyToggleFlow } from '../../gameSession/intents';

const source = readFileSync(new URL('../../useGameSession.ts', import.meta.url), 'utf8');
const parsed = ts.createSourceFile('production.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const compiled = new Map<string, string>();
// Execute the real runtime callbacks, following gameFailureActions_test's extraction harness.
function callback(name: string, scope: Record<string, any>): any {
  if (!compiled.has(name)) {
    const matches: ts.Node[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isFunctionDeclaration(node) && node.name?.text === name) matches.push(node);
      if (ts.isVariableDeclaration(node) && node.name.getText(parsed) === name && node.initializer) {
        matches.push(ts.isCallExpression(node.initializer) && node.initializer.expression.getText(parsed) === 'useCallback'
          ? node.initializer.arguments[0] : node.initializer);
      }
      ts.forEachChild(node, visit);
    };
    visit(parsed);
    if (matches.length !== 1) throw new Error(`Expected one ${name}: ${matches.length}`);
    compiled.set(name, ts.transpileModule(`const selected = (${matches[0].getText(parsed)});`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022 },
    }).outputText);
  }
  return new Function(...Object.keys(scope), `${compiled.get(name)}\nreturn selected;`)(...Object.values(scope));
}

function state(revision = 1, now: number | null = null): any {
  return { gameId: 'g', stateRevision: revision, status: 'active', players: [{ id: 'p1', role: 'player' }],
    gameData: { turnNumber: 1, currentPhase: 'build', currentSubPhase: 'drawing', turnData: {} },
    meta: { turnNumber: 1, phaseKey: 'build.drawing' },
    publicState: { players: [{ id: 'p1', role: 'player' }] }, requester: { playerId: 'p1', availableActions: [] },
    clock: now == null ? null : { serverNowMs: now, clocksAreLive: true, remainingMsByPlayerId: { p1: 10000 - now } } };
}
function reply(view: any) { return { ok: true, stateViewVersion: 1, state: view, events: [] }; }
function runtime() {
  let generation = 0;
  const loadScope = { active: true, attempt: 0, gameId: 'g' };
  const scope: Record<string, any> = {
    loadScope, loadScopeRef: { current: loadScope }, effectiveGameId: 'g', mySessionId: 'p1',
    currentViewerSessionIdRef: { current: 'p1' }, sessionGeneration: { current: 0 }, getSessionGeneration: () => generation,
    rawStateRef: { current: null }, lastAcceptedFullFingerprintRef: { current: null }, lastAcceptedFullSyncAtMsRef: { current: 0 },
    submittedBattleTargetRecoveryReadRef: { current: null },
    latestStartedGameStateRequestSeqRef: { current: 0 }, latestAppliedGameStateRequestSeqRef: { current: 0 },
    activeGameStateRequestSeqsRef: { current: new Set() }, resumeLockActivationRequestSeqRef: { current: 0 },
    resumeSyncLockedRef: { current: false }, lastImmediateRetrySourceRequestSeqRef: { current: null },
    intentResponseContextRef: { current: new WeakMap() },
    setRawState: vi.fn(), enqueueWinStreakObservation: vi.fn(),
    setResumeSyncLockedState: vi.fn(), authenticatedPost: vi.fn(async () => new Response('{}')), SessionRequestError,
    getGameStatus, getPhaseKey, getTurnNumber, isValidPhaseKey, getPlayerPreference,
  };
  for (const name of ['isCurrentLoadScope', 'getAuthoritativeStateRevision', 'extractAcceptedFullStateFingerprint',
    'isFullIntentView', 'isPlausibleGameStatePayload', 'captureFullStateRequestContext', 'beginGameStateRequest',
    'applyAuthoritativeRawState', 'reconcileAcceptedIntentView', 'submitIntent',
    'maybeUnlockResumeSyncFromGameStateSuccess', 'shouldRetryGameStateRequestImmediately']) scope[name] = callback(name, scope);
  const action = (view: any, context = scope.captureFullStateRequestContext()) => {
    const response = new Response('{}'); scope.intentResponseContextRef.current.set(response, context);
    return scope.reconcileAcceptedIntentView(reply(view), response);
  };
  const get = (view: any, meta = scope.beginGameStateRequest()) => scope.applyAuthoritativeRawState(view, { ...meta, source: 'game_state' });
  return { scope, action, get, changeSession: () => generation++ };
}

beforeEach(() => { for (const method of ['log', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

it.each(['current', 'newer GET', 'session', 'viewer'])('held battle reply obeys admission after READY failure: %s', async kind => {
  const { scope, get, changeSession } = runtime();
  get(state(1));
  const refresh = vi.fn(async () => {});
  let sends = 0;
  const submit = async () => {
    if (++sends === 2) {
      if (kind === 'newer GET') get(state(3));
      if (kind === 'session') changeSession();
      if (kind === 'viewer') scope.currentViewerSessionIdRef.current = 'p2';
      return new Response(JSON.stringify({ ok: false }));
    }
    const response = new Response(JSON.stringify(reply(state(2))));
    scope.intentResponseContextRef.current.set(response, scope.captureFullStateRequestContext());
    return response;
  };
  await runReadyToggleFlow({ phaseKey: 'battle.charge_declaration', effectiveGameId: 'g', turnNumber: 1,
    isFinished: false, readyEnabled: true, readyDisabledReason: null, resumeSyncLocked: false,
    myRole: 'player', mySessionId: 'p1',
    drawingParticipation: 'participant', normalizedDrawingPrelude: { kind: 'not_applicable', reason: 'outside_drawing' },
    drawingStage: { kind: 'normal' }, currentCarrierActions: null, carrierChoiceIdBySourceInstanceId: {}, requesterPlayerId: 'p1',
    buildInstanceKey: 'BUILD_1', buildPreviewCounts: {}, buildGroupOrder: [], frigateSelectedTriggers: [],
    quantumMysticSelectedNumbers: [], evolverChoiceSourceRowIds: [], evolverChoicesByRowId: {},
    setBuildSubmittedByTurn: vi.fn(), generateNonce: () => 'nonce',
    getLatestAvailableActions: () => [], getLatestRawState: () => scope.rawStateRef.current,
    destroyTargetSatisfiedBySourceInstanceId: {},
    availableActions: [{ kind: 'choice', actionId: 'ANT#0', shipDefId: 'ANT', sourceInstanceId: 'ant',
      choices: [{ choiceId: 'damage' }] }], selectedChoiceIdBySourceInstanceId: { ant: 'damage' },
    allocatedDestroyTargetIdsBySourceInstanceId: {}, allocatedDestroyTargetIdBySourceInstanceId: {},
    submitIntent: submit, appendEvents: vi.fn(), bumpDiceRollSeq: vi.fn(),
    reconcileAcceptedIntentView: scope.reconcileAcceptedIntentView, refreshGameStateOnce: refresh,
    recoverUncertainIntent: true,
  });
  expect(scope.rawStateRef.current.stateRevision).toBe(kind === 'current' ? 2 : kind === 'newer GET' ? 3 : 1);
  expect(scope.setRawState).toHaveBeenCalledTimes(kind === 'session' || kind === 'viewer' ? 1 : 2);
  expect(refresh).toHaveBeenCalledOnce();
});

it('only admitted GETs replace recovery-read evidence', () => {
  const { scope, get, action } = runtime();
  get(state(2));
  const evidence = scope.submittedBattleTargetRecoveryReadRef.current;
  expect(evidence).toMatchObject({ requestSeq: 1, state: { stateRevision: 2 } });
  expect(get(state(1))).toBe(false);
  expect(scope.submittedBattleTargetRecoveryReadRef.current).toBe(evidence);
  expect(action(state(3))).toBe(true);
  expect(scope.submittedBattleTargetRecoveryReadRef.current).toBe(evidence);
});

describe('shared full-view acceptance', () => {
  it('keeps a newer action when a later-started GET returns stale', () => {
    const { scope, action, get } = runtime();
    const context = scope.captureFullStateRequestContext();
    const oldGet = scope.beginGameStateRequest();
    expect(action(state(3), context)).toBe(true);
    expect(get(state(2), oldGet)).toBe(false);
    expect(scope.rawStateRef.current.stateRevision).toBe(3);
    expect(scope.lastAcceptedFullFingerprintRef.current.stateRevision).toBe(3);
    expect(scope.lastAcceptedFullSyncAtMsRef.current).toBeGreaterThan(0);
  });
  it('accepts newer views from either source and reconciles superseded actions without applying again', () => {
    const { scope, action, get } = runtime();
    expect(get(state(1))).toBe(true);
    expect(action(state(2))).toBe(true);
    expect(get(state(3))).toBe(true);
    expect(action(state(2))).toBe(true);
    expect(action(state(3))).toBe(true);
    expect(scope.setRawState).toHaveBeenCalledTimes(3);
    expect(scope.enqueueWinStreakObservation).toHaveBeenCalledTimes(3);
    expect(scope.enqueueWinStreakObservation.mock.calls.every((call: any[]) => call[1] === true)).toBe(true);
  });
  it('preserves GET latest-started admission independently of action acceptance', () => {
    const { scope, get, action } = runtime();
    const earlier = scope.beginGameStateRequest();
    const later = scope.beginGameStateRequest();
    expect(get(state(4), earlier)).toBe(false);
    expect(action(state(3))).toBe(true);
    expect(get(state(4), later)).toBe(true);
  });
  it('an equal untimed GET completes a safety full sync while an equal action is already reconciled', () => {
    vi.useFakeTimers(); vi.setSystemTime(1000);
    const { scope, get, action } = runtime();
    expect(action(state(2))).toBe(true);
    vi.setSystemTime(16000);
    expect(get(state(2))).toBe(true);
    expect(scope.lastAcceptedFullSyncAtMsRef.current).toBe(16000);
    expect(action(state(2))).toBe(true);
    expect(scope.setRawState).toHaveBeenCalledTimes(2);
  });
  it('equal timed revisions accept only newer server observations and never rewind', () => {
    const { scope, action, get } = runtime();
    expect(action(state(2, 200))).toBe(true);
    expect(action(state(2, 100))).toBe(true);
    expect(get(state(2, 100))).toBe(false);
    expect(action(state(2, 200))).toBe(true);
    expect(get(state(2, 300))).toBe(true);
    expect(scope.setRawState).toHaveBeenCalledTimes(2);
    expect(scope.rawStateRef.current.clock.serverNowMs).toBe(300);
  });
  it.each(['scope', 'attempt', 'session', 'viewer', 'game'])('fences a late action after %s changes', kind => {
    const { scope, action, changeSession } = runtime();
    const context = scope.captureFullStateRequestContext();
    if (kind === 'scope') scope.loadScopeRef.current = { ...scope.loadScope };
    if (kind === 'attempt') scope.loadScope.attempt++;
    if (kind === 'session') changeSession();
    if (kind === 'viewer') scope.currentViewerSessionIdRef.current = 'p2';
    const next = state(2); if (kind === 'game') next.gameId = 'other';
    expect(action(next, context)).toBe(false);
    expect(scope.setRawState).not.toHaveBeenCalled();
    expect(scope.enqueueWinStreakObservation).not.toHaveBeenCalled();
  });
  it('checks the same captured scope again after response-body decoding', async () => {
    const { scope, changeSession } = runtime();
    const response = new Response(JSON.stringify(reply(state(2))));
    scope.authenticatedPost.mockResolvedValue(response);
    const returned = await scope.submitIntent({ gameId: 'g', intentType: 'BUILD_SUBMIT' });
    const decoded = await returned.json();
    changeSession();
    expect(scope.reconcileAcceptedIntentView(decoded, returned)).toBe(false);
    expect(scope.authenticatedPost.mock.calls[0][1].responseView).toBe('full-v1');
  });
  it.each(['unmarked', 'rejected', 'revision', 'phase', 'public', 'actions', 'clock', 'viewer'])('does not reconcile a malformed/thin %s reply', kind => {
    const { scope } = runtime();
    const result: any = reply(state(2));
    if (kind === 'unmarked') delete result.stateViewVersion;
    if (kind === 'rejected') result.ok = false;
    if (kind === 'revision') result.state.stateRevision = '2';
    if (kind === 'phase') result.state.meta.phaseKey = 'invalid';
    if (kind === 'public') delete result.state.publicState;
    if (kind === 'actions') delete result.state.requester.availableActions;
    if (kind === 'clock') result.state.clock = { serverNowMs: NaN };
    if (kind === 'viewer') result.state.requester.playerId = 'p2';
    const response = new Response('{}');
    scope.intentResponseContextRef.current.set(response, scope.captureFullStateRequestContext());
    expect(scope.reconcileAcceptedIntentView(result, response)).toBe(false);
    expect(scope.setRawState).not.toHaveBeenCalled();
  });
  it('preserves unlock eligibility and a single immediate retry without letting an action unlock', () => {
    const { scope, action } = runtime();
    scope.resumeSyncLockedRef.current = true;
    const request = scope.beginGameStateRequest({ unlockEligible: true });
    expect(action(state(2))).toBe(true);
    expect(scope.setResumeSyncLockedState).not.toHaveBeenCalled();
    expect(scope.shouldRetryGameStateRequestImmediately(request)).toBe(true);
    expect(scope.shouldRetryGameStateRequestImmediately(request)).toBe(false);
    scope.maybeUnlockResumeSyncFromGameStateSuccess(state(2), request);
    expect(scope.setResumeSyncLockedState).toHaveBeenCalledExactlyOnceWith(false);
  });
});

describe('runtime success consumers', () => {
  it.each([true, false])('Mission ACK marked=%s confirms the normalized ingested view', async marked => {
    const current = state(1);
    current.requester.missionChallenge = { mission: { id: 'mission', year: 2026, title: 'Mission', location: 'Space',
      author: 'Author', paragraphs: ['Text'], findingIds: ['groombridge'] }, challenge: { shipDefId: 'DEF', condition: 'with' }, introPending: true };
    const accepted = structuredClone(current);
    accepted.requester.missionChallenge.introPending = false;
    let raw = current;
    const refresh = vi.fn(async () => { raw = accepted; });
    const runtime = { gameId: 'g', getRawState: () => raw,
      submitIntent: async () => new Response(JSON.stringify(marked ? reply(accepted) : { ok: true, state: {} })),
      reconcileAcceptedIntentView: () => { if (marked) raw = accepted; return marked; }, refreshGameStateOnce: refresh };
    const auto = { current: createMissionAutoAckState('g', true) };
    const scope = { missionAcknowledgementRuntimeRef: { current: runtime }, missionAutoAckStateRef: auto,
      setMissionAutoAckRevision: vi.fn(), getTurnNumber, normalizeRequesterMissionChallenge, claimMissionAcknowledgement,
      MISSION_INTRO_ACK_TIMEOUT_MS: 8000 };
    await callback('acknowledgeMissionIntro', scope)('automatic');
    expect(refresh).toHaveBeenCalledTimes(marked ? 0 : 1);
    expect(normalizeRequesterMissionChallenge(raw)?.introPending).toBe(false);
    expect(auto.current.inFlight).toBe(false);
    expect(auto.current.automaticAttemptSettled).toBe(true);
  });
  it('an ingested BUILD Reveal schedules the existing hold deadline without a GET', () => {
    vi.useFakeTimers(); vi.setSystemTime(1000);
    const { scope, action } = runtime();
    const view = state(2);
    view.gameData.currentPhase = 'battle'; view.gameData.currentSubPhase = 'reveal';
    view.meta.phaseKey = 'battle.reveal';
    view.gameData.turnData.phaseHold = { phaseKey: 'battle.reveal', holdReason: 'battle_reveal', holdUntilMs: 1025 };
    expect(action(view)).toBe(true);
    const hold = getPhaseHold(scope.rawStateRef.current)!;
    const schedulerSource = readFileSync(new URL('../../gameSession/clienteffects/useEndOfTurnPresentation.ts', import.meta.url), 'utf8');
    const file = ts.createSourceFile('scheduler.ts', schedulerSource, ts.ScriptTarget.Latest, true);
    const matches: ts.Node[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && node.expression.getText(file) === 'useEffect' &&
          node.arguments[0].getText(file).includes('const delayMs = Math.max(0, authoritativePhaseHold.holdUntilMs')) matches.push(node.arguments[0]);
      ts.forEachChild(node, visit);
    };
    visit(file); expect(matches).toHaveLength(1);
    const selected = ts.transpileModule(`const selected = (${matches[0].getText(file)});`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
    const timer = { current: null as ReturnType<typeof setTimeout> | null };
    const run = vi.fn();
    const bindings = { authoritativePhaseHold: { ...hold, signature: 'reveal', turnNumber: 1 },
      phaseHoldContinuationTimerRef: timer, phaseHoldContinuationCompletedSignatureRef: { current: null },
      phaseHoldContinuationInFlightSignatureRef: { current: null },
      clearTimer: (ref: typeof timer) => { if (ref.current) clearTimeout(ref.current); ref.current = null; },
      runPhaseHoldContinuation: run };
    const setup = new Function(...Object.keys(bindings), `${selected}\nreturn selected;`)(...Object.values(bindings));
    const cleanup = setup();
    vi.advanceTimersByTime(74); expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); expect(run).toHaveBeenCalledExactlyOnceWith({ holdSignature: 'reveal', holdUntilMs: 1025, holdTurnNumber: 1 });
    cleanup();
  });
  it.each([true, false])('menu marked=%s skips only a reconciled success read', async marked => {
    const order: string[] = [];
    const scope: any = {
      getLatestIntentContext: () => ({ gameId: 'g', turnNumber: 1 }),
      submitIntent: async () => new Response(JSON.stringify(marked ? reply(state(2)) : { ok: true, state: {} })),
      appendEventsToTape: () => {}, setEventTape: vi.fn(),
      handleIntentResultForHealthPresentation: () => { order.push('capture'); },
      reconcileAcceptedIntentView: () => { order.push('reconcile'); return marked; },
      refreshGameStateOnce: async () => { order.push('read'); },
    };
    expect(await callback('submitMenuIntent', scope)('DRAW_OFFER')).toMatchObject({ ok: true });
    expect(order).toEqual(marked ? ['capture', 'reconcile'] : ['capture', 'reconcile', 'read']);
  });
  it.each([true, false])('continuation marked=%s captures before reconciliation', async marked => {
    const order: string[] = [];
    const runtime: any = { effectiveGameId: 'g', myRole: 'player',
      submitIntent: async () => new Response(JSON.stringify(reply(state(2)))),
      reconcileAcceptedIntentView: () => { order.push('reconcile'); return marked; },
      refreshGameStateOnce: async () => { order.push('read'); } };
    const scope = { phaseHoldContinuationRuntimeRef: { current: runtime },
      phaseHoldHealthPresentationHandlerRef: { current: () => { order.push('capture'); } },
      getPhaseHold, getTurnNumber, buildPhaseHoldSignature };
    expect(await callback('continueAuthoritativePhaseHold', scope)({ holdSignature: 'old', holdTurnNumber: 1 })).toBe('released');
    expect(order).toEqual(marked ? ['capture', 'reconcile'] : ['capture', 'reconcile', 'read']);
  });
  it('marked health handling omits incomplete streak work and turn identity prevents a second overlay', () => {
    const { scope } = runtime();
    Object.assign(scope, {
      getIntentResolvedHealthTurn: () => 1, hasNonHealthResolutionFinishReason: () => false,
      captureHealthResolution: vi.fn(), displayLeftPlayer: {}, displayRightPlayer: {},
      getPlayerIdentityKey: () => 'p1', hasIntentEndOfTurnHealthResolutionEvent: () => true,
      hasCompletedTurnHealthStats: () => true, getIntentResolvedTurnKey: () => '1',
      setHistoryRecoveryExpectation: vi.fn(), buildHealthPresentationFromState: () => ({ trigger: { resolvedTurnKey: '1' } }),
      publishedHealthPresentationIdentitiesRef: { current: new Set() }, setHealthResolutionPresentationTrigger: vi.fn(),
      setThisTurnResolutionTrigger: vi.fn(), setHealthPresentationBoardOverride: vi.fn(),
    });
    scope.publishHealthResolutionPresentation = callback('publishHealthResolutionPresentation', scope);
    const handler = callback('handleIntentResultForHealthPresentation', scope);
    const result = reply(state(2));
    handler(result);
    scope.publishHealthResolutionPresentation({ trigger: { resolvedTurnKey: '1' } }, { useBoardOverride: false });
    expect(scope.enqueueWinStreakObservation).not.toHaveBeenCalled();
    expect(scope.setHealthResolutionPresentationTrigger).toHaveBeenCalledOnce();
    handler({ ok: true, state: state(2) });
    expect(scope.enqueueWinStreakObservation).toHaveBeenCalledExactlyOnceWith(expect.anything(), false);
  });
});

it('submitIntent reads the preference at every send, including retained callbacks', async () => {
  const original = getPlayerPreference('fastModeEnabled');
  try {
    const { scope } = runtime(), send = scope.submitIntent;
    for (const enabled of [false, true, false]) {
      setPreference('fastModeEnabled', enabled);
      await send({ gameId: 'g', intentType: 'CONTINUE_PHASE_HOLD', presentationMode: 'spoofed' });
      expect(scope.authenticatedPost.mock.lastCall[1]).toMatchObject({
        responseView: 'full-v1', presentationMode: enabled ? 'fast' : 'normal',
      });
    }
  } finally { setPreference('fastModeEnabled', original); }
});

it.each([false, true])('full intent validation accepts optional clock boundaries (%s)', boundaries => {
  const { scope, action } = runtime(); const view = state(2, 100);
  if (boundaries) view.clock.chargeStartsAtMsByPlayerId = { p1: 5_000 };
  expect(scope.isFullIntentView(reply(view))).toBe(true);
  expect(action(view)).toBe(true); expect(scope.setRawState).toHaveBeenCalledOnce();
});
