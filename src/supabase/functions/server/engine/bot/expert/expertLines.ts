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
  countTypes,
  drawShip,
  EVOLVED_THIS_TURN,
  BLACK_HOLE_WEIGHT,
  HEALTH,
  IS_UPGRADE,
  JOIN_COST,
  JOINING_LINES,
  LINE_COST,
  LINES,
  PARTS,
  SAVED_LINES_LIMIT,
  SHIP,
  SHIP_COUNT,
  SHIP_LIMIT,
  type Side,
  shipsWithCharge,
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
  return {
    name,
    species,
    order: shipList(data[0]),
    tail: shipList(data[1]),
    safetyTurns: data[2],
    spare: shipList(data[3])[0],
    carriers: data[4],
    blackHoleWeight: data[5],
  };
}

const { DEF, FIG, INT, SCI, XEN, ANT, MAN, EVO, OXI, AST, DSW, OXF, QUE } = SHIP;
const { FEA, ANG, WIS, FAM, TER, PLU, MER, SPI } = SHIP;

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

const chargedDamage = (side: Side): number =>
  5 * shipsWithCharge(side, INT) + 3 * shipsWithCharge(side, ANT) +
  3 * shipsWithCharge(side, WIS) + 5 * shipsWithCharge(side, FAM);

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
  let shortfall = damageIn * turns + chargedDamage(opponent) - healingNow * turns -
    side[HEALTH];
  for (let guard = 0; shortfall >= 0 && guard < 14; guard++) {
    let best = -1;
    let bestRate = 0;
    let bestAmount = 0;
    for (const ship of HEALING_SHIPS[species]) {
      if (!canDraw(side, ship)) continue;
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

const needed = new Int16Array(SHIP_COUNT);
/** The next ship this line is waiting for. */
function nextShip(side: Side, line: StrategyLine): number {
  needed.fill(0);
  const { order, tail } = line;
  for (let i = 0; i < order.length + 60; i++) {
    const ship = i < order.length ? order[i] : tail[(i - order.length) % tail.length];
    if (++needed[ship] > side[BUILT + ship] && side[ship] < SHIP_LIMIT[ship]) return ship;
  }
  return tail[0];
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
    const goal = nextShip(side, line);
    if (IS_UPGRADE[goal]) {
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
    drawShip(side, part, die);
  }

  for (
    let guard = 0;
    guard < 8 && side[LINES] + side[JOINING_LINES] > SAVED_LINES_LIMIT && canDraw(side, line.spare);
    guard++
  ) {
    drawShip(side, line.spare, die);
  }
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
