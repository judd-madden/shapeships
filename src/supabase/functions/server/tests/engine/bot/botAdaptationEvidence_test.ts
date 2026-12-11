import assert from "node:assert/strict";
import {
  getBotAdaptationState,
  recordBotDrawingEvidence,
} from "../../../engine/bot/botAdaptationEvidence.ts";
import {
  appendShipActivationCueBatch,
  getResolvedActivationOutcomes,
} from "../../../engine/state/shipActivationCues.ts";
import { resolveBuildSubmitAuthoritatively } from "../../../engine/intent/buildSubmitResolution.ts";
import { resolvePowerAction } from "../../../engine_shared/resolve/resolvePowerAction.ts";
import { replaceChargeDeclarationVisibilityState } from "../../../engine/state/chargeDeclarationVisibility.ts";
import { resolveSolarCastSequence } from "../../../engine/ancient/manualSolarDeclaration.ts";
import { BLACK_HOLE_SOLAR_RESOLVER } from "../../../engine/ancient/blackHoleSolarPower.ts";
import { resolvePhase } from "../../../engine_shared/resolve/resolvePhase.ts";
import { materializeQueuedSimulacrumCopiesAtTurnStart } from "../../../engine/ancient/simulacrumSolarPower.ts";
import type { ResolvedActivationOutcome } from "../../../engine/state/GameStateTypes.ts";

function ship(
  id: string,
  shipDefId: string,
  chargesCurrent = 0,
  createdTurn = 1,
): any {
  return { instanceId: id, shipDefId, chargesCurrent, createdTurn };
}
function create(
  enemyFaction = "human",
  plan = "hum_carrier_tactical_wall",
): any {
  return {
    gameId: "adaptation-evidence",
    status: "active",
    players: [
      {
        id: "bot",
        role: "player",
        faction: "human",
        health: 25,
        lines: 100,
        joiningLines: 0,
      },
      {
        id: "enemy",
        role: "player",
        faction: enemyFaction,
        health: 25,
        lines: 100,
        joiningLines: 0,
      },
    ],
    controllersByPlayerId: {
      bot: { kind: "bot", speciesId: "HUM", chosenPlanId: plan },
      enemy: { kind: "human" },
    },
    gameData: {
      turnNumber: 1,
      currentPhase: "build",
      currentSubPhase: "drawing",
      ships: { bot: [], enemy: [] },
      voidShipsByPlayerId: { bot: [], enemy: [] },
      turnData: {},
      pendingTurn: {
        damageByPlayerId: {},
        healByPlayerId: {},
        breakdownEntries: [],
      },
      powerMemory: { onceOnlyFired: {}, frigateTriggerByInstanceId: {} },
      ancient: {
        schemaVersion: 1,
        energyByPlayerId: {},
        acceptedDeclarationByPlayerId: {},
        solarLedgerByPlayerId: {},
        pendingSimulacrumCopies: [],
        pendingBlackHoleDestructions: [],
      },
    },
  };
}
function draw(
  state: any,
  turn: number,
  enemyBuilds: any[] = [],
  botBuilds: any[] = [],
) {
  state.gameData.turnNumber = turn;
  state.gameData.turnData = {
    turnNumber: turn,
    commitments: {
      [`BUILD_${turn}`]: {
        bot: { revealPayload: { builds: botBuilds } },
        enemy: { revealPayload: { builds: enemyBuilds } },
      },
    },
  };
  state.players.forEach((player: any) => {
    player.lines = 100;
  });
  return resolveBuildSubmitAuthoritatively({
    state,
    turnNumber: turn,
    nowMs: 100,
  });
}
const opening = (state: any) =>
  getBotAdaptationState(state.controllersByPlayerId.bot)!.opening;
const loss = (
  target = "victim",
  owner = "enemy",
): ResolvedActivationOutcome => ({
  playerId: owner,
  kind: "destroy",
  source: {
    type: "ship",
    instanceId: "guardian",
    shipDefId: "GUA",
    effectId: `destroy:${target}`,
  },
  targets: [{ playerId: "bot", shipInstanceId: target }],
});
function initializedLossState(): any {
  const state = create();
  draw(state, 1);
  state.gameData.turnNumber = 2;
  state.gameData.turnData.turnNumber = 2;
  state.gameData.voidShipsByPlayerId.bot = [ship("victim", "CAR")];
  return state;
}

Deno.test("a materialized Simulacrum dependency later destroyed by Guardian counts as an ordinary confirmed loss", () => {
  const state = initializedLossState();
  state.gameData.voidShipsByPlayerId.bot = [];
  state.gameData.ancient.pendingSimulacrumCopies = [{
    pendingCopyId: "copied-carrier",
    declarationId: "accepted-previous-battle",
    ownerPlayerId: "bot",
    sourceTargetInstanceId: "old-enemy-carrier",
    copiedShipDefId: "CAR",
    queuedTurnNumber: 1,
    materializationTurnNumber: 2,
    queueOrder: 0,
    capturedStartOfBattleCharges: 6,
    permanentConfiguration: {},
    sourceMode: "primary",
    status: "queued",
  }];
  const materialized = materializeQueuedSimulacrumCopiesAtTurnStart(
    state,
    2,
    100,
    () => "materialized-carrier",
  );
  const live: any = materialized.state;
  live.gameData.ships!.enemy = [ship("guardian", "GUA", 2)];
  live.gameData.currentPhase = "battle";
  live.gameData.currentSubPhase = "first_strike";
  const destroyed = resolvePowerAction({
    state: live,
    playerId: "enemy",
    phaseKey: "battle.first_strike",
    actionId: "GUA#0",
    sourceInstanceId: "guardian",
    choiceId: "destroy",
    targetInstanceId: "materialized-carrier",
  });
  const outcomes = getResolvedActivationOutcomes({
    stateBeforeResolution: live,
    stateAfterResolution: destroyed.state,
    effects: destroyed.effects,
    effectEvents: destroyed.events,
  });
  const captured = appendShipActivationCueBatch(destroyed.state, {
    phaseKey: "battle.first_strike",
    sources: [],
    resolvedOutcomes: outcomes,
  });
  assert.equal(
    captured.gameData.ancient!.pendingSimulacrumCopies[0].status,
    "materialized",
  );
  assert.deepEqual(
    (captured.controllersByPlayerId!.bot as any).adaptation.losses,
    [{ turnNumber: 2, shipDefIds: ["CAR"] }],
  );
});

Deno.test("exact economy capture handles every species, mirrors, banking, later spending and idempotent resolution", () => {
  for (
    const [faction, id, count, botSpecies] of [
      ["human", "ORB", 4, "HUM"],
      ["xenite", "ZEN", 3, "XEN"],
      ["centaur", "VIG", 4, "CEN"],
      ["ancient", "NEP", 4, "ANC"],
    ] as const
  ) {
    const state = create(faction);
    state.players[0].faction = faction;
    state.controllersByPlayerId.bot.speciesId = botSpecies;
    draw(state, 1);
    draw(state, 2, [{ shipDefId: id, count: 1 }]);
    assert.equal(opening(state).status, "tracking");
    draw(state, 3, [{ shipDefId: id, count: count - 1 }]);
    assert.equal(opening(state).status, "qualified");
    assert.equal(opening(state).qualifiedTurn, 3);
    const before = structuredClone(state.controllersByPlayerId.bot.adaptation);
    assert.equal(
      resolveBuildSubmitAuthoritatively({ state, turnNumber: 3, nowMs: 101 })
        .alreadyApplied,
      true,
    );
    assert.deepEqual(state.controllersByPlayerId.bot.adaptation, before);
    draw(state, 4, [{ shipDefId: "DEF", count: 1 }]);
    assert.equal(opening(state).status, "qualified");
  }
});

Deno.test("mixed openings, mixed final reveals and same-reveal overshoot never qualify", () => {
  for (
    const reveals of [
      [[{ shipDefId: "DEF", count: 1 }], [{ shipDefId: "ORB", count: 4 }]],
      [[{ shipDefId: "ORB", count: 2 }], [{ shipDefId: "ORB", count: 2 }, {
        shipDefId: "FIG",
        count: 1,
      }]],
      [[{ shipDefId: "ORB", count: 2 }], [{ shipDefId: "ORB", count: 3 }]],
    ]
  ) {
    const state = create();
    reveals.forEach((builds, index) => draw(state, index + 1, builds));
    assert.equal(opening(state).status, "disqualified");
  }
});

Deno.test("automatic Zenith production qualifies but manually purchased ANT or XEN disqualifies", () => {
  const pure = create("xenite");
  draw(pure, 1, [{ shipDefId: "ZEN", count: 3 }]);
  assert.equal(opening(pure).status, "qualified");
  assert.equal(
    pure.gameData.ships.enemy.filter((entry: any) => entry.shipDefId === "ANT")
      .length,
    3,
  );
  for (const other of ["ANT", "XEN"]) {
    // Build payloads include the three free ANT; the fourth ANT is the manual purchase.
    const mixed = create("xenite");
    draw(mixed, 1, [{ shipDefId: "ZEN", count: 3 }, {
      shipDefId: other,
      count: other === "ANT" ? 4 : 1,
    }]);
    assert.equal(opening(mixed).status, "disqualified", other);
  }
});

Deno.test("manual events count consumed and destroyed purchases; failed attempts and private submissions do not count", () => {
  const state = create();
  draw(state, 1, [{ shipDefId: "ORB", count: 2 }]);
  state.gameData.voidShipsByPlayerId.enemy = state.gameData.ships.enemy;
  state.gameData.ships.enemy = [];
  state.gameData.turnData.commitments.BUILD_2 = {
    enemy: { revealPayload: { builds: [{ shipDefId: "ORB", count: 2 }] } },
  };
  assert.equal(opening(state).count, 2);
  assert.equal(opening(state).status, "tracking");
  draw(state, 2, [{ shipDefId: "ORB", count: 2 }, {
    shipDefId: "SCI",
    count: 1,
  }]);
  assert.equal(opening(state).status, "qualified");
  const consumed = create("xenite");
  consumed.gameData.ships.enemy = Array.from(
    { length: 6 },
    (_, i) => ship(`x-${i}`, "XEN"),
  );
  draw(consumed, 1, [{ shipDefId: "ZEN", count: 1 }, {
    shipDefId: "CHR",
    count: 1,
  }]);
  assert.equal(
    consumed.gameData.ships.enemy.some((entry: any) =>
      entry.shipDefId === "ZEN"
    ),
    false,
  );
  assert.equal(opening(consumed).count, 1);
  assert.equal(opening(consumed).status, "disqualified");
});

Deno.test("history gaps and legacy saves stay unknown; unresolved Ancient banking retains turn-one evidence", () => {
  const legacy = create();
  draw(legacy, 2, [{ shipDefId: "ORB", count: 4 }]);
  assert.equal(opening(legacy).status, "unknown");
  const gap = create();
  draw(gap, 1);
  draw(gap, 3, [{ shipDefId: "ORB", count: 4 }]);
  assert.equal(opening(gap).status, "unknown");
  const ancient = create();
  ancient.controllersByPlayerId.bot.chosenPlanId = null;
  ancient.controllersByPlayerId.bot.speciesId = "ANC";
  ancient.players[0].faction = "ancient";
  draw(ancient, 1, [{ shipDefId: "ORB", count: 2 }]);
  ancient.controllersByPlayerId.bot.chosenPlanId = "anc_small_econ_siphon";
  draw(ancient, 2, [{ shipDefId: "ORB", count: 2 }]);
  assert.equal(opening(ancient).status, "qualified");
});

Deno.test("milestones latch resolved simultaneous fleet witnesses, not accumulated replacements", () => {
  const state = create();
  for (let turn = 1; turn <= 5; turn += 1) {
    state.gameData.ships.bot = [ship(`tac-${turn}`, "TAC")];
    draw(state, turn);
    assert.deepEqual(
      state.controllersByPlayerId.bot.adaptation.completion.milestones,
      [],
    );
  }
  state.gameData.ships.bot = Array.from(
    { length: 4 },
    (_, i) => ship(`tac-live-${i}`, "TAC"),
  );
  draw(state, 6);
  state.gameData.ships.bot = [];
  draw(state, 7);
  assert.deepEqual(
    state.controllersByPlayerId.bot.adaptation.completion.milestones,
    ["TAC4"],
  );
});

Deno.test("actual Leviathan resolution consumes its dependencies and permanently closes adaptation eligibility", () => {
  const state = create("human", "hum_leviathan");
  draw(state, 1);
  state.gameData.ships.bot = [
    ship("car-a", "CAR"),
    ship("car-b", "CAR"),
    ship("sta-a", "STA"),
    ship("sta-b", "STA"),
    ship("def-a", "DEF"),
    ship("def-b", "DEF"),
  ];
  draw(state, 2, [], [{ shipDefId: "LEV", count: 1 }]);
  assert.equal(state.gameData.ships.bot.length, 1);
  assert.equal(state.gameData.ships.bot[0].shipDefId, "LEV");
  assert.deepEqual(
    state.controllersByPlayerId.bot.adaptation.completion.milestones,
    ["LEV1"],
  );
  draw(state, 3);
  assert.deepEqual(
    state.controllersByPlayerId.bot.adaptation.completion.milestones,
    ["LEV1"],
  );
});

Deno.test("loss evidence survives presentation dedupe, presentation catch, eviction, and reload", () => {
  let state = initializedLossState();
  state = appendShipActivationCueBatch(state, {
    key: "same",
    phaseKey: "battle.first_strike",
    sources: [{ playerId: "enemy", sourceInstanceId: "guardian" }],
  });
  const cues = structuredClone(
    state.gameData.turnData.shipActivationCueBatches,
  );
  state = appendShipActivationCueBatch(state, {
    key: "same",
    phaseKey: "battle.first_strike",
    sources: [],
    resolvedOutcomes: [loss()],
  });
  assert.deepEqual(state.gameData.turnData.shipActivationCueBatches, cues);
  assert.deepEqual(state.controllersByPlayerId.bot.adaptation.losses, [{
    turnNumber: 2,
    shipDefIds: ["CAR"],
  }]);
  const failed = appendShipActivationCueBatch(initializedLossState(), {
    phaseKey: "battle.first_strike",
    sources: null as any,
    resolvedOutcomes: [loss()],
  });
  assert.deepEqual(
    failed.controllersByPlayerId!.bot.kind === "bot" &&
      failed.controllersByPlayerId!.bot.adaptation?.losses,
    [{ turnNumber: 2, shipDefIds: ["CAR"] }],
  );
  for (let i = 0; i < 12; i += 1) {
    state = appendShipActivationCueBatch(state, {
      key: `busy-${i}`,
      phaseKey: "battle.automatic",
      sources: [{ playerId: "enemy", sourceInstanceId: `source-${i}` }],
    });
  }
  state = JSON.parse(JSON.stringify(state));
  assert.equal(state.gameData.turnData.shipActivationCueBatches.length, 8);
  assert.deepEqual(state.controllersByPlayerId.bot.adaptation.losses, [{
    turnNumber: 2,
    shipDefIds: ["CAR"],
  }]);
  state.gameData.turnNumber = 3;
  state.gameData.turnData.turnNumber = 3;
  state = appendShipActivationCueBatch(state, {
    phaseKey: "battle.first_strike",
    sources: [],
    resolvedOutcomes: [loss(), loss()],
  });
  assert.equal(state.controllersByPlayerId.bot.adaptation.losses.length, 2);
  state.gameData.turnNumber = 5;
  state.gameData.turnData.turnNumber = 5;
  state = appendShipActivationCueBatch(state, {
    phaseKey: "battle.first_strike",
    sources: [],
    resolvedOutcomes: [loss()],
  });
  assert.deepEqual(state.controllersByPlayerId.bot.adaptation.losses, [{
    turnNumber: 5,
    shipDefIds: ["CAR"],
  }]);
});

Deno.test("copy events and self-removals are excluded, but removal of a copied dependency and theft count", () => {
  let state = initializedLossState();
  const copy: ResolvedActivationOutcome = {
    playerId: "enemy",
    kind: "copy",
    source: {
      type: "solar",
      solarPowerId: "SSIM",
      ledgerEntryId: "copy-entry",
      pendingCopyId: "copy-id",
    },
    targets: [{ playerId: "bot", shipInstanceId: "victim" }],
  };
  state = appendShipActivationCueBatch(state, {
    phaseKey: "battle.charge_declaration",
    sources: [],
    resolvedOutcomes: [copy, loss("victim", "bot")],
  });
  assert.deepEqual(state.controllersByPlayerId.bot.adaptation.losses, []);
  state = appendShipActivationCueBatch(state, {
    phaseKey: "battle.first_strike",
    sources: [],
    resolvedOutcomes: [loss()],
  });
  assert.deepEqual(
    state.controllersByPlayerId.bot.adaptation.losses[0].shipDefIds,
    ["CAR"],
  );
  const stolen = initializedLossState();
  stolen.gameData.voidShipsByPlayerId.bot = [];
  stolen.gameData.ships.enemy = [ship("victim", "CAR")];
  const theft: ResolvedActivationOutcome = {
    playerId: "enemy",
    kind: "steal",
    source: {
      type: "ship",
      instanceId: "dom",
      shipDefId: "DOM",
      effectId: "theft",
    },
    targets: [{
      playerId: "bot",
      destinationPlayerId: "enemy",
      shipInstanceId: "victim",
    }],
  };
  const after = appendShipActivationCueBatch(stolen, {
    phaseKey: "battle.first_strike",
    sources: [],
    resolvedOutcomes: [theft],
  });
  assert.deepEqual(
    (after.controllersByPlayerId!.bot as any).adaptation.losses[0].shipDefIds,
    ["CAR"],
  );
});

Deno.test("actual Guardian, Pool, Spiral and Domination outcomes capture the bot victim", () => {
  for (const sourceId of ["GUA", "SAC", "SPI", "DOM"]) {
    const state = initializedLossState();
    state.gameData.voidShipsByPlayerId.bot = [];
    state.gameData.ships.bot = [ship("victim", "CAR")];
    state.gameData.ships.enemy = [ship("source", sourceId, 2, 2)];
    state.gameData.currentPhase = "battle";
    state.gameData.currentSubPhase = "first_strike";
    if (sourceId === "SPI") {
      state.gameData.turnData.thirdSpiralFirstStrikeEligibilityByPlayerId = {
        enemy: { turnNumber: 2, sourceInstanceId: "source" },
      };
    }
    const resolved = resolvePowerAction({
      state,
      playerId: "enemy",
      phaseKey: "battle.first_strike",
      actionId: `${sourceId}#0`,
      sourceInstanceId: "source",
      choiceId: sourceId === "DOM" ? "steal" : "destroy",
      targetInstanceId: "victim",
      targetInstanceIds: ["victim"],
    });
    const outcomes = getResolvedActivationOutcomes({
      stateBeforeResolution: state,
      stateAfterResolution: resolved.state,
      effects: resolved.effects,
      effectEvents: resolved.events,
    });
    const captured = appendShipActivationCueBatch(resolved.state, {
      phaseKey: "battle.first_strike",
      sources: [],
      resolvedOutcomes: outcomes,
    });
    assert.deepEqual(
      (captured.controllersByPlayerId!.bot as any).adaptation.losses[0]
        ?.shipDefIds,
      ["CAR"],
      sourceId,
    );
  }
});

Deno.test("actual Equality distinguishes its enemy victim from its own sacrificed matching ship", () => {
  const state = initializedLossState();
  state.gameData.voidShipsByPlayerId.bot = [];
  state.gameData.currentPhase = "battle";
  state.gameData.currentSubPhase = "charge_declaration";
  state.gameData.ships.bot = [ship("victim", "CAR")];
  state.gameData.ships.enemy = [
    ship("equality", "EQU", 1),
    ship("own-car", "CAR"),
  ];
  state.gameData.turnData.chargeDeclarationEligibleSourceIdsByPlayerId = {
    enemy: ["equality"],
    bot: [],
  };
  state.gameData.turnData.chargeDeclarationFleetSnapshotByPlayerId =
    structuredClone(state.gameData.ships);
  replaceChargeDeclarationVisibilityState(state);
  const resolved = resolvePowerAction({
    state,
    playerId: "enemy",
    phaseKey: "battle.charge_declaration",
    actionId: "EQU#0",
    sourceInstanceId: "equality",
    choiceId: "damage",
    targetInstanceIds: ["own-car", "victim"],
  });
  const outcomes = getResolvedActivationOutcomes({
    stateBeforeResolution: state,
    stateAfterResolution: resolved.state,
    effects: resolved.effects,
    effectEvents: resolved.events,
  });
  const captured = appendShipActivationCueBatch(resolved.state, {
    phaseKey: "battle.charge_declaration",
    sources: [],
    resolvedOutcomes: outcomes,
  });
  assert.deepEqual(
    (captured.controllersByPlayerId!.bot as any).adaptation.losses,
    [{ turnNumber: 2, shipDefIds: ["CAR"] }],
  );
});

Deno.test("actual deferred Black Hole destruction records a confirmed loss before the next Drawing", () => {
  const state = initializedLossState();
  state.players[1].faction = "ancient";
  state.gameData.voidShipsByPlayerId.bot = [];
  state.gameData.ships.bot = [ship("victim", "CAR")];
  state.gameData.currentPhase = "battle";
  state.gameData.currentSubPhase = "end_of_turn_resolution";
  const committed = resolveSolarCastSequence({
    state,
    playerId: "enemy",
    declarationId: "black-hole",
    battleTurnNumber: 2,
    initialEnergy: { green: 4, red: 4, blue: 4 },
    casts: [{ solarPowerId: "SBLA", targetInstanceIds: ["victim"] }],
    resolvers: { SBLA: BLACK_HOLE_SOLAR_RESOLVER },
    sourceMode: "manual",
    initialLedgerOrder: 0,
  });
  committed.state.gameData.ancient!.solarLedgerByPlayerId.enemy = {
    battleTurnNumber: 2,
    entries: committed.ledgerEntries,
  };
  const resolved = resolvePhase(
    committed.state,
    "battle.end_of_turn_resolution",
  );
  assert.deepEqual(
    (resolved.state.controllersByPlayerId!.bot as any).adaptation.losses,
    [{ turnNumber: 2, shipDefIds: ["CAR"] }],
  );
});
