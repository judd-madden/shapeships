import type {
  AuthoredBotPlan,
  BotAdaptationState,
  BotContinuationId,
  BotPlanProgress,
} from "./botTypes.ts";
import type { AncientBotStrategy } from "./ancientPlans.ts";
import {
  BOT_ADAPTATION_OPT_INS,
  BOT_GREED_CONTINUATIONS,
  getBotAdaptationState,
} from "./botAdaptationEvidence.ts";
import {
  getBotOrderedProgressCount,
  probeBotRouteDependency,
} from "./buildPlanner.ts";
import { getShipById } from "../../engine_shared/defs/ShipDefinitions.core.ts";
import {
  getValidDestroyTargets,
  getValidShipOfEqualityTargets,
} from "../../engine_shared/resolve/destroyRules.ts";
import { projectDrawingPreludeFleetsForViewerWithAvailability } from "../state/drawingPreludeProjection.ts";
import {
  getStructuredChoicePowerForShipDef,
  hasEnoughChargeForChoice,
  isStructuredChoicePowerAvailableForShip,
} from "./botPowerPlanning.ts";

export type EffectiveBotPolicy = {
  plan: AuthoredBotPlan;
  strategy?: AncientBotStrategy;
  progress?: BotPlanProgress;
};
export type BotAdaptationDecision = EffectiveBotPolicy & {
  continuationId?: BotContinuationId;
};

function continuationPolicy(
  source: AuthoredBotPlan,
  id: BotContinuationId,
  strategy?: AncientBotStrategy,
  persistent = true,
): EffectiveBotPolicy {
  const plan: AuthoredBotPlan = {
    ...source,
    id: `${source.id}:continuation:${id}`,
    buildGoals: [],
    loopGoals: [],
    orderedBuildPlan: undefined,
    adaptiveBuildRules: undefined,
    continuationBuild: id,
  };
  if (
    id === "human_tactical" &&
    persistent
  ) {
    plan.drawingPrelude = {
      ...source.drawingPrelude,
      CAR: { mode: "tactical_components" },
    };
  }
  if (id.startsWith("xenite_")) {
    plan.evolverPolicy = {
      ...source.evolverPolicy,
      EVO: {
        choiceOrder: id === "xenite_hive_pressure"
          ? ["asterite"]
          : ["asterite", "oxite"],
        maxConversionsPerTurn: 2,
      },
    };
  }
  if (id === "xenite_hive_pressure") {
    plan.chargePolicy = {
      ...source.chargePolicy,
      ANT: { healSelfAtOrBelow: 10, damageOpponentAtOrBelow: 18 },
    };
  }
  if (id === "ancient_protected_trios") {
    delete plan.continuationBuild;
    plan.orderedBuildPlan = {
      buildOrder: [],
      endLoop: [{
        committedHealthGroup: {
          groupKey: "protected_core_trio",
          selfHealthBelow: 20,
          below: { branchId: "plu", shipDefId: "PLU", count: 3 },
          atOrAbove: { branchId: "mer", shipDefId: "MER", count: 3 },
          repeat: true,
        },
      }],
    };
  }
  if (!strategy) return { plan };
  const effectiveStrategy: AncientBotStrategy = {
    ...strategy,
    id: plan.id,
    ...(strategy.solarPolicy
      ? { solarPolicy: { ...strategy.solarPolicy } }
      : {}),
  };
  if (id === "ancient_protected_vortex" && effectiveStrategy.solarPolicy) {
    delete effectiveStrategy.solarPolicy.simulacrum;
  }
  return { plan, strategy: effectiveStrategy };
}

/** A stale record neither changes policy nor occupies the persistent pivot slot. */
export function getAcceptedBotContinuation(
  controller: any,
  sourcePlan: AuthoredBotPlan,
): BotAdaptationState["continuation"] {
  const accepted = getBotAdaptationState(controller)?.continuation;
  const destruction = BOT_ADAPTATION_OPT_INS[sourcePlan.id];
  if (
    !accepted || controller.chosenPlanId !== sourcePlan.id ||
    controller.speciesId !== sourcePlan.speciesId ||
    accepted.sourcePlanId !== sourcePlan.id ||
    (accepted.id !== BOT_GREED_CONTINUATIONS[sourcePlan.speciesId] &&
      (!destruction || accepted.id !== destruction.continuation))
  ) return undefined;
  return accepted;
}

export function resolveEffectiveBotPolicy(args: {
  controller: any;
  sourcePlan: AuthoredBotPlan;
  sourceStrategy?: AncientBotStrategy;
}): EffectiveBotPolicy {
  const accepted = getAcceptedBotContinuation(args.controller, args.sourcePlan);
  if (!accepted) {
    return {
      plan: args.sourcePlan,
      strategy: args.sourceStrategy,
      progress: args.controller.planProgress,
    };
  }
  return {
    ...continuationPolicy(args.sourcePlan, accepted.id, args.sourceStrategy),
    progress: accepted.progress,
  };
}

function inheritStagedSimulacrumProgress(
  controller: any,
  sourceStrategy: AncientBotStrategy | undefined,
  effectiveStrategy: AncientBotStrategy | undefined,
): BotPlanProgress | undefined {
  const policy = effectiveStrategy?.solarPolicy?.simulacrum;
  const progress = controller.planProgress?.simulacrum;
  if (
    !effectiveStrategy || policy?.mode !== "staged_cost_goals" ||
    !progress || typeof progress !== "object" ||
    Object.keys(progress).some((key) =>
      !["strategyId", "completedGoalCount", "openingComplete"].includes(key)
    ) ||
    progress?.strategyId !== sourceStrategy?.id ||
    !Number.isSafeInteger(progress?.completedGoalCount) ||
    progress.completedGoalCount < 0 ||
    progress.completedGoalCount > policy.costGoals.length ||
    progress.openingComplete !==
      (progress.completedGoalCount === policy.costGoals.length)
  ) return undefined;
  return {
    simulacrum: {
      strategyId: effectiveStrategy.id,
      completedGoalCount: progress.completedGoalCount,
      openingComplete: progress.openingComplete,
    },
  };
}

type Route = {
  upgrade?: string;
  dependencies: Array<{ id: string; required?: number }>;
};

function firstUnfinishedStep(
  state: any,
  playerId: string,
  source: AuthoredBotPlan,
): { id: string; count: number } | null {
  if (!source.orderedBuildPlan) {
    for (const goal of source.buildGoals) {
      const count =
        (state.gameData.ships?.[playerId] ?? []).filter((ship: any) =>
          ship.shipDefId === goal.shipDefId
        ).length;
      if (count < goal.targetCount) {
        return { id: goal.shipDefId, count: goal.targetCount };
      }
    }
    return null;
  }
  const counts = new Map<string, number>();
  for (const step of source.orderedBuildPlan.buildOrder) {
    const id = typeof step === "string"
      ? step
      : "shipDefId" in step
      ? step.shipDefId
      : null;
    if (!id) continue;
    const required = (counts.get(id) ?? 0) + 1;
    counts.set(id, required);
    if (getBotOrderedProgressCount(state, playerId, id) < required) {
      return { id, count: required };
    }
  }
  if (source.id === "anc_cube_quantum_solar_snowball") {
    for (
      const [id, count] of [["QUA", 6], ["NEP", 6], ["CUB", 4], [
        "SOL",
        1,
      ]] as const
    ) {
      if (getBotOrderedProgressCount(state, playerId, id) < count) {
        return { id, count };
      }
    }
  }
  return null;
}

function pendingRoute(
  state: any,
  playerId: string,
  source: AuthoredBotPlan,
  metadata: BotAdaptationState,
): Route | null {
  const config = BOT_ADAPTATION_OPT_INS[source.id];
  const completion = metadata.completion;
  if (!config || !completion?.known || completion.planId !== source.id) {
    return null;
  }
  const pending = config.milestones.find((item) =>
    !completion.milestones.includes(item.id)
  );
  if (!pending) return null;
  if (source.speciesId === "XEN") {
    return {
      upgrade: Object.keys(pending.counts)[0],
      dependencies: pending.dependencies.map((id) => ({ id })),
    };
  }
  const step = firstUnfinishedStep(state, playerId, source);
  if (!step) return null;
  if (source.id === "hum_carrier_tactical_wall") {
    return step.id === "CAR"
      ? { dependencies: [{ id: "CAR", required: step.count }] }
      : null;
  }
  if (source.id === "hum_leviathan") {
    if (!["CAR", "STA", "LEV"].includes(step.id)) return null;
    return {
      upgrade: "LEV",
      dependencies: (step.id === "LEV" ? ["CAR", "STA"] : [step.id]).map((
        id,
      ) => ({ id })),
    };
  }
  const allowed = pending.dependencies;
  if (allowed.includes(step.id)) {
    // Economic gates such as Redemption's VIG are not upgrade components.
    return { dependencies: [{ id: step.id, required: step.count }] };
  }
  if (getShipById(step.id)?.shipType === "Upgraded") {
    const components = getShipById(step.id)?.componentShips ?? [];
    const dependencies = allowed.filter((id) =>
      components.some((token) => token.split("(")[0] === id)
    );
    return dependencies.length
      ? { upgrade: step.id, dependencies: dependencies.map((id) => ({ id })) }
      : null;
  }
  return null;
}

/** Prospective pressure uses only projected public fleets and canonical targeting. */
function hasLiveThreat(
  state: any,
  playerId: string,
  dependency: string,
): boolean {
  const opponent = state.players.find((entry: any) =>
    entry.role === "player" && entry.id !== playerId
  );
  if (!opponent) return false;
  const targetId = `bot-adaptation-probe:${playerId}:${dependency}`;
  const targetState = {
    ...state,
    gameData: {
      ...state.gameData,
      ships: {
        ...state.gameData.ships,
        [playerId]: [...state.gameData.ships[playerId], {
          instanceId: targetId,
          shipDefId: dependency,
        }],
      },
    },
  };
  for (const ship of targetState.gameData.ships[opponent.id] ?? []) {
    if (ship.shipDefId !== "GUA" && ship.shipDefId !== "EQU") continue;
    const equality = ship.shipDefId === "EQU";
    const power = getStructuredChoicePowerForShipDef({
      shipDefId: ship.shipDefId,
      phaseKey: equality ? "battle.charge_declaration" : "battle.first_strike",
      choiceIds: equality ? ["damage"] : ["destroy"],
    });
    if (
      !power ||
      !isStructuredChoicePowerAvailableForShip(
        targetState,
        ship,
        power.actionId,
        power.power,
      ) ||
      !hasEnoughChargeForChoice(ship, power.power, power.choiceId)
    ) continue;
    const targets = equality
      ? getValidShipOfEqualityTargets(targetState, opponent.id)
        .validOpponentTargets
      : getValidDestroyTargets(targetState, {
        sourcePlayerId: opponent.id,
        targetScope: "opponent",
        restriction: power.targetedEffect?.restriction ?? "basic_only",
      });
    if (targets.some((target) => target.instanceId === targetId)) return true;
  }
  return false;
}

export function decideBotAdaptation(args: {
  state: any;
  playerId: string;
  sourcePlan: AuthoredBotPlan;
  sourceStrategy?: AncientBotStrategy;
}): BotAdaptationDecision | null {
  const { state, playerId, sourcePlan: source } = args;
  const controller = state.controllersByPlayerId?.[playerId];
  const metadata = getBotAdaptationState(controller);
  if (!metadata || getAcceptedBotContinuation(controller, source)) return null;
  const turn = state.gameData.turnNumber;
  const projection = projectDrawingPreludeFleetsForViewerWithAvailability(
    state,
    state.gameData.ships,
    playerId,
  );
  if (!projection.projectionAvailable) return null;
  const publicState = {
    ...state,
    gameData: { ...state.gameData, ships: projection.fleets },
  };
  const destruction = decideDestructionAdaptation(args, metadata, publicState);
  if (destruction) return destruction;
  if (
    metadata.opening.status !== "qualified" ||
    metadata.opening.qualifiedTurn! >= turn
  ) return null;
  const id = BOT_GREED_CONTINUATIONS[source.speciesId];
  const policy = continuationPolicy(source, id, args.sourceStrategy);
  return {
    ...policy,
    continuationId: id,
    progress: inheritStagedSimulacrumProgress(
      controller,
      args.sourceStrategy,
      policy.strategy,
    ),
  };
}

function decideDestructionAdaptation(
  args: Parameters<typeof decideBotAdaptation>[0],
  metadata: BotAdaptationState,
  publicState: any,
): BotAdaptationDecision | null {
  const { state, playerId, sourcePlan: source } = args;
  const config = BOT_ADAPTATION_OPT_INS[source.id];
  const route = pendingRoute(state, playerId, source, metadata);
  if (!route) return null;
  const turn = state.gameData.turnNumber;
  const latest = new Set(
    metadata.losses.find((loss) => loss.turnNumber === turn - 1)?.shipDefIds ??
      [],
  );
  const previous = new Set(
    metadata.losses.find((loss) => loss.turnNumber === turn - 2)?.shipDefIds ??
      [],
  );
  const probes = route.dependencies.map((dependency) => ({
    ...dependency,
    ...probeBotRouteDependency({
      state,
      playerId,
      upgradeShipDefId: route.upgrade,
      dependencyShipDefId: dependency.id,
      requiredCount: dependency.required,
    }),
  }));
  // A covered loss is not a shortage, and must not be relabeled as proactive this draw.
  const coveredLoss = probes.some((probe) =>
    latest.has(probe.id) && probe.availableCount >= probe.requiredCount
  );
  const blockedLosses = probes.filter((probe) =>
    latest.has(probe.id) && probe.availableCount < probe.requiredCount
  );
  const human = source.speciesId === "HUM";
  const confirmed = blockedLosses.length > 0 && (!human ||
    blockedLosses.some((probe) =>
      hasLiveThreat(publicState, playerId, probe.id)
    ) ||
    config.milestones.some((milestone) =>
      milestone.dependencies.some((id) => previous.has(id))
    ));
  const proactive = source.speciesId === "XEN" && !coveredLoss &&
    probes.some((probe) => hasLiveThreat(publicState, playerId, probe.id));
  if (!confirmed && !proactive) return null;
  // An earlier economy quota can be short while the pending Ark is ready to join.
  const pendingArk = source.id === "cen_redemption"
    ? "RED"
    : source.id === "cen_greed_dom"
    ? "DOM"
    : undefined;
  const rescueUpgrade = pendingArk ?? route.upgrade;
  const joinAffordable = pendingArk
    ? probeBotRouteDependency({
      state,
      playerId,
      upgradeShipDefId: pendingArk,
      dependencyShipDefId: "VIG",
    }).joinAffordable
    : probes[0]?.joinAffordable;
  // Rescue only the qualified pending milestone. TAC is the Wall deferral itself.
  if (
    source.id !== "hum_carrier_tactical_wall" && rescueUpgrade && joinAffordable
  ) {
    return {
      plan: { ...source, priorityReadyUpgrade: rescueUpgrade },
      strategy: args.sourceStrategy,
      progress: state.controllersByPlayerId[playerId].planProgress,
    };
  }
  const policy = continuationPolicy(
    source,
    config.continuation,
    args.sourceStrategy,
    source.id !== "hum_carrier_tactical_wall",
  );
  return source.id === "hum_carrier_tactical_wall"
    ? policy
    : { ...policy, continuationId: config.continuation };
}
