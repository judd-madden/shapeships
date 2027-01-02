/**
 * Expert computer opponent: strategy lines.
 *
 * A line is a build order plus a tail that repeats for ever. Playing a line is
 * not blind: shared rules finish the game when the damage is there, buy
 * healing when the health total needs it, and avoid wasting lines at the save
 * limit. The search in expertSearch.ts uses lines in two ways: to imagine how
 * the rest of a game could go, and to suggest what to draw this turn.
 */
import type { BotSpeciesId } from '../botTypes.ts';
import {
  automaticPowers,
  BUILT,
  canDraw,
  type CarrierChooser,
  chargedDamage,
  COPY_COST,
  COPY_WANTED,
  copySide,
  countTypes,
  drawShip,
  emptyShips,
  EVOLVED_THIS_TURN,
  BLACK_HOLE_WEIGHT,
  HEALTH,
  IS_UPGRADE,
  JOIN_COST,
  JOINING_LINES,
  LINE_COST,
  LINES,
  MOST_COPIES,
  PARTS,
  SAVED_LINES_LIMIT,
  SHIP,
  SHIP_COUNT,
  SHIP_LIMIT,
  type Side,
  SINGLE_CHARGES_TO_SPEND,
  undoDraw,
} from './expertRules.ts';

/** 0 = even mix, 1 = Defenders, 2 = Fighters. */
export type CarrierHabit = 0 | 1 | 2;

export type StrategyLine = {
  readonly name: string;
  readonly species: BotSpeciesId;
  readonly order: readonly number[];
  readonly tail: readonly number[];
  /** Buy healing when health would not last this many turns (0 = never). */
  readonly safetyTurns: number;
  /** Ship drawn with lines that would be lost at the save limit. */
  readonly spare: number;
  readonly carriers: CarrierHabit;
  /** Ancient: twice the worth of a ship destroyed by Black Hole. */
  readonly blackHoleWeight: number;
  /** Ancient: has other species' ships, which it gets by copying. */
  readonly copiesShips: boolean;
};

/** [build order, repeating tail, safety turns, spare ship, Carriers, Black Hole] */
export type LineData = readonly [string, string, number, string, CarrierHabit, number];

function shipList(ids: string): number[] {
  return ids.split(' ').filter(Boolean).map((id) => {
    const ship = SHIP[id];
    if (ship === undefined) throw new Error(`Expert bot: unknown ship ${id}`);
    return ship;
  });
}

export function parseLine(species: BotSpeciesId, name: string, data: LineData): StrategyLine {
  const order = shipList(data[0]);
  const tail = shipList(data[1]);
  return {
    name,
    species,
    order,
    tail,
    safetyTurns: data[2],
    spare: shipList(data[3])[0],
    carriers: data[4],
    blackHoleWeight: data[5],
    copiesShips: species === 'ANC' &&
      [...order, ...tail].some((ship) => IS_UPGRADE[ship] || COPY_COST[ship] < Infinity),
  };
}

const { DEF, FIG, COM, TAC, INT, SCI, XEN, ANT, MAN, EVO, OXI, AST, DSW, OXF, QUE } = SHIP;
const { FEA, ANG, WIS, TER, PLU, MER, SPI } = SHIP;

/** Ships whose damage arrives at once: [ship, damage]. */
const BURST: Record<BotSpeciesId, readonly [number, number] | null> = {
  HUM: [INT, 5],
  XEN: [ANT, 3],
  CEN: [ANG, 3],
  ANC: null,
};
/** Ships worth buying to stay alive. */
const HEALING_SHIPS: Record<BotSpeciesId, readonly number[]> = {
  HUM: [DEF, INT, SCI],
  XEN: [DSW, MAN, ANT, OXF],
  CEN: [TER, FEA, WIS],
  ANC: [PLU, SPI],
};
/** Rough damage or healing from one Energy core each turn. */
const CORE_VALUE = 1.7;

/** What one more healing ship adds: [every turn, once]. */
function healingFrom(ship: number, side: Side, opponent: Side, healingNow: number): [number, number] {
  switch (ship) {
    case DEF: return [side[SCI] ? 2 : 1, 0];
    case INT: return [0, 7];
    case SCI: return side[SCI] ? [0, 0] : [healingNow, 0];
    case ANT: return [0, 4];
    case MAN: return [Math.min(10, (side[XEN] + side[OXI] + side[AST]) >> 1), 0];
    case DSW: return [side[HEALTH] < opponent[HEALTH] ? 6 : 3, 0];
    case OXF: return [countTypes(opponent), 0];
    case TER: return [3.5, 0];
    case FEA: return [0, 3];
    case WIS: return [0, 8];
    case PLU: return [2, 0];
    case SPI: return [2 * side[SPI] + 1, 0];
    default: return [0, 0];
  }
}

/** Draws only as much healing as it takes to live `turns` more turns. */
function drawHealing(
  side: Side,
  opponent: Side,
  species: BotSpeciesId,
  turns: number,
  damageIn: number,
  healingNow: number,
  die: number,
): void {
  // Fears act once, so they are only drawn when the danger is close.
  const inDanger = 2 * (damageIn - healingNow) + chargedDamage(opponent) >= side[HEALTH];
  let shortfall = damageIn * turns + chargedDamage(opponent) - healingNow * turns -
    side[HEALTH];
  for (let guard = 0; shortfall >= 0 && guard < 14; guard++) {
    let best = -1;
    let bestRate = 0;
    let bestAmount = 0;
    for (const ship of HEALING_SHIPS[species]) {
      if (!canDraw(side, ship) || (ship === FEA && !inDanger)) continue;
      const [everyTurn, once] = healingFrom(ship, side, opponent, healingNow);
      const amount = everyTurn * turns + once;
      const cost = IS_UPGRADE[ship] ? JOIN_COST[ship] + 2 : LINE_COST[ship];
      if (amount / cost > bestRate) {
        bestRate = amount / cost;
        best = ship;
        bestAmount = amount;
      }
    }
    if (best < 0) return;
    drawShip(side, best, die);
    shortfall -= bestAmount;
  }
}

/** Scratch space for counting how many of each ship a line has asked for. */
const needed = new Int16Array(SHIP_COUNT);

/**
 * Whether a ship can be left for later at no cost. Drawing it early only
 * shows the opponent what is coming.
 */
function gainsNothingYet(side: Side, ship: number): boolean {
  switch (ship) {
    // A new type of ship is worth 1 damage to every Tactical Cruiser.
    case COM: return side[FIG] < 3 && !(side[TAC] && !side[COM]);
    case MAN: return side[XEN] + side[OXI] + side[AST] < 2;
    // These act once, on the turn they are drawn, and that turn can be chosen.
    case ANG: case FEA: return true;
    default: return false;
  }
}

/** Lines still to spend on an upgrade, with its missing component ships. */
function linesStillNeeded(side: Side, upgrade: number): number {
  let lines = JOIN_COST[upgrade] - side[JOINING_LINES];
  for (const [part, , count] of PARTS[upgrade]) {
    lines += Math.max(0, count - side[part]) * LINE_COST[part];
  }
  return lines;
}

/**
 * Whether to save instead of drawing `ship`, which `upgrade` needs (-1 = none).
 * An upgrade that costs more than can be saved has to be built up in stages.
 */
function canWait(side: Side, ship: number, upgrade: number): boolean {
  return gainsNothingYet(side, ship) &&
    side[LINES] + side[JOINING_LINES] <= SAVED_LINES_LIMIT &&
    (upgrade < 0 || linesStillNeeded(side, upgrade) <= SAVED_LINES_LIMIT);
}

/** Ancient gets another species' ships by copying them, then upgrading the copies. */
const isForeign = (line: StrategyLine, ship: number): boolean =>
  line.copiesShips && (IS_UPGRADE[ship] || COPY_COST[ship] < Infinity);

const hasParts = (side: Side, upgrade: number): boolean =>
  PARTS[upgrade].every(([part, mustBeEmpty, count]) =>
    (mustBeEmpty ? emptyShips(side, part) : side[part]) >= count
  );

/**
 * Lists the ships an Ancient line wants to copy next: other species' ships it
 * asks for, and parts of their upgrades. It looks as far ahead as the second
 * Ancient ship the line is still waiting for. No line means no copies.
 */
export function noteCopies(side: Side, opponent: Side, line?: StrategyLine | null): void {
  side.fill(0, COPY_WANTED, COPY_WANTED + MOST_COPIES);
  if (!line?.copiesShips) return;
  needed.fill(0);
  const spare = side.slice(0, SHIP_COUNT);
  const secondCopy = new Set<number>();
  let wanted = 0;
  let waitingFor = 0;
  const want = (ship: number) => {
    // Every cast makes two, so the second time this ship is asked for is free.
    if (secondCopy.delete(ship)) return;
    secondCopy.add(ship);
    if (wanted < MOST_COPIES && opponent[ship] > 0) side[COPY_WANTED + wanted++] = ship + 1;
  };
  for (let i = 0; i < line.order.length + 60 && wanted < MOST_COPIES; i++) {
    const ship = shipAt(line, i);
    if (++needed[ship] <= side[BUILT + ship] || side[ship] >= SHIP_LIMIT[ship]) continue;
    if (!isForeign(line, ship)) {
      if (++waitingFor > 1) return;
    } else if (!IS_UPGRADE[ship]) {
      want(ship);
    } else {
      for (const [part, , count] of PARTS[ship]) {
        for (let n = 0; n < count; n++) {
          if (spare[part] > 0) spare[part]--;
          else want(part);
        }
      }
    }
  }
}

/** The upgrade an Ancient line is collecting parts for, or -1. */
function foreignUpgradeAhead(side: Side, line: StrategyLine): number {
  needed.fill(0);
  for (let i = 0; i < line.order.length + 60; i++) {
    const ship = shipAt(line, i);
    if (++needed[ship] > side[BUILT + ship] && side[ship] < SHIP_LIMIT[ship] && IS_UPGRADE[ship]) {
      return ship;
    }
  }
  return -1;
}

const shipAt = ({ order, tail }: StrategyLine, index: number): number =>
  index < order.length ? order[index] : tail[(index - order.length) % tail.length];

/** How far a side is through a line: the index of the first ship it still wants. */
function progress(side: Side, line: StrategyLine): number {
  needed.fill(0);
  const last = line.order.length + 60;
  for (let i = 0; i < last; i++) {
    const ship = shipAt(line, i);
    if (++needed[ship] > side[BUILT + ship] && side[ship] < SHIP_LIMIT[ship]) return i;
  }
  return line.order.length;
}

/** The next upgrade in a line, just after `index`, that uses `ship`. */
function upgradeUsing(line: StrategyLine, ship: number, index: number): number {
  for (let i = index + 1; i <= index + 8; i++) {
    const upgrade = shipAt(line, i);
    if (PARTS[upgrade].some(([part]) => part === ship)) return upgrade;
  }
  return -1;
}

/** Whether a one-off ship matters this turn: to win now, or to stay alive. */
function isNeededNow(
  side: Side,
  opponent: Side,
  ship: number,
  die: number,
  opponentDie: number,
): boolean {
  if (ship !== ANG && ship !== FEA) return false;
  const mine = automaticPowers(side, opponent, die);
  const theirs = automaticPowers(opponent, side, opponentDie);
  if (ship === ANG) {
    return opponent[HEALTH] + theirs.healing <=
      mine.damage + mine.onceDamage + chargedDamage(side) + 3;
  }
  return side[HEALTH] + 2 * mine.healing + mine.onceHealing <=
    2 * theirs.damage + chargedDamage(opponent);
}

/**
 * Takes back ships drawn this turn that could have waited, so that no
 * candidate shows a plan for nothing.
 */
export function keepPlansHidden(
  side: Side,
  before: Side,
  opponent: Side,
  line: StrategyLine | null,
  die: number,
  opponentDie: number,
): void {
  for (const ship of [COM, MAN, ANG, FEA]) {
    while (side[ship] > before[ship] && gainsNothingYet(side, ship)) {
      const trial = copySide(side);
      undoDraw(trial, ship);
      const upgrade = line ? upgradeUsing(line, ship, progress(trial, line) - 1) : -1;
      if (!canWait(trial, ship, upgrade) || isNeededNow(side, opponent, ship, die, opponentDie)) {
        break;
      }
      undoDraw(side, ship);
    }
  }
}

/** Whether drawing `part` now lets `goal` be drawn this turn too. */
function completes(side: Side, part: number, goal: number, die: number): boolean {
  const trial = copySide(side);
  drawShip(trial, part, die);
  for (let next = missingPart(trial, goal); next >= 0; next = missingPart(trial, goal)) {
    drawShip(trial, next, die);
  }
  return canDraw(trial, goal);
}

/**
 * How many Antlions to empty now, because an upgrade coming up needs them
 * empty. None until there are enough Antlions for it.
 */
export function antlionsToEmpty(side: Side, line: StrategyLine): number {
  if (!side[ANT]) return 0;
  needed.fill(0);
  let ahead = 0;
  for (let i = 0; i < line.order.length + 60 && ahead < 3; i++) {
    const ship = shipAt(line, i);
    if (++needed[ship] <= side[BUILT + ship] || side[ship] >= SHIP_LIMIT[ship]) continue;
    ahead++;
    for (const [part, mustBeEmpty, count] of PARTS[ship]) {
      if (part === ANT && mustBeEmpty) {
        return side[ANT] >= count ? Math.max(0, count - emptyShips(side, ANT)) : 0;
      }
    }
  }
  return 0;
}

/** The next ship this line is waiting for, leaving out any that can wait unseen. */
function nextShip(side: Side, line: StrategyLine): number {
  needed.fill(0);
  for (let i = 0; i < line.order.length + 60; i++) {
    const ship = shipAt(line, i);
    if (++needed[ship] > side[BUILT + ship] && side[ship] < SHIP_LIMIT[ship]) {
      // Copied, not drawn, so draw something else until the parts are here.
      if (isForeign(line, ship) && !(IS_UPGRADE[ship] && hasParts(side, ship))) continue;
      if (gainsNothingYet(side, ship) && canWait(side, ship, upgradeUsing(line, ship, i))) continue;
      return ship;
    }
  }
  return isForeign(line, line.tail[0]) ? line.spare : line.tail[0];
}

/** Evolvers: turns Xenites into the parts `goal` needs, or what health needs. */
export function evolveXenites(side: Side, goal: number): void {
  if (!side[EVO] || side[EVOLVED_THIS_TURN]) return;
  side[EVOLVED_THIS_TURN] = 1;
  let xenitesToKeep = 0;
  let asterites = 0;
  let oxites = 0;
  if (goal >= 0 && IS_UPGRADE[goal]) {
    for (const [part, , count] of PARTS[goal]) {
      if (part === XEN) xenitesToKeep = count;
      else if (part === AST) asterites = count - side[AST];
      else if (part === OXI) oxites = count - side[OXI];
    }
  }
  for (let left = side[EVO]; left > 0 && side[XEN] > xenitesToKeep; left--) {
    const ship = asterites > 0 ? AST : oxites > 0 ? OXI : side[HEALTH] <= 14 ? OXI : AST;
    if (ship === AST) asterites--;
    else oxites--;
    side[XEN]--;
    side[ship]++;
    side[BUILT + ship]++;
  }
}

/** How this line uses its Carriers. */
export function carrierChooser(line: StrategyLine): CarrierChooser {
  return (side, opponent) => {
    if (side[HEALTH] <= 10) return DEF;
    if (opponent && line.safetyTurns) {
      const damageIn = automaticPowers(opponent, side, 3).damage + CORE_VALUE * opponent[MER];
      if (side[HEALTH] + (side[DEF] - damageIn) * line.safetyTurns <= 0) return DEF;
    }
    const goal = line.copiesShips ? foreignUpgradeAhead(side, line) : nextShip(side, line);
    if (goal >= 0 && IS_UPGRADE[goal]) {
      let defenders = 0;
      let fighters = 0;
      for (const [part, , count] of PARTS[goal]) {
        if (part === DEF) defenders = count - side[DEF];
        else if (part === FIG) fighters = count - side[FIG];
      }
      if (fighters > 0 && fighters >= defenders) return FIG;
      if (defenders > 0) return DEF;
    }
    if (line.carriers === 1) return DEF;
    if (line.carriers === 2) return FIG;
    return side[FIG] <= side[DEF] ? FIG : DEF;
  };
}

/** Spends this turn's lines the way the line wants to. */
export function playLine(
  side: Side,
  opponent: Side,
  line: StrategyLine,
  die: number,
  opponentDie: number,
): void {
  side[BLACK_HOLE_WEIGHT] = line.blackHoleWeight;
  const mine = automaticPowers(side, opponent, die);
  const theirs = automaticPowers(opponent, side, opponentDie);
  const damageIn = theirs.damage + CORE_VALUE * opponent[MER];
  const healing = mine.healing + CORE_VALUE * side[PLU];

  // Finish the game if burst damage does it.
  const burst = BURST[line.species];
  if (burst) {
    const [ship, damage] = burst;
    const affordable = Math.floor(side[LINES] / LINE_COST[ship]);
    const enemyAfter = opponent[HEALTH] + theirs.healing + CORE_VALUE * opponent[PLU] -
      mine.damage - CORE_VALUE * side[MER];
    const queenBonus = 3 * side[QUE];
    if (affordable > 0 && enemyAfter > -2 && enemyAfter - affordable * (damage + queenBonus) <= 0) {
      while (canDraw(side, ship)) drawShip(side, ship, die);
      return;
    }
  }

  if (line.safetyTurns && damageIn > 0) {
    drawHealing(side, opponent, line.species, line.safetyTurns, damageIn, healing, die);
  }

  for (let guard = 0; guard < 40; guard++) {
    const goal = nextShip(side, line);
    evolveXenites(side, goal);
    if (canDraw(side, goal)) {
      drawShip(side, goal, die);
      continue;
    }
    if (!IS_UPGRADE[goal]) break; // save up for it
    const part = missingPart(side, goal);
    if (part < 0) break;
    if (canWait(side, part, goal) && !completes(side, part, goal, die)) break;
    drawShip(side, part, die);
  }

  for (
    let guard = 0;
    guard < 8 && side[LINES] + side[JOINING_LINES] > SAVED_LINES_LIMIT && canDraw(side, line.spare);
    guard++
  ) {
    drawShip(side, line.spare, die);
  }
  side[SINGLE_CHARGES_TO_SPEND] = antlionsToEmpty(side, line);
  if (line.species === 'ANC') noteCopies(side, opponent, line);
}

/** A component of `goal` that is missing and can be drawn now, or -1. */
function missingPart(side: Side, goal: number): number {
  for (const [part, , count] of PARTS[goal]) {
    if (part === AST || part === OXI) {
      if (side[part] >= count) continue;
      const source = side[EVO] < 1 ? EVO : XEN;
      if (side[source] < 1 && canDraw(side, source)) return source;
    } else if (side[part] < count && canDraw(side, part)) {
      return part;
    }
  }
  return -1;
}
