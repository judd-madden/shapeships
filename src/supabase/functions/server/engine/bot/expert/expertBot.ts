/**
 * Expert computer opponent: plays one bot seat.
 *
 * runBotsUntilSettled() calls takeExpertBotStep() for a seat whose private
 * controller has difficulty 'expert'. It returns the accepted result of one
 * intent, or null when the seat should be played by the Normal bot instead
 * (nothing to do here, an unexpected state, or a rejected intent). A fault in
 * this folder can therefore make the bot weaker for a step, but cannot stop a
 * game.
 */
import { applyIntent, type IntentRequest } from '../../intent/IntentReducer.ts';
import type { BuildSubmitPayload, PowerActionPayload } from '../../intent/IntentTypes.ts';
import { EffectKind } from '../../../engine_shared/effects/Effect.ts';
import {
  getReservedFirstStrikeTargetInstanceIds,
  getValidDestroyTargets,
  getValidShipOfEqualityTargets,
  getValidTransferTargets,
} from '../../../engine_shared/resolve/destroyRules.ts';
import { isThirdSpiralFirstStrikeEligible } from '../../../engine_shared/resolve/thirdSpiralFirstStrikeEligibility.ts';
import { getChargeDeclarationLegalityState } from '../../intent/chargeDeclarationEligibility.ts';
import {
  getCubeDiceActionForPlayer,
  playerHasValidPendingCubeChoice,
} from '../../phase/cubeDiceManipulation.ts';
import {
  projectDrawingPreludeCarrierActions,
  projectDrawingPreludeRequesterSummary,
} from '../../state/drawingPreludeProjection.ts';
import { planAncientChargeDeclaration } from '../ancientBotPlanner.ts';
import type { AncientBotStrategy } from '../ancientPlans.ts';
import {
  getChargeSourceShipsForPhase,
  getRequiredTargetCountForTargetedEffect,
  getStructuredChoicePowerForShipDef,
  hasEnoughChargeForChoice,
  isStructuredChoicePowerAvailableForShip,
  shouldApplyOpponentSacProtectionForTargetedEffect,
} from '../botPowerPlanning.ts';
import {
  CARRIER_BUDGET,
  CHARGE_BUDGET,
  chooseCarriers,
  chooseCharges,
  chooseDraw,
  countBuilt,
  DRAW_BUDGET,
  type Position,
} from './expertSearch.ts';
import { noteCopies } from './expertLines.ts';
import {
  affordableCopies,
  BLACK_HOLE_WEIGHT,
  BUILT,
  type ChargePlan,
  COPY_COST,
  copySide,
  frigateNumber,
  IS_UPGRADE,
  makeShip,
  MINIMUM_TRADE_GAIN,
  planSolarPowers,
  SHIP,
  SHIP_COUNT,
  SHIP_IDS,
  SHIP_LIMIT,
  type Side,
  targetValueWithCharges,
  wantsReroll,
  WORTH_A_GUARDIAN_CHARGE,
} from './expertRules.ts';
import {
  getDie,
  getOpponentId,
  readChargePosition,
  readDrawingPosition,
  readEnergy,
  readSide,
} from './expertState.ts';

/** Imagined games per decision. Tests lower these; games use the defaults. */
export type ExpertBudget = { draw: number; carriers: number; charges: number };
const FULL_BUDGET: ExpertBudget = {
  draw: DRAW_BUDGET,
  carriers: CARRIER_BUDGET,
  charges: CHARGE_BUDGET,
};

type Step = {
  state: any;
  playerId: string;
  phaseKey: string;
  loopStep: number;
  budget?: ExpertBudget;
};
type IntentBody = Pick<IntentRequest, 'intentType' | 'payload'>;

const READY: IntentBody = { intentType: 'DECLARE_READY', payload: undefined };
const byInstanceId = (left: any, right: any): number =>
  left.instanceId.localeCompare(right.instanceId);
const fleetOf = (state: any, playerId: string): any[] => state?.gameData?.ships?.[playerId] ?? [];
const shipsOf = (state: any, playerId: string, shipDefId: string): any[] =>
  fleetOf(state, playerId).filter((ship) => ship?.shipDefId === shipDefId).sort(byInstanceId);

export async function takeExpertBotStep(
  args: Step & { nowMs: number },
): Promise<{ state: any; events: any[] } | null> {
  try {
    const body = chooseIntent(args);
    if (!body) return null;
    const result = await applyIntent(
      args.state,
      args.playerId,
      toIntent(args, body),
      args.nowMs,
    );
    if (result.ok) return { state: result.state, events: result.events };
    console.warn('[ExpertBot] Intent rejected, using the Normal bot', {
      gameId: args.state?.gameId,
      phaseKey: args.phaseKey,
      intentType: body.intentType,
      rejected: result.rejected,
    });
  } catch (error) {
    console.warn('[ExpertBot] Failed, using the Normal bot', {
      gameId: args.state?.gameId,
      phaseKey: args.phaseKey,
      error: error instanceof Error ? error.message : String(error),
    });
  }
  return null;
}

function toIntent(step: Step, body: IntentBody): IntentRequest {
  const { state, playerId, phaseKey, loopStep } = step;
  const turnNumber = state?.gameData?.turnNumber ?? 0;
  return {
    gameId: state.gameId,
    intentType: body.intentType,
    turnNumber,
    ...(body.payload === undefined ? {} : { payload: body.payload }),
    nonce:
      `bot:${state.gameId}:${turnNumber}:${phaseKey}:${loopStep}:${playerId}:${body.intentType}`,
  };
}

function chooseIntent(step: Step): IntentBody | null {
  switch (step.phaseKey) {
    case 'setup.species_selection':
      return null;
    case 'build.dice_roll':
      return chooseDice(step) ?? READY;
    case 'build.drawing':
      return chooseDrawing(step);
    case 'battle.first_strike':
      return submitActions(chooseFirstStrike(step)) ?? READY;
    case 'battle.charge_declaration':
      return chooseChargeDeclaration(step);
    default:
      return READY;
  }
}

const submitActions = (actions: PowerActionPayload[]): IntentBody | null =>
  actions.length ? { intentType: 'ACTIONS_SUBMIT', payload: { actions } } : null;

// ---------------------------------------------------------------------------
// Dice: Cubes and Arks of Knowledge
// ---------------------------------------------------------------------------

function chooseDice({ state, playerId }: Step): IntentBody | null {
  const turnData = state?.gameData?.turnData;
  if (turnData?.diceManipulationStage === 'cube') {
    if (playerHasValidPendingCubeChoice(state, playerId)) return null;
    const action = getCubeDiceActionForPlayer(state, playerId);
    if (!action?.choices.length) return null;
    // Each Cube deals 4 damage if a Cube die is used: worth about 3 pips.
    const cubes = shipsOf(state, playerId, 'CUB').length;
    const worth = (choice: { choiceId: string; projectedAmount: number }) =>
      choice.projectedAmount + (choice.choiceId === 'main' ? 0 : 3 * cubes + 0.1);
    const best = action.choices.reduce((left, right) => worth(right) > worth(left) ? right : left);
    return submitActions([{
      actionType: 'power',
      actionId: 'CUB#0',
      sourceInstanceId: action.sourceInstanceId,
      choiceId: best.choiceId,
    }]);
  }

  if (turnData?.diceManipulationStage === 'kno') {
    const pass = turnData.knoRerollPassIndex === 2 || turnData.knoRerollPassIndex === 3
      ? turnData.knoRerollPassIndex
      : 1;
    const arks = shipsOf(state, playerId, 'KNO');
    const pending = turnData.pendingKnoRerollChoiceByPassByPlayerId?.[playerId]?.[pass];
    if (
      Math.min(3, arks.length) < pass || pending === 'reroll' || pending === 'hold' ||
      turnData.knoRerollStoppedByPlayerId?.[playerId] === true
    ) {
      return null;
    }
    const reroll = wantsReroll(readSide(state, playerId), getDie(state, playerId));
    return {
      intentType: 'ACTION',
      payload: {
        actionType: 'power',
        actionId: 'KNO#0',
        sourceInstanceId: arks[pass - 1].instanceId,
        choiceId: reroll ? 'reroll' : 'hold',
      },
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

function chooseDrawing(step: Step): IntentBody | null {
  const { state, playerId, budget = FULL_BUDGET } = step;
  const prelude = projectDrawingPreludeRequesterSummary(state, playerId);
  if (!prelude) return null;
  const position = readDrawingPosition(state, playerId);
  if (prelude.status === 'awaiting_actions') return submitActions(chooseCarrierActions(step, position));
  const before = copySide(position.side);
  countBuilt(before);
  return {
    intentType: 'BUILD_SUBMIT',
    payload: buildPayload(before, chooseDraw(position, budget.draw).side, position.die),
  };
}

function chooseCarrierActions(step: Step, position: Position): PowerActionPayload[] {
  const { state, playerId, budget = FULL_BUDGET } = step;
  const choose = chooseCarriers(position, budget.carriers);
  const side = copySide(position.side);
  countBuilt(side);
  return projectDrawingPreludeCarrierActions(state, playerId).map((action) => {
    const legal = new Set<string>(action.choices.map((choice) => choice.choiceId));
    let choiceId = choose(side, position.opponent) === SHIP.FIG ? 'fighter' : 'defender';
    if (!legal.has(choiceId)) choiceId = legal.has('defender') ? 'defender' : 'hold';
    if (choiceId !== 'hold') makeShip(side, choiceId === 'fighter' ? SHIP.FIG : SHIP.DEF);
    return {
      actionType: 'power',
      actionId: action.actionId,
      sourceInstanceId: action.sourceInstanceId,
      choiceId,
      passIndex: action.passIndex,
    };
  });
}

/** What was drawn, as the server expects to receive it. */
export function buildPayload(before: Side, after: Side, die: number): BuildSubmitPayload {
  const builds: BuildSubmitPayload['builds'] = [];
  const evolverChoices: NonNullable<BuildSubmitPayload['evolverChoices']> = [];
  let frigateTriggers: number[] = [];
  let quantumMysticSelections: number[] = [];
  // Upgrades go last, once the ships they are made from exist.
  for (const upgrades of [false, true]) {
    for (let ship = 0; ship < SHIP_COUNT; ship++) {
      const count = after[BUILT + ship] - before[BUILT + ship];
      if (count <= 0 || IS_UPGRADE[ship] !== upgrades) continue;
      if (ship === SHIP.OXI || ship === SHIP.AST) {
        for (let i = 0; i < count; i++) {
          evolverChoices.push({
            sourceKey: `bot:evo:${evolverChoices.length}`,
            choiceId: ship === SHIP.OXI ? 'oxite' : 'asterite',
          });
        }
        continue;
      }
      builds.push({ shipDefId: SHIP_IDS[ship], count });
      if (ship === SHIP.FRI) frigateTriggers = Array(count).fill(frigateNumber(before, die));
      if (ship === SHIP.QUA) quantumMysticSelections = Array(count).fill(6);
    }
  }
  return {
    builds,
    ...(frigateTriggers.length ? { frigateTriggers } : {}),
    ...(quantumMysticSelections.length ? { quantumMysticSelections } : {}),
    ...(evolverChoices.length ? { evolverChoices } : {}),
  };
}

// ---------------------------------------------------------------------------
// First Strike
// ---------------------------------------------------------------------------

type Target = { ownerPlayerId: string; instanceId: string; shipDefId: string; totalLineCost: number };

/** Orders targets by how much it is worth to destroy them, best first. */
function byValue(state: any, ownerPlayerId: string): {
  value: (target: Target) => number;
  compare: (left: Target, right: Target) => number;
} {
  const owner = readSide(state, ownerPlayerId);
  const charges = new Map<string, number>(
    fleetOf(state, ownerPlayerId).map((ship) => [ship.instanceId, Number(ship.chargesCurrent ?? 0)]),
  );
  const value = (target: Target) =>
    targetValueWithCharges(owner, SHIP[target.shipDefId], charges.get(target.instanceId) ?? 0);
  return {
    value,
    compare: (left, right) => value(right) - value(left) || byInstanceId(left, right),
  };
}

function chooseFirstStrike({ state, playerId, phaseKey }: Step): PowerActionPayload[] {
  const opponent = byValue(state, getOpponentId(state, playerId));
  const pending = state?.gameData?.turnData?.pendingFirstStrikeSelectionsByPlayerId?.[playerId] ?? {};
  let spirals = shipsOf(state, playerId, 'SPI').length;
  const reserved = new Set(getReservedFirstStrikeTargetInstanceIds(state, playerId));
  const actions: PowerActionPayload[] = [];
  // Free powers first, so Guardian charges only go on what they leave.
  for (const shipDefId of ['SAC', 'SPI', 'DOM', 'GUA']) {
    const choice = getStructuredChoicePowerForShipDef({
      shipDefId,
      phaseKey,
      choiceIds: [shipDefId === 'DOM' ? 'steal' : 'destroy'],
      targetedEffectKind: shipDefId === 'DOM' ? EffectKind.TransferShip : EffectKind.Destroy,
    });
    if (!choice?.targetedEffect) continue;
    const effect = choice.targetedEffect;
    for (const ship of shipsOf(state, playerId, shipDefId)) {
      if (
        Object.hasOwn(pending, ship.instanceId) ||
        (shipDefId === 'SPI' && !isThirdSpiralFirstStrikeEligible(state, playerId, ship.instanceId)) ||
        !isStructuredChoicePowerAvailableForShip(state, ship, choice.actionId, choice.power) ||
        !hasEnoughChargeForChoice(ship, choice.power, choice.choiceId)
      ) {
        continue;
      }
      const targetArgs = {
        sourcePlayerId: playerId,
        targetScope: effect.targetPlayer === 'self' ? 'self' : 'opponent',
        restriction: effect.restriction ?? 'any',
        applyOpponentSacProtection: shouldApplyOpponentSacProtectionForTargetedEffect(effect),
      } as const;
      const legal: Target[] = effect.kind === EffectKind.TransferShip
        ? getValidTransferTargets(state, targetArgs)
        : getValidDestroyTargets(state, targetArgs);
      const open = legal.filter((target) => !reserved.has(target.instanceId));
      const required = Math.min(getRequiredTargetCountForTargetedEffect(effect), open.length);
      const targets = open
        .sort(opponent.compare)
        .filter((target) =>
          // Nobody may control a fourth Spiral.
          shipDefId !== 'DOM' || target.shipDefId !== 'SPI' || ++spirals <= SHIP_LIMIT[SHIP.SPI]
        )
        .slice(0, required);
      if (!targets.length || targets.length < required) continue;
      if (shipDefId === 'GUA' && opponent.value(targets[0]) < WORTH_A_GUARDIAN_CHARGE) continue;
      const targetIds = targets.map((target) => target.instanceId);
      for (const id of targetIds) reserved.add(id);
      actions.push({
        actionType: 'power',
        actionId: choice.actionId,
        sourceInstanceId: ship.instanceId,
        choiceId: choice.choiceId,
        targetInstanceId: targetIds[0],
        ...(targetIds.length > 1 ? { targetInstanceIds: targetIds } : {}),
      });
    }
  }
  return actions;
}

// ---------------------------------------------------------------------------
// Charges and Solar Powers
// ---------------------------------------------------------------------------

const DAMAGE_OR_HEAL_SHIPS = ['INT', 'ANT', 'WIS', 'FAM'];

function chooseChargeDeclaration(step: Step): IntentBody | null {
  const { state, playerId, budget = FULL_BUDGET } = step;
  const position = readChargePosition(state, playerId);
  if (position.species === 'ANC') return declareAncientCharges(step, position);

  const trade = chooseEqualityTrade(step);
  if (trade) return submitActions([trade]);
  const { available, declared } = damageOrHealShips(step);
  // Anything still unused after declaring is being kept.
  if (declared || !available.length) return READY;
  const opponentEnergy = readEnergy(state, getOpponentId(state, playerId));
  const { plan } = chooseCharges(position, undefined, opponentEnergy, budget.charges);
  return submitActions(chargeActions(step, plan)) ?? READY;
}

/** Ships that can use a damage-or-heal charge now, and whether any already has. */
function damageOrHealShips({ state, playerId, phaseKey }: Step): {
  available: any[];
  declared: boolean;
} {
  const available: any[] = [];
  let declared = false;
  for (const ship of getChargeSourceShipsForPhase(state, playerId).sort(byInstanceId)) {
    if (!DAMAGE_OR_HEAL_SHIPS.includes(ship.shipDefId)) continue;
    const choice = getStructuredChoicePowerForShipDef({
      shipDefId: ship.shipDefId,
      phaseKey,
      choiceIds: ['damage'],
    });
    if (!choice || !hasEnoughChargeForChoice(ship, choice.power, choice.choiceId)) continue;
    if (isStructuredChoicePowerAvailableForShip(state, ship, choice.actionId, choice.power)) {
      available.push(ship);
    } else {
      declared = true;
    }
  }
  return { available, declared };
}

function chargeActions(step: Step, plan: ChargePlan): PowerActionPayload[] {
  const left: Record<string, number> = { INT: plan.interceptors, ANT: plan.antlions };
  return damageOrHealShips(step).available.flatMap((ship): PowerActionPayload[] => {
    const isSingle = ship.shipDefId in left;
    if (isSingle && left[ship.shipDefId]-- <= 0) return [];
    const choice = getStructuredChoicePowerForShipDef({
      shipDefId: ship.shipDefId,
      phaseKey: step.phaseKey,
      choiceIds: [isSingle ? plan.single : plan.steady],
    });
    return choice
      ? [{
        actionType: 'power',
        actionId: choice.actionId,
        sourceInstanceId: ship.instanceId,
        choiceId: choice.choiceId,
      }]
      : [];
  });
}

/** The Ship of Equality trade that gains most, if any is worth making. */
function chooseEqualityTrade({ state, playerId, phaseKey }: Step): PowerActionPayload | null {
  const choice = getStructuredChoicePowerForShipDef({
    shipDefId: 'EQU',
    phaseKey,
    choiceIds: ['damage'],
  });
  const source = choice && getChargeSourceShipsForPhase(state, playerId)
    .filter((ship) => ship.shipDefId === 'EQU')
    .sort(byInstanceId)
    .find((ship) =>
      isStructuredChoicePowerAvailableForShip(state, ship, choice.actionId, choice.power) &&
      hasEnoughChargeForChoice(ship, choice.power, choice.choiceId)
    );
  if (!choice || !source) return null;

  const before = getChargeDeclarationLegalityState(state);
  const mine = byValue(before, playerId);
  const theirs = byValue(before, getOpponentId(state, playerId));
  const { validOwnTargets, validOpponentTargets } = getValidShipOfEqualityTargets(before, playerId);
  let bestGain = MINIMUM_TRADE_GAIN;
  let best: string[] | null = null;
  for (const own of [...validOwnTargets].sort(byInstanceId)) {
    for (const enemy of [...validOpponentTargets].sort(byInstanceId)) {
      if (own.totalLineCost !== enemy.totalLineCost || mine.value(own) <= 0) continue;
      const gain = theirs.value(enemy) - mine.value(own);
      if (gain > bestGain) {
        bestGain = gain;
        best = [own.instanceId, enemy.instanceId];
      }
    }
  }
  return best && {
    actionType: 'power',
    actionId: choice.actionId,
    sourceInstanceId: source.instanceId,
    choiceId: choice.choiceId,
    targetInstanceIds: best,
  };
}

/**
 * Uses the existing Ancient planner for legality, Siphon and autocast, with
 * our own copies, number of Vortexes and Black Holes, targets and ordinary charges.
 */
function declareAncientCharges(step: Step, position: Position): IntentBody | null {
  const { state, playerId, budget = FULL_BUDGET } = step;
  const opponentId = getOpponentId(state, playerId);
  const energy = readEnergy(state, playerId) ?? { red: 0, green: 0, blue: 0 };
  const decision = chooseCharges(position, energy, readEnergy(state, opponentId), budget.charges);
  const side = copySide(position.side);
  side[BLACK_HOLE_WEIGHT] = decision.blackHoleWeight;
  noteCopies(side, position.opponent, decision.copyFor);
  const copies = affordableCopies(side, position.opponent, energy.blue);
  const blue = copies.reduce((left, ship) => left - COPY_COST[ship], energy.blue);
  const { vortexes, blackHoles } = planSolarPowers(
    side, position.opponent, position.die, { ...energy, blue },
  );
  const strategy: AncientBotStrategy = {
    id: 'expert',
    workingName: 'Expert',
    speciesId: 'ANC',
    family: 'CUB',
    solarPolicy: {
      ...(vortexes ? { vortex: { maxCastsPerDeclaration: vortexes } } : {}),
      ...(blackHoles
        ? { blackHole: { minSelfHealth: 0, maxCastsPerDeclaration: blackHoles } }
        : {}),
    },
  };
  const plan = planAncientChargeDeclaration({ state, playerId, strategy });
  if (plan.kind === 'no_input') return null;

  const before = getChargeDeclarationLegalityState(state);
  const targets = getValidDestroyTargets(before, {
    sourcePlayerId: playerId,
    targetScope: 'opponent',
    restriction: 'basic_only',
  }).sort(byValue(before, opponentId).compare).map((target) => target.instanceId);
  const enemyShips = [...before.gameData.ships[opponentId]].sort(byInstanceId);
  const copyCasts = copies.map((ship) => {
    const index = enemyShips.findIndex((enemy) => enemy.shipDefId === SHIP_IDS[ship]);
    const [target] = enemyShips.splice(index, 1);
    return { solarPowerId: 'SSIM' as const, targetInstanceId: target.instanceId };
  });
  return {
    intentType: 'CHARGE_DECLARATION_SUBMIT',
    payload: {
      ...plan.payload,
      ordinaryChargeActions: chargeActions(step, decision.plan),
      solarCasts: [
        ...copyCasts,
        ...plan.payload.solarCasts.map((cast) =>
          cast.solarPowerId === 'SBLA' ? { ...cast, targetInstanceIds: targets.splice(0, 2) } : cast
        ),
      ],
    },
  };
}
