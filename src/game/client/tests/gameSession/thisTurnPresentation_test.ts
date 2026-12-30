declare const Deno: { test(name: string, fn: () => void | Promise<void>): void };

import {
  buildResolvedThisTurnSnapshot,
  buildThisTurnPresentation,
  readResolvedTurnPresentationInput,
  recoverThisTurnBreakdowns,
} from '../../gameSession/thisTurnPresentation';
import {
  getCurrentTurnPreviewCandidateIdentity,
  type CurrentTurnPreviewCandidateInput,
  type CurrentTurnPreviewState,
} from '../../gameSession/currentTurnPreview';
import {
  mapBattleLogThisTurn,
  mapBattleLogTurns,
} from '../../gameSession/battleLog';
import {
  createTurnStartStatPresentationState,
  getTurnStartStatOrientationKey,
  syncTurnStartStatPresentation,
} from '../../gameSession/clienteffects/turnStartPresentationGates';
import {
  buildBoardStatHoverSections,
  formatBoardStatMetric,
} from '../../../display/layout/boardStage/boardStatPresentation';
import { buildMobileCombatBreakdowns, buildMobileHudMetricPair } from '../../../display/mobile/mobileStatPresentation';
import {
  buildHealthBreakdownPresentation,
  buildResolvedBoardCombatBreakdown,
} from '../../../display/layout/boardStage/healthBreakdownPresentation';
import type { BattleLogHistoryResponse, BoardViewModel } from '../../gameSession/types';

function assert(condition: unknown, message = 'assertion failed'): asserts condition {
  if (!condition) throw new Error(message);
}

const defaultDraft = {
  builds: [{ shipDefId: 'FIG', count: 1 }, { shipDefId: 'EVO', count: 1 }],
};

type DrawingPreviewCandidateInput = Extract<
  CurrentTurnPreviewCandidateInput,
  { phaseKey: 'build.drawing' }
>;

function previewCandidate(
  overrides: Partial<DrawingPreviewCandidateInput> = {},
): DrawingPreviewCandidateInput {
  return {
    gameId: 'game-1',
    playerId: 'p1',
    turnNumber: 4,
    phaseKey: 'build.drawing',
    safeContextFingerprint: 'safe',
    draft: defaultDraft,
    ...overrides,
  };
}

function schedulerCandidate(
  input: CurrentTurnPreviewCandidateInput,
  generation = 1,
) {
  const identity = getCurrentTurnPreviewCandidateIdentity(input);
  return {
    ...input,
    ...identity,
    generation,
    requestToken: `${input.turnNumber}.${generation}`,
  };
}

function base(
  preview: CurrentTurnPreviewState,
  phaseKey = 'build.drawing',
  viewerRole: 'player' | 'spectator' = 'player',
  isFinished = false,
  overrides: Record<string, any> = {},
) {
  const turnNumber = overrides.turnNumber ?? 4;
  const gameId = overrides.gameId ?? 'game-1';
  const mePlayerId = overrides.mePlayerId ?? 'p1';
  const localDraft = overrides.localDraft ?? defaultDraft;
  const activePreviewCandidate = Object.prototype.hasOwnProperty.call(
    overrides,
    'activePreviewCandidate',
  )
    ? overrides.activePreviewCandidate
    : phaseKey === 'build.drawing' && viewerRole === 'player'
      ? previewCandidate({ gameId, playerId: mePlayerId, turnNumber, draft: localDraft })
      : null;
  return buildThisTurnPresentation({
    gameId, turnNumber, phaseKey, isFinished,
    viewerRole, mePlayerId, opponentPlayerId: overrides.opponentPlayerId ?? 'p2',
    localDraft,
    localEvolverConversions: overrides.localEvolverConversions ?? [],
    acceptedDraft: overrides.acceptedDraft ?? null,
    activePreviewCandidate,
    preview,
    publicThisTurn: overrides.publicThisTurn ?? {
      identity: { gameId, turnNumber },
      battleLog: {
        turnNumber, diceValue: 3,
        buildLinesByPlayerId: { p1: ['1 x FIG'] }, battleLinesByPlayerId: {}, concealedBuildPlayerIds: ['p2'],
      },
      estimatesByPlayerId: {},
    },
    requesterThisTurn: overrides.requesterThisTurn ?? {
      capturedBuildLines: ['Intervention: 1 x FIG'], committedProjection: null,
    },
    ownEstimateMode: overrides.ownEstimateMode ?? 'base',
    chargeDeclarationState: overrides.chargeDeclarationState ?? { kind: 'none' },
    lastTurn: overrides.lastTurn ?? {
      turnNumber: 3,
      me: { damage: { total: 0, rows: [] }, healing: null },
      opponent: { damage: null, healing: { total: 2, rows: [] } },
    },
    previousPresentation: overrides.previousPresentation ?? null,
    resolutionSnapshot: overrides.resolutionSnapshot ?? null,
    history: overrides.history ?? null,
    archiveRecovery: overrides.archiveRecovery ?? null,
  });
}

function lineText(lines: Array<{ tokens: Array<{ text: string }> }>): string[] {
  return lines.map((line) => line.tokens.map((token) => token.text).join(''));
}

function historyFor(turnNumber: number) {
  return {
    gameId: 'game-1',
    revision: 1,
    completedTurnCount: 1,
    turns: [{
      turnNumber,
      diceValue: 3,
      players: [
        { playerId: 'p1', name: 'One', healthEnd: 25, healthDelta: 0, fleetValueEnd: 3 },
        { playerId: 'p2', name: 'Two', healthEnd: 23, healthDelta: -2, fleetValueEnd: 2 },
      ],
      buildLinesByPlayerId: { p1: ['1 x FIG'], p2: ['1 x DEF'] },
      battleLinesByPlayerId: { p1: ['FIG damages DEF'], p2: [] },
    }],
  };
}

function recoveryState(turnNumber = 5, resolvedTurnNumber = 4, resultReason: string | null = null) {
  return {
    gameId: 'game-1', turnNumber, phaseKey: resultReason ? 'game.finished' : 'build.drawing',
    status: resultReason ? 'finished' : 'active', resultReason,
    publicState: {
      players: [{ id: 'p1', health: 20 }, { id: 'p2', health: 15 }],
      lastTurnStats: {
        healthResolution: { resolvedTurnNumber,
          finalHealthByPlayerId: { p1: 20, p2: 15 }, maxHealthByPlayerId: { p1: 25, p2: 25 } },
        damageByPlayerId: { p1: 10, p2: 7 }, healByPlayerId: { p1: 6, p2: 0 },
        netByPlayerId: { p1: -4, p2: -7 },
      },
    },
    requester: {
      lastTurnDamageDealtBreakdownByPlayerId: {
        p1: [{ rowKind: 'ship', label: 'Your attacker', amount: 7 }],
        p2: [{ rowKind: 'ship', label: 'Their attacker', amount: 8 }],
      } as Record<string, unknown>,
      lastTurnHealingReceivedBreakdownByPlayerId: {
        p1: [{ rowKind: 'ship', label: 'Healing', amount: 6 },
          { rowKind: 'adjustment', label: 'Self damage', amount: -2 }], p2: [],
      } as Record<string, unknown>,
    },
  };
}

function recoveryHistory(turnNumber = 4): BattleLogHistoryResponse {
  const history: BattleLogHistoryResponse = historyFor(turnNumber);
  history.turns[0].players[0] = { ...history.turns[0].players[0], healthEnd: 20, healthDelta: -4 };
  history.turns[0].players[1] = { ...history.turns[0].players[1], healthEnd: 15, healthDelta: -7 };
  const rows = recoveryState().requester;
  history.turns[0].analysisByPlayerId = {
    p1: { damageTaken: 10, healReceived: 6, netHealthDelta: -4, savedLinesEnd: 0, savedJoiningLinesEnd: 0,
      damageDealtBreakdown: rows.lastTurnDamageDealtBreakdownByPlayerId.p1 as any,
      healingReceivedBreakdown: rows.lastTurnHealingReceivedBreakdownByPlayerId.p1 as any },
    p2: { damageTaken: 7, healReceived: 0, netHealthDelta: -7, savedLinesEnd: 0, savedJoiningLinesEnd: 0,
      damageDealtBreakdown: rows.lastTurnDamageDealtBreakdownByPlayerId.p2 as any,
      healingReceivedBreakdown: [] },
  };
  return history;
}

function recover(presentation: ReturnType<typeof base>, state = recoveryState(),
  history: BattleLogHistoryResponse | null = null,
  resolutionSnapshot: Parameters<typeof buildThisTurnPresentation>[0]['resolutionSnapshot'] = null) {
  const identity = { gameId: 'game-1', mePlayerId: 'p1', opponentPlayerId: 'p2' };
  return recoverThisTurnBreakdowns(presentation, {
    ...identity, turnNumber: state.turnNumber, isFinished: state.status === 'finished',
    resultReason: state.resultReason,
    currentHealthByPlayerId: Object.fromEntries(state.publicState.players.map((player) => [player.id, player.health])),
    resolvedTurn: readResolvedTurnPresentationInput({ state, ...identity }), history, resolutionSnapshot,
  });
}

Deno.test('ongoing return restores available previous details without an action and preserves current privacy', () => {
  const raw = base({ kind: 'idle' }, 'build.drawing', 'player', false, { turnNumber: 5 });
  const restored = recover(raw);
  assert(restored.me.damage.last.state === 'value' && restored.me.damage.last.turnNumber === 4);
  assert(restored.me.damage.last.total === 7 && restored.me.damage.last.rows[0]?.label === 'Your attacker');
  assert(restored.me.healing.last.state === 'value' && restored.me.healing.last.total === 4);
  assert(restored.me.healing.last.rows[1]?.amount === -2, 'sustain contribution was replaced by gross healing');
  assert(restored.me.damage.current === raw.me.damage.current);
  assert(restored.opponent.damage.current.state === 'concealed');
  const missing = recoveryState();
  delete missing.requester.lastTurnDamageDealtBreakdownByPlayerId.p1;
  assert(recover(raw, missing).me.damage.last.state === 'unavailable');
  assert(recover(raw, missing, recoveryHistory()).me.damage.last.state === 'value');
});

Deno.test('reopened health finish selects final and preceding rows independently on desktop and mobile', () => {
  const state = recoveryState(4, 4, 'decisive');
  const raw = base({ kind: 'idle' }, 'game.finished', 'player', true);
  const immediate = recover(raw, state);
  assert(immediate.me.damage.current.state === 'value' && immediate.me.damage.current.source === 'final_actual');
  assert(immediate.me.damage.current.turnNumber === 4 && immediate.me.damage.current.total === 7);
  assert(immediate.me.damage.last.state === 'unavailable', 'final rows leaked into preceding period');
  const previous = recoveryHistory(3);
  previous.turns[0].analysisByPlayerId!.p1.damageDealtBreakdown![0].label = 'Preceding attacker';
  const restored = recover(raw, state, previous);
  const mobile = buildMobileCombatBreakdowns({ presentation: restored, side: 'opponent',
    damageLabel: 'Your Damage', healingLabel: 'Their Healing' });
  assert(mobile.current.heading === 'FINAL TURN');
  assert(mobile.current.damage.section?.rows[0]?.label === 'Your attacker');
  assert(mobile.last.damage.section?.rows[0]?.label === 'Preceding attacker');
  const health = buildHealthBreakdownPresentation({
    boardVm: { mode: 'board', turnNumber: 4, myHealth: 20, opponentHealth: 15,
      myLastTurnDamage: 7, myLastTurnHeal: 4, myLastTurnNet: -4,
      opponentLastTurnDamage: 8, opponentLastTurnHeal: 0, opponentLastTurnNet: -7 } as Extract<BoardViewModel, { mode: 'board' }>,
    thisTurn: restored, gameStats: null,
    viewer: { viewerMode: 'p1_player', isSpectator: false, isPlayerViewer: true, p1Name: 'One', p2Name: 'Two' },
  });
  const desktop = buildResolvedBoardCombatBreakdown({ card: health.opponent, thisTurn: restored, side: 'opponent' });
  assert(desktop?.heading === 'FINAL TURN' && desktop.damage.section?.rows[0]?.label === 'Your attacker');
  // A legacy finishing boundary is also sufficient; no unnecessary history wait.
  delete (state.publicState.lastTurnStats as any).healthResolution;
  assert(recover(raw, state).me.damage.current.state === 'value');
});

Deno.test('late history fills missing details only for a consistent matching game, turn and players', () => {
  const state = recoveryState(4, 4, 'narrow');
  delete state.requester.lastTurnDamageDealtBreakdownByPlayerId.p1;
  const raw = base({ kind: 'idle' }, 'game.finished', 'player', true);
  assert(recover(raw, state).me.damage.current.state === 'unavailable');
  const matching = recoveryHistory();
  assert(recover(raw, state, matching).me.damage.current.state === 'value');
  const wrongPlayer = recoveryHistory();
  wrongPlayer.turns[0].players[0].playerId = 'someone-else';
  const inconsistent = recoveryHistory();
  inconsistent.turns[0].analysisByPlayerId!.p2.damageTaken = 9;
  for (const invalid of [{ ...matching, gameId: 'other-game' }, recoveryHistory(3), wrongPlayer, inconsistent]) {
    assert(recover(raw, state, invalid).me.damage.current.state === 'unavailable', 'mismatched archive supplied rows');
  }
  const noFacts = recoveryState(4, 4, 'decisive');
  delete (noFacts.publicState.lastTurnStats as any).healthResolution;
  delete (noFacts.publicState.lastTurnStats as any).damageByPlayerId;
  const wrongHealth = recoveryHistory();
  wrongHealth.turns[0].players[0].healthEnd = 99;
  assert(recover(raw, noFacts, wrongHealth).me.damage.current.state === 'unavailable');
  assert(recover(raw, noFacts, matching).me.damage.current.state === 'value', 'valid finalized history required full-state facts');
  const wrongPeriod = recoveryState(4, 3, 'decisive');
  assert(readResolvedTurnPresentationInput({ state: wrongPeriod, gameId: 'game-1',
    mePlayerId: 'p1', opponentPlayerId: 'p2' }) === null, 'stale full-state resolution was relabelled as final');
});

Deno.test('non-health finishes preserve completed period identity and missing versus empty details', () => {
  for (const resolvedTurn of [3, 4]) {
    const state = recoveryState(4, resolvedTurn, 'timeout');
    const raw = base({ kind: 'idle' }, 'game.finished', 'player', true);
    const restored = recover(raw, state);
    assert(restored.me.damage.current.state === 'unavailable');
    assert(restored.me.damage.last.turnNumber === resolvedTurn);
    const mobile = buildMobileCombatBreakdowns({ presentation: restored, side: 'opponent',
      damageLabel: 'Your Damage', healingLabel: 'Their Healing' });
    assert(mobile.current.damage.section === null && mobile.last.damage.section?.heading === 'LAST TURN');
    delete state.requester.lastTurnDamageDealtBreakdownByPlayerId.p1;
    assert(recover(raw, state).me.damage.last.state === 'unavailable');
    state.requester.lastTurnDamageDealtBreakdownByPlayerId.p1 = [];
    assert(recover(raw, state).me.damage.last.state === 'zero');
    state.requester.lastTurnDamageDealtBreakdownByPlayerId.p1 = [{ label: 'Malformed', amount: NaN }];
    assert(recover(raw, state).me.damage.last.state === 'unavailable');
  }
  const previous = base({ kind: 'idle' });
  const captured = buildResolvedThisTurnSnapshot({ gameId: 'game-1', resolvedTurnNumber: 4,
    isTerminalTurn: false, mePlayerId: 'p1', opponentPlayerId: 'p2', previous,
    actualMe: { damage: { total: 7, rows: [{ rowKind: 'ship', label: 'Completed', amount: 7, amountText: '+7' }] }, healing: null },
    actualOpponent: { damage: null, healing: { total: 0, rows: [] } },
  });
  const raw = base({ kind: 'idle' }, 'game.finished', 'player', true, { resolutionSnapshot: captured });
  const state = recoveryState(4, 4, 'resignation');
  delete (state.publicState.lastTurnStats as any).healthResolution;
  const restored = recover(raw, state, null, captured);
  assert(restored.me.damage.current.state === 'unavailable', 'non-health finish reused a live current resolution');
  assert(restored.me.damage.last.state === 'value' && restored.me.damage.last.turnNumber === 4);
  assert(restored.me.damage.last.rows[0]?.label === 'Completed');
  assert(restored.resolvedBreakdownPeriod?.kind === 'last_turn');
});

Deno.test('derived history enrichment leaves frozen accepted snapshots and complete captured facts intact', () => {
  const previous = base({ kind: 'idle' });
  const snapshot = buildResolvedThisTurnSnapshot({ gameId: 'game-1', resolvedTurnNumber: 4,
    isTerminalTurn: true, mePlayerId: 'p1', opponentPlayerId: 'p2', previous,
    actualMe: { damage: { total: 7, rows: [] }, healing: null },
    actualOpponent: { damage: { total: 8, rows: [{ rowKind: 'ship', label: 'Captured', amount: 8, amountText: '+8' }] },
      healing: { total: 0, rows: [] } },
  });
  const freeze = (value: any): void => {
    if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  };
  freeze(snapshot);
  const before = JSON.stringify(snapshot);
  const raw = base({ kind: 'idle' }, 'game.finished', 'player', true, { resolutionSnapshot: snapshot });
  const state = recoveryState(4, 4, 'decisive');
  delete state.requester.lastTurnDamageDealtBreakdownByPlayerId.p1;
  const restored = recover(raw, state, recoveryHistory(), snapshot);
  assert(restored.me.damage.current.state === 'value' && restored.me.damage.current.rows[0]?.label === 'Your attacker');
  assert(restored.opponent.damage.current === snapshot.opponent.damage.current, 'complete captured facts were replaced');
  assert(JSON.stringify(snapshot) === before && raw.me === snapshot.me, 'accepted snapshot was mutated');
  const inconsistent = recoveryHistory();
  inconsistent.turns[0].analysisByPlayerId!.p1.damageDealtBreakdown![0].amount = 9;
  assert(recover(raw, state, inconsistent, snapshot).me.damage.current.state === 'unavailable');
  assert(JSON.stringify(snapshot) === before);
});

Deno.test('raw Battle Log advances while turn stat presentation remains held', () => {
  const orientationKey = getTurnStartStatOrientationKey({
    viewerRole: 'player', leftPlayerId: 'p1', rightPlayerId: 'p2',
  });
  const prior = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    turnNumber: 4,
  });
  const rawNext = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    turnNumber: 5,
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 5 },
      battleLog: {
        turnNumber: 5,
        diceValue: 6,
        buildLinesByPlayerId: { p1: ['2 x FIG'], p2: [] },
        battleLinesByPlayerId: {},
        concealedBuildPlayerIds: ['p2'],
      },
      estimatesByPlayerId: {},
    },
  });
  const held = syncTurnStartStatPresentation(
    createTurnStartStatPresentationState({
      gameId: 'game-1', orientationKey, turnNumber: 4,
      presentation: prior, firstTurnRollPresentationActive: false,
    }),
    {
      gameId: 'game-1', orientationKey, turnNumber: 5,
      presentation: rawNext, settledTurnNumber: 4,
      firstTurnRollPresentationActive: false,
    },
  );
  const rawBattleLog = mapBattleLogThisTurn(rawNext);

  assert(held.presented?.turnNumber === 4, 'stat display should remain on the prior turn');
  assert(rawBattleLog?.turnNumber === 5, 'Battle Log should consume the raw new-turn VM');
  assert(
    lineText(rawBattleLog.me.buildLines).includes('2 x FIG'),
    'Battle Log should expose the raw new-turn build line during the stat hold',
  );
});

Deno.test('matching canonical preview replaces the complete own ledger without source concatenation', () => {
  const candidate = schedulerCandidate(previewCandidate(), 2);
  const idle = base({ kind: 'idle' });
  assert(idle.liveLog?.me.buildRowUnits.some((unit) => unit.source === 'local_draft'));
  const canonical = base({
    kind: 'estimated', candidate,
    estimate: {
      status: 'estimated', requestToken: '4.1',
      identity: { gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing', sourceContextKey: 'route', draftKey: 'draft' },
      playerId: 'p1', damage: { total: 2, rows: [] }, healing: { total: 0, rows: [] },
      build: {
        lines: ['1 x EVO', 'Intervention: 1 x FIG', '1 x FIG (1 DEF)'],
        skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  });
  const units = canonical.liveLog?.me.buildRowUnits ?? [];
  assert(!units.some((unit) => unit.source === 'local_draft'), 'local unit survived canonical replacement');
  assert(units.some((unit) => unit.source === 'canonical_preview'), 'canonical unit absent');
  assert(!units.some((unit) => unit.source === 'public'), 'public rows were concatenated with a complete ledger');
  assert(!units.some((unit) => unit.source === 'requester_capture'), 'requester rows were concatenated with a complete ledger');
  const card = mapBattleLogThisTurn(canonical);
  assert(card !== null);
  const mappedLines = lineText(card.me.buildLines);
  assert(
    JSON.stringify(mappedLines) ===
      JSON.stringify(['EVO', 'Intervention: 1 x FIG', 'FIG (1 DEF)']),
    `display mapping did not preserve the composed unit order: ${JSON.stringify(mappedLines)}`,
  );
  assert(canonical.me.damage.current.state === 'value');
  assert(canonical.me.damage.last.state === 'zero');
  assert(canonical.opponent.damage.current.state === 'concealed');
});

Deno.test('turn-start baseline supplies Current without copying Last and stays requester-only', () => {
  const requesterThisTurn = {
    capturedBuildLines: [],
    committedProjection: null,
    turnStartProjection: {
      status: 'estimated',
      damage: {
        total: 2,
        rows: [{ rowKind: 'ship', label: 'Fighter', count: 2, amount: 2 }],
      },
      healing: {
        total: 1,
        rows: [{ rowKind: 'ship', label: 'Defender', count: 1, amount: 1 }],
      },
    },
  };
  const presentation = base(
    { kind: 'idle' },
    'build.drawing',
    'player',
    false,
    {
      activePreviewCandidate: null,
      requesterThisTurn,
      lastTurn: {
        turnNumber: 3,
        me: {
          damage: { total: 9, rows: [] },
          healing: { total: 4, rows: [] },
        },
        opponent: {
          damage: { total: 7, rows: [] },
          healing: { total: 3, rows: [] },
        },
      },
    },
  );
  assert(
    presentation.me.damage.current.state === 'value' &&
      presentation.me.damage.current.total === 2 &&
      presentation.me.damage.current.source === 'turn_start_baseline' &&
      presentation.me.damage.current.rows[0]?.label === 'Fighter',
  );
  assert(
    presentation.me.healing.current.state === 'value' &&
      presentation.me.healing.current.total === 1 &&
      presentation.me.healing.current.rows[0]?.label === 'Defender',
  );
  assert(
    presentation.me.damage.last.state === 'value' &&
      presentation.me.damage.last.total === 9,
  );
  assert(presentation.opponent.damage.current.state === 'concealed');

  const spectator = base(
    { kind: 'idle' },
    'build.drawing',
    'spectator',
    false,
    { requesterThisTurn, activePreviewCandidate: null },
  );
  assert(spectator.me.damage.current.state === 'concealed');
  assert(spectator.opponent.damage.current.state === 'concealed');
});

Deno.test('calculated baseline zero and unavailable fallback remain distinct', () => {
  const calculatedZero = base(
    { kind: 'idle' },
    'build.drawing',
    'player',
    false,
    {
      activePreviewCandidate: null,
      requesterThisTurn: {
        committedProjection: null,
        turnStartProjection: {
          status: 'estimated',
          damage: { total: 0, rows: [] },
          healing: { total: 0, rows: [] },
        },
      },
    },
  );
  assert(
    calculatedZero.me.damage.current.state === 'zero' &&
      calculatedZero.me.damage.current.source === 'turn_start_baseline',
  );

  const unavailable = base(
    { kind: 'idle' },
    'build.drawing',
    'player',
    false,
    {
      activePreviewCandidate: null,
      requesterThisTurn: {
        committedProjection: null,
        turnStartProjection: {
          status: 'unavailable',
          reason: 'drawing_snapshot_unavailable',
        },
      },
    },
  );
  assert(unavailable.me.damage.current.state === 'unavailable');
  if (unavailable.me.damage.current.state === 'unavailable') {
    assert(
      unavailable.me.damage.current.reason === 'drawing_snapshot_unavailable',
    );
  }
});

Deno.test('turn-start baseline is retained while pending and replaced atomically by fresher projections', () => {
  const baseline = base(
    { kind: 'idle' },
    'build.drawing',
    'player',
    false,
    {
      activePreviewCandidate: null,
      requesterThisTurn: {
        committedProjection: null,
        turnStartProjection: {
          status: 'estimated',
          damage: {
            total: 2,
            rows: [{ rowKind: 'ship', label: 'Baseline Fighter', amount: 2 }],
          },
          healing: { total: 0, rows: [] },
        },
      },
    },
  );
  const previousPresentation = { gameId: 'game-1', presentation: baseline };
  const input = previewCandidate({ draft: { builds: [] } });
  const candidate = schedulerCandidate(input);
  const pending = base(
    { kind: 'pending', candidate },
    'build.drawing',
    'player',
    false,
    {
      localDraft: { builds: [] },
      activePreviewCandidate: input,
      requesterThisTurn: {
        committedProjection: null,
        turnStartProjection: null,
      },
      previousPresentation,
    },
  );
  assert(pending.me.damage.current === baseline.me.damage.current);

  const preview = base({
    kind: 'estimated',
    candidate,
    estimate: {
      status: 'estimated',
      requestToken: candidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'preview', draftKey: 'empty',
      },
      playerId: 'p1',
      damage: {
        total: 5,
        rows: [{ rowKind: 'ship', label: 'Preview Fighter', amount: 5 }],
      },
      healing: { total: 1, rows: [] },
      build: {
        lines: [], skipped: [],
        remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  }, 'build.drawing', 'player', false, {
    localDraft: { builds: [] },
    activePreviewCandidate: input,
    previousPresentation,
  });
  assert(
    preview.me.damage.current.state === 'value' &&
      preview.me.damage.current.total === 5 &&
      preview.me.damage.current.source === 'estimated' &&
      preview.me.damage.current.rows[0]?.label === 'Preview Fighter',
  );

  const committed = base(
    { kind: 'idle' },
    'build.drawing',
    'player',
    false,
    {
      activePreviewCandidate: null,
      previousPresentation,
      requesterThisTurn: {
        turnStartProjection: null,
        committedProjection: {
          status: 'estimated',
          damage: {
            total: 7,
            rows: [{ rowKind: 'ship', label: 'Committed Fighter', amount: 7 }],
          },
          healing: { total: 2, rows: [] },
        },
      },
    },
  );
  assert(
    committed.me.damage.current.state === 'value' &&
      committed.me.damage.current.total === 7 &&
      committed.me.damage.current.source === 'estimated' &&
      committed.me.damage.current.rows[0]?.label === 'Committed Fighter',
  );
});

Deno.test('local chronology places a captured row between clicks and a later captured group takes its slot', () => {
  const draft = {
    builds: [{ shipDefId: 'DEF', count: 1 }, { shipDefId: 'FIG', count: 1 }],
    buildGroupOrder: [
      { shipDefId: 'DEF', afterCaptureSequence: 2 },
      { shipDefId: 'FIG', afterCaptureSequence: 1 },
    ],
  };
  const local = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    localDraft: draft,
    activePreviewCandidate: previewCandidate({ draft }),
    requesterThisTurn: {
      captureSequence: 2,
      ownBuildCaptureIdentity: 'capture-2',
      capturedBuildLines: [],
      capturedBuildRows: [{
        line: 'KNO rerolled 2 -> 5', groupKey: 'action:1',
        appearanceAnchor: 2, appearanceRank: 0, kind: 'action',
      }],
      committedProjection: null,
    },
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 4 },
      battleLog: {
        turnNumber: 4, diceValue: 3,
        buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
        concealedBuildPlayerIds: ['p2'],
      },
      estimatesByPlayerId: {},
    },
  });
  const localCard = mapBattleLogThisTurn(local);
  assert(localCard !== null);
  assert(
    JSON.stringify(lineText(localCard.me.buildLines)) ===
      JSON.stringify(['DEF', 'KNO rerolled 2 -> 5', 'FIG']),
    'captured row did not remain between its surrounding local clicks',
  );

  const settledCandidate = schedulerCandidate(previewCandidate({
    draft,
    ownBuildCaptureIdentity: 'capture-3',
  }));
  const settled = base({
    kind: 'estimated',
    candidate: settledCandidate,
    estimate: {
      status: 'estimated', requestToken: settledCandidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route', draftKey: 'ordered', ownBuildCaptureIdentity: 'capture-3',
      },
      playerId: 'p1', damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] },
      build: {
        lines: ['1 x DEF', '1 x FIG (DRE)', 'KNO rerolled 2 -> 5', '1 x FIG'],
        skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  }, 'build.drawing', 'player', false, {
    localDraft: draft,
    activePreviewCandidate: previewCandidate({ draft, ownBuildCaptureIdentity: 'capture-3' }),
  });
  const settledCard = mapBattleLogThisTurn(settled);
  assert(settledCard !== null);
  assert(
    JSON.stringify(lineText(settledCard.me.buildLines)) ===
      JSON.stringify(['DEF', 'FIG (DRE)', 'KNO rerolled 2 -> 5', 'FIG']),
    'complete preview reordered existing groups when production was captured',
  );
});

Deno.test('ZEN keeps its produced ANT row through local, preview, frozen, Reveal, and archive handoffs', () => {
  const draft = {
    builds: [
      { shipDefId: 'ANT', count: 1 },
      { shipDefId: 'ZEN', count: 1 },
    ],
    buildGroupOrder: [{ shipDefId: 'ZEN', afterCaptureSequence: 0 }],
  };
  const candidateInput = previewCandidate({
    draft,
    ownBuildCaptureIdentity: 'capture-zen',
  });
  const candidate = schedulerCandidate(candidateInput);
  const publicDrawing = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
      concealedBuildPlayerIds: ['p2'],
    },
    estimatesByPlayerId: {},
  };
  const requesterDrawing = {
    captureSequence: 0,
    ownBuildCaptureIdentity: 'capture-zen',
    capturedBuildLines: [], capturedBuildRows: [], committedProjection: null,
  };
  const drawingOverrides = {
    localDraft: draft,
    activePreviewCandidate: candidateInput,
    publicThisTurn: publicDrawing,
    requesterThisTurn: requesterDrawing,
  };
  const ownLines = (presentation: ReturnType<typeof buildThisTurnPresentation>) => {
    const card = mapBattleLogThisTurn(presentation);
    assert(card !== null);
    return lineText(card.me.buildLines);
  };
  const expected = ['ANT (ZEN)', 'ZEN'];

  assert(JSON.stringify(ownLines(base({ kind: 'idle' }, 'build.drawing', 'player', false, drawingOverrides))) === JSON.stringify(expected));
  assert(JSON.stringify(ownLines(base({ kind: 'pending', candidate }, 'build.drawing', 'player', false, drawingOverrides))) === JSON.stringify(expected));

  const settledPreview: CurrentTurnPreviewState = {
    kind: 'estimated',
    candidate,
    estimate: {
      status: 'estimated', requestToken: candidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route', draftKey: 'zen',
        ownBuildCaptureIdentity: 'capture-zen',
      },
      playerId: 'p1', damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] },
      build: {
        lines: ['1 x ANT (ZEN)', '1 x ZEN'],
        skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  };
  assert(JSON.stringify(ownLines(base(settledPreview, 'build.drawing', 'player', false, drawingOverrides))) === JSON.stringify(expected));
  assert(JSON.stringify(ownLines(base({ kind: 'pending', candidate }, 'build.drawing', 'player', false, {
    ...drawingOverrides,
    acceptedDraft: draft,
  }))) === JSON.stringify(expected));
  assert(JSON.stringify(ownLines(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    ...drawingOverrides,
    requesterThisTurn: {
      ...requesterDrawing,
      committedProjection: {
        status: 'estimated',
        build: { lines: ['1 x ANT (ZEN)', '1 x ZEN'] },
      },
    },
  }))) === JSON.stringify(expected));

  const publicReveal = {
    ...publicDrawing,
    battleLog: {
      ...publicDrawing.battleLog,
      buildLinesByPlayerId: { p1: ['1 x ANT (ZEN)', '1 x ZEN'], p2: [] },
      concealedBuildPlayerIds: [],
    },
  };
  assert(JSON.stringify(ownLines(base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: publicReveal,
  }))) === JSON.stringify(expected));

  const history: any = historyFor(4);
  history.turns[0].buildLinesByPlayerId.p1 = ['1 x ANT (ZEN)', '1 x ZEN'];
  const archived = mapBattleLogTurns({
    battleLogHistory: history, thisTurn: null,
    localPlayerId: 'p1', localPlayerName: 'One',
    opponentPlayerId: 'p2', opponentName: 'Two',
  });
  assert(JSON.stringify(lineText(archived.battleLogTurns[0].me.buildLines)) === JSON.stringify(expected));
});

Deno.test('OXI conversion followed by OXF stays newest-first through every handoff', () => {
  const initialDraft = {
    builds: [],
    buildGroupOrder: [
      { shipDefId: 'OXI', sourceShipDefId: 'EVO' as const, afterCaptureSequence: 0 },
    ],
    evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'oxite' as const }],
  };
  const nextDraft = {
    builds: [{ shipDefId: 'OXF', count: 1 }],
    buildGroupOrder: [
      { shipDefId: 'OXF', afterCaptureSequence: 0 },
      { shipDefId: 'OXI', sourceShipDefId: 'EVO' as const, afterCaptureSequence: 0 },
    ],
    evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'oxite' as const }],
  };
  const conversions = [{ sourceKey: 'evo-1', shipDefId: 'OXI' as const }];
  const publicDrawing = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
      concealedBuildPlayerIds: ['p2'],
    },
    estimatesByPlayerId: {},
  };
  const requesterDrawing = {
    captureSequence: 0,
    ownBuildCaptureIdentity: 'capture-evo',
    capturedBuildLines: [], capturedBuildRows: [], committedProjection: null,
  };
  const ownLines = (presentation: ReturnType<typeof buildThisTurnPresentation>) => {
    const card = mapBattleLogThisTurn(presentation);
    assert(card !== null);
    return lineText(card.me.buildLines);
  };

  const initialInput = previewCandidate({
    draft: initialDraft,
    ownBuildCaptureIdentity: 'capture-evo',
  });
  const initialCandidate = schedulerCandidate(initialInput);
  const initialOverrides = {
    localDraft: initialDraft,
    localEvolverConversions: conversions,
    activePreviewCandidate: initialInput,
    publicThisTurn: publicDrawing,
    requesterThisTurn: requesterDrawing,
  };
  assert(JSON.stringify(ownLines(base({ kind: 'pending', candidate: initialCandidate }, 'build.drawing', 'player', false, initialOverrides))) === JSON.stringify(['OXI (EVO)']));

  const initialSettled: CurrentTurnPreviewState = {
    kind: 'estimated', candidate: initialCandidate,
    estimate: {
      status: 'estimated', requestToken: initialCandidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route',
        draftKey: 'evo-initial',
        ownBuildCaptureIdentity: 'capture-evo',
      },
      playerId: 'p1', damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] },
      build: {
        lines: ['1 x OXI (EVO)'], skipped: [],
        remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  };
  assert(JSON.stringify(ownLines(base(initialSettled, 'build.drawing', 'player', false, initialOverrides))) === JSON.stringify(['OXI (EVO)']));

  const nextInput = previewCandidate({
    draft: nextDraft,
    ownBuildCaptureIdentity: 'capture-evo',
  });
  const nextCandidate = schedulerCandidate(nextInput, 2);
  const nextOverrides = {
    ...initialOverrides,
    localDraft: nextDraft,
    activePreviewCandidate: nextInput,
  };
  const expected = ['OXF', 'OXI (EVO)'];
  assert(JSON.stringify(ownLines(base({ kind: 'idle' }, 'build.drawing', 'player', false, nextOverrides))) === JSON.stringify(expected));
  assert(JSON.stringify(ownLines(base({ kind: 'pending', candidate: nextCandidate }, 'build.drawing', 'player', false, nextOverrides))) === JSON.stringify(expected));

  const nextSettled: CurrentTurnPreviewState = {
    kind: 'estimated', candidate: nextCandidate,
    estimate: {
      ...initialSettled.estimate,
      requestToken: nextCandidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route',
        draftKey: 'evo-next',
        ownBuildCaptureIdentity: 'capture-evo',
      },
      build: {
        lines: ['1 x OXF', '1 x OXI (EVO)'], skipped: [],
        remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  };
  assert(JSON.stringify(ownLines(base(nextSettled, 'build.drawing', 'player', false, nextOverrides))) === JSON.stringify(expected));
  assert(JSON.stringify(ownLines(base({ kind: 'pending', candidate: nextCandidate }, 'build.drawing', 'player', false, {
    ...nextOverrides,
    acceptedDraft: nextDraft,
  }))) === JSON.stringify(expected));
  assert(JSON.stringify(ownLines(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    ...nextOverrides,
    requesterThisTurn: {
      ...requesterDrawing,
      committedProjection: {
        status: 'estimated',
        build: { lines: ['1 x OXF', '1 x OXI (EVO)'] },
      },
    },
  }))) === JSON.stringify(expected));

  const publicReveal = {
    ...publicDrawing,
    battleLog: {
      ...publicDrawing.battleLog,
      buildLinesByPlayerId: { p1: ['1 x OXF', '1 x OXI (EVO)'], p2: [] },
      concealedBuildPlayerIds: [],
    },
  };
  const reveal = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: publicReveal,
  });
  assert(JSON.stringify(ownLines(reveal)) === JSON.stringify(expected));

  const snapshot = buildResolvedThisTurnSnapshot({
    gameId: 'game-1', resolvedTurnNumber: 4, isTerminalTurn: false,
    mePlayerId: 'p1', opponentPlayerId: 'p2', previous: reveal,
    actualMe: { damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] } },
    actualOpponent: { damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] } },
  });
  const held = base({ kind: 'idle' }, 'battle.end_of_turn_resolution', 'player', false, {
    resolutionSnapshot: snapshot,
    archiveRecovery: { turnNumber: 4, state: 'pending' },
  });
  assert(JSON.stringify(ownLines(held)) === JSON.stringify(expected));

  const history: any = historyFor(4);
  history.turns[0].buildLinesByPlayerId.p1 = ['1 x OXF', '1 x OXI (EVO)'];
  const archived = mapBattleLogTurns({
    battleLogHistory: history, thisTurn: null,
    localPlayerId: 'p1', localPlayerName: 'One',
    opponentPlayerId: 'p2', opponentName: 'Two',
  });
  assert(JSON.stringify(lineText(archived.battleLogTurns[0].me.buildLines)) === JSON.stringify(expected));
});

Deno.test('AST conversion followed by ASF stays newest-first through every handoff', () => {
  const draft = {
    builds: [{ shipDefId: 'ASF', count: 1 }],
    buildGroupOrder: [
      { shipDefId: 'ASF', afterCaptureSequence: 0 },
      { shipDefId: 'AST', sourceShipDefId: 'EVO' as const, afterCaptureSequence: 0 },
    ],
    evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'asterite' as const }],
  };
  const conversions = [{ sourceKey: 'evo-1', shipDefId: 'AST' as const }];
  const input = previewCandidate({ draft, ownBuildCaptureIdentity: 'capture-ast' });
  const candidate = schedulerCandidate(input);
  const publicDrawing = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
      concealedBuildPlayerIds: ['p2'],
    },
    estimatesByPlayerId: {},
  };
  const requesterDrawing = {
    captureSequence: 0, ownBuildCaptureIdentity: 'capture-ast',
    capturedBuildLines: [], capturedBuildRows: [], committedProjection: null,
  };
  const overrides = {
    localDraft: draft,
    localEvolverConversions: conversions,
    activePreviewCandidate: input,
    publicThisTurn: publicDrawing,
    requesterThisTurn: requesterDrawing,
  };
  const expected = ['ASF', 'AST (EVO)'];
  const ownLines = (presentation: ReturnType<typeof buildThisTurnPresentation>) => {
    const card = mapBattleLogThisTurn(presentation);
    assert(card !== null);
    return lineText(card.me.buildLines);
  };
  const assertExpected = (presentation: ReturnType<typeof buildThisTurnPresentation>) => {
    assert(JSON.stringify(ownLines(presentation)) === JSON.stringify(expected));
  };

  assertExpected(base({ kind: 'idle' }, 'build.drawing', 'player', false, overrides));
  assertExpected(base({ kind: 'pending', candidate }, 'build.drawing', 'player', false, overrides));
  const settled: CurrentTurnPreviewState = {
    kind: 'estimated', candidate,
    estimate: {
      status: 'estimated', requestToken: candidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route', draftKey: 'ast',
        ownBuildCaptureIdentity: 'capture-ast',
      },
      playerId: 'p1', damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] },
      build: {
        lines: ['1 x ASF', '1 x AST (EVO)'], skipped: [],
        remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  };
  assertExpected(base(settled, 'build.drawing', 'player', false, overrides));
  assertExpected(base({ kind: 'pending', candidate }, 'build.drawing', 'player', false, {
    ...overrides, acceptedDraft: draft,
  }));
  assertExpected(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    ...overrides,
    requesterThisTurn: {
      ...requesterDrawing,
      committedProjection: {
        status: 'estimated', build: { lines: ['1 x ASF', '1 x AST (EVO)'] },
      },
    },
  }));

  const publicReveal = {
    ...publicDrawing,
    battleLog: {
      ...publicDrawing.battleLog,
      buildLinesByPlayerId: { p1: ['1 x ASF', '1 x AST (EVO)'], p2: [] },
      concealedBuildPlayerIds: [],
    },
  };
  const reveal = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: publicReveal,
  });
  assertExpected(reveal);
  const snapshot = buildResolvedThisTurnSnapshot({
    gameId: 'game-1', resolvedTurnNumber: 4, isTerminalTurn: false,
    mePlayerId: 'p1', opponentPlayerId: 'p2', previous: reveal,
    actualMe: { damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] } },
    actualOpponent: { damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] } },
  });
  assertExpected(base({ kind: 'idle' }, 'battle.end_of_turn_resolution', 'player', false, {
    resolutionSnapshot: snapshot,
    archiveRecovery: { turnNumber: 4, state: 'pending' },
  }));

  const history: any = historyFor(4);
  history.turns[0].buildLinesByPlayerId.p1 = ['1 x ASF', '1 x AST (EVO)'];
  const archived = mapBattleLogTurns({
    battleLogHistory: history, thisTurn: null,
    localPlayerId: 'p1', localPlayerName: 'One',
    opponentPlayerId: 'p2', opponentName: 'Two',
  });
  assert(JSON.stringify(lineText(archived.battleLogTurns[0].me.buildLines)) === JSON.stringify(expected));
});

Deno.test('EVO and face rows follow observed chronology without category sorting', () => {
  const read = (draft: any) => {
    const card = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
      localDraft: draft,
      localEvolverConversions: [{ sourceKey: 'evo-1', shipDefId: 'OXI' as const }],
      activePreviewCandidate: previewCandidate({ draft }),
      requesterThisTurn: {
        captureSequence: 0, capturedBuildLines: [], capturedBuildRows: [],
        committedProjection: null,
      },
      publicThisTurn: {
        identity: { gameId: 'game-1', turnNumber: 4 },
        battleLog: {
          turnNumber: 4, diceValue: 3,
          buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
          concealedBuildPlayerIds: ['p2'],
        },
        estimatesByPlayerId: {},
      },
    }));
    assert(card !== null);
    return lineText(card.me.buildLines);
  };
  const shared = {
    builds: [{ shipDefId: 'FIG', count: 1 }, { shipDefId: 'OXF', count: 1 }],
    evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'oxite' as const }],
  };
  assert(JSON.stringify(read({
    builds: [{ shipDefId: 'FIG', count: 1 }],
    evolverChoices: shared.evolverChoices,
    buildGroupOrder: [
      { shipDefId: 'FIG', afterCaptureSequence: 0 },
      { shipDefId: 'OXI', sourceShipDefId: 'EVO', afterCaptureSequence: 0 },
    ],
  })) === JSON.stringify(['FIG', 'OXI (EVO)']));
  assert(JSON.stringify(read({
    ...shared,
    buildGroupOrder: [
      { shipDefId: 'OXF', afterCaptureSequence: 0 },
      { shipDefId: 'FIG', afterCaptureSequence: 0 },
      { shipDefId: 'OXI', sourceShipDefId: 'EVO', afterCaptureSequence: 0 },
    ],
  })) === JSON.stringify(['OXF', 'FIG', 'OXI (EVO)']));
  assert(JSON.stringify(read({
    ...shared,
    buildGroupOrder: [
      { shipDefId: 'OXI', sourceShipDefId: 'EVO', afterCaptureSequence: 0 },
      { shipDefId: 'OXF', afterCaptureSequence: 0 },
      { shipDefId: 'FIG', afterCaptureSequence: 0 },
    ],
  })) === JSON.stringify(['OXI (EVO)', 'OXF', 'FIG']));
});

Deno.test('EVO local groups update counts and clear changed or invalid conversions', () => {
  const draft = {
    builds: [],
    buildGroupOrder: [
      { shipDefId: 'AST', sourceShipDefId: 'EVO' as const, afterCaptureSequence: 0 },
      { shipDefId: 'OXI', sourceShipDefId: 'EVO' as const, afterCaptureSequence: 0 },
    ],
    evolverChoices: [
      { sourceKey: 'evo-1', choiceId: 'oxite' as const },
      { sourceKey: 'evo-2', choiceId: 'oxite' as const },
      { sourceKey: 'evo-3', choiceId: 'asterite' as const },
    ],
  };
  const overrides = {
    localDraft: draft,
    activePreviewCandidate: previewCandidate({ draft }),
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 4 },
      battleLog: {
        turnNumber: 4, diceValue: 3,
        buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
        concealedBuildPlayerIds: ['p2'],
      },
      estimatesByPlayerId: {},
    },
    requesterThisTurn: {
      captureSequence: 0, ownBuildCaptureIdentity: 'capture-evo',
      capturedBuildLines: [], capturedBuildRows: [], committedProjection: null,
    },
  };
  const read = (localEvolverConversions: Array<{ sourceKey: string; shipDefId: 'OXI' | 'AST' }>) => {
    const card = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
      ...overrides,
      localEvolverConversions,
    }));
    assert(card !== null);
    return lineText(card.me.buildLines);
  };

  assert(JSON.stringify(read([
    { sourceKey: 'evo-1', shipDefId: 'OXI' },
    { sourceKey: 'evo-2', shipDefId: 'OXI' },
    { sourceKey: 'evo-3', shipDefId: 'AST' },
  ])) === JSON.stringify(['AST (EVO)', '2 x OXI (2 EVO)']));
  assert(JSON.stringify(read([
    { sourceKey: 'evo-1', shipDefId: 'OXI' },
    { sourceKey: 'evo-3', shipDefId: 'AST' },
  ])) === JSON.stringify(['AST (EVO)', 'OXI (EVO)']));
  assert(JSON.stringify(read([])) === JSON.stringify([]));

  const selectedDraft = {
    builds: [],
    evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'oxite' as const }],
  };
  const selectedInput = previewCandidate({ draft: selectedDraft });
  const selectedCandidate = schedulerCandidate(selectedInput);
  const selectedPreview: CurrentTurnPreviewState = {
    kind: 'estimated', candidate: selectedCandidate,
    estimate: {
      status: 'estimated', requestToken: selectedCandidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route', draftKey: 'selected',
      },
      playerId: 'p1', damage: { total: 0, rows: [] }, healing: { total: 0, rows: [] },
      build: {
        lines: ['1 x OXI (EVO)'], skipped: [],
        remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  };
  const holdDraft = {
    builds: [],
    evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'hold' as const }],
  };
  const holdCard = mapBattleLogThisTurn(base(selectedPreview, 'build.drawing', 'player', false, {
    ...overrides,
    localDraft: holdDraft,
    activePreviewCandidate: previewCandidate({ draft: holdDraft }),
    localEvolverConversions: [],
  }));
  assert(holdCard !== null);
  assert(JSON.stringify(lineText(holdCard.me.buildLines)) === JSON.stringify([]));

  const lostXenCard = mapBattleLogThisTurn(base(selectedPreview, 'build.drawing', 'player', false, {
    ...overrides,
    localDraft: selectedDraft,
    activePreviewCandidate: previewCandidate({
      draft: selectedDraft,
      safeContextFingerprint: 'after-xen-loss',
    }),
    localEvolverConversions: [],
  }));
  assert(lostXenCard !== null);
  assert(JSON.stringify(lineText(lostXenCard.me.buildLines)) === JSON.stringify([]));
});

Deno.test('ZEN provisional rows group multiples and keep separately paid ANT manual', () => {
  const cases = [
    {
      draft: {
        builds: [{ shipDefId: 'ANT', count: 2 }, { shipDefId: 'ZEN', count: 2 }],
        buildGroupOrder: [{ shipDefId: 'ZEN', afterCaptureSequence: 0 }],
      },
      expected: ['2 x ANT (2 ZEN)', '2 x ZEN'],
    },
    {
      draft: {
        builds: [{ shipDefId: 'ANT', count: 2 }, { shipDefId: 'ZEN', count: 1 }],
        buildGroupOrder: [
          { shipDefId: 'ANT', afterCaptureSequence: 0 },
          { shipDefId: 'ZEN', afterCaptureSequence: 0 },
        ],
      },
      expected: ['ANT', 'ANT (ZEN)', 'ZEN'],
    },
  ];
  for (const testCase of cases) {
    const presentation = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
      localDraft: testCase.draft,
      activePreviewCandidate: previewCandidate({ draft: testCase.draft }),
      publicThisTurn: {
        identity: { gameId: 'game-1', turnNumber: 4 },
        battleLog: {
          turnNumber: 4, diceValue: 3,
          buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
          concealedBuildPlayerIds: ['p2'],
        },
        estimatesByPlayerId: {},
      },
      requesterThisTurn: {
        captureSequence: 0, ownBuildCaptureIdentity: 'capture-zen',
        capturedBuildLines: [], capturedBuildRows: [], committedProjection: null,
      },
    });
    const card = mapBattleLogThisTurn(presentation);
    assert(card !== null);
    assert(JSON.stringify(lineText(card.me.buildLines)) === JSON.stringify(testCase.expected));
  }
});

Deno.test('rows and metrics reject stale preview identity before pending publishes', () => {
  const originalInput = previewCandidate();
  const original = schedulerCandidate(originalInput);
  const stalePreview: CurrentTurnPreviewState = {
    kind: 'estimated',
    candidate: original,
    estimate: {
      status: 'estimated', requestToken: original.requestToken,
      identity: { gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing', sourceContextKey: 'route', draftKey: 'draft' },
      playerId: 'p1', damage: { total: 9, rows: [] }, healing: { total: 2, rows: [] },
      build: { lines: ['canonical old draft'], skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0 },
    },
  };
  const cases: Array<{ label: string; overrides: Record<string, any> }> = [
    {
      label: 'draft edit',
      overrides: {
        localDraft: { builds: [{ shipDefId: 'FIG', count: 2 }] },
        activePreviewCandidate: previewCandidate({ draft: { builds: [{ shipDefId: 'FIG', count: 2 }] } }),
      },
    },
    {
      label: 'safe context',
      overrides: { activePreviewCandidate: previewCandidate({ safeContextFingerprint: 'safe-new' }) },
    },
    {
      label: 'turn',
      overrides: {
        turnNumber: 5,
        activePreviewCandidate: previewCandidate({ turnNumber: 5 }),
      },
    },
    {
      label: 'player',
      overrides: {
        mePlayerId: 'p9',
        activePreviewCandidate: previewCandidate({ playerId: 'p9' }),
      },
    },
    {
      label: 'game',
      overrides: {
        gameId: 'game-2',
        activePreviewCandidate: previewCandidate({ gameId: 'game-2' }),
      },
    },
  ];
  for (const testCase of cases) {
    const vm = base(stalePreview, 'build.drawing', 'player', false, testCase.overrides);
    assert(vm.me.damage.current.state === 'pending', `${testCase.label} reused stale metrics`);
    assert(
      !vm.liveLog?.me.buildRowUnits.some((unit) => unit.source === 'canonical_preview'),
      `${testCase.label} reused stale canonical rows`,
    );
  }
});

Deno.test('cached preview identity is valid even when response token belongs to its old generation', () => {
  const input = previewCandidate();
  const candidate = schedulerCandidate(input, 3);
  const vm = base({
    kind: 'estimated', candidate,
    estimate: {
      status: 'estimated', requestToken: '4.1',
      identity: { gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing', sourceContextKey: 'route', draftKey: 'draft' },
      playerId: 'p1', damage: { total: 4, rows: [] }, healing: { total: 0, rows: [] },
      build: { lines: ['cached canonical'], skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0 },
    },
  });
  assert(vm.me.damage.current.state === 'value');
  assert(vm.liveLog?.me.buildRowUnits.some((unit) => unit.source === 'canonical_preview'));
});

Deno.test('same-turn pending handoffs retain the complete latest safe metric', () => {
  const input = previewCandidate();
  const candidate = schedulerCandidate(input);
  const previous = base({
    kind: 'estimated', candidate,
    estimate: {
      status: 'estimated', requestToken: candidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route', draftKey: 'draft',
      },
      playerId: 'p1',
      damage: {
        total: 6,
        rows: [{ rowKind: 'ship', label: 'Fighter', count: 3, amount: 6 }],
      },
      healing: { total: 2, rows: [] },
      build: {
        lines: ['1 x FIG'], skipped: [],
        remainingOrdinaryLines: 0, remainingJoiningLines: 0,
      },
    },
  });
  const previousEntry = { gameId: 'game-1', presentation: previous };
  const nextDraft = { builds: [{ shipDefId: 'FIG', count: 2 }] };
  const nextInput = previewCandidate({ draft: nextDraft });
  const pendingDraft = base({
    kind: 'pending',
    candidate: schedulerCandidate(nextInput, 2),
  }, 'build.drawing', 'player', false, {
    localDraft: nextDraft,
    activePreviewCandidate: nextInput,
    previousPresentation: previousEntry,
  });
  const submissionHandoff = base({
    kind: 'paused', reason: 'submission_accepted', candidate: null,
  }, 'build.drawing', 'player', false, {
    activePreviewCandidate: null,
    requesterThisTurn: null,
    previousPresentation: previousEntry,
  });
  const revealHandoff = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    previousPresentation: previousEntry,
  });
  const pollingHandoff = base({ kind: 'idle' }, 'battle.charge_declaration', 'player', false, {
    previousPresentation: previousEntry,
    chargeDeclarationState: { kind: 'awaiting_recovery' },
  });

  for (const presentation of [
    pendingDraft,
    submissionHandoff,
    revealHandoff,
  ]) {
    assert(
      presentation.me.damage.current === previous.me.damage.current,
      'retained metric lost its total, rows, or source',
    );
    assert(
      presentation.me.healing.current === previous.me.healing.current,
      'retention was not metric-complete',
    );
  }
  assert(pollingHandoff.me.damage.current.state === 'pending');
  assert(pollingHandoff.me.healing.current.state === 'pending');
});

Deno.test('fresh metrics replace retention without leaking across game, turn, player, or metric', () => {
  const input = previewCandidate();
  const candidate = schedulerCandidate(input);
  const previous = base({
    kind: 'estimated', candidate,
    estimate: {
      status: 'estimated', requestToken: candidate.requestToken,
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing',
        sourceContextKey: 'route', draftKey: 'draft',
      },
      playerId: 'p1', damage: { total: 6, rows: [] }, healing: { total: 2, rows: [] },
      build: { lines: [], skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0 },
    },
  });
  const previousEntry = { gameId: 'game-1', presentation: previous };
  const publicBase = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: {}, battleLinesByPlayerId: {}, concealedBuildPlayerIds: [],
    },
  };
  const fresh = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    previousPresentation: previousEntry,
    publicThisTurn: {
      ...publicBase,
      estimatesByPlayerId: {
        p1: {
          status: 'estimated',
          damage: { total: 9, rows: [] },
          healing: { total: 4, rows: [] },
        },
      },
    },
  });
  assert(fresh.me.damage.current.state === 'value' && fresh.me.damage.current.total === 9);

  const wrongGame = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    previousPresentation: { gameId: 'game-2', presentation: previous },
  });
  assert(wrongGame.me.damage.current.state === 'pending');

  const wrongTurn = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    turnNumber: 5,
    activePreviewCandidate: previewCandidate({ turnNumber: 5 }),
    previousPresentation: previousEntry,
    lastTurn: {
      turnNumber: 4,
      me: { damage: { total: 7, rows: [] }, healing: { total: 1, rows: [] } },
      opponent: { damage: { total: 3, rows: [] }, healing: { total: 0, rows: [] } },
    },
  });
  assert(wrongTurn.me.damage.current.state === 'pending');
  assert(wrongTurn.me.damage.last.state === 'value' && wrongTurn.me.damage.last.total === 7);

  const wrongPlayer = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    mePlayerId: 'p9',
    activePreviewCandidate: previewCandidate({ playerId: 'p9' }),
    previousPresentation: previousEntry,
  });
  assert(wrongPlayer.me.damage.current.state === 'pending');

  const damageOnlyPrevious = {
    ...previous,
    me: {
      ...previous.me,
      healing: {
        ...previous.me.healing,
        current: { state: 'pending' as const, turnNumber: 4 },
      },
    },
  };
  const metricScoped = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    previousPresentation: { gameId: 'game-1', presentation: damageOnlyPrevious },
  });
  assert(metricScoped.me.damage.current.state === 'value');
  assert(metricScoped.me.healing.current.state === 'pending');
});

Deno.test('concealment and unresolved terminal state override retained current values', () => {
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: {}, battleLinesByPlayerId: {}, concealedBuildPlayerIds: [],
    },
    estimatesByPlayerId: {
      p1: { status: 'estimated', damage: { total: 6, rows: [] }, healing: { total: 2, rows: [] } },
      p2: { status: 'estimated', damage: { total: 5, rows: [] }, healing: { total: 1, rows: [] } },
    },
  };
  const previous = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn,
  });
  const previousEntry = { gameId: 'game-1', presentation: previous };
  const concealed = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    previousPresentation: previousEntry,
  });
  assert(concealed.opponent.damage.current.state === 'concealed');

  const terminal = base({ kind: 'idle' }, 'game.finished', 'player', true, {
    previousPresentation: previousEntry,
  });
  assert(terminal.me.damage.current.state === 'unavailable');
  assert(terminal.opponent.damage.current.state === 'unavailable');
});

Deno.test('identical empty draft does not cross a turn boundary', () => {
  const emptyDraft = { builds: [] };
  const oldInput = previewCandidate({ turnNumber: 4, draft: emptyDraft });
  const oldCandidate = schedulerCandidate(oldInput);
  const vm = base({
    kind: 'estimated',
    candidate: oldCandidate,
    estimate: {
      status: 'estimated', requestToken: oldCandidate.requestToken,
      identity: { gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing', sourceContextKey: 'route', draftKey: 'empty' },
      playerId: 'p1', damage: { total: 5, rows: [] }, healing: { total: 0, rows: [] },
      build: { lines: [], skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0 },
    },
  }, 'build.drawing', 'player', false, {
    turnNumber: 5,
    localDraft: emptyDraft,
    activePreviewCandidate: previewCandidate({ turnNumber: 5, draft: emptyDraft }),
  });
  assert(vm.me.damage.current.state === 'pending');
});

Deno.test('authoritative unavailable and privacy frozen statuses remain explicit', () => {
  const publicBase = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3, buildLinesByPlayerId: {}, battleLinesByPlayerId: {}, concealedBuildPlayerIds: [],
    },
  };
  const unavailable = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: {
      ...publicBase,
      estimatesByPlayerId: {
        p1: { status: 'unavailable', reason: 'turn_already_resolved' },
        p2: { status: 'estimated', damage: { total: 1, rows: [] }, healing: { total: 0, rows: [] } },
      },
    },
  });
  assert(unavailable.me.damage.current.state === 'unavailable');
  if (unavailable.me.damage.current.state === 'unavailable') {
    assert(unavailable.me.damage.current.reason === 'turn_already_resolved');
  }
  assert(unavailable.opponent.damage.current.state === 'value');

  const bothUnavailable = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: {
      ...publicBase,
      estimatesByPlayerId: {
        p1: { status: 'unavailable', reason: 'unsupported_phase' },
        p2: { status: 'unavailable', reason: 'turn_already_resolved' },
      },
    },
  });
  assert(bothUnavailable.me.healing.current.state === 'unavailable');
  assert(bothUnavailable.opponent.healing.current.state === 'unavailable');

  const frozen = base({ kind: 'idle' }, 'battle.charge_declaration', 'spectator', false, {
    publicThisTurn: {
      ...publicBase,
      estimatesByPlayerId: {
        p1: { status: 'privacy_frozen', damage: { total: 3, rows: [] }, healing: { total: 1, rows: [] } },
        p2: { status: 'privacy_frozen', damage: { total: 2, rows: [] }, healing: { total: 0, rows: [] } },
      },
    },
  });
  assert(frozen.me.damage.current.state === 'value' && frozen.me.damage.current.source === 'privacy_frozen');
  assert(frozen.opponent.damage.current.state === 'value' && frozen.opponent.damage.current.source === 'privacy_frozen');
});

Deno.test('Reveal uses only the authoritative public build projection', () => {
  const reveal = base({ kind: 'idle' }, 'build.reveal');
  const sources = reveal.liveLog?.me.buildRowUnits.map((unit) => unit.source) ?? [];
  assert(JSON.stringify(sources) === JSON.stringify(['public']));
});

Deno.test('live card keeps public concealed rows before the placeholder and actions separate', () => {
  const presentation = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 4 },
      battleLog: {
        turnNumber: 4,
        diceValue: 3,
        buildLinesByPlayerId: {
          p1: [],
          p2: ['CHR rolled 3 3'],
        },
        battleLinesByPlayerId: {
          p1: ['FIG damages DEF'],
          p2: [],
        },
        concealedBuildPlayerIds: ['p2'],
      },
      estimatesByPlayerId: {},
    },
    requesterThisTurn: null,
    localDraft: { builds: [] },
  });
  const card = mapBattleLogThisTurn(presentation);
  assert(card !== null);
  assert(card.showBattleSection, 'public battle action section was omitted');
  assert(card.showBuildSection, 'concealed build section was omitted');
  assert(
    JSON.stringify(lineText(card.opponent.buildLines)) ===
      JSON.stringify(['CHR rolled 3 3', '???']),
    'concealed placeholder did not follow public opponent rows',
  );
  assert(JSON.stringify(lineText(card.me.battleLines)) === JSON.stringify(['FIG damages DEF']));
});

Deno.test('own empty build stays blank until accepted and survives refresh as Saved', () => {
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: { p1: ['CHR rolled 3 3'], p2: ['KNO rerolled 2 -> 3'] },
      battleLinesByPlayerId: {}, concealedBuildPlayerIds: ['p2'],
    },
    estimatesByPlayerId: {},
  };
  const requesterThisTurn = {
    captureSequence: 1,
    ownBuildCaptureIdentity: 'capture-empty',
    capturedBuildLines: [],
    capturedBuildRows: [{
      line: 'CHR rolled 3 3', groupKey: 'action:0',
      appearanceAnchor: 1, appearanceRank: 0, kind: 'action',
    }],
    committedProjection: null,
  };
  const blank = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    publicThisTurn, requesterThisTurn, localDraft: { builds: [] },
  }));
  assert(blank !== null);
  assert(JSON.stringify(lineText(blank.me.buildLines)) === JSON.stringify(['CHR rolled 3 3']));
  assert(!lineText(blank.me.buildLines).includes('???'));

  const accepted = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    publicThisTurn, requesterThisTurn, localDraft: { builds: [] }, acceptedDraft: { builds: [] },
  }));
  assert(accepted !== null);
  assert(JSON.stringify(lineText(accepted.me.buildLines)) === JSON.stringify(['Saved', 'CHR rolled 3 3']));
  assert(accepted.me.buildLines[0]?.variant === 'saved');

  const refreshed = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    publicThisTurn,
    localDraft: { builds: [] },
    requesterThisTurn: {
      ...requesterThisTurn,
      committedProjection: {
        status: 'estimated',
        build: { lines: ['CHR rolled 3 3'] },
      },
    },
  }));
  assert(refreshed !== null);
  assert(JSON.stringify(lineText(refreshed.me.buildLines)) === JSON.stringify(['Saved', 'CHR rolled 3 3']));
});

Deno.test('concealment is orientation-safe for players and hides both spectator sides', () => {
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3,
      buildLinesByPlayerId: { p1: [], p2: [] }, battleLinesByPlayerId: {},
      concealedBuildPlayerIds: ['p1', 'p2'],
    },
    estimatesByPlayerId: {},
  };
  const p2 = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    mePlayerId: 'p2', opponentPlayerId: 'p1', publicThisTurn,
    localDraft: { builds: [] }, requesterThisTurn: null,
  }));
  assert(p2 !== null);
  assert(!lineText(p2.me.buildLines).includes('???'), 'own p2 side was concealed');
  assert(lineText(p2.opponent.buildLines).includes('???'), 'opponent p1 side was exposed');

  const spectator = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.drawing', 'spectator', false, {
    publicThisTurn, requesterThisTurn: null,
  }));
  assert(spectator !== null);
  assert(lineText(spectator.me.buildLines).includes('???'));
  assert(lineText(spectator.opponent.buildLines).includes('???'));
});

Deno.test('Reveal and history distinguish action-only, produced-only, empty, and unknown legacy rows', () => {
  const reveal = mapBattleLogThisTurn(base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 4 },
      battleLog: {
        turnNumber: 4, diceValue: 3,
        buildLinesByPlayerId: {
          p1: ['1 x FIG (DRE)'],
          p2: ['CHR rolled 3 3'],
        },
        battleLinesByPlayerId: {}, concealedBuildPlayerIds: [],
      },
      estimatesByPlayerId: {},
    },
  }));
  assert(reveal !== null);
  assert(JSON.stringify(lineText(reveal.me.buildLines)) === JSON.stringify(['FIG (DRE)']));
  assert(JSON.stringify(lineText(reveal.opponent.buildLines)) === JSON.stringify(['Saved', 'CHR rolled 3 3']));

  const history: any = {
    gameId: 'game-1', revision: 1, completedTurnCount: 1,
    turns: [{
      turnNumber: 4, diceValue: 3,
      players: [
        { playerId: 'p1', name: 'One', healthEnd: 25, healthDelta: 0, fleetValueEnd: 0 },
        { playerId: 'p2', name: 'Two', healthEnd: 25, healthDelta: 0, fleetValueEnd: 0 },
      ],
      buildLinesByPlayerId: { p1: [], p2: ['CHR rolled 3 3'] },
      battleLinesByPlayerId: { p1: [], p2: [] },
    }],
  };
  const mapped = mapBattleLogTurns({
    battleLogHistory: history,
    thisTurn: null,
    localPlayerId: 'p1', localPlayerName: 'One',
    opponentPlayerId: 'p2', opponentName: 'Two',
  });
  assert(JSON.stringify(lineText(mapped.battleLogTurns[0].me.buildLines)) === JSON.stringify(['Saved']));
  assert(JSON.stringify(lineText(mapped.battleLogTurns[0].opponent.buildLines)) === JSON.stringify(['Saved', 'CHR rolled 3 3']));

  history.turns[0].buildLinesByPlayerId.p1 = ['legacy nonempty build'];
  const legacy = mapBattleLogTurns({
    battleLogHistory: history,
    thisTurn: null,
    localPlayerId: 'p1', localPlayerName: 'One',
    opponentPlayerId: 'p2', opponentName: 'Two',
  });
  assert(JSON.stringify(lineText(legacy.battleLogTurns[0].me.buildLines)) === JSON.stringify(['legacy nonempty build']));
});

Deno.test('an empty live projection still maps to a card and suppresses the empty state', () => {
  const presentation = base({ kind: 'idle' }, 'build.reveal', 'player', false, {
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 4 },
      battleLog: {
        turnNumber: 4,
        diceValue: 3,
        buildLinesByPlayerId: { p1: [], p2: [] },
        battleLinesByPlayerId: { p1: [], p2: [] },
        concealedBuildPlayerIds: [],
      },
      estimatesByPlayerId: {},
    },
  });
  const card = mapBattleLogThisTurn(presentation);
  assert(card !== null);
  assert(!card.showBattleSection && card.showBuildSection);
  assert(JSON.stringify(lineText(card.me.buildLines)) === JSON.stringify(['Saved']));
  assert(JSON.stringify(lineText(card.opponent.buildLines)) === JSON.stringify(['Saved']));
});

Deno.test('missing Drawing public estimates stay concealed and unresolved terminal data is unavailable', () => {
  const spectator = base({ kind: 'idle' }, 'build.drawing', 'spectator');
  assert(spectator.me.damage.current.state === 'concealed');
  assert(spectator.opponent.damage.current.state === 'concealed');
  const terminal = base({ kind: 'idle' }, 'game.finished', 'player', true);
  assert(terminal.liveLog === null);
  assert(terminal.me.damage.current.state === 'unavailable');
});

Deno.test('Dice Roll hydration supplies public Current estimates while preserving own and Last values', () => {
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4,
      diceValue: 5,
      buildLinesByPlayerId: {},
      battleLinesByPlayerId: {},
      concealedBuildPlayerIds: ['p1', 'p2'],
    },
    estimatesByPlayerId: {
      p1: {
        status: 'estimated',
        chargeDeclarationUncertain: true,
        damage: { total: 6, rows: [{ rowKind: 'ship', label: 'Fighter', amount: 6 }] },
        healing: { total: 2, rows: [{ rowKind: 'ship', label: 'Defender', amount: 2 }] },
      },
      p2: {
        status: 'estimated',
        chargeDeclarationUncertain: true,
        damage: { total: 1, rows: [{ rowKind: 'ship', label: 'Fighter', amount: 1 }] },
        healing: { total: 0, rows: [] },
      },
    },
  };
  const player = base({ kind: 'idle' }, 'build.dice_roll', 'player', false, {
    publicThisTurn,
  });
  assert(player.me.damage.current.state === 'value', 'player own Dice Current was not preserved');
  assert(player.me.damage.current.chargeDeclarationUncertain !== true, 'own Dice estimate acquired opponent uncertainty');
  assert(player.opponent.damage.current.state === 'value' && player.opponent.damage.current.total === 1);
  assert(player.opponent.damage.current.chargeDeclarationUncertain === true);
  assert(player.opponent.healing.current.state === 'zero' && player.opponent.healing.current.chargeDeclarationUncertain === true);
  const drawing = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    activePreviewCandidate: null,
    publicThisTurn,
  });
  assert(
    JSON.stringify(player.opponent.damage.last) ===
      JSON.stringify(drawing.opponent.damage.last),
    'opponent Last damage changed between Dice Roll and Drawing',
  );
  assert(
    JSON.stringify(player.opponent.healing.last) ===
      JSON.stringify(drawing.opponent.healing.last),
    'opponent Last healing changed between Dice Roll and Drawing',
  );
  assert(player.mobile.opponentDetail === 'this_turn', 'Dice mobile detail omitted the public baseline');

  const spectator = base({ kind: 'idle' }, 'build.dice_roll', 'spectator', false, {
    publicThisTurn,
  });
  for (const side of [spectator.me, spectator.opponent]) {
    for (const pair of [side.damage, side.healing]) {
      assert(pair.current.state === 'value' || pair.current.state === 'zero');
      assert(pair.current.chargeDeclarationUncertain === true);
    }
  }
  assert(spectator.mobile.opponentDetail === 'this_turn');
});

function publicBaselineDto(phaseKey: string, turnNumber = 4, gameId = 'game-1') {
  return {
    identity: { gameId, turnNumber, phaseKey },
    battleLog: {
      turnNumber, diceValue: 4, buildLinesByPlayerId: {},
      battleLinesByPlayerId: {}, concealedBuildPlayerIds: ['p1', 'p2'],
    },
    estimatesByPlayerId: {
      p1: {
        status: 'estimated', chargeDeclarationUncertain: true,
        damage: { total: 3, rows: [{ rowKind: 'ship', label: 'Fighter', count: 3, amount: 3 }] },
        healing: { total: 1, rows: [{ rowKind: 'ship', label: 'Defender', count: 1, amount: 1 }] },
      },
      p2: {
        status: 'estimated', chargeDeclarationUncertain: true,
        damage: { total: 1, rows: [{ rowKind: 'ship', label: 'Fighter', count: 1, amount: 1 }] },
        healing: { total: 0, rows: [] },
      },
    },
  };
}

Deno.test('all unresolved phases share public totals, uncertainty, and desktop/mobile breakdowns', () => {
  for (const phase of ['build.dice_roll', 'build.line_generation', 'build.drawing', 'battle.reveal', 'battle.first_strike', 'battle.charge_declaration']) {
    for (const viewerRole of ['player', 'spectator'] as const) {
      for (const reversed of [false, true]) {
        const vm = base({ kind: 'idle' }, phase, viewerRole, false, {
          mePlayerId: reversed ? 'p2' : 'p1', opponentPlayerId: reversed ? 'p1' : 'p2',
          publicThisTurn: publicBaselineDto(phase),
        });
        const expected = reversed ? '3?' : '1?';
        assert(formatBoardStatMetric(vm.opponent.damage.current, 'current') === expected);
        assert(buildMobileHudMetricPair(vm.opponent.damage).currentText === expected);
        const sections = buildBoardStatHoverSections(vm.opponent.damage);
        assert(sections[0].totalText === `~${expected}`);
        assert(vm.opponent.damage.current.state === 'value');
        assert(JSON.stringify(sections[0].rows) === JSON.stringify(vm.opponent.damage.current.rows));
        assert(vm.mobile.opponentDetail === 'this_turn');
        if (!reversed) assert(formatBoardStatMetric(vm.opponent.healing.current, 'current') === '0?');
        if (viewerRole === 'spectator') {
          assert(formatBoardStatMetric(vm.me.damage.current, 'current') === (reversed ? '1?' : '3?'));
          assert(vm.me.damage.current.state === 'value' && vm.me.damage.current.chargeDeclarationUncertain === true);
        } else if (phase === 'build.drawing') {
          assert(vm.me.damage.current.state === 'pending', 'public Base replaced a missing private Drawing estimate');
        }
      }
    }
  }
});

Deno.test('early own estimates select requester Autocast and never append public uncertainty', () => {
  for (const phase of ['build.dice_roll', 'build.line_generation']) {
    const publicThisTurn = publicBaselineDto(phase);
    const requesterThisTurn = {
      currentProjection: {
        ...publicThisTurn.estimatesByPlayerId.p1,
        chargeDeclarationUncertain: undefined,
        withAutocast: {
          damage: { total: 8, rows: [{ rowKind: 'solar_power', solarPowerId: 'SSUP', label: 'Supernova', amount: 8 }] },
          healing: { total: 9, rows: [] },
        },
      },
    };
    const args = { publicThisTurn, requesterThisTurn };
    const baseEstimate = base({ kind: 'idle' }, phase, 'player', false, args);
    const autocast = base({ kind: 'idle' }, phase, 'player', false, { ...args, ownEstimateMode: 'with_autocast' });
    assert(formatBoardStatMetric(baseEstimate.me.damage.current, 'current') === '3');
    assert(formatBoardStatMetric(autocast.me.damage.current, 'current') === '8');
    assert(autocast.me.damage.current.state === 'value' && autocast.me.damage.current.estimateMode === 'with_autocast');
    assert(buildBoardStatHoverSections(autocast.me.damage)[0].estimateQualifierText === 'AUTOCAST ESTIMATE');
    assert(formatBoardStatMetric(autocast.opponent.damage.current, 'current') === '1?');
  }
});

function publicAncientDto(phaseKey: string, otherSolarPowersPossible: boolean) {
  const dto = publicBaselineDto(phaseKey);
  return {
    ...dto,
    estimatesByPlayerId: {
      ...dto.estimatesByPlayerId,
      p2: {
        ...dto.estimatesByPlayerId.p2,
        withAutocast: {
          damage: { total: 9, rows: [{ rowKind: 'solar_power', solarPowerId: 'SSUP', label: 'Supernova', amount: 9 }] },
          healing: { total: 10, rows: [{ rowKind: 'solar_power', solarPowerId: 'SSTA', label: 'Star Birth', amount: 10 }] },
        },
        otherSolarPowersPossible,
      },
    },
  };
}

Deno.test('opponents and spectators see the public Autocast estimate, with a note only when other powers are possible', () => {
  for (const phase of ['build.dice_roll', 'build.line_generation', 'build.drawing', 'battle.reveal', 'battle.first_strike', 'battle.charge_declaration']) {
    for (const otherSolarPowersPossible of [true, false]) {
      const publicThisTurn = publicAncientDto(phase, otherSolarPowersPossible);
      const views = [
        base({ kind: 'idle' }, phase, 'player', false, { publicThisTurn }).opponent,
        base({ kind: 'idle' }, phase, 'spectator', false, { publicThisTurn }).opponent,
        base({ kind: 'idle' }, phase, 'spectator', false, {
          publicThisTurn, mePlayerId: 'p2', opponentPlayerId: 'p1',
        }).me,
      ];
      for (const view of views) {
        assert(formatBoardStatMetric(view.damage.current, 'current') === '9?');
        assert(formatBoardStatMetric(view.healing.current, 'current') === '10?');
        for (const section of [buildBoardStatHoverSections(view.damage)[0], buildBoardStatHoverSections(view.healing)[0]]) {
          assert(section.estimateQualifierText === 'AUTOCAST ESTIMATE');
          assert(section.estimateNoteText === (otherSolarPowersPossible ? 'Might not Autocast' : undefined));
        }
      }
    }
  }
});

Deno.test('the public Autocast estimate never replaces an Ancient player own view with Autocast off', () => {
  const vm = base({ kind: 'idle' }, 'battle.reveal', 'player', false, {
    publicThisTurn: publicAncientDto('battle.reveal', true),
    mePlayerId: 'p2', opponentPlayerId: 'p1', ownEstimateMode: 'base',
  });
  assert(formatBoardStatMetric(vm.me.damage.current, 'current') === '1');
  const section = buildBoardStatHoverSections(vm.me.damage)[0];
  assert(section.estimateQualifierText === undefined && section.estimateNoteText === undefined);
});

Deno.test('a public Autocast estimate survives a same-phase gap in the public estimates', () => {
  const phase = 'battle.reveal';
  const publicThisTurn = publicAncientDto(phase, true);
  const previous = base({ kind: 'idle' }, phase, 'player', false, { publicThisTurn });
  const next = base({ kind: 'idle' }, phase, 'player', false, {
    publicThisTurn: { ...publicThisTurn, estimatesByPlayerId: {} },
    previousPresentation: { gameId: 'game-1', presentation: previous },
  });
  assert(formatBoardStatMetric(next.opponent.damage.current, 'current') === '9?');
});

Deno.test('missing, invalid, or stale public baselines never become numeric zero or borrow private metrics', () => {
  const phase = 'build.drawing';
  const dto = publicBaselineDto(phase);
  const privatePrevious = base({ kind: 'idle' }, 'build.dice_roll', 'player', false, {
    publicThisTurn: publicBaselineDto('build.dice_roll'),
  });
  for (const publicThisTurn of [
    { ...dto, estimatesByPlayerId: {} },
    { ...dto, estimatesByPlayerId: { p1: { status: 'unavailable' }, p2: { status: 'unavailable' } } },
    publicBaselineDto(phase, 3),
    publicBaselineDto(phase, 4, 'another-game'),
    publicBaselineDto('build.dice_roll'),
  ]) {
    const vm = base({ kind: 'idle' }, phase, 'spectator', false, {
      publicThisTurn,
      previousPresentation: { gameId: 'game-1', presentation: privatePrevious },
    });
    assert(vm.me.damage.current.state === 'concealed');
    assert(vm.opponent.healing.current.state === 'concealed');
    assert(formatBoardStatMetric(vm.me.damage.current, 'current') === '?');
  }
  const previous = base({ kind: 'idle' }, phase, 'spectator', false, { publicThisTurn: dto });
  const next = base({ kind: 'idle' }, phase, 'spectator', false, {
    turnNumber: 5, publicThisTurn: publicBaselineDto(phase, 4),
    previousPresentation: { gameId: 'game-1', presentation: previous },
  });
  assert(next.opponent.damage.current.state === 'concealed');
});

Deno.test('public uncertainty ends at resolved and Final Turn actuals', () => {
  const previous = base({ kind: 'idle' }, 'battle.charge_declaration', 'spectator', false, {
    publicThisTurn: publicBaselineDto('battle.charge_declaration'),
  });
  for (const isTerminalTurn of [false, true]) {
    const snapshot = buildResolvedThisTurnSnapshot({
      gameId: 'game-1', resolvedTurnNumber: 4, isTerminalTurn,
      mePlayerId: 'p1', opponentPlayerId: 'p2', previous,
      actualMe: { damage: { total: 3, rows: [] }, healing: { total: 1, rows: [] } },
      actualOpponent: { damage: { total: 1, rows: [] }, healing: { total: 0, rows: [] } },
    });
    for (const side of [snapshot.me, snapshot.opponent]) {
      for (const pair of [side.damage, side.healing]) {
        assert(!formatBoardStatMetric(pair.current, 'current').includes('?'));
        assert(!buildBoardStatHoverSections(pair)[0].totalText.includes('?'));
      }
    }
  }
});

Deno.test('resolved snapshot keeps previous Last while actual N replaces current estimates', () => {
  const previous = base({ kind: 'idle' });
  const snapshot = buildResolvedThisTurnSnapshot({
    gameId: 'game-1', resolvedTurnNumber: 4, isTerminalTurn: false,
    mePlayerId: 'p1', opponentPlayerId: 'p2', previous,
    actualMe: {
      damage: { total: 7, rows: [] }, healing: { total: 1, rows: [] },
    },
    actualOpponent: {
      damage: { total: 3, rows: [] }, healing: { total: 0, rows: [] },
    },
  });
  assert(snapshot.me.damage.current.state === 'value' && snapshot.me.damage.current.total === 7);
  assert(snapshot.me.damage.last.state === 'zero' && snapshot.me.damage.last.turnNumber === 3);
  assert(snapshot.liveLog?.turnNumber === 4 && snapshot.liveLog.lifecycle === 'held');
});

Deno.test('resolved terminal snapshot marks authoritative metrics as final actuals', () => {
  const previous = base({ kind: 'idle' });
  const snapshot = buildResolvedThisTurnSnapshot({
    gameId: 'game-1', resolvedTurnNumber: 4, isTerminalTurn: true,
    mePlayerId: 'p1', opponentPlayerId: 'p2', previous,
    actualMe: {
      damage: { total: 7, rows: [] }, healing: { total: 0, rows: [] },
    },
    actualOpponent: {
      damage: { total: 3, rows: [] }, healing: { total: 1, rows: [] },
    },
  });
  assert(
    snapshot.me.damage.current.state === 'value' &&
    snapshot.me.damage.current.source === 'final_actual',
  );
  assert(
    snapshot.me.healing.current.state === 'zero' &&
    snapshot.me.healing.current.source === 'final_actual',
  );
  assert(
    snapshot.me.damage.current.state === 'value' &&
    snapshot.me.damage.current.estimateMode === undefined,
    'actual Final Turn metric carried an estimate mode',
  );
});

Deno.test('held live N swaps atomically to genuine archive N', () => {
  const previous = base({ kind: 'idle' });
  const snapshot = buildResolvedThisTurnSnapshot({
    gameId: 'game-1', resolvedTurnNumber: 4, isTerminalTurn: false,
    mePlayerId: 'p1', opponentPlayerId: 'p2', previous,
    actualMe: { damage: { total: 2, rows: [] }, healing: { total: 0, rows: [] } },
    actualOpponent: { damage: { total: 1, rows: [] }, healing: { total: 0, rows: [] } },
  });
  const held = base({ kind: 'idle' }, 'battle.end_of_turn_resolution', 'player', false, {
    resolutionSnapshot: snapshot,
    archiveRecovery: { turnNumber: 4, state: 'pending' },
  });
  assert(mapBattleLogThisTurn(held)?.turnNumber === 4, 'held live card disappeared before archive');

  const history = historyFor(4);
  const archived = base({ kind: 'idle' }, 'battle.end_of_turn_resolution', 'player', false, {
    resolutionSnapshot: snapshot,
    history,
  });
  const mapped = mapBattleLogTurns({
    battleLogHistory: history,
    thisTurn: archived,
    localPlayerId: 'p1',
    localPlayerName: 'One',
    opponentPlayerId: 'p2',
    opponentName: 'Two',
  });
  assert(mapped.battleLogThisTurn === null, 'archived lifecycle remained visible as This Turn');
  assert(mapped.battleLogTurns.length === 1 && mapped.battleLogTurns[0]?.turnNumber === 4);
  assert(mapped.battleLogCompletedTurnCount === 1);
});

Deno.test('Reveal-to-archive handoff preserves row order for both orientations and spectators', () => {
  const buildLinesByPlayerId = {
    p1: ['1 x FIG (DRE)', '2 x DEF', 'CHR rolled 3 3'],
    p2: ['1 x ANT (ZEN)', '1 x FIG'],
  };
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 3, buildLinesByPlayerId,
      battleLinesByPlayerId: { p1: [], p2: [] }, concealedBuildPlayerIds: [],
    },
    estimatesByPlayerId: {},
  };
  const history = {
    gameId: 'game-1', revision: 1, completedTurnCount: 1,
    turns: [{
      turnNumber: 4, diceValue: 3,
      players: [
        { playerId: 'p1', name: 'One', healthEnd: 25, healthDelta: 0, fleetValueEnd: 0 },
        { playerId: 'p2', name: 'Two', healthEnd: 25, healthDelta: 0, fleetValueEnd: 0 },
      ],
      buildLinesByPlayerId,
      battleLinesByPlayerId: { p1: [], p2: [] },
    }],
  };
  for (const orientation of [
    { viewerRole: 'player' as const, mePlayerId: 'p1', opponentPlayerId: 'p2' },
    { viewerRole: 'player' as const, mePlayerId: 'p2', opponentPlayerId: 'p1' },
    { viewerRole: 'spectator' as const, mePlayerId: 'p1', opponentPlayerId: 'p2' },
  ]) {
    const livePresentation = base({ kind: 'idle' }, 'build.reveal', orientation.viewerRole, false, {
      ...orientation, publicThisTurn, requesterThisTurn: null,
    });
    const live = mapBattleLogThisTurn(livePresentation);
    assert(live !== null);
    const archived = mapBattleLogTurns({
      battleLogHistory: history,
      thisTurn: null,
      localPlayerId: orientation.mePlayerId,
      localPlayerName: orientation.mePlayerId === 'p1' ? 'One' : 'Two',
      opponentPlayerId: orientation.opponentPlayerId,
      opponentName: orientation.opponentPlayerId === 'p1' ? 'One' : 'Two',
    }).battleLogTurns[0];
    assert(JSON.stringify(lineText(live.me.buildLines)) === JSON.stringify(lineText(archived.me.buildLines)));
    assert(JSON.stringify(lineText(live.opponent.buildLines)) === JSON.stringify(lineText(archived.opponent.buildLines)));
  }
});

Deno.test('released presentation selects live N+1 with actual N in Last', () => {
  const vm = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    turnNumber: 5,
    activePreviewCandidate: previewCandidate({ turnNumber: 5 }),
    lastTurn: {
      turnNumber: 4,
      me: {
        damage: { total: 7, rows: [] },
        healing: { total: 1, rows: [] },
      },
      opponent: {
        damage: { total: 3, rows: [] },
        healing: { total: 0, rows: [] },
      },
    },
  });
  assert(vm.turnNumber === 5);
  assert(vm.me.damage.last.state === 'value' && vm.me.damage.last.turnNumber === 4);
  if (vm.me.damage.last.state === 'value') assert(vm.me.damage.last.total === 7);
});

Deno.test('released N+1 silently defers missing archive N without fabricating history', () => {
  const vm = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    turnNumber: 5,
    activePreviewCandidate: previewCandidate({ turnNumber: 5 }),
    archiveRecovery: { turnNumber: 4, state: 'deferred' },
  });
  const mapped = mapBattleLogTurns({
    battleLogHistory: null,
    thisTurn: vm,
    localPlayerId: 'p1',
    localPlayerName: 'One',
    opponentPlayerId: 'p2',
    opponentName: 'Two',
  });
  assert(mapped.battleLogThisTurn?.turnNumber === 5);
  assert(mapped.battleLogTurns.length === 0, 'missing archive was fabricated from live rows');
  assert(mapped.battleLogCompletedTurnCount === 0);
});

Deno.test('terminal completion without resolution leaves only genuine history', () => {
  const finished = base({ kind: 'idle' }, 'game.finished', 'player', true);
  const history = historyFor(3);
  const mapped = mapBattleLogTurns({
    battleLogHistory: history,
    thisTurn: finished,
    localPlayerId: 'p1',
    localPlayerName: 'One',
    opponentPlayerId: 'p2',
    opponentName: 'Two',
  });
  assert(mapped.battleLogThisTurn === null);
  assert(mapped.battleLogTurns.length === 1 && mapped.battleLogTurns[0]?.turnNumber === 3);
});

Deno.test('own Ancient metrics select complete Base or Autocast variants without arithmetic', () => {
  const projection = {
    status: 'estimated',
    identity: { gameId: 'game-1', turnNumber: 4, phaseKey: 'build.drawing' },
    damage: { total: 2, rows: [{ rowKind: 'ship', label: 'Fighter', amount: 2 }] },
    healing: { total: 3, rows: [{ rowKind: 'ship', label: 'Defender', amount: 3 }] },
    withAutocast: {
      damage: { total: 9, rows: [{ rowKind: 'solar_power', solarPowerId: 'SSUP', label: 'Supernova', count: 1, amount: 9 }] },
      healing: { total: 10, rows: [{ rowKind: 'solar_power', solarPowerId: 'SSTA', label: 'Star Birth', count: 1, amount: 10 }] },
    },
  };
  const requesterThisTurn = { committedProjection: null, turnStartProjection: projection };
  const baseVm = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    activePreviewCandidate: null,
    requesterThisTurn,
    ownEstimateMode: 'base',
  });
  const autoVm = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    activePreviewCandidate: null,
    requesterThisTurn,
    ownEstimateMode: 'with_autocast',
  });
  assert(baseVm.me.damage.current.state === 'value');
  assert(autoVm.me.damage.current.state === 'value');
  if (baseVm.me.damage.current.state === 'value' && autoVm.me.damage.current.state === 'value') {
    assert(baseVm.me.damage.current.total === 2);
    assert(baseVm.me.damage.current.estimateMode === 'base');
    assert(autoVm.me.damage.current.total === 9);
    assert(autoVm.me.damage.current.rows[0]?.label === 'Supernova');
    assert(autoVm.me.damage.current.estimateMode === 'with_autocast');
  }

  const malformedVm = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    activePreviewCandidate: null,
    requesterThisTurn: {
      committedProjection: null,
      turnStartProjection: {
        ...projection,
        withAutocast: {
          ...projection.withAutocast,
          damage: { total: 99, rows: null },
        },
      },
    },
    ownEstimateMode: 'with_autocast',
  });
  assert(malformedVm.me.damage.current.state === 'value');
  if (malformedVm.me.damage.current.state === 'value') {
    assert(malformedVm.me.damage.current.total === 2);
    assert(malformedVm.me.damage.current.estimateMode === 'base');
  }
});

Deno.test('complete Charge declaration uses one matching server pair and never retains another declaration', () => {
  const selectionInput: CurrentTurnPreviewCandidateInput = {
    gameId: 'game-1',
    playerId: 'p1',
    turnNumber: 4,
    phaseKey: 'battle.charge_declaration',
    safeContextFingerprint: 'charge-safe',
    declaration: {
      contractVersion: 1,
      declarationId: 'preview-a',
      ordinaryChargeActions: [],
      solarCasts: [{ solarPowerId: 'SLIF' }, { solarPowerId: 'SAST' }],
      autocastEnabled: true,
    },
  };
  const candidate = schedulerCandidate(selectionInput, 3);
  const estimated = base({
    kind: 'estimated',
    candidate,
    estimate: {
      status: 'estimated',
      requestToken: candidate.requestToken,
      identity: {
        gameId: 'game-1',
        turnNumber: 4,
        phaseKey: 'battle.charge_declaration',
        sourceContextKey: 'charge-safe',
        draftKey: candidate.draftFingerprint,
        declarationFingerprint: candidate.declarationFingerprint,
      },
      playerId: 'p1',
      damage: { total: 2, rows: [] },
      healing: { total: 1, rows: [] },
      withChargeDeclaration: {
        damage: { total: 9, rows: [{ rowKind: 'solar_power', label: 'Asteroid', amount: 7 }] },
        healing: { total: 4, rows: [{ rowKind: 'solar_power', label: 'Life', amount: 3 }] },
        autocastEnabled: true,
        declarationFingerprint: candidate.declarationFingerprint!,
      },
      build: { lines: [], skipped: [], remainingOrdinaryLines: 0, remainingJoiningLines: 0 },
    },
  }, 'battle.charge_declaration', 'player', false, {
    activePreviewCandidate: selectionInput,
    chargeDeclarationState: { kind: 'editing' },
  });
  assert(estimated.me.damage.current.state === 'value');
  assert(estimated.me.healing.current.state === 'value');
  if (estimated.me.damage.current.state === 'value' && estimated.me.healing.current.state === 'value') {
    assert(estimated.me.damage.current.total === 9);
    assert(estimated.me.healing.current.total === 4);
    assert(estimated.me.damage.current.rows[0]?.label === 'Asteroid');
    assert(estimated.me.healing.current.rows[0]?.label === 'Life');
    assert(estimated.me.damage.current.estimateMode === 'with_autocast');
    assert(estimated.me.healing.current.estimateMode === 'with_autocast');
  }

  const changedInput: CurrentTurnPreviewCandidateInput = {
    ...selectionInput,
    declaration: {
      ...selectionInput.declaration,
      declarationId: 'preview-b',
      solarCasts: [{ solarPowerId: 'SSTA' }],
      autocastEnabled: false,
    },
  };
  const changed = base({
    kind: 'pending',
    candidate: schedulerCandidate(changedInput, 4),
  }, 'battle.charge_declaration', 'player', false, {
    activePreviewCandidate: changedInput,
    chargeDeclarationState: { kind: 'editing' },
    previousPresentation: { gameId: 'game-1', presentation: estimated },
  });
  assert(changed.me.damage.current.state === 'pending');
  assert(changed.me.healing.current.state === 'pending');
});

Deno.test('recovered Charge declaration wins before Ready while incomplete drafts never fall back to public Base', () => {
  const input: CurrentTurnPreviewCandidateInput = {
    gameId: 'game-1', playerId: 'p1', turnNumber: 4,
    phaseKey: 'battle.charge_declaration', safeContextFingerprint: 'charge-safe',
    declaration: {
      contractVersion: 1, declarationId: 'local-draft',
      ordinaryChargeActions: [], solarCasts: [], autocastEnabled: false,
    },
  };
  const fingerprint = getCurrentTurnPreviewCandidateIdentity(input).declarationFingerprint!;
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4, diceValue: 2,
      buildLinesByPlayerId: {}, battleLinesByPlayerId: {}, concealedBuildPlayerIds: [],
    },
    estimatesByPlayerId: {
      p1: {
        status: 'privacy_frozen', damage: { total: 2, rows: [] },
        healing: { total: 1, rows: [] }, chargeDeclarationUncertain: true,
      },
      p2: {
        status: 'privacy_frozen', damage: { total: 13, rows: [] },
        healing: { total: 0, rows: [] }, chargeDeclarationUncertain: true,
      },
    },
  };
  const requesterThisTurn = {
    currentProjection: {
      status: 'estimated',
      identity: {
        gameId: 'game-1', turnNumber: 4, phaseKey: 'battle.charge_declaration',
        sourceContextKey: 'charge-safe', draftKey: 'null',
        declarationFingerprint: fingerprint,
      },
      damage: { total: 2, rows: [] }, healing: { total: 1, rows: [] },
      withChargeDeclaration: {
        damage: { total: 9, rows: [{ rowKind: 'ship', label: 'Intervention', amount: 7 }] },
        healing: { total: 4, rows: [] }, autocastEnabled: false,
        declarationFingerprint: fingerprint,
      },
    },
  };
  const recovered = base({
    kind: 'pending', candidate: schedulerCandidate(input),
  }, 'battle.charge_declaration', 'player', false, {
    activePreviewCandidate: input,
    chargeDeclarationState: { kind: 'recovered' },
    requesterThisTurn,
    publicThisTurn,
  });
  assert(recovered.me.damage.current.state === 'value');
  assert(recovered.opponent.damage.current.state === 'value');
  if (
    recovered.me.damage.current.state === 'value' &&
    recovered.opponent.damage.current.state === 'value'
  ) {
    assert(recovered.me.damage.current.total === 9);
    assert(recovered.me.damage.current.chargeDeclarationUncertain !== true);
    assert(recovered.opponent.damage.current.total === 13);
    assert(recovered.opponent.damage.current.chargeDeclarationUncertain === true);
  }

  const incomplete = base({ kind: 'idle' }, 'battle.charge_declaration', 'player', false, {
    activePreviewCandidate: null,
    chargeDeclarationState: { kind: 'incomplete', reason: 'incomplete_targeting' },
    publicThisTurn,
  });
  assert(incomplete.me.damage.current.state === 'unavailable');
});

Deno.test('spectator Charge uncertainty is independent for both public sides', () => {
  const vm = base({ kind: 'idle' }, 'battle.charge_declaration', 'spectator', false, {
    chargeDeclarationState: { kind: 'none' },
    publicThisTurn: {
      identity: { gameId: 'game-1', turnNumber: 4 },
      battleLog: {
        turnNumber: 4, diceValue: 2,
        buildLinesByPlayerId: {}, battleLinesByPlayerId: {}, concealedBuildPlayerIds: [],
      },
      estimatesByPlayerId: {
        p1: {
          status: 'privacy_frozen', damage: { total: 0, rows: [] },
          healing: { total: 1, rows: [] }, chargeDeclarationUncertain: true,
        },
        p2: {
          status: 'privacy_frozen', damage: { total: 13, rows: [] },
          healing: { total: 2, rows: [] }, chargeDeclarationUncertain: false,
        },
      },
    },
  });
  assert(vm.me.damage.current.state === 'zero');
  assert(vm.opponent.damage.current.state === 'value');
  if (vm.me.damage.current.state === 'zero' && vm.opponent.damage.current.state === 'value') {
    assert(vm.me.damage.current.chargeDeclarationUncertain === true);
    assert(vm.opponent.damage.current.chargeDeclarationUncertain !== true);
  }
});

Deno.test('mode changes discard cross-mode retention while same-mode pending retains', () => {
  const projection = {
    status: 'estimated',
    damage: { total: 1, rows: [] },
    healing: { total: 0, rows: [] },
    withAutocast: {
      damage: { total: 8, rows: [] },
      healing: { total: 7, rows: [] },
    },
  };
  const previous = base({ kind: 'idle' }, 'build.drawing', 'player', false, {
    activePreviewCandidate: null,
    requesterThisTurn: { turnStartProjection: projection, committedProjection: null },
    ownEstimateMode: 'with_autocast',
  });
  const input = previewCandidate();
  const pending = { kind: 'pending', candidate: schedulerCandidate(input) } as const;
  const retained = base(pending, 'build.drawing', 'player', false, {
    activePreviewCandidate: input,
    requesterThisTurn: { turnStartProjection: null, committedProjection: null },
    previousPresentation: { gameId: 'game-1', presentation: previous },
    ownEstimateMode: 'with_autocast',
  });
  assert(retained.me.damage.current.state === 'value');
  if (retained.me.damage.current.state === 'value') {
    assert(retained.me.damage.current.total === 8);
  }

  const switched = base(pending, 'build.drawing', 'player', false, {
    activePreviewCandidate: input,
    requesterThisTurn: { turnStartProjection: null, committedProjection: null },
    previousPresentation: { gameId: 'game-1', presentation: previous },
    ownEstimateMode: 'base',
  });
  assert(switched.me.damage.current.state === 'pending');
});

Deno.test('post-Reveal Base remains public while Autocast uses requester current projection', () => {
  const publicThisTurn = {
    identity: { gameId: 'game-1', turnNumber: 4 },
    battleLog: {
      turnNumber: 4,
      diceValue: 4,
      buildLinesByPlayerId: {},
      battleLinesByPlayerId: {},
      concealedBuildPlayerIds: [],
    },
    estimatesByPlayerId: {
      p1: {
        status: 'estimated',
        damage: { total: 2, rows: [] },
        healing: { total: 3, rows: [] },
      },
    },
  };
  const requesterThisTurn = {
    currentProjection: {
      status: 'estimated',
      damage: { total: 99, rows: [] },
      healing: { total: 99, rows: [] },
      withAutocast: {
        damage: { total: 8, rows: [] },
        healing: { total: 9, rows: [] },
      },
    },
  };
  const baseVm = base({ kind: 'idle' }, 'battle.reveal', 'player', false, {
    publicThisTurn,
    requesterThisTurn,
    ownEstimateMode: 'base',
  });
  const autoVm = base({ kind: 'idle' }, 'battle.reveal', 'player', false, {
    publicThisTurn,
    requesterThisTurn,
    ownEstimateMode: 'with_autocast',
  });
  assert(baseVm.me.damage.current.state === 'value');
  assert(autoVm.me.damage.current.state === 'value');
  if (baseVm.me.damage.current.state === 'value' && autoVm.me.damage.current.state === 'value') {
    assert(baseVm.me.damage.current.total === 2);
    assert(autoVm.me.damage.current.total === 8);
  }
});
