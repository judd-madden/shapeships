import assert from "node:assert/strict";
import {
  BOT_ADAPTATION_OPT_INS,
  recordBotDrawingEvidence,
} from "../../../engine/bot/botAdaptationEvidence.ts";
import {
  decideBotAdaptation,
  resolveEffectiveBotPolicy,
} from "../../../engine/bot/botAdaptations.ts";
import {
  ACTIVE_HUMAN_BOT_PLANS,
  chooseDeterministicHumanBotPlanId,
  getHumanBotPlanById,
} from "../../../engine/bot/humanPlans.ts";
import {
  ACTIVE_XENITE_BOT_PLANS,
  chooseDeterministicXeniteBotPlanId,
  getXeniteBotPlanById,
} from "../../../engine/bot/xenitePlans.ts";
import {
  ACTIVE_CENTAUR_BOT_PLANS,
  chooseDeterministicCentaurBotPlanId,
  getCentaurBotPlanById,
} from "../../../engine/bot/centaurPlans.ts";
import { getAncientAuthoredPlanByStrategyId } from "../../../engine/bot/ancientAuthoredPlans.ts";
import {
  ACTIVE_ANCIENT_BOT_STRATEGIES,
  chooseAncientOpeningStrategy,
  getAncientBotStrategyById,
} from "../../../engine/bot/ancientPlans.ts";
import {
  buildDrawingPreludeCarrierIntentForBot,
  runBotsUntilSettled,
} from "../../../engine/bot/botRunner.ts";
import { planBotBuildSubmit } from "../../../engine/bot/buildPlanner.ts";
import { projectPublicSeatControllers } from "../../../engine/bot/botControllerProjection.ts";
import { applyIntent } from "../../../engine/intent/IntentReducer.ts";
import { replaceChargeDeclarationVisibilityState } from "../../../engine/state/chargeDeclarationVisibility.ts";
import type { AuthoredBotPlan } from "../../../engine/bot/botTypes.ts";

function source(id: string): AuthoredBotPlan {
  const plan = getHumanBotPlanById(id) ?? getXeniteBotPlanById(id) ??
    getCentaurBotPlanById(id) ?? getAncientAuthoredPlanByStrategyId(id);
  assert.ok(plan);
  return plan;
}
function ship(id: string, shipDefId: string, chargesCurrent = 0): any {
  return { instanceId: id, shipDefId, chargesCurrent, createdTurn: 1 };
}
function create(
  id: string,
  stock: Record<string, number> = {},
  loss?: string,
): any {
  const plan = source(id);
  const faction = {
    HUM: "human",
    XEN: "xenite",
    CEN: "centaur",
    ANC: "ancient",
  }[plan.speciesId];
  const fleets = {
    bot: Object.entries(stock).flatMap(([def, amount]) =>
      Array.from({ length: amount }, (_, i) => ship(`${def}-${i}`, def))
    ),
    enemy: [ship("guardian", "GUA", 1)],
  };
  const state: any = {
    gameId: `adaptation-${id}`,
    status: "active",
    turnNumber: 3,
    players: [{
      id: "bot",
      role: "player",
      faction,
      health: 25,
      lines: 12,
      joiningLines: 0,
    }, {
      id: "enemy",
      role: "player",
      faction: "human",
      health: 25,
      lines: 0,
      joiningLines: 0,
    }],
    controllersByPlayerId: {
      bot: { kind: "bot", speciesId: plan.speciesId, chosenPlanId: id },
      enemy: { kind: "human" },
    },
    gameData: {
      turnNumber: 3,
      currentPhase: "build",
      currentSubPhase: "drawing",
      diceRoll: 3,
      phaseReadiness: [],
      ships: fleets,
      voidShipsByPlayerId: { bot: [], enemy: [] },
      powerMemory: { onceOnlyFired: {}, frigateTriggerByInstanceId: {} },
      pendingTurn: {
        damageByPlayerId: {},
        healByPlayerId: {},
        breakdownEntries: [],
      },
      ancient: {
        schemaVersion: 1,
        energyByPlayerId: {},
        acceptedDeclarationByPlayerId: {},
        solarLedgerByPlayerId: {},
        pendingSimulacrumCopies: [],
        pendingBlackHoleDestructions: [],
      },
      turnData: {
        turnNumber: 3,
        currentMajorPhase: "build",
        currentSubPhase: "drawing",
        commitments: {},
        effectiveDiceRollByPlayerId: { bot: 3, enemy: 3 },
        chronoswarmRolls: [],
        chronoswarmCountByPlayerId: { bot: stock.CHR ?? 0, enemy: 0 },
        drawingPreludeByPlayerId: Object.fromEntries(
          ["bot", "enemy"].map((playerId) => {
            const passes = playerId === "bot" && stock.CHR ? 2 : 1;
            return [playerId, {
              turnNumber: 3,
              requiredPassCount: passes,
              activePassIndex: passes,
              status: "complete",
              eligibleSourcePowers: [],
              resolvedSourcePowerKeysByPass: {},
            }];
          }),
        ),
        buildDrawingPublicFleetByPlayerId: structuredClone(fleets),
      },
    },
    actions: [],
    events: [],
    battleLogScratch: {
      currentTurnCapture: null,
      lastFinalizedTurnNumber: null,
      archiveCheckpoint: null,
    },
  };
  recordBotDrawingEvidence(state, 1, []);
  recordBotDrawingEvidence(state, 2, []);
  if (loss) {
    state.controllersByPlayerId.bot.adaptation.losses = [{
      turnNumber: 2,
      shipDefIds: [loss],
    }];
  }
  return state;
}
function decide(state: any) {
  const id = state.controllersByPlayerId.bot.chosenPlanId;
  return decideBotAdaptation({
    state,
    playerId: "bot",
    sourcePlan: source(id),
    sourceStrategy: getAncientBotStrategyById(id) ?? undefined,
  });
}
function qualifyGreed(state: any) {
  state.controllersByPlayerId.bot.adaptation.opening = {
    opponentId: "enemy",
    speciesId: "HUM",
    status: "qualified",
    count: 4,
    qualifiedTurn: 2,
  };
}
function submitted(state: any) {
  return state.gameData.turnData.commitments.BUILD_3.bot.revealPayload;
}

const positives: Array<[string, Record<string, number>, string?]> = [
  ["hum_carrier_tactical_wall", { DEF: 2, FIG: 1 }, "CAR"],
  ["hum_leviathan", { ORB: 1 }, "CAR"],
  ["hum_orbital_carrier_earthship_shell", { DEF: 2, FIG: 1 }],
  ["xen_chrono_queen_standard", { XEN: 3 }, "ZEN"],
  ["xen_double_chrono_queen", { CHR: 1, QUE: 1, XEN: 3 }, "ZEN"],
  ["xen_hive", { XEN: 2 }],
  ["cen_greed_dom", {}, "VIG"],
  ["cen_redemption", {}, "VIG"],
  ["cen_greed_kno_des", {}],
  ["anc_cube_quantum_solar_snowball", {}, "CUB"],
  ["anc_vortex_simulacrum", { NEP: 3, PLU: 3, MER: 2 }, "QUA"],
  ["anc_small_econ_siphon", {}],
];

for (const [id, stock, loss] of positives) {
  Deno.test(`opt-in ${id} accepts legal adapted Drawing and preserves its opening identity`, async () => {
    const state = create(id, stock, loss);
    if (!loss) qualifyGreed(state);
    const before = structuredClone(state);
    const decision = decide(state);
    assert.ok(decision, id);
    assert.deepEqual(state, before);
    const result = await runBotsUntilSettled({ state, nowMs: 100 });
    assert.ok(
      result.events.some((event) => event.type === "BUILD_SUBMITTED"),
      JSON.stringify(result.events),
    );
    assert.equal(
      result.events.some((event) => event.type === "BOT_INTENT_REJECTED"),
      false,
    );
    assert.equal(result.state.controllersByPlayerId.bot.chosenPlanId, id);
    const accepted =
      result.state.controllersByPlayerId.bot.adaptation.continuation;
    assert.equal(Boolean(accepted), id !== "hum_carrier_tactical_wall");
    assert.ok(submitted(result.state).builds.length > 0);
    if (id === "hum_carrier_tactical_wall") {
      assert.ok(
        submitted(result.state).builds.some((build: any) =>
          build.shipDefId === "TAC"
        ),
      );
    }
    const resolved = await applyIntent(result.state, "enemy", {
      gameId: state.gameId,
      intentType: "BUILD_SUBMIT",
      turnNumber: 3,
      nonce: "enemy-build",
      payload: { builds: [] },
    }, 101);
    assert.equal(resolved.ok, true, JSON.stringify(resolved.rejected));
    assert.equal(
      resolved.events.some((event) => event.type === "BUILD_ATTEMPT_SKIPPED"),
      false,
      JSON.stringify(resolved.events),
    );
    const reloaded = JSON.parse(JSON.stringify(resolved.state));
    const policy = resolveEffectiveBotPolicy({
      controller: reloaded.controllersByPlayerId.bot,
      sourcePlan: source(id),
      sourceStrategy: getAncientBotStrategyById(id) ?? undefined,
    });
    assert.equal(policy.plan.id === id, id === "hum_carrier_tactical_wall");
  });
}

Deno.test("all opt-ins retain base choices before evidence and unlisted plans ignore identical evidence", async () => {
  for (const [id, stock] of positives) {
    const state = create(id, stock);
    state.gameData.ships.enemy = [];
    state.gameData.turnData.buildDrawingPublicFleetByPlayerId.enemy = [];
    assert.equal(decide(state), null, id);
  }
  for (
    const id of [
      "hum_defense_orbit",
      "xen_mass_bug_basics",
      "cen_fury_rush",
      "anc_mer_aggro",
    ]
  ) {
    const state = create(id);
    qualifyGreed(state);
    state.controllersByPlayerId.bot.adaptation.losses = [{
      turnNumber: 2,
      shipDefIds: ["CAR", "ZEN", "VIG", "CUB"],
    }];
    assert.equal(decide(state), null);
    const expected = planBotBuildSubmit(state, "bot", source(id));
    const result = await runBotsUntilSettled({ state, nowMs: 100 });
    assert.deepEqual(submitted(result.state), expected);
  }
});

Deno.test("spare Zenith losses leave the base plan alone independently of money and other ingredients", async () => {
  for (const lines of [0, 3, 4, 12]) {
    for (const xenites of [0, 6]) {
      const state = create("xen_chrono_queen_standard", {
        ZEN: 1,
        XEN: xenites,
      }, "ZEN");
      state.players[0].lines = lines;
      assert.equal(decide(state), null, `lines=${lines}, XEN=${xenites}`);
      const expected = planBotBuildSubmit(
        state,
        "bot",
        source("xen_chrono_queen_standard"),
      );
      const run = await runBotsUntilSettled({ state, nowMs: 100 });
      assert.deepEqual(submitted(run.state), expected);
      assert.equal(
        run.state.controllersByPlayerId.bot.adaptation.continuation,
        undefined,
      );
    }
  }
  const last = create("xen_chrono_queen_standard", { XEN: 6 }, "ZEN");
  assert.ok(decide(last)?.continuationId);
});

Deno.test("proactive rescue is restricted to a qualified pending milestone, never an unrelated ready upgrade", () => {
  const state = create("xen_chrono_queen_standard", { ZEN: 1, XEN: 6 });
  const rescue = decide(state);
  assert.equal(rescue?.plan.priorityReadyUpgrade, "CHR");
  assert.equal(rescue?.continuationId, undefined);
  state.gameData.ships.enemy[0].chargesCurrent = 0;
  state.gameData.turnData.buildDrawingPublicFleetByPlayerId.enemy[0]
    .chargesCurrent = 0;
  assert.equal(decide(state), null);
  const second = create("xen_double_chrono_queen", {
    CHR: 1,
    QUE: 1,
    ZEN: 1,
    XEN: 6,
  }, "ZEN");
  assert.equal(decide(second), null);
});

Deno.test("Human recurrence requires latest loss in each of the preceding two distinct battles", () => {
  const state = create("hum_carrier_tactical_wall", {}, "CAR");
  state.gameData.ships.enemy[0].chargesCurrent = 0;
  state.gameData.turnData.buildDrawingPublicFleetByPlayerId.enemy[0]
    .chargesCurrent = 0;
  assert.equal(decide(state), null);
  state.controllersByPlayerId.bot.adaptation.losses.push({
    turnNumber: 1,
    shipDefIds: ["CAR"],
  });
  assert.ok(decide(state));
  state.controllersByPlayerId.bot.adaptation.losses[1].turnNumber = 0;
  assert.equal(decide(state), null);
  state.controllersByPlayerId.bot.adaptation.losses = [{
    turnNumber: 1,
    shipDefIds: ["CAR"],
  }];
  assert.equal(decide(state), null);
  const leviathan = create("hum_leviathan", { ORB: 1 }, "CAR");
  leviathan.gameData.ships.enemy[0].chargesCurrent = 0;
  leviathan.gameData.turnData.buildDrawingPublicFleetByPlayerId.enemy[0]
    .chargesCurrent = 0;
  leviathan.controllersByPlayerId.bot.adaptation.losses.push({
    turnNumber: 1,
    shipDefIds: ["STA"],
  });
  assert.ok(decide(leviathan)?.continuationId);
});

Deno.test("proactive Equality requires a charged source and a canonical matching-cost sacrifice; spent one-shot ships are not live pressure", () => {
  const state = create("xen_chrono_queen_standard", { ZEN: 1 });
  const setEnemy = (ships: any[]) => {
    state.gameData.ships.enemy = ships;
    state.gameData.turnData.buildDrawingPublicFleetByPlayerId.enemy =
      structuredClone(ships);
  };
  setEnemy([ship("equality", "EQU", 1), ship("matching", "ZEN")]);
  assert.ok(decide(state)?.continuationId);
  setEnemy([ship("equality", "EQU", 0), ship("matching", "ZEN")]);
  assert.equal(decide(state), null);
  setEnemy([ship("equality", "EQU", 1), ship("wrong-cost", "FIG")]);
  assert.equal(decide(state), null);
  for (const id of ["SAC", "SPI", "DOM"]) {
    setEnemy([ship("spent", id)]);
    state.gameData.powerMemory.onceOnlyFired[`spent::${id}#0`] = true;
    assert.equal(decide(state), null);
  }
});

Deno.test("milestone closure and missing public snapshots or provenance prevent new destruction responses", () => {
  const complete = create("hum_leviathan", { LEV: 1 }, "CAR");
  assert.equal(decide(complete), null);
  const unknown = create("hum_carrier_tactical_wall", {}, "CAR");
  delete unknown.controllersByPlayerId.bot.adaptation;
  assert.equal(decide(unknown), null);
  const privateFleet = create("hum_carrier_tactical_wall", {}, "CAR");
  delete privateFleet.gameData.turnData.buildDrawingPublicFleetByPlayerId;
  assert.equal(decide(privateFleet), null);
});

Deno.test("rejected Drawing does not commit pivot or Ancient continuation progress; accepted retry commits once", async () => {
  const state = create("anc_cube_quantum_solar_snowball", {}, "CUB");
  state.players[0].health = 19;
  state.gameData.turnData.commitments.BUILD_3 = {
    bot: { commitHash: "existing" },
  };
  const result = await runBotsUntilSettled({ state, nowMs: 100 });
  assert.ok(
    result.events.some((event) => event.type === "BOT_INTENT_REJECTED"),
  );
  assert.equal(
    result.state.controllersByPlayerId.bot.adaptation.continuation,
    undefined,
  );
  assert.equal(result.state.controllersByPlayerId.bot.planProgress, undefined);
  delete result.state.gameData.turnData.commitments.BUILD_3;
  const accepted = await runBotsUntilSettled({
    state: result.state,
    nowMs: 101,
  });
  const continuation =
    accepted.state.controllersByPlayerId.bot.adaptation.continuation;
  assert.ok(continuation.progress?.committedBuildGroup);
  assert.equal(
    accepted.state.controllersByPlayerId.bot.planProgress,
    undefined,
  );
  const repeated = await runBotsUntilSettled({
    state: JSON.parse(JSON.stringify(accepted.state)),
    nowMs: 102,
  });
  assert.deepEqual(
    repeated.state.controllersByPlayerId.bot.adaptation.continuation,
    continuation,
  );
  assert.equal(repeated.botStepsApplied, 0);
});

Deno.test("accepted continuation survives turn rollover while Wall reconsideration remains one draw", async () => {
  const state = create("hum_orbital_carrier_earthship_shell");
  qualifyGreed(state);
  const first = await runBotsUntilSettled({ state, nowMs: 100 });
  const next = create("hum_orbital_carrier_earthship_shell");
  next.controllersByPlayerId.bot = JSON.parse(
    JSON.stringify(first.state.controllersByPlayerId.bot),
  );
  next.gameData.turnNumber = 4;
  next.gameData.turnData.turnNumber = 4;
  next.turnNumber = 4;
  for (
    const entry of Object.values(
      next.gameData.turnData.drawingPreludeByPlayerId,
    ) as any[]
  ) entry.turnNumber = 4;
  const later = await runBotsUntilSettled({ state: next, nowMs: 102 });
  assert.equal(
    later.state.controllersByPlayerId.bot.adaptation.continuation.acceptedTurn,
    3,
  );
  assert.ok(
    later.state.gameData.turnData.commitments.BUILD_4.bot.revealPayload.builds
      .some((build: any) => build.shipDefId === "TAC"),
  );
  const wall = create("hum_carrier_tactical_wall");
  wall.controllersByPlayerId.bot.adaptation.losses = [{
    turnNumber: 1,
    shipDefIds: ["CAR"],
  }];
  assert.equal(decide(wall), null);
});

Deno.test("effective Centaur continuation inherits Equality and Knowledge and still declares Equality", async () => {
  const state = create("cen_greed_kno_des");
  qualifyGreed(state);
  const pivot = await runBotsUntilSettled({ state, nowMs: 100 });
  const controller = pivot.state.controllersByPlayerId.bot;
  const policy = resolveEffectiveBotPolicy({
    controller,
    sourcePlan: source(controller.chosenPlanId),
  });
  assert.deepEqual(
    policy.plan.targetPolicy,
    source(controller.chosenPlanId).targetPolicy,
  );
  assert.deepEqual(
    policy.plan.dicePolicy,
    source(controller.chosenPlanId).dicePolicy,
  );
  const charge = create("cen_greed_kno_des");
  charge.controllersByPlayerId.bot = structuredClone(controller);
  charge.gameData.currentPhase = "battle";
  charge.gameData.currentSubPhase = "charge_declaration";
  charge.gameData.turnData.currentMajorPhase = "battle";
  charge.gameData.turnData.currentSubPhase = "charge_declaration";
  charge.gameData.ships = {
    bot: [ship("equality", "EQU", 1), ship("sacrifice", "VIG")],
    enemy: [ship("victim", "CAR")],
  };
  charge.gameData.turnData.chargeDeclarationEligibleSourceIdsByPlayerId = {
    bot: ["equality"],
    enemy: [],
  };
  charge.gameData.turnData.chargeDeclarationFleetSnapshotByPlayerId =
    structuredClone(charge.gameData.ships);
  replaceChargeDeclarationVisibilityState(charge);
  const declared = await runBotsUntilSettled({ state: charge, nowMs: 101 });
  assert.ok(
    declared.events.some((event) =>
      event.type === "POWER_USED" && event.actionId === "EQU#0"
    ),
    JSON.stringify(declared.events),
  );
  const dice = create("cen_greed_kno_des");
  dice.controllersByPlayerId.bot = structuredClone(controller);
  dice.gameData.currentPhase = "build";
  dice.gameData.currentSubPhase = "dice_roll";
  dice.gameData.turnData.currentMajorPhase = "build";
  dice.gameData.turnData.currentSubPhase = "dice_roll";
  dice.gameData.ships.bot = [ship("knowledge", "KNO")];
  Object.assign(dice.gameData.turnData, {
    diceManipulationStage: "kno",
    knoRerollPassIndex: 1,
    diceRolled: true,
    diceFinalized: false,
    baseDiceRoll: 3,
    effectiveDiceRoll: 3,
    diceRoll: 3,
    pendingKnoRerollChoiceByPassByPlayerId: {},
    knoRerollStoppedByPlayerId: {},
  });
  const rerolled = await runBotsUntilSettled({ state: dice, nowMs: 102 });
  assert.equal(
    rerolled.events.some((event) => event.type === "BOT_INTENT_REJECTED"),
    false,
    JSON.stringify(rerolled.events),
  );
  assert.equal(
    rerolled.state.gameData.turnData.pendingKnoRerollChoiceByPassByPlayerId?.bot
      ?.[1],
    "reroll",
  );
});

Deno.test("Ancient effective Solar strategy disables future Simulacrum without erasing source progress or queued copies", async () => {
  const state = create(
    "anc_vortex_simulacrum",
    { NEP: 3, PLU: 3, MER: 2 },
    "QUA",
  );
  const oldProgress = {
    simulacrum: {
      strategyId: "anc_vortex_simulacrum",
      completedGoalCount: 1,
      openingComplete: false,
    },
  };
  state.controllersByPlayerId.bot.planProgress = structuredClone(oldProgress);
  const copy = {
    pendingCopyId: "accepted-copy",
    declarationId: "earlier-declaration",
    ownerPlayerId: "bot",
    sourceTargetInstanceId: "enemy-def",
    copiedShipDefId: "DEF",
    queuedTurnNumber: 2,
    materializationTurnNumber: 4,
    queueOrder: 0,
    capturedStartOfBattleCharges: 0,
    permanentConfiguration: {},
    sourceMode: "primary",
    status: "queued",
  };
  state.gameData.ancient.pendingSimulacrumCopies = [structuredClone(copy)];
  const pivot = await runBotsUntilSettled({ state, nowMs: 100 });
  assert.deepEqual(pivot.state.gameData.ancient.pendingSimulacrumCopies, [
    copy,
  ]);
  const controller = pivot.state.controllersByPlayerId.bot;
  const effective = resolveEffectiveBotPolicy({
    controller,
    sourcePlan: source(controller.chosenPlanId),
    sourceStrategy: getAncientBotStrategyById(controller.chosenPlanId)!,
  });
  assert.equal(effective.strategy!.solarPolicy!.simulacrum, undefined);
  assert.deepEqual(effective.strategy!.solarPolicy!.vortex, {
    maxCastsPerDeclaration: "uncapped",
  });
  assert.deepEqual(controller.planProgress, oldProgress);
  const charge = create("anc_vortex_simulacrum");
  charge.controllersByPlayerId.bot = structuredClone(controller);
  charge.gameData.ancient.pendingSimulacrumCopies = [structuredClone(copy)];
  charge.gameData.currentPhase = "battle";
  charge.gameData.currentSubPhase = "charge_declaration";
  charge.gameData.turnData.currentMajorPhase = "battle";
  charge.gameData.turnData.currentSubPhase = "charge_declaration";
  charge.gameData.turnData.chargeDeclarationEligibleSourceIdsByPlayerId = {
    bot: [],
    enemy: [],
  };
  charge.gameData.turnData.chargeDeclarationFleetSnapshotByPlayerId =
    structuredClone(charge.gameData.ships);
  charge.gameData.ancient.energyByPlayerId = {
    bot: {
      battleTurnNumber: 3,
      pool: { green: 4, red: 4, blue: 4 },
      sources: [],
    },
    enemy: {
      battleTurnNumber: 3,
      pool: { green: 0, red: 0, blue: 0 },
      sources: [],
    },
  };
  replaceChargeDeclarationVisibilityState(charge);
  const declared = await runBotsUntilSettled({ state: charge, nowMs: 101 });
  assert.equal(
    declared.events.some((event) =>
      event.type === "BOT_INTENT_REJECTED" ||
      event.type === "BOT_RUNNER_SKIPPED"
    ),
    false,
    JSON.stringify(declared.events),
  );
  const accepted =
    declared.state.gameData.ancient.acceptedDeclarationByPlayerId.bot;
  assert.ok(
    accepted.solarCasts.some((cast: any) => cast.solarPowerId === "SVOR"),
  );
  assert.equal(
    accepted.solarCasts.some((cast: any) => cast.solarPowerId === "SSIM"),
    false,
  );
  assert.deepEqual(
    declared.state.controllersByPlayerId.bot.planProgress,
    oldProgress,
  );
  assert.deepEqual(declared.state.gameData.ancient.pendingSimulacrumCopies, [
    copy,
  ]);
});

Deno.test("TAC Carrier policy fills successive shortages within a batch and source prelude remains unchanged before acceptance", () => {
  const state = create("hum_orbital_carrier_earthship_shell", { CAR: 3 });
  qualifyGreed(state);
  state.gameData.ships.bot.forEach((entry: any) => entry.chargesCurrent = 6);
  state.gameData.turnData.buildDrawingPublicFleetByPlayerId.bot =
    structuredClone(state.gameData.ships.bot);
  const prelude = state.gameData.turnData.drawingPreludeByPlayerId.bot;
  prelude.status = "awaiting_actions";
  prelude.eligibleSourcePowers = state.gameData.ships.bot.map((entry: any) => ({
    key: `${entry.instanceId}:CAR#0`,
    sourceInstanceId: entry.instanceId,
    shipDefId: "CAR",
    rawPowerIndex: 0,
    mode: "interactive",
  }));
  const original = buildDrawingPreludeCarrierIntentForBot({
    state,
    playerId: "bot",
    phaseKey: "build.drawing",
    loopStep: 0,
    plan: source("hum_orbital_carrier_earthship_shell"),
  });
  const adapted = buildDrawingPreludeCarrierIntentForBot({
    state,
    playerId: "bot",
    phaseKey: "build.drawing",
    loopStep: 0,
    plan: decide(state)!.plan,
  });
  assert.deepEqual(
    (original!.payload as any).actions.map((action: any) => action.choiceId),
    ["defender", "defender", "defender"],
  );
  assert.deepEqual(
    (adapted!.payload as any).actions.map((action: any) => action.choiceId),
    ["defender", "defender", "fighter"],
  );
});

Deno.test("effective plans never mutate active registries or seeded choices and public projection omits all private metadata", () => {
  const registries = [
    ACTIVE_HUMAN_BOT_PLANS,
    ACTIVE_XENITE_BOT_PLANS,
    ACTIVE_CENTAUR_BOT_PLANS,
    ACTIVE_ANCIENT_BOT_STRATEGIES,
  ];
  const before = JSON.stringify(registries);
  const choices = () =>
    ["seed-one", "seed-two"].map((
      seed,
    ) => [
      chooseDeterministicHumanBotPlanId(seed),
      chooseDeterministicXeniteBotPlanId(seed),
      chooseDeterministicCentaurBotPlanId(seed),
      chooseAncientOpeningStrategy({
        gameId: seed,
        turnNumber: 1,
        availableOrdinaryLines: 12,
      }),
    ]);
  const seeded = choices();
  for (const [id, stock, loss] of positives) {
    const state = create(id, stock, loss);
    if (!loss) qualifyGreed(state);
    decide(state);
  }
  assert.equal(JSON.stringify(registries), before);
  assert.deepEqual(choices(), seeded);
  const state = create("hum_carrier_tactical_wall", {}, "CAR");
  const publicControllers = projectPublicSeatControllers(
    state.controllersByPlayerId,
    { speciesSelectionResolved: true },
  );
  assert.deepEqual(publicControllers.bot, {
    kind: "bot",
    speciesId: "HUM",
    chosenPlanId: "hum_carrier_tactical_wall",
  });
});
