import type {
  BotAdaptationState,
  BotContinuationId,
  BotSpeciesId,
} from "./botTypes.ts";
import type {
  GameState,
  ResolvedActivationOutcome,
} from "../state/GameStateTypes.ts";

type Milestone = {
  id: string;
  counts: Record<string, number>;
  dependencies: string[];
};
type OptIn = {
  trigger: "destruction" | "greed";
  continuation: BotContinuationId;
  milestones: Milestone[];
};
const milestone = (
  id: string,
  counts: Record<string, number>,
  dependencies: string[],
): Milestone => ({ id, counts, dependencies });

/** Authored opt-ins, deliberately separate from every seeded starting pool. */
export const BOT_ADAPTATION_OPT_INS: Readonly<Record<string, OptIn>> = {
  hum_carrier_tactical_wall: {
    trigger: "destruction",
    continuation: "human_tactical",
    milestones: [milestone("TAC4", { TAC: 4 }, ["CAR"])],
  },
  hum_leviathan: {
    trigger: "destruction",
    continuation: "human_leviathan_pressure",
    milestones: [milestone("LEV1", { LEV: 1 }, ["CAR", "STA"])],
  },
  hum_orbital_carrier_earthship_shell: {
    trigger: "greed",
    continuation: "human_tactical",
    milestones: [],
  },
  xen_chrono_queen_standard: {
    trigger: "destruction",
    continuation: "xenite_standard_pressure",
    milestones: [
      milestone("CHR1", { CHR: 1 }, ["ZEN"]),
      milestone("QUE1", { QUE: 1 }, ["BUG"]),
      milestone("QUE2", { QUE: 2 }, ["BUG"]),
    ],
  },
  xen_double_chrono_queen: {
    trigger: "destruction",
    continuation: "xenite_double_pressure",
    milestones: [
      milestone("CHR1", { CHR: 1 }, ["ZEN"]),
      milestone("QUE1", { QUE: 1 }, ["BUG"]),
      milestone("CHR2", { CHR: 2 }, ["ZEN"]),
      milestone("QUE2", { QUE: 2 }, ["BUG"]),
    ],
  },
  xen_hive: {
    trigger: "greed",
    continuation: "xenite_hive_pressure",
    milestones: [],
  },
  cen_greed_dom: {
    trigger: "destruction",
    continuation: "centaur_dom_pressure",
    milestones: [milestone("DOM1", { DOM: 1 }, ["VIG", "LEG", "FAM"])],
  },
  cen_redemption: {
    trigger: "destruction",
    continuation: "centaur_redemption_pressure",
    milestones: [milestone("RED1", { RED: 1 }, ["VIG", "WIS"])],
  },
  cen_greed_kno_des: {
    trigger: "greed",
    continuation: "centaur_greed_pressure",
    milestones: [],
  },
  anc_cube_quantum_solar_snowball: {
    trigger: "destruction",
    continuation: "ancient_protected_trios",
    milestones: [
      milestone("SOL1", { SOL: 1, CUB: 4, QUA: 6, NEP: 6 }, [
        "CUB",
        "QUA",
        "SOL",
      ]),
    ],
  },
  anc_vortex_simulacrum: {
    trigger: "destruction",
    continuation: "ancient_protected_vortex",
    milestones: [
      milestone("opening", { NEP: 4, PLU: 5, MER: 4, QUA: 1, SPI: 3, SOL: 1 }, [
        "QUA",
        "SPI",
        "SOL",
      ]),
    ],
  },
  anc_small_econ_siphon: {
    trigger: "greed",
    continuation: "ancient_mer_pressure",
    milestones: [],
  },
};

const ECON_OPENINGS: Record<
  BotSpeciesId,
  { shipDefId: string; count: number }
> = {
  HUM: { shipDefId: "ORB", count: 4 },
  XEN: { shipDefId: "ZEN", count: 3 },
  CEN: { shipDefId: "VIG", count: 4 },
  ANC: { shipDefId: "NEP", count: 4 },
};
function species(player: any): BotSpeciesId | null {
  const value = String(player?.faction ?? player?.species ?? "").toLowerCase();
  const ids: Record<string, BotSpeciesId> = {
    human: "HUM",
    xenite: "XEN",
    centaur: "CEN",
    ancient: "ANC",
  };
  return ids[value] ?? null;
}

export function getBotAdaptationState(
  controller: any,
): BotAdaptationState | undefined {
  const value = controller?.adaptation;
  if (
    !value || value.version !== 1 ||
    !Number.isSafeInteger(value.lastDrawingTurn) ||
    typeof value.historyComplete !== "boolean" ||
    typeof value.unresolvedOnlyBanked !== "boolean" ||
    !value.opening || !ECON_OPENINGS[value.opening.speciesId as BotSpeciesId] ||
    typeof value.opening.opponentId !== "string" ||
    !Number.isSafeInteger(value.opening.count) ||
    !["tracking", "qualified", "disqualified", "unknown"].includes(
      value.opening.status,
    ) ||
    (value.opening.status === "qualified" &&
      !Number.isSafeInteger(value.opening.qualifiedTurn)) ||
    !Array.isArray(value.losses) ||
    value.losses.some((loss: any) =>
      !Number.isSafeInteger(loss?.turnNumber) ||
      !Array.isArray(loss?.shipDefIds) ||
      loss.shipDefIds.some((id: unknown) => typeof id !== "string")
    ) ||
    (value.completion && (typeof value.completion.planId !== "string" ||
      typeof value.completion.known !== "boolean" ||
      !Array.isArray(value.completion.milestones)))
  ) return undefined;
  return value;
}

/** Called once for the entire successfully resolved Drawing, including empty reveals. */
export function recordBotDrawingEvidence(
  state: any,
  turnNumber: number,
  events: readonly any[],
): void {
  for (const player of state.players ?? []) {
    const controller = state.controllersByPlayerId?.[player.id];
    if (controller?.kind !== "bot") continue;
    const opponent = (state.players ?? []).find((entry: any) =>
      entry.role === "player" && entry.id !== player.id
    );
    const opponentSpecies = species(opponent);
    if (!opponent || !opponentSpecies) continue;
    const previous = getBotAdaptationState(controller);
    if (previous && previous.lastDrawingTurn >= turnNumber) continue;
    const contiguous = turnNumber === 1 ||
      Boolean(
        previous?.historyComplete &&
          previous.lastDrawingTurn === turnNumber - 1,
      );
    const manual = events.filter((event) =>
      event.type === "BATTLE_LOG_CAPTURE_BUILD_MANUAL"
    );
    const target = ECON_OPENINGS[opponentSpecies];
    const sameOpponent = previous?.opening.opponentId === opponent.id &&
      previous?.opening.speciesId === opponentSpecies;
    const opening: BotAdaptationState["opening"] = sameOpponent
      ? { ...previous!.opening }
      : {
        opponentId: opponent.id,
        speciesId: opponentSpecies,
        status: contiguous ? "tracking" : "unknown",
        count: 0,
      };
    if (opening.status === "tracking") {
      if (!contiguous) opening.status = "unknown";
      else {
        const purchases = manual.filter((event) =>
          event.playerId === opponent.id
        );
        opening.count = Math.min(
          target.count + 1,
          opening.count +
            purchases.filter((event) => event.shipDefId === target.shipDefId)
              .length,
        );
        if (
          purchases.some((event) => event.shipDefId !== target.shipDefId) ||
          opening.count > target.count
        ) opening.status = "disqualified";
        else if (opening.count === target.count) {
          opening.status = "qualified";
          opening.qualifiedTurn = turnNumber;
        }
      }
    }
    const next: BotAdaptationState = {
      version: 1,
      lastDrawingTurn: turnNumber,
      historyComplete: contiguous,
      unresolvedOnlyBanked: (previous?.unresolvedOnlyBanked ?? true) &&
        !(controller.chosenPlanId === null &&
          manual.some((event) => event.playerId === player.id)),
      opening,
      losses: (previous?.losses ?? []).filter((loss) =>
        loss.turnNumber >= turnNumber - 2
      ),
      ...(previous?.continuation
        ? { continuation: previous.continuation }
        : {}),
    };
    const config = BOT_ADAPTATION_OPT_INS[controller.chosenPlanId];
    if (config?.trigger === "destruction") {
      const prior = previous?.completion?.planId === controller.chosenPlanId
        ? previous?.completion
        : undefined;
      const fleet = state.gameData?.ships?.[player.id] ?? [];
      const milestones = new Set<string>(prior?.milestones ?? []);
      for (const item of config.milestones) {
        if (
          Object.entries(item.counts).every(([id, count]) =>
            fleet.filter((ship: any) => ship.shipDefId === id).length >= count
          )
        ) milestones.add(item.id);
      }
      next.completion = {
        planId: controller.chosenPlanId,
        known: prior?.known ??
          (contiguous &&
            (turnNumber === 1 || Boolean(previous?.unresolvedOnlyBanked))),
        milestones: [...milestones],
      };
    }
    state.controllersByPlayerId = {
      ...state.controllersByPlayerId,
      [player.id]: { ...controller, adaptation: next },
    };
  }
}

/** Immutable production-outcome capture, independent of presentation cue storage. */
export function recordBotRemovalEvidence(
  state: GameState,
  outcomes: readonly ResolvedActivationOutcome[],
): GameState {
  const turnNumber = state.gameData?.turnNumber;
  if (!Number.isSafeInteger(turnNumber)) return state;
  let nextState = state;
  for (
    const [playerId, controller] of Object.entries(
      state.controllersByPlayerId ?? {},
    )
  ) {
    if (controller.kind !== "bot") continue;
    const previous = getBotAdaptationState(controller);
    const config = BOT_ADAPTATION_OPT_INS[controller.chosenPlanId ?? ""];
    if (!previous || config?.trigger !== "destruction") continue;
    const opponentId = state.players.find((player) =>
      player.role === "player" && player.id !== playerId
    )?.id;
    const relevant = new Set(
      config.milestones.flatMap((item) => item.dependencies),
    );
    const removed = new Set(
      previous.losses.find((loss) => loss.turnNumber === turnNumber)
        ?.shipDefIds ?? [],
    );
    const beforeSize = removed.size;
    for (const outcome of outcomes) {
      if (outcome.kind === "copy" || outcome.playerId !== opponentId) continue;
      for (const target of outcome.targets) {
        if (target.playerId !== playerId) continue;
        const owner = outcome.kind === "steal"
          ? target.destinationPlayerId
          : playerId;
        if (
          !owner || (outcome.kind === "steal" && owner !== outcome.playerId)
        ) continue;
        const fleet = outcome.kind === "steal"
          ? state.gameData.ships?.[owner] ?? []
          : [];
        const ship = [
          ...fleet,
          ...(state.gameData.voidShipsByPlayerId?.[owner] ?? []),
        ]
          .find((entry) => entry.instanceId === target.shipInstanceId);
        if (ship && relevant.has(ship.shipDefId)) removed.add(ship.shipDefId);
      }
    }
    if (removed.size === beforeSize) continue;
    const losses = [
      ...previous.losses.filter((loss) => loss.turnNumber === turnNumber - 1),
      { turnNumber, shipDefIds: [...removed].sort() },
    ];
    nextState = {
      ...nextState,
      controllersByPlayerId: {
        ...nextState.controllersByPlayerId,
        [playerId]: { ...controller, adaptation: { ...previous, losses } },
      },
    };
  }
  return nextState;
}
