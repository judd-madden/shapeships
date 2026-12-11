import assert from 'node:assert/strict';
import { materializeQueuedSimulacrumCopiesAtTurnStart } from '../../../engine/ancient/simulacrumSolarPower.ts';
import { resolveBuildSubmitAuthoritatively } from '../../../engine/intent/buildSubmitResolution.ts';
import { getBotAdaptationState } from '../../../engine/bot/botAdaptationEvidence.ts';
import {
  buildBattleLogTurnSummaryFromScratch,
  foldBattleLogCaptureEventsIntoScratch,
} from '../../../engine/state/battleLogHistory.ts';

function createResolutionState(args: {
  lines: number;
  payload: Record<string, unknown>;
  ships?: any[];
  turnNumber?: number;
  faction?: string;
  joiningLines?: number;
}): any {
  const turnNumber = args.turnNumber ?? 1;
  return {
    gameId: 'build-resolution-qua-test',
    status: 'active',
    players: [
      {
        id: 'p1',
        role: 'player',
        faction: args.faction ?? 'ancient',
        health: 25,
        lines: args.lines,
        joiningLines: args.joiningLines ?? 0,
      },
    ],
    gameData: {
      turnNumber,
      ships: { p1: args.ships ?? [] },
      turnData: {
        commitments: {
          [`BUILD_${turnNumber}`]: {
            p1: { revealPayload: args.payload },
          },
        },
      },
    },
  };
}

function resolve(state: any) {
  return resolveBuildSubmitAuthoritatively({
    state,
    turnNumber: state.gameData.turnNumber,
    nowMs: 1000,
  });
}

Deno.test('whole-reveal bot evidence uses successful purchases and distinguishes manual ANT from Zenith production', () => {
  for (const paidAnt of [false, true]) {
    const state = createResolutionState({ faction: 'xenite', lines: 40, payload: {
      builds: [{ shipDefId: 'ZEN', count: 3 }, { shipDefId: 'ANT', count: paidAnt ? 4 : 3 }],
    } });
    state.players.push({ id: 'bot', role: 'player', faction: 'human', health: 25, lines: 0, joiningLines: 0 });
    state.controllersByPlayerId = { p1: { kind: 'human' }, bot: { kind: 'bot', speciesId: 'HUM', chosenPlanId: 'hum_orbital_carrier_earthship_shell' } };
    const result = resolve(state);
    const metadata = getBotAdaptationState(state.controllersByPlayerId.bot)!;
    assert.equal(metadata.opening.status, paidAnt ? 'disqualified' : 'qualified');
    assert.equal(result.events.filter((event: any) => event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL' && event.shipDefId === 'ANT').length, paidAnt ? 1 : 0);
    const before = structuredClone(metadata);
    assert.equal(resolve(state).alreadyApplied, true);
    assert.deepEqual(getBotAdaptationState(state.controllersByPlayerId.bot), before);
  }
});

Deno.test('successful fourth TAC latches completion after real component consumption and once across retries', () => {
  const state = createResolutionState({ faction: 'human', lines: 3, payload: { builds: [{ shipDefId: 'TAC', count: 1 }] }, ships: [
    ...Array.from({ length: 3 }, (_, index) => ({ instanceId: `tac-${index}`, shipDefId: 'TAC' })),
    { instanceId: 'def-a', shipDefId: 'DEF' }, { instanceId: 'def-b', shipDefId: 'DEF' }, { instanceId: 'fig', shipDefId: 'FIG' },
  ] });
  state.players.push({ id: 'enemy', role: 'player', faction: 'human', health: 25, lines: 0, joiningLines: 0 });
  state.controllersByPlayerId = { p1: { kind: 'bot', speciesId: 'HUM', chosenPlanId: 'hum_carrier_tactical_wall' }, enemy: { kind: 'human' } };
  resolve(state);
  assert.equal(state.gameData.ships.p1.length, 4);
  assert.deepEqual(getBotAdaptationState(state.controllersByPlayerId.p1)!.completion!.milestones, ['TAC4']);
  const before = structuredClone(state.controllersByPlayerId.p1);
  resolve(state); assert.deepEqual(state.controllersByPlayerId.p1, before);
});

Deno.test('submission carries equal-count manual display order into authoritative archive formatting', () => {
  const payload = {
    builds: [
      { shipDefId: 'DEF', count: 1 },
      { shipDefId: 'FIG', count: 1 },
    ],
    buildGroupOrder: [
      { shipDefId: 'FIG', afterCaptureSequence: 1 },
      { shipDefId: 'DEF', afterCaptureSequence: 1 },
    ],
  };
  const state = createResolutionState({ lines: 10, payload, faction: 'human' });
  const result = resolve(state);
  const manualEvents = result.events.filter((event: any) =>
    event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL'
  );
  assert.deepEqual(
    manualEvents.map((event: any) => [event.shipDefId, event.appearanceAnchor, event.appearanceRank]),
    [['DEF', 1, 1], ['FIG', 1, 2]],
  );

  const scratch = foldBattleLogCaptureEventsIntoScratch(
    {
      currentTurnCapture: {
        turnNumber: 1,
        diceValue: 4,
        buildAtomsByPlayerId: {
          p1: [{ kind: 'reroll', sourceShipDefId: 'KNO', values: [2, 4] }],
        },
        battleAtomsByPlayerId: { p1: [] },
        savedResourcesByPlayerId: {},
      },
      lastFinalizedTurnNumber: 0,
    },
    result.events,
  );
  const summary = buildBattleLogTurnSummaryFromScratch({
    scratch,
    finalizedTurnNumber: 1,
    finalizedState: state,
  });
  assert.deepEqual(summary.buildLinesByPlayerId.p1, [
    '1 x FIG',
    '1 x DEF',
    'KNO rerolled 2 -> 4',
  ]);
});

Deno.test('build resolution persists ordered QUA selected numbers on successful creation', () => {
  const state = createResolutionState({
    lines: 15,
    payload: {
      builds: [{ shipDefId: 'QUA', count: 3 }],
      quantumMysticSelections: [6, 2, 4],
    },
  });

  resolve(state);
  assert.deepEqual(
    state.gameData.ships.p1.map((ship: any) => ship.permanentConfiguration?.selectedNumber),
    [6, 2, 4],
  );
});

Deno.test('skipped QUA attempts persist no shifted configuration', () => {
  const state = createResolutionState({
    lines: 5,
    payload: {
      builds: [{ shipDefId: 'QUA', count: 2 }],
      quantumMysticSelections: [1, 6],
    },
  });

  const result = resolve(state);
  assert.equal(state.gameData.ships.p1.length, 1);
  assert.equal(state.gameData.ships.p1[0].permanentConfiguration.selectedNumber, 1);
  assert.equal(
    result.events.some((event) =>
      event.type === 'BUILD_ATTEMPT_SKIPPED' &&
      event.shipDefId === 'QUA' &&
      event.attemptIndex === 1 &&
      event.reason === 'insufficient_ordinary_lines'
    ),
    true,
  );
});

Deno.test('legacy invalid committed QUA attempts skip before spending resources', () => {
  for (const quantumMysticSelections of [undefined, [0], [7], ['4']]) {
    const payload: Record<string, unknown> = {
      builds: [{ shipDefId: 'QUA', count: 1 }],
      ...(typeof quantumMysticSelections === 'undefined' ? {} : { quantumMysticSelections }),
    };
    const state = createResolutionState({ lines: 5, payload });
    const result = resolve(state);

    assert.deepEqual(state.gameData.ships.p1, []);
    assert.equal(state.players[0].lines, 5);
    assert.equal(
      result.events.some((event) =>
        event.type === 'BUILD_ATTEMPT_SKIPPED' &&
        event.reason === 'invalid_permanent_configuration'
      ),
      true,
    );
  }
});

Deno.test('generic maximum quantity permits six QUA and skips a seventh', () => {
  const sixState = createResolutionState({
    lines: 30,
    payload: {
      builds: [{ shipDefId: 'QUA', count: 6 }],
      quantumMysticSelections: [1, 2, 3, 4, 5, 6],
    },
  });
  resolve(sixState);
  assert.equal(sixState.gameData.ships.p1.length, 6);

  const seventhState = createResolutionState({
    lines: 5,
    ships: sixState.gameData.ships.p1,
    payload: {
      builds: [{ shipDefId: 'QUA', count: 1 }],
      quantumMysticSelections: [3],
    },
  });
  const seventh = resolve(seventhState);
  assert.equal(seventhState.gameData.ships.p1.length, 6);
  assert.equal(seventhState.players[0].lines, 5);
  assert.equal(
    seventh.events.some((event) =>
      event.type === 'BUILD_ATTEMPT_SKIPPED' && event.reason === 'max_quantity_reached'
    ),
    true,
  );
});

Deno.test('generic maximum quantity builds three Spirals and skips an over-cap attempt without spending its lines', () => {
  const threeState = createResolutionState({
    lines: 18,
    payload: { builds: [{ shipDefId: 'SPI', count: 3 }] },
  });
  resolve(threeState);
  assert.equal(threeState.gameData.ships.p1.filter((ship: any) => ship.shipDefId === 'SPI').length, 3);
  assert.equal(threeState.players[0].lines, 0);

  const fourthState = createResolutionState({
    lines: 6,
    ships: threeState.gameData.ships.p1,
    payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
  });
  const fourth = resolve(fourthState);
  assert.equal(fourthState.gameData.ships.p1.filter((ship: any) => ship.shipDefId === 'SPI').length, 3);
  assert.equal(fourthState.players[0].lines, 6);
  assert.equal(
    fourth.events.some((event) =>
      event.type === 'BUILD_ATTEMPT_SKIPPED' &&
      event.shipDefId === 'SPI' &&
      event.reason === 'max_quantity_reached'
    ),
    true,
  );
});

Deno.test('Spiral Drawing eligibility records only the exact successful one-to-two creation', () => {
  for (const startingCount of [0, 2]) {
    const state = createResolutionState({
      lines: 6,
      ships: Array.from({ length: startingCount }, (_, index) => ({
        instanceId: `existing-${index + 1}`,
        shipDefId: 'SPI',
      })),
      payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
    });
    resolve(state);
    assert.equal(
      state.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId,
      undefined,
    );
  }

  const state = createResolutionState({
    lines: 6,
    ships: [{ instanceId: 'existing-1', shipDefId: 'SPI' }],
    payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
  });
  resolve(state);
  const createdSecond = state.gameData.ships.p1[1];
  assert.deepEqual(
    state.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId,
    { p1: { sourceInstanceId: createdSecond.instanceId, turnNumber: 1 } },
  );
});

Deno.test('multi-Spiral Drawing records the second and the third grants no new action', () => {
  for (const scenario of [
    { startingCount: 1, buildCount: 2, expectedIndex: 1 },
    { startingCount: 0, buildCount: 2, expectedIndex: 1 },
    { startingCount: 0, buildCount: 3, expectedIndex: 1 },
  ]) {
    const state = createResolutionState({
      lines: scenario.buildCount * 6,
      ships: Array.from({ length: scenario.startingCount }, (_, index) => ({
        instanceId: `existing-${index + 1}`,
        shipDefId: 'SPI',
      })),
      payload: { builds: [{ shipDefId: 'SPI', count: scenario.buildCount }] },
    });
    resolve(state);
    const marker = state.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId.p1;
    assert.equal(marker.sourceInstanceId, state.gameData.ships.p1[scenario.expectedIndex].instanceId);
    assert.equal(marker.turnNumber, 1);
  }
});

Deno.test('failed and over-cap Spiral attempts do not create or replace eligibility', () => {
  const insufficient = createResolutionState({
    lines: 0,
    ships: [{ instanceId: 'existing-1', shipDefId: 'SPI' }],
    payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
  });
  resolve(insufficient);
  assert.equal(
    insufficient.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId,
    undefined,
  );

  const atCapacity = createResolutionState({
    lines: 6,
    ships: [
      { instanceId: 'existing-1', shipDefId: 'SPI' },
      { instanceId: 'existing-2', shipDefId: 'SPI' },
      { instanceId: 'existing-3', shipDefId: 'SPI' },
    ],
    payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
  });
  resolve(atCapacity);
  assert.equal(
    atCapacity.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId,
    undefined,
  );
});

Deno.test('build retry preserves the second-Spiral marker and a later replacement gets fresh eligibility', () => {
  const state = createResolutionState({
    lines: 6,
    ships: [{ instanceId: 'existing-1', shipDefId: 'SPI' }],
    payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
  });
  resolve(state);
  const firstMarker = structuredClone(
    state.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId.p1,
  );
  const retry = resolve(state);
  assert.equal(retry.alreadyApplied, true);
  assert.deepEqual(
    state.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId.p1,
    firstMarker,
  );

  const replacementState = createResolutionState({
    turnNumber: 4,
    lines: 6,
    ships: [{ instanceId: 'surviving-1', shipDefId: 'SPI' }],
    payload: { builds: [{ shipDefId: 'SPI', count: 1 }] },
  });
  replacementState.gameData.powerMemory = {
    onceOnlyFired: { [`${firstMarker.sourceInstanceId}::SPI#0`]: true },
  };
  resolve(replacementState);
  const replacement = replacementState.gameData.ships.p1[1];
  assert.deepEqual(
    replacementState.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId.p1,
    { sourceInstanceId: replacement.instanceId, turnNumber: 4 },
  );
});

Deno.test('Ancient Frigate creation consumes foreign components and keeps its trigger memory', () => {
  const state = createResolutionState({
    lines: 0,
    ships: [
      { instanceId: 'def-component', shipDefId: 'DEF' },
      { instanceId: 'fig-component', shipDefId: 'FIG' },
    ],
    payload: {
      builds: [{ shipDefId: 'FRI', count: 1 }],
      frigateTriggers: [4],
    },
  });
  state.players[0].joiningLines = 3;
  resolve(state);
  assert.deepEqual(
    state.gameData.ships.p1.map((ship: any) => ship.shipDefId),
    ['FRI'],
  );
  const frigate = state.gameData.ships.p1[0];
  assert.equal(state.gameData.powerMemory.frigateTriggerByInstanceId[frigate.instanceId], 4);
  assert.equal(frigate.permanentConfiguration, undefined);
});

Deno.test('Ancient Frigate creation without foreign components uses ordinary component validation', () => {
  const state = createResolutionState({
    lines: 0,
    payload: {
      builds: [{ shipDefId: 'FRI', count: 1 }],
      frigateTriggers: [4],
    },
  });
  state.players[0].joiningLines = 3;
  const result = resolve(state);

  assert.deepEqual(state.gameData.ships.p1, []);
  assert.equal(state.players[0].joiningLines, 3);
  assert.equal(
    result.events.some((event: any) =>
      event.type === 'BUILD_ATTEMPT_SKIPPED' &&
      event.shipDefId === 'FRI' &&
      event.reason === 'missing_components'
    ),
    true,
  );
});

Deno.test('normal LEG and ZEN builds use shared immediate Drawing consequences', () => {
  const zenState = createResolutionState({
    lines: 9,
    payload: {
      builds: [
        { shipDefId: 'ZEN', count: 1 },
        { shipDefId: 'ANT', count: 1 },
      ],
      buildGroupOrder: [{ shipDefId: 'ZEN', afterCaptureSequence: 0 }],
    },
  });
  zenState.players[0].faction = 'xenite';
  const zenResult = resolve(zenState);
  assert.equal(zenResult.alreadyApplied, false);
  assert.deepEqual(
    zenState.gameData.ships.p1.map((entry: any) => entry.shipDefId),
    ['ZEN', 'ANT'],
  );
  assert.equal(
    zenState.gameData.ships.p1.find((entry: any) => entry.shipDefId === 'ANT')
      ?.chargesCurrent,
    1,
  );
  assert.equal(zenState.players[0].lines, 0);
  assert.equal(zenState.gameData.turnData.shipsMadeThisTurnByPlayerId.p1, 2);
  assert.deepEqual(
    zenResult.events.filter((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL' ||
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_PRODUCED'
    ).map((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL'
        ? `${event.shipDefId}:manual`
        : `${event.shipDefId}:${event.sourceShipDefId}`
    ),
    ['ZEN:manual', 'ANT:ZEN'],
  );
  assert.deepEqual(
    zenResult.events.find((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_PRODUCED'
    )?.producedBuildOccurrence,
    { stage: 'drawing' },
  );
  assert.equal(
    zenResult.events.find((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_PRODUCED'
    )?.sourceShipInstanceId,
    zenState.gameData.ships.p1.find((entry: any) => entry.shipDefId === 'ZEN')
      ?.instanceId,
  );
  const zenManualCapture = zenResult.events.find((event: any) =>
    event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL' && event.shipDefId === 'ZEN'
  );
  const zenProducedCapture = zenResult.events.find((event: any) =>
    event.type === 'BATTLE_LOG_CAPTURE_BUILD_PRODUCED' && event.sourceShipDefId === 'ZEN'
  );
  assert.deepEqual(
    [zenManualCapture?.appearanceAnchor, zenManualCapture?.appearanceRank],
    [0, 1],
  );
  assert.deepEqual(
    [zenProducedCapture?.appearanceAnchor, zenProducedCapture?.appearanceRank],
    [0, 1.5],
  );
  const zenScratch = foldBattleLogCaptureEventsIntoScratch(
    { currentTurnCapture: null, lastFinalizedTurnNumber: 0 },
    zenResult.events,
  );
  const zenSummary = buildBattleLogTurnSummaryFromScratch({
    scratch: zenScratch,
    finalizedTurnNumber: 1,
    finalizedState: zenState,
  });
  assert.deepEqual(zenSummary.buildLinesByPlayerId.p1, [
    '1 x ANT (ZEN)',
    '1 x ZEN',
  ]);

  const legState = createResolutionState({
    lines: 8,
    payload: { builds: [{ shipDefId: 'LEG', count: 1 }] },
  });
  legState.players[0].faction = 'centaur';
  const legResult = resolve(legState);
  assert.deepEqual(
    legState.gameData.ships.p1.map((entry: any) => entry.shipDefId),
    ['LEG'],
  );
  assert.equal(legState.players[0].lines, 0);
  assert.equal(legState.players[0].joiningLines, 4);
  assert.equal(legState.gameData.turnData.shipsMadeThisTurnByPlayerId.p1, 1);
  assert.deepEqual(
    legResult.events.filter((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL'
    ).map((event: any) => event.shipDefId),
    ['LEG'],
  );

  const zenWithoutPayloadAnt = createResolutionState({
    lines: 9,
    payload: { builds: [{ shipDefId: 'ZEN', count: 1 }] },
  });
  zenWithoutPayloadAnt.players[0].faction = 'xenite';
  resolve(zenWithoutPayloadAnt);
  assert.deepEqual(
    zenWithoutPayloadAnt.gameData.ships.p1.map((entry: any) =>
      entry.shipDefId
    ),
    ['ZEN', 'ANT'],
  );
});

Deno.test('Evolver conversion capture uses authoritative EVO processing order', () => {
  const state = createResolutionState({
    lines: 0,
    ships: [
      { instanceId: 'evo-1', shipDefId: 'EVO' },
      { instanceId: 'evo-2', shipDefId: 'EVO' },
      { instanceId: 'xen-1', shipDefId: 'XEN' },
      { instanceId: 'xen-2', shipDefId: 'XEN' },
    ],
    payload: {
      builds: [],
      evolverChoices: [
        { sourceKey: 'untrusted-first', choiceId: 'hold' },
        { sourceKey: 'untrusted-second', choiceId: 'oxite' },
      ],
    },
  });
  state.players[0].faction = 'xenite';

  const result = resolve(state);
  const capture = result.events.find((event: any) =>
    event.type === 'BATTLE_LOG_CAPTURE_BUILD_PRODUCED' &&
    event.sourceShipDefId === 'EVO'
  );
  assert.equal(capture?.shipDefId, 'OXI');
  assert.equal(capture?.sourceShipInstanceId, 'evo-2');
});

Deno.test('EVO-produced components and later faces use submitted first-appearance order', () => {
  for (const testCase of [
    { conversionShipDefId: 'OXI', faceShipDefId: 'OXF', choiceId: 'oxite' },
    { conversionShipDefId: 'AST', faceShipDefId: 'ASF', choiceId: 'asterite' },
  ] as const) {
    const payload = {
      builds: [
        { shipDefId: 'BUG', count: 1 },
        { shipDefId: testCase.faceShipDefId, count: 1 },
      ],
      buildGroupOrder: [
        { shipDefId: testCase.faceShipDefId, afterCaptureSequence: 0 },
        { shipDefId: 'BUG', afterCaptureSequence: 0 },
        {
          shipDefId: testCase.conversionShipDefId,
          sourceShipDefId: 'EVO',
          afterCaptureSequence: 0,
        },
      ],
      evolverChoices: [{ sourceKey: 'evo-1', choiceId: testCase.choiceId }],
    };
    const state = createResolutionState({
      lines: 6,
      joiningLines: 4,
      faction: 'xenite',
      ships: [
        { instanceId: 'evo-1', shipDefId: 'EVO' },
        { instanceId: 'xen-1', shipDefId: 'XEN' },
        { instanceId: 'existing-component', shipDefId: testCase.conversionShipDefId },
      ],
      payload,
    });
    const result = resolve(state);
    const produced = result.events.find((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_PRODUCED' &&
      event.sourceShipDefId === 'EVO'
    );
    const face = result.events.find((event: any) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL' &&
      event.shipDefId === testCase.faceShipDefId
    );
    assert.deepEqual(
      [face?.appearanceAnchor, face?.appearanceRank],
      [0, 3],
    );
    assert.deepEqual(
      [produced?.appearanceAnchor, produced?.appearanceRank],
      [0, 1],
    );

    const scratch = foldBattleLogCaptureEventsIntoScratch(
      { currentTurnCapture: null, lastFinalizedTurnNumber: 0 },
      result.events,
    );
    const summary = buildBattleLogTurnSummaryFromScratch({
      scratch,
      finalizedTurnNumber: 1,
      finalizedState: state,
    });
    assert.deepEqual(summary.buildLinesByPlayerId.p1, [
      `1 x ${testCase.faceShipDefId}`,
      '1 x BUG',
      `1 x ${testCase.conversionShipDefId} (EVO)`,
    ]);
  }
});

Deno.test('a later EVO conversion stays above a face built from existing components', () => {
  const state = createResolutionState({
    lines: 0,
    joiningLines: 4,
    faction: 'xenite',
    ships: [
      { instanceId: 'evo-1', shipDefId: 'EVO' },
      { instanceId: 'xen-1', shipDefId: 'XEN' },
      { instanceId: 'oxi-1', shipDefId: 'OXI' },
      { instanceId: 'oxi-2', shipDefId: 'OXI' },
      { instanceId: 'evo-component', shipDefId: 'EVO' },
    ],
    payload: {
      builds: [{ shipDefId: 'OXF', count: 1 }],
      buildGroupOrder: [
        { shipDefId: 'OXI', sourceShipDefId: 'EVO', afterCaptureSequence: 0 },
        { shipDefId: 'OXF', afterCaptureSequence: 0 },
      ],
      evolverChoices: [{ sourceKey: 'evo-1', choiceId: 'oxite' }],
    },
  });
  const result = resolve(state);
  const scratch = foldBattleLogCaptureEventsIntoScratch(
    { currentTurnCapture: null, lastFinalizedTurnNumber: 0 },
    result.events,
  );
  const summary = buildBattleLogTurnSummaryFromScratch({
    scratch,
    finalizedTurnNumber: 1,
    finalizedState: state,
  });
  assert.deepEqual(summary.buildLinesByPlayerId.p1, [
    '1 x OXI (EVO)',
    '1 x OXF',
  ]);
});

Deno.test('Drawing build resolution consumes turn-start Simulacrum copies as upgrade components', () => {
  const state = createResolutionState({
    turnNumber: 2,
    lines: 0,
    payload: { builds: [{ shipDefId: 'TAC', count: 1 }] },
  });
  state.players.push({
    id: 'p2',
    role: 'player',
    faction: 'human',
    health: 25,
    lines: 0,
    joiningLines: 0,
  });
  state.players[0].joiningLines = 3;
  state.gameData.currentPhase = 'build';
  state.gameData.currentSubPhase = 'drawing';
  state.gameData.ships.p2 = [];
  state.gameData.ancient = {
    schemaVersion: 1,
    energyByPlayerId: {},
    pendingSimulacrumCopies: [
      {
        pendingCopyId: 'copy-def-1',
        declarationId: 'declaration-1',
        ownerPlayerId: 'p1',
        sourceTargetInstanceId: 'source-def-1',
        copiedShipDefId: 'DEF',
        queuedTurnNumber: 1,
        materializationTurnNumber: 2,
        queueOrder: 0,
        capturedStartOfBattleCharges: 0,
        permanentConfiguration: {},
        sourceMode: 'primary',
        status: 'queued',
      },
      {
        pendingCopyId: 'copy-def-2',
        declarationId: 'declaration-1',
        ownerPlayerId: 'p1',
        sourceTargetInstanceId: 'source-def-2',
        copiedShipDefId: 'DEF',
        queuedTurnNumber: 1,
        materializationTurnNumber: 2,
        queueOrder: 1,
        capturedStartOfBattleCharges: 0,
        permanentConfiguration: {},
        sourceMode: 'primary',
        status: 'queued',
      },
      {
        pendingCopyId: 'copy-fig',
        declarationId: 'declaration-1',
        ownerPlayerId: 'p1',
        sourceTargetInstanceId: 'source-fig',
        copiedShipDefId: 'FIG',
        queuedTurnNumber: 1,
        materializationTurnNumber: 2,
        queueOrder: 2,
        capturedStartOfBattleCharges: 0,
        permanentConfiguration: {},
        sourceMode: 'primary',
        status: 'queued',
      },
    ],
  };

  const materialized = materializeQueuedSimulacrumCopiesAtTurnStart(state, 2, 900);
  const result = resolve(materialized.state);

  assert.deepEqual(
    materialized.state.gameData.ships!.p1.map((ship: any) => ship.shipDefId),
    ['TAC'],
  );
  assert.equal(materialized.state.players[0].joiningLines, 0);
  assert.equal(
    result.events.some((event) =>
      event.type === 'BATTLE_LOG_CAPTURE_BUILD_MANUAL' &&
      event.shipDefId === 'TAC'
    ),
    true,
  );
});

Deno.test('turn-start copied LEG joining lines fund an upgrade in the same Drawing', () => {
  const state = createResolutionState({
    turnNumber: 2,
    lines: 0,
    ships: [
      { instanceId: 'ang-1', shipDefId: 'ANG' },
      { instanceId: 'ang-2', shipDefId: 'ANG' },
    ],
    payload: { builds: [{ shipDefId: 'FUR', count: 1 }] },
  });
  state.players[0].faction = 'centaur';
  state.players.push({
    id: 'p2',
    role: 'player',
    faction: 'human',
    health: 25,
    lines: 0,
    joiningLines: 0,
  });
  state.gameData.ships.p2 = [];
  state.gameData.ancient = {
    schemaVersion: 1,
    energyByPlayerId: {},
    acceptedDeclarationByPlayerId: {},
    solarLedgerByPlayerId: {},
    pendingBlackHoleDestructions: [],
    pendingSimulacrumCopies: [{
      pendingCopyId: 'copy-leg',
      declarationId: 'declaration-1',
      ownerPlayerId: 'p1',
      sourceTargetInstanceId: 'source-leg',
      copiedShipDefId: 'LEG',
      queuedTurnNumber: 1,
      materializationTurnNumber: 2,
      queueOrder: 0,
      capturedStartOfBattleCharges: 0,
      permanentConfiguration: {},
      sourceMode: 'primary',
      status: 'queued',
    }],
  };

  const materialized = materializeQueuedSimulacrumCopiesAtTurnStart(
    state,
    2,
    500,
    () => 'copied-leg',
  );
  assert.equal(materialized.state.players[0].joiningLines, 4);
  const result = resolve(materialized.state);
  assert.equal(result.alreadyApplied, false);
  assert.equal(materialized.state.players[0].joiningLines, 0);
  assert.deepEqual(
    materialized.state.gameData.ships!.p1.map((entry: any) => entry.shipDefId),
    ['LEG', 'FUR'],
  );
});

Deno.test('unused copied LEG lines clamp only through ordinary persistence', () => {
  const state = createResolutionState({
    turnNumber: 2,
    lines: 0,
    payload: { builds: [] },
  });
  state.players[0].faction = 'centaur';
  state.players[0].joiningLines = 11;
  state.players.push({
    id: 'p2',
    role: 'player',
    faction: 'human',
    health: 25,
    lines: 0,
    joiningLines: 0,
  });
  state.gameData.ships.p2 = [];
  state.gameData.ancient = {
    schemaVersion: 1,
    energyByPlayerId: {},
    acceptedDeclarationByPlayerId: {},
    solarLedgerByPlayerId: {},
    pendingBlackHoleDestructions: [],
    pendingSimulacrumCopies: [{
      pendingCopyId: 'copy-leg',
      declarationId: 'declaration-1',
      ownerPlayerId: 'p1',
      sourceTargetInstanceId: 'source-leg',
      copiedShipDefId: 'LEG',
      queuedTurnNumber: 1,
      materializationTurnNumber: 2,
      queueOrder: 0,
      capturedStartOfBattleCharges: 0,
      permanentConfiguration: {},
      sourceMode: 'primary',
      status: 'queued',
    }],
  };

  const materialized = materializeQueuedSimulacrumCopiesAtTurnStart(
    state,
    2,
    500,
    () => 'copied-leg',
  );
  assert.equal(materialized.state.players[0].joiningLines, 15);
  resolve(materialized.state);
  assert.equal(materialized.state.players[0].joiningLines, 12);
});

Deno.test('successful DRE records only current-turn consumed components without changing ships made', () => {
  const state = createResolutionState({
    turnNumber: 2,
    lines: 2,
    joiningLines: 10,
    faction: 'human',
    ships: [
      { instanceId: 'old-def', shipDefId: 'DEF', createdTurn: 1 },
      { instanceId: 'old-fig-1', shipDefId: 'FIG', createdTurn: 1 },
      { instanceId: 'old-fig-2', shipDefId: 'FIG', createdTurn: 1 },
      { instanceId: 'old-fig-3', shipDefId: 'FIG', createdTurn: 1 },
      { instanceId: 'old-com', shipDefId: 'COM', createdTurn: 1 },
    ],
    payload: {
      builds: [
        { shipDefId: 'DEF', count: 1 },
        { shipDefId: 'DRE', count: 1 },
      ],
    },
  });

  resolve(state);

  assert.equal(state.gameData.turnData.shipsMadeThisTurnByPlayerId.p1, 2);
  const dreadnought = state.gameData.ships.p1.find(
    (ship: any) => ship.shipDefId === 'DRE',
  );
  assert.equal(
    state.gameData.turnData
      .dreadnoughtConsumedCurrentTurnComponentsByInstanceId[dreadnought.instanceId],
    1,
  );
  assert.deepEqual(
    state.gameData.ships.p1.map((ship: any) => ship.shipDefId),
    ['DRE'],
  );
});

Deno.test('DRE records no exclusion when all consumed components are from earlier turns', () => {
  const state = createResolutionState({
    lines: 0,
    joiningLines: 10,
    faction: 'human',
    ships: [
      { instanceId: 'old-def-1', shipDefId: 'DEF', createdTurn: 0 },
      { instanceId: 'old-def-2', shipDefId: 'DEF', createdTurn: 0 },
      { instanceId: 'old-fig-1', shipDefId: 'FIG', createdTurn: 0 },
      { instanceId: 'old-fig-2', shipDefId: 'FIG', createdTurn: 0 },
      { instanceId: 'old-fig-3', shipDefId: 'FIG', createdTurn: 0 },
      { instanceId: 'old-com', shipDefId: 'COM', createdTurn: 0 },
    ],
    payload: { builds: [{ shipDefId: 'DRE', count: 1 }] },
  });

  resolve(state);

  assert.equal(state.gameData.turnData.shipsMadeThisTurnByPlayerId.p1, 1);
  assert.equal(
    state.gameData.turnData.dreadnoughtConsumedCurrentTurnComponentsByInstanceId,
    undefined,
  );
});

Deno.test('failed DRE does not record reserved current-turn components', () => {
  const state = createResolutionState({
    lines: 0,
    joiningLines: 9,
    faction: 'human',
    ships: [
      { instanceId: 'new-def-1', shipDefId: 'DEF', createdTurn: 1 },
      { instanceId: 'new-def-2', shipDefId: 'DEF', createdTurn: 1 },
      { instanceId: 'new-fig-1', shipDefId: 'FIG', createdTurn: 1 },
      { instanceId: 'new-fig-2', shipDefId: 'FIG', createdTurn: 1 },
      { instanceId: 'new-fig-3', shipDefId: 'FIG', createdTurn: 1 },
      { instanceId: 'new-com', shipDefId: 'COM', createdTurn: 1 },
    ],
    payload: { builds: [{ shipDefId: 'DRE', count: 1 }] },
  });

  const result = resolve(state);

  assert.equal(
    result.events.some((event: any) =>
      event.type === 'BUILD_ATTEMPT_SKIPPED' &&
      event.shipDefId === 'DRE' &&
      event.reason === 'insufficient_joining_lines'
    ),
    true,
  );
  assert.equal(state.gameData.ships.p1.length, 6);
  assert.equal(
    state.gameData.turnData.dreadnoughtConsumedCurrentTurnComponentsByInstanceId,
    undefined,
  );
});

Deno.test('non-DRE upgrades do not record DRE component exclusions', () => {
  const state = createResolutionState({
    lines: 0,
    joiningLines: 3,
    faction: 'human',
    ships: [
      { instanceId: 'new-def', shipDefId: 'DEF', createdTurn: 1 },
      { instanceId: 'new-fig', shipDefId: 'FIG', createdTurn: 1 },
    ],
    payload: {
      builds: [{ shipDefId: 'FRI', count: 1 }],
      frigateTriggers: [4],
    },
  });

  resolve(state);

  assert.deepEqual(
    state.gameData.ships.p1.map((ship: any) => ship.shipDefId),
    ['FRI'],
  );
  assert.equal(
    state.gameData.turnData.dreadnoughtConsumedCurrentTurnComponentsByInstanceId,
    undefined,
  );
});
