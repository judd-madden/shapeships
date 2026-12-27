import assert from 'node:assert/strict';
import { applyIntent, type IntentRequest } from '../../engine/intent/IntentReducer.ts';
import { normalizeAncientGameState } from '../../engine/state/ancientState.ts';
import type { GameState, ShipInstance } from '../../engine/state/GameStateTypes.ts';
import {
  type DestroyEffect,
  EffectKind,
  EffectTiming,
  SurvivabilityRule,
} from '../../engine_shared/effects/Effect.ts';
import { applyEffects } from '../../engine_shared/effects/applyEffects.ts';
import type { PhaseKey } from '../../engine_shared/phase/PhaseTable.ts';
import { resolvePhase } from '../../engine_shared/resolve/resolvePhase.ts';

const TURN_NUMBER = 3;

function ship(instanceId: string, shipDefId: string, createdTurn = 1): ShipInstance {
  return { instanceId, shipDefId, createdTurn };
}

function createState(
  p1Ships: ShipInstance[],
  p2Ships: ShipInstance[],
  subPhase: 'first_strike' | 'end_of_turn_resolution' = 'first_strike',
): GameState {
  return normalizeAncientGameState({
    gameId: 'zenith-destruction-queen-counting-test',
    status: 'active',
    players: [
      { id: 'p1', role: 'player', faction: 'xenite', health: 25, lines: 0, joiningLines: 0 },
      { id: 'p2', role: 'player', faction: 'xenite', health: 25, lines: 0, joiningLines: 0 },
    ],
    gameData: {
      turnNumber: TURN_NUMBER,
      currentPhase: 'battle',
      currentSubPhase: subPhase,
      phaseReadiness: [],
      ships: { p1: p1Ships, p2: p2Ships },
      voidShipsByPlayerId: { p1: [], p2: [] },
      turnData: {
        turnNumber: TURN_NUMBER,
        currentMajorPhase: 'battle',
        currentSubPhase: subPhase,
        shipsMadeThisTurnByPlayerId: { p1: 4, p2: 1 },
        queenCreatedXenitesThisTurnByPlayerId: { p1: 2, p2: 1 },
      },
      pendingTurn: { damageByPlayerId: {}, healByPlayerId: {}, breakdownEntries: [] },
      powerMemory: { onceOnlyFired: {}, frigateTriggerByInstanceId: {} },
    },
  } as GameState).state;
}

function destroyEffect(timing: PhaseKey, targetId: string, index: number): DestroyEffect {
  return {
    id: `${timing}:destroy:${index}`,
    ownerPlayerId: 'p1',
    source: { type: 'system', reason: 'zenith-counting-test' },
    timing,
    activationTag: EffectTiming.OnceOnly,
    survivability: SurvivabilityRule.ResolvesIfDestroyed,
    target: { playerId: 'p2', shipInstanceId: targetId },
    kind: EffectKind.Destroy,
    restriction: 'any',
    count: 1,
  };
}

for (const timing of [
  'battle.first_strike',
  'battle.charge_declaration',
  'battle.end_of_turn_resolution',
] as const) {
  Deno.test(`Zenith destruction counts replacements without mutating input at ${timing}`, () => {
    const scenarios = [
      { targets: ['zen-1'], destroyedZeniths: 1 },
      { targets: ['zen-1', 'zen-2'], destroyedZeniths: 2 },
      { targets: ['zen-1', 'zen-1'], destroyedZeniths: 1 },
      { targets: ['bug-1'], destroyedZeniths: 0 },
      { targets: ['zen-1', 'zen-1', 'bug-1', 'zen-2'], destroyedZeniths: 2 },
    ];

    for (const { targets, destroyedZeniths } of scenarios) {
      const state = createState([], [
        ship('zen-1', 'ZEN'),
        ship('zen-2', 'ZEN'),
        ship('bug-1', 'BUG'),
      ]);
      const before = structuredClone(state);
      const result = applyEffects(
        state,
        targets.map((targetId, index) => destroyEffect(timing, targetId, index)),
      );
      const label = targets.join(', ');

      assert.deepEqual(state, before, `${label}: input state is preserved`);
      assert.deepEqual(
        result.state.gameData.turnData?.shipsMadeThisTurnByPlayerId,
        { p1: 4, p2: 1 + destroyedZeniths * 2 },
        label,
      );
      assert.deepEqual(
        result.state.gameData.turnData?.queenCreatedXenitesThisTurnByPlayerId,
        before.gameData.turnData?.queenCreatedXenitesThisTurnByPlayerId,
        `${label}: Zenith replacements are not Queen-made`,
      );
      const replacements = result.state.gameData.ships?.p2.filter(
        (candidate) => candidate.shipDefId === 'XEN',
      ) ?? [];
      assert.equal(replacements.length, destroyedZeniths * 2, label);
      assert.equal(
        replacements.every((candidate) => candidate.createdTurn === TURN_NUMBER),
        true,
        label,
      );
      assert.equal(result.events.length, new Set(targets).size, label);
    }
  });
}

async function resolveSacrificialPoolBattle(
  queenCount: number,
  targetShipDefId: 'ZEN' | 'BUG',
): Promise<GameState> {
  let state = createState(
    [ship('sac-1', 'SAC', TURN_NUMBER)],
    [
      ...Array.from({ length: queenCount }, (_, index) => ship(`queen-${index}`, 'QUE')),
      ...Array.from({ length: queenCount }, (_, index) =>
        ship(`queen-xenite-${index}`, 'XEN', TURN_NUMBER)
      ),
      ship('drawn-target', targetShipDefId, TURN_NUMBER),
    ],
  );
  state.gameData.turnData!.shipsMadeThisTurnByPlayerId = { p1: 1, p2: queenCount + 1 };
  state.gameData.turnData!.queenCreatedXenitesThisTurnByPlayerId = { p1: 0, p2: queenCount };

  const action: IntentRequest = {
    gameId: state.gameId,
    intentType: 'ACTION',
    turnNumber: TURN_NUMBER,
    nonce: `sac-${queenCount}-${targetShipDefId}`,
    payload: {
      actionType: 'power',
      sourceInstanceId: 'sac-1',
      actionId: 'SAC#0',
      choiceId: 'destroy',
      targetInstanceId: 'drawn-target',
    },
  };
  const staged = await applyIntent(state, 'p1', action, 1_000);
  assert.equal(staged.ok, true, staged.rejected?.message);
  assert.equal(
    staged.state.gameData.ships.p2.some((candidate: ShipInstance) =>
      candidate.instanceId === 'drawn-target'
    ),
    true,
    'First Strike selection is staged until both players ready',
  );
  state = staged.state;

  for (let round = 0; round < 4 && state.gameData.turnNumber === TURN_NUMBER; round++) {
    for (const playerId of ['p1', 'p2']) {
      if (state.gameData.turnNumber !== TURN_NUMBER) break;
      const ready = await applyIntent(state, playerId, {
        gameId: state.gameId,
        intentType: 'DECLARE_READY',
        turnNumber: TURN_NUMBER,
        nonce: `ready-${queenCount}-${targetShipDefId}-${round}-${playerId}`,
        payload: {},
      }, 1_001 + round * 2 + (playerId === 'p1' ? 0 : 1));
      assert.equal(ready.ok, true, ready.rejected?.message);
      state = ready.state;
    }
  }

  assert.equal(state.gameData.turnNumber, TURN_NUMBER + 1, 'battle completes through intents');
  assert.equal(
    state.gameData.voidShipsByPlayerId?.p2.some((candidate) =>
      candidate.instanceId === 'drawn-target'
    ),
    true,
  );
  return state;
}

for (const queenCount of [1, 2]) {
  Deno.test(`Sacrificial Pool destruction adds six damage per Queen with ${queenCount} Queen(s)`, async () => {
    for (const targetShipDefId of ['ZEN', 'BUG'] as const) {
      const state = await resolveSacrificialPoolBattle(queenCount, targetShipDefId);
      const expectedDamage = queenCount * (targetShipDefId === 'ZEN' ? 9 : 3);
      assert.equal(state.gameData.lastTurnDamageByPlayerId?.p1, expectedDamage, targetShipDefId);
      // Sacrificial Pool also heals its owner for two this turn.
      assert.equal(state.gameData.lastTurnHealByPlayerId?.p1, 2);
      assert.equal(state.players.find((player) => player.id === 'p1')?.health, 27 - expectedDamage);
      assert.equal(
        state.gameData.lastTurnHealByPlayerId?.p2,
        queenCount + (targetShipDefId === 'ZEN' ? 2 : 0),
        targetShipDefId,
      );
      assert.equal(
        state.gameData.ships?.p2.filter((candidate) =>
          candidate.shipDefId === 'XEN' && candidate.createdTurn === TURN_NUMBER
        ).length,
        queenCount + (targetShipDefId === 'ZEN' ? 2 : 0),
        targetShipDefId,
      );
    }
  });
}

Deno.test('Black Hole Zenith destruction counts before Queen damage and resolves only once', () => {
  const state = createState([], [
    ship('queen-1', 'QUE'),
    ship('queen-xenite-1', 'XEN', TURN_NUMBER),
    ship('zen-1', 'ZEN'),
  ], 'end_of_turn_resolution');
  state.gameData.turnData!.shipsMadeThisTurnByPlayerId = { p1: 0, p2: 1 };
  state.gameData.turnData!.queenCreatedXenitesThisTurnByPlayerId = { p1: 0, p2: 1 };
  state.gameData.ancient = {
    schemaVersion: 1,
    energyByPlayerId: {},
    acceptedDeclarationByPlayerId: {},
    solarLedgerByPlayerId: {},
    pendingSimulacrumCopies: [],
    pendingBlackHoleDestructions: [{
      pendingDestructionId: 'black-hole-zenith',
      declarationId: 'black-hole-declaration',
      ownerPlayerId: 'p1',
      targetPlayerId: 'p2',
      targetInstanceIds: ['zen-1'],
      battleTurnNumber: TURN_NUMBER,
      lockedDamage: 1,
      status: 'committed',
    }],
  };
  const before = structuredClone(state);

  const result = resolvePhase(state, 'battle.end_of_turn_resolution');

  assert.deepEqual(state, before, 'resolution preserves its input state');
  assert.equal(result.state.gameData.lastTurnDamageByPlayerId?.p1, 6);
  assert.equal(result.state.players.find((player) => player.id === 'p1')?.health, 19);
  assert.deepEqual(
    result.state.gameData.turnData?.shipsMadeThisTurnByPlayerId,
    { p1: 0, p2: 3 },
  );
  assert.deepEqual(
    result.state.gameData.turnData?.queenCreatedXenitesThisTurnByPlayerId,
    { p1: 0, p2: 1 },
  );
  assert.equal(result.state.gameData.ships?.p2.filter((candidate) => candidate.shipDefId === 'XEN').length, 3);
  assert.equal(result.state.gameData.ancient?.pendingBlackHoleDestructions[0].status, 'resolved');

  const resolvedBeforeRetry = structuredClone(result.state);
  const retry = resolvePhase(result.state, 'battle.end_of_turn_resolution');
  assert.deepEqual(retry.state, resolvedBeforeRetry);
  assert.deepEqual(result.state, resolvedBeforeRetry);
  assert.deepEqual(retry.events, []);
});
