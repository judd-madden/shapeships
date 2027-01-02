/**
 * Expert computer opponent: turns the real game state into the compact sides
 * that expertRules.ts works with.
 *
 * The bot plays fair. It reads its own seat in full, and its opponent only as
 * the opponent's screen would show them:
 * - In Drawing: the fleet from before Carriers. A submitted draw waits in
 *   turnData.commitments and is never read.
 * - In Charges: the fleet snapshot from before anyone declared.
 */
import type { BotSpeciesId } from '../botTypes.ts';
import { getChargeDeclarationLegalityState } from '../../intent/chargeDeclarationEligibility.ts';
import { projectDrawingPreludeFleetsForViewer } from '../../state/drawingPreludeProjection.ts';
import type { Position } from './expertSearch.ts';
import {
  addShip,
  CUBE_DIE_USED,
  type Energy,
  FRIGATE,
  HEALTH,
  JOINING_LINES,
  LINES,
  noteCopied,
  noteNewShip,
  QUEEN_MADE,
  createSide,
  SHIP,
  SHIPS_MADE,
  type Side,
} from './expertRules.ts';

const SPECIES_BY_FACTION: Readonly<Record<string, BotSpeciesId>> = {
  human: 'HUM',
  xenite: 'XEN',
  centaur: 'CEN',
  ancient: 'ANC',
};

function getPlayer(state: any, playerId: string): any {
  const player = (state?.players ?? []).find((entry: any) => entry?.id === playerId);
  if (!player) throw new Error('Expert bot: player not found');
  return player;
}

export function getOpponentId(state: any, playerId: string): string {
  const opponents = (state?.players ?? []).filter((entry: any) =>
    entry?.role === 'player' && entry?.id !== playerId
  );
  if (opponents.length !== 1) throw new Error('Expert bot: needs exactly one opponent');
  return opponents[0].id;
}

function getSpecies(state: any, playerId: string): BotSpeciesId {
  const player = getPlayer(state, playerId);
  const species = SPECIES_BY_FACTION[player.faction ?? player.species];
  if (!species) throw new Error('Expert bot: unknown species');
  return species;
}

export function getDie(state: any, playerId: string): number {
  const turnData = state?.gameData?.turnData;
  const die = Number(
    turnData?.effectiveDiceRollByPlayerId?.[playerId] ?? turnData?.effectiveDiceRoll ??
      turnData?.baseDiceRoll ?? state?.gameData?.diceRoll,
  );
  if (!Number.isInteger(die) || die < 1 || die > 6) throw new Error('Expert bot: no dice roll');
  return die;
}

export function readSide(
  state: any,
  playerId: string,
  fleet: any[] = state?.gameData?.ships?.[playerId] ?? [],
): Side {
  const { gameData } = state;
  const { turnNumber, turnData, powerMemory } = gameData;
  const player = getPlayer(state, playerId);
  const side = createSide();
  side[HEALTH] = turnData?.chargeDeclarationVisibilitySnapshot?.battleTurnNumber === turnNumber
    ? turnData.chargeDeclarationVisibilitySnapshot.healthByPlayerId?.[playerId] ?? player.health
    : player.health;
  side[LINES] = Math.max(0, Math.floor(player.lines ?? 0));
  side[JOINING_LINES] = Math.max(0, Math.floor(player.joiningLines ?? 0));
  for (const ship of fleet) {
    const index = SHIP[ship.shipDefId];
    if (index === undefined) continue;
    addShip(side, index, ship.chargesCurrent ?? undefined);
    if (ship.shipDefId === 'FRI') {
      side[FRIGATE + (powerMemory?.frigateTriggerByInstanceId?.[ship.instanceId] ?? 1)]++;
    }
    if (ship.createdTurn === turnNumber) noteNewShip(side, index);
  }
  side[QUEEN_MADE] = turnData?.queenCreatedXenitesThisTurnByPlayerId?.[playerId] ?? 0;
  const cubeChoice = turnData?.cubeDiceSelectionByPlayerId?.[playerId]?.choiceId;
  if (side[SHIP.CUB] && cubeChoice && cubeChoice !== 'main') side[CUBE_DIE_USED] = 1;
  return side;
}

/** Repeatable per decision, so a retried request makes the same move. */
function seedFor(state: any, playerId: string): number {
  const text = `${state.gameId}:${state.gameData.turnNumber}:${playerId}`;
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return hash || 1;
}

function readPosition(state: any, playerId: string, fleets: Record<string, any[]>): Position {
  const opponentId = getOpponentId(state, playerId);
  return {
    side: readSide(state, playerId, fleets[playerId]),
    opponent: readSide(state, opponentId, fleets[opponentId]),
    species: getSpecies(state, playerId),
    opponentSpecies: getSpecies(state, opponentId),
    turn: state.gameData.turnNumber,
    die: getDie(state, playerId),
    opponentDie: getDie(state, opponentId),
    seed: seedFor(state, playerId),
  };
}

export function readDrawingPosition(state: any, playerId: string): Position {
  return readPosition(
    state,
    playerId,
    projectDrawingPreludeFleetsForViewer(state, state?.gameData?.ships, playerId),
  );
}

export function readChargePosition(state: any, playerId: string): Position {
  const position = readPosition(
    state,
    playerId,
    getChargeDeclarationLegalityState(state).gameData.ships,
  );
  const made = state.gameData.turnData?.shipsMadeThisTurnByPlayerId;
  position.side[SHIPS_MADE] = made?.[playerId] ?? position.side[SHIPS_MADE];
  const opponentId = getOpponentId(state, playerId);
  position.opponent[SHIPS_MADE] = made?.[opponentId] ?? position.opponent[SHIPS_MADE];
  // Ships already on their way, from Cubes destroyed in First Strike.
  const snapshot = state.gameData.turnData?.chargeDeclarationVisibilitySnapshot;
  for (const copy of snapshot?.ancientPendingSimulacrumCopies ?? []) {
    if (copy.status !== 'queued') continue;
    const side = copy.ownerPlayerId === playerId ? position.side : position.opponent;
    noteCopied(side, SHIP[copy.copiedShipDefId]);
  }
  return position;
}

/** An Ancient player's Energy from before anyone declared, or undefined. */
export function readEnergy(state: any, playerId: string): Energy | undefined {
  const snapshot = state?.gameData?.turnData?.chargeDeclarationVisibilitySnapshot;
  const pool = snapshot?.ancientEnergyByPlayerId?.[playerId]?.pool;
  return pool
    ? { red: pool.red ?? 0, green: pool.green ?? 0, blue: pool.blue ?? 0 }
    : undefined;
}
