import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runReadyToggleFlow, runSpeciesConfirmFlow } from '../../gameSession/intents';
import type { ProjectedCarrierAction } from '../../gameSession/drawingPrelude';
import { json } from '../account/fixtures';

beforeEach(() => {
  for (const method of ['log', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const failures = ['network', 'timeout', 'json', 'payload', 'rejected', '400', '401', '403', '404', '409', '429', '503'] as const;
type Failure = typeof failures[number];
function failure(kind: Failure): Response {
  if (kind === 'network') throw new TypeError('network reply lost');
  if (kind === 'timeout') throw new DOMException('timeout', 'AbortError');
  if (kind === 'json') return new Response('unreadable success');
  if (kind === 'payload') return json({});
  if (kind === 'rejected') return json({ ok: false, rejected: { code: 'STALE_PHASE' } });
  return json({ ok: false, rejected: { code: 'STALE_PHASE' } }, Number(kind));
}

function speciesArgs() {
  const order: string[] = [];
  const args = {
    selectedSpecies: 'human' as const, botSpecies: 'xenite' as const,
    phaseKey: 'setup.species_selection', phaseInstanceKey: '1::setup.species_selection',
    effectiveGameId: 'source', turnNumber: 1, mySessionId: 'human',
    speciesCommitDoneByPhase: {} as Record<string, boolean>, speciesRevealDoneByPhase: {},
    setSpeciesCommitDoneByPhase: vi.fn(), setSpeciesRevealDoneByPhase: vi.fn(),
    speciesCommitCache: { getOrCreate: vi.fn(), getCache: vi.fn(() => ({})), setCache: vi.fn(), clearCache: vi.fn() },
    generateNonce: () => 'nonce', makeCommitHash: vi.fn(async () => 'hash'),
    submitIntent: vi.fn<Parameters<typeof runSpeciesConfirmFlow>[0]['submitIntent']>(async body => {
      order.push(body.intentType); return json({ ok: true, events: [] });
    }),
    refreshGameStateOnce: vi.fn(async () => { order.push('read'); }),
    appendEvents: vi.fn(), bumpDiceRollSeq: vi.fn(), recoverUncertainIntent: true,
    getLatestRawState: () => ({ players: [{ id: 'human', role: 'player' }],
      gameData: { turnData: { commitments: { SPECIES_1: { human: { hasCommitted: true, hasRevealed: true } } } } } }),
  };
  return { args, order };
}

function readyArgs() {
  const order: string[] = [];
  const args = {
    isFinished: false, readyEnabled: true, readyDisabledReason: null, resumeSyncLocked: false,
    phaseKey: 'battle.reveal', myRole: 'player' as const, mySessionId: 'human',
    drawingParticipation: 'participant' as const,
    normalizedDrawingPrelude: { kind: 'not_applicable', reason: 'outside_drawing' } as Parameters<typeof runReadyToggleFlow>[0]['normalizedDrawingPrelude'],
    drawingStage: { kind: 'normal' } as Parameters<typeof runReadyToggleFlow>[0]['drawingStage'],
    currentCarrierActions: null as ProjectedCarrierAction[] | null, carrierChoiceIdBySourceInstanceId: {},
    requesterPlayerId: 'human', effectiveGameId: 'source', turnNumber: 1, buildInstanceKey: 'BUILD_1',
    buildPreviewCounts: {}, buildGroupOrder: [], frigateSelectedTriggers: [], quantumMysticSelectedNumbers: [],
    evolverChoiceSourceRowIds: [], evolverChoicesByRowId: {}, setBuildSubmittedByTurn: vi.fn(), generateNonce: () => 'nonce',
    submitIntent: vi.fn<Parameters<typeof runReadyToggleFlow>[0]['submitIntent']>(async body => {
      order.push(body.intentType); return json({ ok: true, events: [] });
    }),
    appendEvents: vi.fn(), refreshGameStateOnce: vi.fn(async () => { order.push('read'); }),
    bumpDiceRollSeq: vi.fn(), recoverUncertainIntent: true,
    availableActions: [] as any[], getLatestAvailableActions: () => [] as any[],
    getLatestRawState: () => ({ currentPhase: 'build', currentSubPhase: 'drawing', turnNumber: 1,
      gameData: { turnNumber: 1 }, requester: {} }),
    selectedChoiceIdBySourceInstanceId: {}, allocatedDestroyTargetIdsBySourceInstanceId: {},
    allocatedDestroyTargetIdBySourceInstanceId: {}, destroyTargetSatisfiedBySourceInstanceId: {},
  };
  return { args, order };
}

function targetedArgs(phaseKey = 'battle.charge_declaration') {
  const ctx = readyArgs();
  const firstStrike = phaseKey === 'battle.first_strike';
  Object.assign(ctx.args, {
    phaseKey, availableActions: [{ kind: firstStrike ? 'destroy_target' : 'paired_destroy_target',
      actionId: firstStrike ? 'GUA#0' : 'EQU#0', shipDefId: firstStrike ? 'GUA' : 'EQU', sourceInstanceId: 'gua',
      choices: [{ choiceId: 'destroy' }, { choiceId: 'hold' }], validTargets: [{ instanceId: 'victim' }],
      validOwnTargets: [{ instanceId: 'own' }], validOpponentTargets: [{ instanceId: 'victim' }], requiredTargetCount: firstStrike ? 1 : 2 }],
    selectedChoiceIdBySourceInstanceId: { gua: 'destroy' },
    allocatedDestroyTargetIdsBySourceInstanceId: { gua: firstStrike ? ['victim'] : ['own', 'victim'] },
    allocatedDestroyTargetIdBySourceInstanceId: { gua: 'victim' }, destroyTargetSatisfiedBySourceInstanceId: { gua: true },
  });
  return ctx;
}

describe('battle batch reply continuity', () => {
  it.each(['KNO', 'CUB'])('%s dice batch still ingests before READY', async ship => {
    const { args, order } = readyArgs();
    args.phaseKey = 'build.dice_roll';
    args.availableActions = [{ kind: 'choice', actionId: ship + '#0', shipDefId: ship, sourceInstanceId: 'dice',
      choices: ship === 'CUB' ? [{ choiceId: 'main', projectedAmount: 3 }, { choiceId: 'cube:dice', projectedAmount: 5 }]
        : [{ choiceId: 'reroll' }, { choiceId: 'hold' }] }];
    args.selectedChoiceIdBySourceInstanceId = { dice: ship === 'CUB' ? 'main' : 'reroll' };
    args.submitIntent.mockImplementation(async body => {
      order.push(body.intentType); return json({ ok: true, stage: body.intentType, events: [] });
    });
    await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: result => { order.push(result.stage); return true; } });
    expect(order).toEqual(['ACTIONS_SUBMIT', 'ACTIONS_SUBMIT', 'DECLARE_READY', 'DECLARE_READY']);
    expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
  it.each(['battle.charge_declaration', 'battle.first_strike'])('%s holds the batch view and ingests READY once', async phase => {
    const { args, order } = targetedArgs(phase);
    const batch = { ok: true, stateViewVersion: 1, state: { stateRevision: 2 }, events: [{ type: 'DICE_ROLLED' }] };
    const ready = { ok: true, stateViewVersion: 1, state: { stateRevision: 3 }, events: [] };
    args.submitIntent.mockImplementation(async body => {
      order.push(body.intentType);
      return json(body.intentType === 'ACTIONS_SUBMIT' ? batch : ready);
    });
    const reconcile = vi.fn(() => { order.push('reconcile'); return true; });
    const handled = vi.fn();
    await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: reconcile, onIntentResult: handled });
    expect(order).toEqual(['ACTIONS_SUBMIT', 'DECLARE_READY', 'reconcile']);
    expect(reconcile).toHaveBeenCalledExactlyOnceWith(ready, expect.any(Response));
    expect(handled).toHaveBeenCalledTimes(2);
    expect(args.appendEvents).toHaveBeenCalledTimes(2);
    expect(args.bumpDiceRollSeq).toHaveBeenCalledExactlyOnceWith(1);
    expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
  it.each(['rejected', 'network', 'json', '400', '404', '409', '503'] as const)('READY %s applies held view and still reads once', async kind => {
    const { args, order } = targetedArgs();
    const batch = { ok: true, stateViewVersion: 1, state: { stateRevision: 2 }, events: [] };
    args.submitIntent.mockResolvedValueOnce(json(batch)).mockImplementationOnce(async () => failure(kind));
    const reconcile = vi.fn(() => { order.push('held'); return true; });
    const statuses: string[] = [];
    await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: reconcile,
      onBattleTargetSubmissionStatus: status => statuses.push(status) });
    expect(reconcile).toHaveBeenCalledExactlyOnceWith(batch, expect.any(Response));
    expect(order).toEqual(['held', 'read']);
    expect(statuses).toEqual(['started', 'accepted']);
    expect(args.refreshGameStateOnce).toHaveBeenCalledOnce();
  });
  it.each(['network', 'timeout', 'json', 'payload', '400', '404', '409', '503'] as const)('batch %s records uncertainty before the recovery read', async kind => {
    const { args, order } = targetedArgs();
    args.submitIntent.mockImplementation(async () => failure(kind));
    await runReadyToggleFlow({ ...args, onBattleTargetSubmissionStatus: status => order.push(status) });
    expect(order).toEqual(['started', 'uncertain', 'read']);
    expect(args.submitIntent).toHaveBeenCalledOnce();
  });
  it('treats structured PERSISTENCE_ERROR 500 as uncertain, even when text decoding throws', async () => {
    const { args, order } = targetedArgs();
    const response = json({ ok: false, rejected: { code: 'PERSISTENCE_ERROR' } }, 500);
    vi.spyOn(response, 'text').mockRejectedValue(new Error('lost error body'));
    args.submitIntent.mockResolvedValue(response);
    await runReadyToggleFlow({ ...args, onBattleTargetSubmissionStatus: status => order.push(status) });
    expect(order).toEqual(['started', 'uncertain', 'read']);
  });
  it.each(['rejected', '429'] as const)('batch %s is explicit rejection', async kind => {
    const { args, order } = targetedArgs(); args.submitIntent.mockImplementation(async () => failure(kind));
    await runReadyToggleFlow({ ...args, onBattleTargetSubmissionStatus: status => order.push(status) });
    expect(order).toEqual(kind === '429' ? ['started', 'rejected'] : ['started', 'rejected', 'read']);
  });
  it('multiplayer batch uncertainty adds no read', async () => {
    const { args, order } = targetedArgs(); args.recoverUncertainIntent = false;
    args.submitIntent.mockImplementation(async () => failure('network'));
    await runReadyToggleFlow({ ...args, onBattleTargetSubmissionStatus: status => order.push(status) });
    expect(order).toEqual(['started', 'uncertain']);
  });
  it('a thin successful READY uses one existing read and drops the held batch', async () => {
    const { args } = targetedArgs();
    args.submitIntent.mockResolvedValueOnce(json({ ok: true, stateViewVersion: 1 }))
      .mockResolvedValueOnce(json({ ok: true }));
    const reconcile = vi.fn(result => result.stateViewVersion === 1);
    await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: reconcile });
    expect(reconcile).toHaveBeenCalledExactlyOnceWith({ ok: true }, expect.any(Response));
    expect(args.refreshGameStateOnce).toHaveBeenCalledOnce();
  });
});

describe('species reconciliation', () => {
  it.each(failures)('reconciles %s once, except 429', async kind => {
    const { args } = speciesArgs(); args.submitIntent.mockImplementation(async () => failure(kind));
    expect(await runSpeciesConfirmFlow(args)).toBe(false);
    expect(args.submitIntent).toHaveBeenCalledOnce();
    expect(args.refreshGameStateOnce).toHaveBeenCalledTimes(kind === '429' ? 0 : 1);
  });
  it('keeps the successful action at one refresh', async () => {
    const { args, order } = speciesArgs(); expect(await runSpeciesConfirmFlow(args)).toBe(true);
    expect(order).toEqual(['SPECIES_SUBMIT', 'read']);
  });
  it('keeps unreadable species HTTP 429 replies unchanged', async () => {
    const { args } = speciesArgs(), response = json({}, 429);
    vi.spyOn(response, 'text').mockRejectedValue(new Error('unreadable error body'));
    args.submitIntent.mockResolvedValue(response); await runSpeciesConfirmFlow(args);
    expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
  it.each(['no game', 'already committed', 'nonce failure'])('does not read before a request: %s', async guard => {
    const { args } = speciesArgs();
    if (guard === 'no game') args.effectiveGameId = '';
    if (guard === 'already committed') args.speciesCommitDoneByPhase[args.phaseInstanceKey] = true;
    if (guard === 'nonce failure') args.generateNonce = () => { throw new Error('local failure'); };
    await runSpeciesConfirmFlow(args);
    expect(args.submitIntent).not.toHaveBeenCalled(); expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
  it.each(failures)('keeps default-disabled behavior for %s', async kind => {
    const { args } = speciesArgs(); args.recoverUncertainIntent = false;
    args.submitIntent.mockImplementation(async () => failure(kind)); await runSpeciesConfirmFlow(args);
    expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
});

describe('READY and choice reconciliation', () => {
  const paths = ['ready', 'choice batch', 'choice ready', 'carrier'] as const;
  function fixture(path: typeof paths[number]) {
    const ctx = readyArgs();
    if (path.startsWith('choice')) {
      ctx.args.phaseKey = 'battle.charge_declaration';
      ctx.args.availableActions = [{ kind: 'choice', actionId: 'ANT#0', shipDefId: 'ANT',
        sourceInstanceId: 'ant', choices: [{ choiceId: 'damage' }, { choiceId: 'hold' }] }];
    }
    if (path === 'carrier') {
      ctx.args.phaseKey = 'build.drawing'; ctx.args.drawingStage = { kind: 'prelude', passIndex: 1 };
      ctx.args.normalizedDrawingPrelude = { kind: 'awaiting_actions', turnNumber: 1, passIndex: 1, passCount: 1 };
      const actions: ProjectedCarrierAction[] = [{ kind: 'choice', actionId: 'CAR#0', shipDefId: 'CAR',
        sourceInstanceId: 'carrier', passIndex: 1, choices: [{ choiceId: 'hold' }] }];
      ctx.args.currentCarrierActions = actions; ctx.args.carrierChoiceIdBySourceInstanceId = { carrier: 'hold' };
      ctx.args.getLatestAvailableActions = () => actions;
      ctx.args.getLatestRawState = () => ({ currentPhase: 'build', currentSubPhase: 'drawing', turnNumber: 1,
        gameData: { turnNumber: 1 }, requester: { drawingPrelude: {
          status: 'awaiting_actions', turnNumber: 1, passIndex: 1, passCount: 1,
        } } });
    }
    return ctx;
  }
  it.each(paths.flatMap(path => [true, false].map(marked => ({ path, marked }))))('$path marked=$marked reconciles once', async ({ path, marked }) => {
    const { args, order } = fixture(path);
    args.submitIntent.mockImplementation(async body => {
      order.push(body.intentType); return json({ ok: true, stateViewVersion: marked ? 1 : undefined, events: [] });
    });
    const reconcile = vi.fn(result => { order.push('reconcile'); return result.stateViewVersion === 1; });
    const capture = vi.fn(() => { order.push('capture'); });
    await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: reconcile, onIntentResult: capture });
    expect(args.refreshGameStateOnce).toHaveBeenCalledTimes((path === 'carrier' ? 1 : 0) + (marked ? 0 : 1));
    expect(reconcile).toHaveBeenCalledTimes(1);
    expect(order.indexOf('capture')).toBeLessThan(order.indexOf('reconcile'));
  });
  it('a marked intermediate batch does not reconcile a later failed READY', async () => {
    const { args } = fixture('choice ready');
    args.submitIntent.mockResolvedValueOnce(json({ ok: true, stateViewVersion: 1, events: [] })).mockResolvedValueOnce(json({ ok: false }));
    await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: () => true });
    expect(args.refreshGameStateOnce).toHaveBeenCalledOnce();
  });
  it.each(paths.flatMap(path => failures.map(kind => ({ path, kind }))))('$path / $kind', async ({ path, kind }) => {
    const { args } = fixture(path); let requestCount = 0;
    args.submitIntent.mockImplementation(async () => {
      requestCount++;
      if (path === 'choice ready' && requestCount === 1) return json({ ok: true, events: [] });
      return failure(kind);
    });
    const result = await runReadyToggleFlow(args);
    // Match the existing session caller for uncertain Drawing results.
    if (result?.kind === 'uncertain') await args.refreshGameStateOnce();
    expect(args.submitIntent).toHaveBeenCalledTimes(path === 'choice ready' ? 2 : 1);
    expect(args.refreshGameStateOnce).toHaveBeenCalledTimes((path === 'carrier' ? 1 : 0) + (kind === '429' ? 0 : 1));
  });
  it.each(paths)('keeps successful %s at its existing reads', async path => {
    const { args } = fixture(path); await runReadyToggleFlow(args);
    expect(args.refreshGameStateOnce).toHaveBeenCalledTimes(path === 'carrier' ? 2 : 1);
  });
  it.each(['no game', 'finished', 'locked', 'no session', 'disabled'])('adds no pre-request read for %s', async guard => {
    const { args } = readyArgs();
    if (guard === 'no game') args.effectiveGameId = '';
    if (guard === 'finished') args.isFinished = true;
    if (guard === 'locked') args.resumeSyncLocked = true;
    if (guard === 'no session') args.mySessionId = '';
    if (guard === 'disabled') args.readyEnabled = false;
    await runReadyToggleFlow(args);
    expect(args.submitIntent).not.toHaveBeenCalled(); expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
  it.each(failures)('keeps default-disabled READY behavior for %s', async kind => {
    const { args } = readyArgs(); args.recoverUncertainIntent = false;
    args.submitIntent.mockImplementation(async () => failure(kind)); await runReadyToggleFlow(args);
    expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
  });
  it('does not retry reconciliation if the supplied refresh throws', async () => {
    const { args } = readyArgs(); args.submitIntent.mockResolvedValue(json({ ok: true }));
    args.refreshGameStateOnce.mockRejectedValue(new Error('read failed'));
    await runReadyToggleFlow(args);
    expect(args.refreshGameStateOnce).toHaveBeenCalledOnce();
  });
  it.each(paths)('keeps unreadable 429 replies unchanged for %s', async path => {
    const { args } = fixture(path); let sends = 0;
    args.submitIntent.mockImplementation(async () => {
      if (path === 'choice ready' && ++sends === 1) return json({ ok: true });
      const response = json({}, 429);
      vi.spyOn(response, 'text').mockRejectedValue(new Error('unreadable error body'));
      return response;
    });
    await runReadyToggleFlow(args);
    expect(args.refreshGameStateOnce).toHaveBeenCalledTimes(path === 'carrier' ? 1 : 0);
  });
});

describe('ordinary BUILD keeps caller-owned uncertainty recovery', () => {
  it.each(['400', '403', '404', '409', 'rejected'] as const)('reconciles confirmed %s rejection once', async kind => {
    const { args } = readyArgs(); args.phaseKey = 'build.drawing';
    args.normalizedDrawingPrelude = { kind: 'complete', turnNumber: 1, passIndex: 1, passCount: 1 };
    args.getLatestRawState = () => ({ currentPhase: 'build', currentSubPhase: 'drawing', turnNumber: 1,
      gameData: { turnNumber: 1 }, requester: { drawingPrelude: { status: 'complete', turnNumber: 1, passIndex: 1, passCount: 1 } } });
    args.submitIntent.mockImplementation(async () => failure(kind));
    expect(await runReadyToggleFlow(args)).toMatchObject({ kind: 'rejected' });
    expect(args.refreshGameStateOnce).toHaveBeenCalledOnce();
  });
  it.each(['network', 'timeout', 'json', '503', '429'] as const)('does not duplicate existing caller recovery for %s', async kind => {
    const { args } = readyArgs(); args.phaseKey = 'build.drawing';
    args.normalizedDrawingPrelude = { kind: 'complete', turnNumber: 1, passIndex: 1, passCount: 1 };
    args.getLatestRawState = () => ({ currentPhase: 'build', currentSubPhase: 'drawing', turnNumber: 1,
      gameData: { turnNumber: 1 }, requester: { drawingPrelude: { status: 'complete', turnNumber: 1, passIndex: 1, passCount: 1 } } });
    args.submitIntent.mockImplementation(async () => failure(kind)); await runReadyToggleFlow(args);
    expect(args.refreshGameStateOnce).not.toHaveBeenCalled();
    expect(args.submitIntent).toHaveBeenCalledTimes(kind === 'network' || kind === 'timeout' ? 2 : 1);
  });
});

it.each([true, false])('species marked=%s confirms from authoritative state with no extra finally read', async marked => {
  const { args } = speciesArgs();
  args.submitIntent.mockResolvedValue(json({ ok: true, stateViewVersion: marked ? 1 : undefined, events: [] }));
  expect(await runSpeciesConfirmFlow({ ...args, reconcileAcceptedIntentView: result => result.stateViewVersion === 1 })).toBe(true);
  expect(args.refreshGameStateOnce).toHaveBeenCalledTimes(marked ? 0 : 1);
});

it.each([true, false])('BUILD marked=%s preserves accepted and duplicate-success reconciliation', async marked => {
  const { args } = readyArgs(); args.phaseKey = 'build.drawing';
  args.normalizedDrawingPrelude = { kind: 'complete', turnNumber: 1, passIndex: 1, passCount: 1 };
  args.getLatestRawState = () => ({ currentPhase: 'build', currentSubPhase: 'drawing', turnNumber: 1,
    gameData: { turnNumber: 1 }, requester: { drawingPrelude: { status: 'complete', turnNumber: 1, passIndex: 1, passCount: 1 } } });
  args.submitIntent.mockResolvedValue(json({ ok: true, stateViewVersion: marked ? 1 : undefined, events: [] }));
  expect(await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: result => result.stateViewVersion === 1 })).toMatchObject({ kind: 'accepted' });
  expect(args.refreshGameStateOnce).toHaveBeenCalledTimes(marked ? 0 : 1);
});

it.each([true, false])('Ancient accepted reply reconciles even when events already handled (marked=%s)', async marked => {
  const { args } = readyArgs(); args.phaseKey = 'battle.charge_declaration';
  args.submitIntent.mockResolvedValue(json({ ok: true, stateViewVersion: marked ? 1 : undefined, events: [] }));
  const reconcile = vi.fn(result => result.stateViewVersion === 1);
  await runReadyToggleFlow({ ...args, reconcileAcceptedIntentView: reconcile,
    ancientChargeDeclarationAttempt: { workflowKey: 'ancient', presentationSolarCasts: [], eventsHandled: true,
      body: { gameId: 'source', intentType: 'CHARGE_DECLARATION_SUBMIT', turnNumber: 1,
        payload: { declarationId: 'declaration', contractVersion: 1, ordinaryChargeActions: [], solarCasts: [], autocastEnabled: true } } } });
  expect(args.appendEvents).not.toHaveBeenCalled();
  expect(reconcile).toHaveBeenCalledOnce();
  expect(args.refreshGameStateOnce).toHaveBeenCalledTimes(marked ? 0 : 1);
});
