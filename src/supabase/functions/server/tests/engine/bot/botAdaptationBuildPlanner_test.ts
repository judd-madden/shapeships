import assert from "node:assert/strict";
import {
  planBotBuildDecision,
  planBotBuildSubmit,
  probeBotRouteDependency,
} from "../../../engine/bot/buildPlanner.ts";
import { resolveEffectiveBotPolicy } from "../../../engine/bot/botAdaptations.ts";
import { getHumanBotPlanById } from "../../../engine/bot/humanPlans.ts";
import { getXeniteBotPlanById } from "../../../engine/bot/xenitePlans.ts";
import { getCentaurBotPlanById } from "../../../engine/bot/centaurPlans.ts";
import { getAncientAuthoredPlanByStrategyId } from "../../../engine/bot/ancientAuthoredPlans.ts";
import { resolvePlayerBuildSubmitAuthoritatively } from "../../../engine/intent/buildSubmitResolution.ts";
import {
  MAX_BUILD_COUNT,
  validateBuildSubmitPayload,
} from "../../../engine/intent/buildSubmitValidation.ts";
import {
  BOT_ADAPTATION_OPT_INS,
  BOT_GREED_CONTINUATIONS,
} from "../../../engine/bot/botAdaptationEvidence.ts";
import type { AuthoredBotPlan } from "../../../engine/bot/botTypes.ts";

function source(id: string): AuthoredBotPlan {
  const plan = getHumanBotPlanById(id) ?? getXeniteBotPlanById(id) ??
    getCentaurBotPlanById(id) ?? getAncientAuthoredPlanByStrategyId(id);
  assert.ok(plan);
  return plan;
}
function create(
  id: string,
  stock: Record<string, number>,
  lines = 12,
  joiningLines = 0,
  health = 25,
): any {
  const plan = source(id);
  const faction = {
    HUM: "human",
    XEN: "xenite",
    CEN: "centaur",
    ANC: "ancient",
  }[plan.speciesId];
  return {
    gameId: "adaptation-draft",
    status: "active",
    players: [{
      id: "bot",
      role: "player",
      faction,
      health,
      lines,
      joiningLines,
    }, {
      id: "enemy",
      role: "player",
      faction: "human",
      health: 25,
      lines: 0,
      joiningLines: 0,
    }],
    gameData: {
      turnNumber: 4,
      currentPhase: "build",
      currentSubPhase: "drawing",
      ships: {
        bot: Object.entries(stock).flatMap(([shipDefId, amount]) =>
          Array.from(
            { length: amount },
            (_, i) => ({
              shipDefId,
              instanceId: `${shipDefId}-${i}`,
              chargesCurrent: 0,
              createdTurn: 1,
            }),
          )
        ),
        enemy: [],
      },
      turnData: {
        effectiveDiceRollByPlayerId: { bot: 3 },
        shipsMadeThisTurnByPlayerId: {},
      },
      powerMemory: { onceOnlyFired: {}, frigateTriggerByInstanceId: {} },
    },
    controllersByPlayerId: {
      bot: {
        kind: "bot",
        speciesId: plan.speciesId,
        chosenPlanId: id,
        adaptation: {
          version: 1,
          lastDrawingTurn: 3,
          historyComplete: true,
          unresolvedOnlyBanked: true,
          opening: {
            opponentId: "enemy",
            speciesId: "HUM",
            status: "tracking",
            count: 0,
          },
          losses: [],
          continuation: {
            sourcePlanId: id,
            id: BOT_ADAPTATION_OPT_INS[id]?.continuation ??
              BOT_GREED_CONTINUATIONS[plan.speciesId],
            acceptedTurn: 3,
          },
        },
      },
    },
  };
}
function effective(state: any) {
  return resolveEffectiveBotPolicy({
    controller: state.controllersByPlayerId.bot,
    sourcePlan: source(state.controllersByPlayerId.bot.chosenPlanId),
  });
}
function draftAndResolve(state: any) {
  const policy = effective(state);
  const before = structuredClone(state);
  const decision = planBotBuildDecision(
    state,
    "bot",
    policy.plan,
    policy.progress,
  );
  assert.ok(decision.ok);
  assert.deepEqual(state, before);
  const payload = decision.payload;
  const validation = validateBuildSubmitPayload({
    state,
    playerId: "bot",
    payload,
  });
  assert.equal(validation.ok, true, JSON.stringify(validation));
  const resolved = structuredClone(state);
  const events = resolvePlayerBuildSubmitAuthoritatively({
    state: resolved,
    playerId: "bot",
    turnNumber: 4,
    nowMs: 100,
    payload,
  });
  assert.equal(
    events.some((event) =>
      event.type === "BUILD_ATTEMPT_SKIPPED" ||
      event.type === "BUILD_EVOLVER_SKIPPED"
    ),
    false,
    JSON.stringify(events),
  );
  return { payload, resolved, decision, events };
}
const built = (payload: any, id: string) =>
  payload.builds.find((entry: any) => entry.shipDefId === id)?.count ?? 0;

Deno.test("continuation payloads stay legal across small budgets, mixed stock and constrained joining lines", () => {
  const scenarios: Array<[string, Record<string, number>]> = [
    ["hum_orbital_carrier_earthship_shell", { DEF: 3, FIG: 2 }],
    ["hum_leviathan", { DEF: 1, FIG: 2 }],
    ["xen_chrono_queen_standard", { XEN: 5, AST: 1, OXI: 1, EVO: 1, ANT: 3 }],
    ["xen_double_chrono_queen", { XEN: 3, AST: 2, OXI: 2, EVO: 2, ANT: 3 }],
    ["xen_hive", { XEN: 4, AST: 1, EVO: 1 }],
    ["cen_greed_dom", { FEA: 1, ANG: 1, WIS: 1, FAM: 1 }],
    ["cen_redemption", { FEA: 2, ANG: 2 }],
    ["cen_greed_kno_des", { FEA: 1, ANG: 2 }],
    ["anc_cube_quantum_solar_snowball", { CUB: 1 }],
    ["anc_vortex_simulacrum", { PLU: 4, MER: 4, NEP: 3 }],
    ["anc_small_econ_siphon", { PLU: 3, NEP: 2 }],
  ];
  for (const [id, stock] of scenarios) {
    for (const lines of [0, 2, 5, 12]) {
      for (const joining of [0, 3]) {
        for (const health of [8, 25]) {
          const state = create(id, stock, lines, joining, health);
          state.gameData.ships.bot.filter((entry: any) =>
            entry.shipDefId === "ANT"
          )
            .forEach((entry: any, index: number) =>
              entry.chargesCurrent = index % 2
            );
          draftAndResolve(state);
        }
      }
    }
  }
});

Deno.test("continuation limits count this submit's purchases and preserve ordinary unspent resources", () => {
  const { payload, resolved } = draftAndResolve(
    create("anc_spiral_nep_aggro", { MER: 7 }, 204),
  );
  assert.deepEqual(payload.builds, [{
    shipDefId: "MER",
    count: MAX_BUILD_COUNT,
  }]);
  assert.equal(
    resolved.gameData.ships.bot.filter((ship: any) => ship.shipDefId === "MER")
      .length,
    57,
  );
  assert.equal(resolved.players[0].lines, 4);
});

Deno.test("capped Human upgrades retain components for existing alternatives instead of buying extra bridges", () => {
  const { payload, resolved } = draftAndResolve(
    create("hum_leviathan", { DEF: 150, FIG: 100 }, 4, 300),
  );
  assert.equal(built(payload, "TAC"), MAX_BUILD_COUNT);
  assert.equal(built(payload, "FRI"), MAX_BUILD_COUNT);
  assert.equal(built(payload, "DEF") + built(payload, "FIG"), 0);
  assert.equal(
    resolved.gameData.ships.bot.some((ship: any) =>
      ["DEF", "FIG"].includes(ship.shipDefId)
    ),
    false,
  );
  assert.equal(resolved.players[0].lines, 4);
});

Deno.test("capped Faces do not acquire extra conversion ingredients and leave existing alternatives available", () => {
  const state = create(
    "xen_chrono_queen_standard",
    { AST: 100, OXI: 100, EVO: 102, XEN: 2 },
    6,
    408,
  );
  const { payload, resolved } = draftAndResolve(state);
  assert.equal(built(payload, "ASF"), MAX_BUILD_COUNT);
  assert.equal(built(payload, "OXF"), MAX_BUILD_COUNT);
  assert.equal(built(payload, "EVO") + built(payload, "XEN"), 0);
  assert.equal(payload.evolverChoices?.length ?? 0, 0);
  assert.equal(built(payload, "ANT"), 2);
  assert.equal(
    resolved.gameData.ships.bot.filter((ship: any) => ship.shipDefId === "EVO")
      .length,
    2,
  );
  assert.equal(
    resolved.gameData.ships.bot.filter((ship: any) => ship.shipDefId === "XEN")
      .length,
    2,
  );
  assert.equal(resolved.players[0].lines, 0);
});

Deno.test("Standard completes a Face from ordinary Chrono Queen stock with zero EVO, ahead of a cheaper DSW", () => {
  const state = create("xen_chrono_queen_standard", { CHR: 1, BUG: 2, XEN: 3 });
  assert.equal(source("xen_chrono_queen_standard").evolverPolicy, undefined);
  const { payload, resolved } = draftAndResolve(state);
  assert.equal(built(payload, "EVO"), 2);
  assert.equal(built(payload, "ASF"), 1);
  assert.equal(built(payload, "DSW"), 0);
  assert.equal(payload.evolverChoices?.length, 2);
  assert.equal(
    resolved.gameData.ships.bot.filter((ship: any) => ship.shipDefId === "EVO")
      .length,
    1,
  );
  assert.equal(
    resolved.gameData.ships.bot.filter((ship: any) => ship.shipDefId === "ASF")
      .length,
    1,
  );
});

Deno.test("Faces use newly bought EVO capacity with joining lines, partial stock, and both matching families", () => {
  for (
    const stock of [{ XEN: 2 }, { XEN: 2, EVO: 1 }, { XEN: 1, OXI: 1 }, {
      OXI: 2,
    }] as Array<Record<string, number>>
  ) {
    const { payload } = draftAndResolve(
      create("xen_chrono_queen_standard", stock, 8, 4),
    );
    assert.equal(built(payload, "ASF") + built(payload, "OXF"), 1);
  }
});

Deno.test("Standard covers its DSW target before Faces, including both joins in one draw", () => {
  const covered = draftAndResolve(
    create("xen_chrono_queen_standard", { DSW: 1, XEN: 3 }, 12, 0, 20),
  );
  assert.equal(built(covered.payload, "ASF"), 1);
  const needed = draftAndResolve(
    create("xen_chrono_queen_standard", { XEN: 3 }, 12, 0, 20),
  );
  assert.equal(built(needed.payload, "DSW"), 1);
  assert.equal(built(needed.payload, "ASF"), 0);
  const both = draftAndResolve(
    create("xen_chrono_queen_standard", { XEN: 5 }, 12, 3, 20),
  );
  assert.equal(built(both.payload, "DSW"), 1);
  assert.equal(built(both.payload, "ASF"), 1);
});

Deno.test("incomplete Face probes leave no partial EVO shopping and Double retains its wide preference", () => {
  const insufficient = draftAndResolve(
    create("xen_chrono_queen_standard", { XEN: 3 }, 11),
  );
  assert.equal(built(insufficient.payload, "EVO"), 0);
  assert.equal(built(insufficient.payload, "ASF"), 0);
  const double = draftAndResolve(
    create("xen_double_chrono_queen", { XEN: 3, ANT: 3 }, 12),
  );
  assert.equal(built(double.payload, "AAR"), 1);
});

Deno.test("charged ANT cannot join AAR and destruction continuations never shop for ZEN or BUG", () => {
  const state = create("xen_double_chrono_queen", { ANT: 3 }, 9);
  state.gameData.ships.bot.forEach((ship: any) => ship.chargesCurrent = 1);
  const { payload } = draftAndResolve(state);
  assert.equal(built(payload, "AAR"), 0);
  assert.equal(built(payload, "ZEN") + built(payload, "BUG"), 0);
});

Deno.test("Human pressure joins held TAC or acquires cheap parts with no Carrier", () => {
  for (
    const stock of [{ DEF: 2, FIG: 1 }, {}] as Array<Record<string, number>>
  ) {
    const { payload } = draftAndResolve(
      create("hum_orbital_carrier_earthship_shell", stock, 10),
    );
    assert.ok(built(payload, "TAC") >= 1);
    assert.equal(
      built(payload, "CAR") + built(payload, "ORB") + built(payload, "EAR"),
      0,
    );
  }
});

Deno.test("Leviathan pressure favors FRI on six and preserves its fixed trigger policy", () => {
  const state = create("hum_leviathan", { DEF: 2, FIG: 1 }, 3);
  state.gameData.turnData.effectiveDiceRollByPlayerId.bot = 6;
  const { payload } = draftAndResolve(state);
  assert.equal(built(payload, "FRI"), 1);
  assert.equal(built(payload, "TAC"), 0);
  assert.deepEqual(
    effective(state).plan.frigatePolicy,
    source("hum_leviathan").frigatePolicy,
  );
});

Deno.test("Centaur thresholds reassess live Terror, permit Fear bridges, and switch to Fury after recovery", () => {
  for (
    const [id, thresholds] of [
      ["cen_greed_dom", [[20, 1], [12, 2], [8, 3]]],
      ["cen_redemption", [[20, 1], [16, 2], [14, 3], [12, 5], [8, 7]]],
      ["cen_greed_kno_des", [[20, 1], [16, 2], [14, 3], [12, 5], [8, 7]]],
    ] as const
  ) {
    for (const [health, target] of thresholds) {
      const needs = draftAndResolve(
        create(id, { TER: target - 1, FEA: 2, ANG: 2 }, 4, 0, health),
      );
      assert.equal(built(needs.payload, "TER"), 1);
      const met = draftAndResolve(
        create(id, { TER: target, FEA: 2, ANG: 2 }, 4, 0, health),
      );
      assert.equal(built(met.payload, "FUR"), 1);
      const above = draftAndResolve(
        create(id, { TER: target - 1, ANG: 2 }, 4, 0, health + 1),
      );
      assert.equal(built(above.payload, "FUR"), 1);
    }
    const bridge = draftAndResolve(create(id, {}, 2, 0, 8));
    assert.equal(built(bridge.payload, "FEA"), 1);
    const recovered = draftAndResolve(create(id, { ANG: 2 }, 4, 0, 25));
    assert.equal(built(recovered.payload, "FUR"), 1);
  }
});

Deno.test("Ancient continuations buy only protected Cores and scope committed trio progress", () => {
  for (
    const id of [
      "anc_cube_quantum_solar_snowball",
      "anc_vortex_simulacrum",
      "anc_small_econ_siphon",
    ]
  ) {
    const state = create(id, { CUB: 1, NEP: 3 }, 12, 0, 19);
    const { payload, decision } = draftAndResolve(state);
    assert.ok(payload.builds.length > 0);
    assert.ok(
      payload.builds.every((entry) =>
        ["PLU", "MER", "NEP"].includes(entry.shipDefId)
      ),
    );
    if (id === "anc_cube_quantum_solar_snowball") {
      assert.ok(decision.proposedPlanProgressUpdate);
      assert.ok(built(payload, "PLU") > 0);
    }
  }
});

Deno.test("dependency coverage is independent of join affordability and unrelated missing pieces", () => {
  const state = create("xen_chrono_queen_standard", { ZEN: 1, XEN: 6 }, 3);
  const probe = probeBotRouteDependency({
    state,
    playerId: "bot",
    upgradeShipDefId: "CHR",
    dependencyShipDefId: "ZEN",
  });
  assert.equal(probe.availableCount, 1);
  assert.equal(probe.componentsReady, true);
  assert.equal(probe.joinAffordable, false);
  state.gameData.ships.bot = state.gameData.ships.bot.filter((ship: any) =>
    ship.shipDefId !== "XEN"
  );
  const missingOther = probeBotRouteDependency({
    state,
    playerId: "bot",
    upgradeShipDefId: "CHR",
    dependencyShipDefId: "ZEN",
  });
  assert.equal(missingOther.availableCount, 1);
  assert.equal(missingOther.componentsReady, false);
});
