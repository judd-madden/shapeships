/**
 * Expert computer opponent: fast copy of the game rules.
 *
 * The Expert bot chooses its moves by imagining several hundred futures each
 * turn. The real engine is too slow for that, so this file repeats the rules
 * in a compact form. It is only ever used to think: every move the bot makes
 * goes through the real engine like a player's.
 *
 * Costs, component ships, charges and ship limits are read from the ship
 * definitions. POWERS ARE NOT: if a power changes (an amount, a timing or a
 * condition), change it here too. `expertRulesParity_test.ts` plays games in
 * both and fails when they disagree.
 *
 * One player is one Int16Array. The first SHIP_COUNT slots count ships by
 * type; the named slots below hold everything else.
 */
import { SHIP_DEFINITIONS_CORE_SERVER } from '../../../engine_shared/defs/ShipDefinitions.core.ts';

export type Side = Int16Array;
/** [damage, healing] */
export type Amounts = [number, number];

const SHIPS = SHIP_DEFINITIONS_CORE_SERVER.filter((ship) =>
  ship.shipType === 'Basic' || ship.shipType === 'Basic - Evolved' ||
  ship.shipType === 'Upgraded'
);

export const SHIP_COUNT = SHIPS.length;
export const SHIP_IDS: readonly string[] = SHIPS.map((ship) => ship.id);
/** Ship types of one species, by its name in the ship definitions. */
export const shipsOfSpecies = (species: string): number[] =>
  SHIPS.flatMap((ship, index) => ship.species === species ? [index] : []);
/** Index of a ship type by its id. Throws at load if a ship is renamed. */
export const SHIP: Readonly<Record<string, number>> = Object.fromEntries(
  SHIPS.map((ship, index) => [ship.id, index]),
);
function shipIndex(id: string): number {
  const index = SHIP[id];
  if (index === undefined) throw new Error(`Expert bot: unknown ship ${id}`);
  return index;
}

export const LINE_COST = SHIPS.map((ship) => ship.totalLineCost ?? 0);
/** Blue Energy to copy each ship with Simulacrum, which makes two. Infinity if it can't be copied. */
export const COPY_COST = SHIPS.map((ship) =>
  ship.shipType.startsWith('Basic') && ship.species !== 'Ancient'
    ? (ship.totalLineCost ?? 0) + 1
    : Infinity
);
export const JOIN_COST = SHIPS.map((ship) => ship.joiningLineCost ?? 0);
export const IS_UPGRADE = SHIPS.map((ship) => ship.componentShips.length > 0);
/** Component ships of each upgrade as [ship, must have no charges, count]. */
export const PARTS: ReadonlyArray<ReadonlyArray<readonly [number, boolean, number]>> =
  SHIPS.map((ship) => {
    const counts = new Map<string, number>();
    for (const part of ship.componentShips) {
      counts.set(part, (counts.get(part) ?? 0) + 1);
    }
    return [...counts].map(([part, count]) =>
      [shipIndex(part.split('(')[0]), part.includes('('), count] as const
    );
  });
const NO_LIMIT = 99;
export const SHIP_LIMIT = Int16Array.from(
  SHIPS.map((ship) => ship.maxQuantity ?? NO_LIMIT),
);

const DEF = shipIndex('DEF'), FIG = shipIndex('FIG'), COM = shipIndex('COM');
const INT = shipIndex('INT'), ORB = shipIndex('ORB'), CAR = shipIndex('CAR');
const STA = shipIndex('STA'), FRI = shipIndex('FRI'), TAC = shipIndex('TAC');
const GUA = shipIndex('GUA'), SCI = shipIndex('SCI'), BAT = shipIndex('BAT');
const EAR = shipIndex('EAR'), DRE = shipIndex('DRE'), LEV = shipIndex('LEV');
const XEN = shipIndex('XEN'), ANT = shipIndex('ANT'), MAN = shipIndex('MAN');
const OXI = shipIndex('OXI'), AST = shipIndex('AST');
const HEL = shipIndex('HEL'), BUG = shipIndex('BUG'), ZEN = shipIndex('ZEN');
const DSW = shipIndex('DSW'), AAR = shipIndex('AAR'), OXF = shipIndex('OXF');
const ASF = shipIndex('ASF'), SAC = shipIndex('SAC'), QUE = shipIndex('QUE');
const CHR = shipIndex('CHR'), HVE = shipIndex('HVE'), FEA = shipIndex('FEA');
const ANG = shipIndex('ANG'), EQU = shipIndex('EQU'), WIS = shipIndex('WIS');
const VIG = shipIndex('VIG'), FAM = shipIndex('FAM'), LEG = shipIndex('LEG');
const TER = shipIndex('TER'), FUR = shipIndex('FUR'), KNO = shipIndex('KNO');
const ENT = shipIndex('ENT'), RED = shipIndex('RED'), POW = shipIndex('POW');
const DES = shipIndex('DES'), DOM = shipIndex('DOM'), PLU = shipIndex('PLU');
const MER = shipIndex('MER'), QUA = shipIndex('QUA'), SPI = shipIndex('SPI');
const NEP = shipIndex('NEP'), SOL = shipIndex('SOL'), CUB = shipIndex('CUB');

// ---------------------------------------------------------------------------
// Slots
// ---------------------------------------------------------------------------

let nextSlot = SHIP_COUNT;
/** First slot of a ship type's charge table (slot + n = ships holding n). */
const CHARGE_SLOT = new Int16Array(SHIP_COUNT).fill(-1);
const FULL_CHARGES = new Int16Array(SHIP_COUNT);
for (const ship of [CAR, BUG, ANT, INT, WIS, FAM, EQU, GUA, SOL]) {
  const charges = SHIPS[ship].charges ?? 0;
  CHARGE_SLOT[ship] = nextSlot;
  FULL_CHARGES[ship] = charges;
  nextSlot += charges + 1;
}
/** Frigates by the number they fire on: FRIGATE + 1 to FRIGATE + 6. */
export const FRIGATE = nextSlot;
nextSlot += 7;
const slot = () => nextSlot++;
export const HEALTH = slot();
export const LINES = slot();
export const JOINING_LINES = slot();
// Counts for the current turn only; startTurn() clears them.
const NEW_XENITES = slot();
const NEW_STARSHIPS = slot();
const NEW_HORNETS = slot();
const NEW_ANGERS = slot();
const NEW_FEARS = slot();
export const SHIPS_MADE = slot();
export const QUEEN_MADE = slot();
const NEW_POOLS = slot();
const NEW_DOMINATIONS = slot();
const NEW_REDEMPTIONS = slot();
const THIRD_SPIRAL = slot();
export const EVOLVED_THIS_TURN = slot();
/** Set when a Cube die was used, so Cubes deal their damage. */
export const CUBE_DIE_USED = slot();
const NEW_DREADNOUGHTS = slot();
const FIRST_TURN_SLOT = NEW_XENITES;
const LAST_TURN_SLOT = NEW_DREADNOUGHTS;
const CONVERT_LINES = slot();
/** Ancient: twice the worth given to a ship destroyed by Black Hole (0 = never cast). */
export const BLACK_HOLE_WEIGHT = slot();
export const MOST_COPIES = 8;
/** Ships copied this turn (index + 1). Two of each arrive next turn. */
const COPIED = nextSlot;
nextSlot += MOST_COPIES;
/** Ships to copy when there is the blue for it, best first (index + 1). */
export const COPY_WANTED = nextSlot;
nextSlot += MOST_COPIES;
/** Ships of each type built so far this game: BUILT + ship. */
export const BUILT = nextSlot;
nextSlot += SHIP_COUNT;
/**
 * Interceptor and Antlion charges this side means to spend this turn without
 * needing them. The rest are kept for a win or an emergency.
 */
export const SINGLE_CHARGES_TO_SPEND = slot();
export const SPEND_ALL = 99;
const SLOT_COUNT = nextSlot;

// ---------------------------------------------------------------------------
// Fleet changes
// ---------------------------------------------------------------------------

export function createSide(): Side {
  const side = new Int16Array(SLOT_COUNT);
  side[HEALTH] = 25;
  side[LINES] = 3;
  return side;
}

export const copySide = (side: Side): Side => new Int16Array(side);

/** Adds a ship without counting it as made this turn. */
export function addShip(side: Side, ship: number, charges?: number): void {
  side[ship]++;
  side[BUILT + ship]++;
  if (CHARGE_SLOT[ship] >= 0) {
    side[CHARGE_SLOT[ship] + (charges ?? FULL_CHARGES[ship])]++;
  }
}

export function makeShip(side: Side, ship: number): void {
  addShip(side, ship);
  noteNewShip(side, ship);
}

/** Counts a ship that is already in the fleet as made this turn. */
export function noteNewShip(side: Side, ship: number): void {
  side[SHIPS_MADE]++;
  if (ship === XEN) side[NEW_XENITES]++;
  else if (ship === STA) side[NEW_STARSHIPS]++;
  else if (ship === HEL) side[NEW_HORNETS]++;
  else if (ship === ANG) side[NEW_ANGERS]++;
  else if (ship === FEA) side[NEW_FEARS]++;
}

/** Uses a ship as a component, taking the one with the fewest charges. */
function usePart(side: Side, ship: number): void {
  side[ship]--;
  const charges = CHARGE_SLOT[ship];
  if (charges >= 0) {
    for (let n = 0; n <= FULL_CHARGES[ship]; n++) {
      if (side[charges + n] > 0) {
        side[charges + n]--;
        break;
      }
    }
  }
  if (ship === FRI) {
    for (let number = 1; number < 7; number++) {
      if (side[FRIGATE + number] > 0) {
        side[FRIGATE + number]--;
        break;
      }
    }
  }
}

export function canDraw(side: Side, ship: number): boolean {
  // Oxites and Asterites only come from an Evolver.
  if (side[ship] >= SHIP_LIMIT[ship] || ship === OXI || ship === AST) return false;
  if (!IS_UPGRADE[ship]) return side[LINES] >= LINE_COST[ship];
  if (side[LINES] + side[JOINING_LINES] < JOIN_COST[ship]) return false;
  for (const [part, mustBeEmpty, count] of PARTS[ship]) {
    const available = mustBeEmpty ? side[CHARGE_SLOT[part]] : side[part];
    if (available < count) return false;
  }
  return true;
}

/** The number a new Frigate should fire on: 6 with a Leviathan, else stack. */
export function frigateNumber(side: Side, die: number): number {
  if (side[LEV]) return 6;
  let best = 0;
  let most = 0;
  for (let number = 1; number < 7; number++) {
    if (side[FRIGATE + number] > most) {
      most = side[FRIGATE + number];
      best = number;
    }
  }
  return best || die;
}

/** Draws a ship. The caller has checked canDraw(). */
export function drawShip(side: Side, ship: number, die: number): void {
  if (!IS_UPGRADE[ship]) {
    side[LINES] -= LINE_COST[ship];
  } else {
    const joining = Math.min(side[JOINING_LINES], JOIN_COST[ship]);
    side[JOINING_LINES] -= joining;
    side[LINES] -= JOIN_COST[ship] - joining;
    for (const [part, , count] of PARTS[ship]) {
      for (let i = 0; i < count; i++) usePart(side, part);
    }
  }
  makeShip(side, ship);
  if (ship === LEG) side[JOINING_LINES] += 4;
  else if (ship === ZEN) makeShip(side, ANT);
  else if (ship === SAC) side[NEW_POOLS]++;
  else if (ship === DOM) side[NEW_DOMINATIONS]++;
  else if (ship === RED) side[NEW_REDEMPTIONS]++;
  else if (ship === DRE) side[NEW_DREADNOUGHTS]++;
  else if (ship === SPI) {
    if (side[SPI] === 2) side[THIRD_SPIRAL] = 1;
  } else if (ship === FRI) {
    side[FRIGATE + frigateNumber(side, die)]++;
  }
}

/** Takes back a basic ship drawn this turn. */
export function undoDraw(side: Side, ship: number): void {
  side[ship]--;
  side[BUILT + ship]--;
  side[SHIPS_MADE]--;
  if (ship === ANG) side[NEW_ANGERS]--;
  else if (ship === FEA) side[NEW_FEARS]--;
  side[LINES] += LINE_COST[ship];
}

/** Whether both copies of a ship would fit, with any already on their way. */
function hasRoomToCopy(side: Side, ship: number, alsoCopied = 0): boolean {
  let pairs = alsoCopied;
  for (let i = COPIED; i < COPIED + MOST_COPIES && side[i]; i++) if (side[i] === ship + 1) pairs++;
  return side[ship] + 2 * pairs + 2 <= SHIP_LIMIT[ship];
}

/** Two of `ship` will arrive at the start of the next turn. */
export function noteCopied(side: Side, ship: number): void {
  const free = side.indexOf(0, COPIED);
  if (free < COPIED + MOST_COPIES) side[free] = ship + 1;
}

/** Which of the wanted ships this much blue can copy. Each enemy ship once. */
export function affordableCopies(side: Side, opponent: Side, blue: number): number[] {
  const copies: number[] = [];
  for (let i = COPY_WANTED; i < COPY_WANTED + MOST_COPIES && side[i]; i++) {
    const ship = side[i] - 1;
    let same = 0;
    for (const copy of copies) if (copy === ship) same++;
    if (COPY_COST[ship] > blue || opponent[ship] <= same || !hasRoomToCopy(side, ship, same)) continue;
    copies.push(ship);
    blue -= COPY_COST[ship];
  }
  return copies;
}

// ---------------------------------------------------------------------------
// Start of turn
// ---------------------------------------------------------------------------

export type TurnDice = {
  /** The shared die, after any Ark of Knowledge rerolls. */
  main: number;
  /** Up to three extra Chronoswarm dice. The first also re-triggers Zeniths. */
  chronoswarm: readonly [number, number, number];
  /** Best Cube die, or undefined when the engine has already chosen. */
  cube?: number;
};

/** Lines and free ships. Returns the side's effective die. */
export function startTurn(side: Side, dice: TurnDice): number {
  for (let i = FIRST_TURN_SLOT; i <= LAST_TURN_SLOT; i++) side[i] = 0;
  for (let i = COPIED; i < COPIED + MOST_COPIES && side[i]; i++) {
    const ship = side[i] - 1;
    side[i] = 0;
    makeShip(side, ship);
    makeShip(side, ship);
    if (ship === LEG) side[JOINING_LINES] += 8;
  }

  let die = side[LEV] ? 6 : dice.main;
  if (side[CUB]) {
    if (dice.cube === undefined) {
      side[CUBE_DIE_USED] = 1;
    } else if (dice.cube + 3 * side[CUB] >= die) {
      die = dice.cube;
      side[CUBE_DIE_USED] = 1;
    }
  }

  const chronoswarms = Math.min(3, side[CHR]);
  let lines = die + Math.min(6, side[ORB]) + 2 * side[BAT] + side[OXF] +
    side[ASF] + side[CONVERT_LINES];
  side[CONVERT_LINES] = 0;
  if ((die & 1) === 0) {
    lines += 2 * Math.min(4, side[VIG]) + 4 * Math.min(3, side[POW]);
  }
  if (side[SCI] >= 2) lines += die;
  for (let i = 0; i < chronoswarms; i++) lines += dice.chronoswarm[i];
  side[LINES] += lines;
  side[JOINING_LINES] += 2 * (side[RED] + side[DOM]);

  // A Chronoswarm runs the free ship powers twice.
  const passes = chronoswarms > 0 ? 2 : 1;
  for (let pass = 0; pass < passes; pass++) {
    const bugs = CHARGE_SLOT[BUG];
    const [one, two, three, four] = [
      side[bugs + 1], side[bugs + 2], side[bugs + 3], side[bugs + 4],
    ];
    const breeding = one + two + three + four;
    if (breeding) {
      side[bugs] += one;
      side[bugs + 1] = two;
      side[bugs + 2] = three;
      side[bugs + 3] = four;
      side[bugs + 4] = 0;
      for (let i = 0; i < breeding; i++) makeShip(side, XEN);
    }
    const zenithDie = pass ? dice.chronoswarm[0] : die;
    const zeniths = side[ZEN];
    if (zenithDie === 2) for (let i = 0; i < zeniths; i++) makeShip(side, XEN);
    else if (zenithDie === 3) for (let i = 0; i < zeniths; i++) makeShip(side, ANT);
    else if (zenithDie === 4) for (let i = 0; i < 2 * zeniths; i++) makeShip(side, XEN);
    const queens = side[QUE];
    for (let i = 0; i < queens; i++) {
      makeShip(side, XEN);
      side[QUEEN_MADE]++;
    }
  }
  return die;
}

/** Whether an Ark of Knowledge should roll the shared die again. */
export function wantsReroll(side: Side, die: number): boolean {
  return Boolean(side[VIG] || side[POW] || side[FUR]) && (die & 1) === 1;
}

/** Decides one Carrier: a ship index, or -1 to hold. */
export type CarrierChooser = (side: Side, opponent?: Side) => number;

export function useCarriers(side: Side, choose: CarrierChooser, opponent?: Side): void {
  const charges = CHARGE_SLOT[CAR];
  const atStart: number[] = [];
  for (let n = 1; n <= 6; n++) atStart.push(side[charges + n]);
  for (let n = 1; n <= 6; n++) {
    for (let i = 0; i < atStart[n - 1]; i++) {
      let ship = choose(side, opponent);
      if (ship === FIG && n < 2) ship = DEF;
      if (ship < 0) continue;
      side[charges + n]--;
      side[charges + n - (ship === FIG ? 2 : 1)]++;
      makeShip(side, ship);
    }
  }
}

// ---------------------------------------------------------------------------
// Destroying ships
// ---------------------------------------------------------------------------

export function countTypes(side: Side): number {
  let types = 0;
  for (let i = 0; i < SHIP_COUNT; i++) if (side[i] > 0) types++;
  return types;
}
function countShips(side: Side): number {
  let ships = 0;
  for (let i = 0; i < SHIP_COUNT; i++) ships += side[i];
  return ships;
}

/** How much it is worth to destroy a ship, before charges. */
const BASE_TARGET_VALUE: Record<string, number> = {
  DEF: 2, FIG: 3, COM: 5, INT: 1, ORB: 8, CAR: 2, STA: 3, XEN: 1.5, ANT: 1,
  MAN: 6, EVO: 5, OXI: 2, AST: 2.5, HEL: 8, BUG: 3, ZEN: 12, FEA: 1, ANG: 1,
  EQU: 4, WIS: 2, VIG: 9, FAM: 3, LEG: 7, QUA: 7, SPI: 8, SOL: 8, CUB: 12,
};
const targetBase = new Float64Array(SHIP_COUNT);
for (const [id, value] of Object.entries(BASE_TARGET_VALUE)) {
  targetBase[shipIndex(id)] = value;
}
const TARGETS = SHIPS.map((_, index) => index).filter((ship) =>
  !IS_UPGRADE[ship] && targetBase[ship] > 0
);
const CHARGED_TARGETS: ReadonlySet<number> = new Set([FAM, WIS, INT, ANT]);

/** Worth of destroying one ship that holds the given charges. */
export function targetValueWithCharges(owner: Side, ship: number, charges: number): number {
  if (ship === CAR) return targetBase[CAR] + 1.2 * charges;
  if (ship === BUG) return targetBase[BUG] + 1.5 * charges;
  if (CHARGED_TARGETS.has(ship)) return targetBase[ship] + 2.2 * charges;
  if (ship === COM) return 2 + 1.5 * Math.floor(owner[FIG] / 3);
  if (ship === STA) return 2;
  return targetBase[ship];
}

function mostCharges(side: Side, ship: number): number {
  const charges = CHARGE_SLOT[ship];
  for (let n = FULL_CHARGES[ship]; n > 0; n--) if (side[charges + n] > 0) return n;
  return 0;
}

function targetValue(owner: Side, ship: number): number {
  const charged = ship === CAR || ship === BUG || CHARGED_TARGETS.has(ship);
  return targetValueWithCharges(owner, ship, charged ? mostCharges(owner, ship) : 0);
}

function removeShip(side: Side, ship: number): void {
  side[ship]--;
  const charges = CHARGE_SLOT[ship];
  if (charges >= 0) {
    for (let n = FULL_CHARGES[ship]; n >= 0; n--) {
      if (side[charges + n] > 0) {
        side[charges + n]--;
        break;
      }
    }
  }
}

function destroyShip(owner: Side, ship: number, destroyer?: Side): void {
  if (ship === CUB && destroyer) {
    // A destroyed Cube copies the cheapest enemy ship that can be copied.
    let cheapest = -1;
    for (let i = 0; i < SHIP_COUNT; i++) {
      if (
        destroyer[i] > 0 && COPY_COST[i] < (cheapest < 0 ? Infinity : COPY_COST[cheapest]) &&
        hasRoomToCopy(owner, i)
      ) {
        cheapest = i;
      }
    }
    if (cheapest >= 0) noteCopied(owner, cheapest);
  }
  removeShip(owner, ship);
  if (ship === ZEN) {
    owner[XEN] += 2;
    owner[NEW_XENITES] += 2;
    owner[SHIPS_MADE] += 2;
  }
}

function bestTarget(owner: Side, except = -1): number {
  let best = -1;
  let bestValue = 0;
  for (const ship of TARGETS) {
    if (owner[ship] > 0 && ship !== except) {
      const value = targetValue(owner, ship);
      if (value > bestValue) {
        bestValue = value;
        best = ship;
      }
    }
  }
  return best;
}

/** A Guardian charge is kept for a target worth at least this much. */
export const WORTH_A_GUARDIAN_CHARGE = 4;

/** Sacrificial Pool, third Spiral and Guardians. */
function firstStrike(side: Side, opponent: Side): void {
  const free = side[NEW_POOLS] + side[THIRD_SPIRAL];
  const guardians = CHARGE_SLOT[GUA];
  const one = side[guardians + 1];
  const two = side[guardians + 2];
  let used = 0;
  for (let i = 0; i < free + one + two; i++) {
    const target = bestTarget(opponent);
    if (target < 0) break;
    if (i >= free) {
      if (targetValue(opponent, target) < WORTH_A_GUARDIAN_CHARGE) break;
      used++;
    }
    destroyShip(opponent, target, side);
  }
  const fromTwo = Math.min(used, two);
  side[guardians + 2] -= fromTwo;
  side[guardians + 1] += fromTwo;
  used -= fromTwo;
  side[guardians + 1] -= used;
  side[guardians] += used;
}

/** Ark of Domination takes two basic ships. Nothing is destroyed or made. */
function steal(side: Side, opponent: Side): void {
  for (let i = 0; i < 2 * side[NEW_DOMINATIONS]; i++) {
    // Nobody may control a fourth Spiral.
    const target = bestTarget(opponent, side[SPI] >= SHIP_LIMIT[SPI] ? SPI : -1);
    if (target < 0) break;
    removeShip(opponent, target);
    side[target]++;
    if (CHARGE_SLOT[target] >= 0) side[CHARGE_SLOT[target] + FULL_CHARGES[target]]++;
  }
}

function blackHoles(owner: Side, casts: number, caster: Side): void {
  for (let i = 0; i < 2 * casts; i++) {
    const target = bestTarget(owner);
    if (target < 0) break;
    destroyShip(owner, target, caster);
  }
}

// ---------------------------------------------------------------------------
// Automatic powers
// ---------------------------------------------------------------------------

const XENITES_INSIDE = SHIPS.map((ship) =>
  ship.componentShips.filter((part) => part === 'XEN').length
);

/** Damage and healing of automatic powers, and of ships drawn this turn. */
export function automaticPowers(side: Side, opponent: Side, die: number): {
  damage: number;
  healing: number;
  onceDamage: number;
  onceHealing: number;
} {
  const types = countTypes(side);
  let damage = side[FIG] + side[AST];
  let healing = side[DEF] + side[OXI];
  // Human
  if (side[COM]) damage += side[COM] * Math.floor(side[FIG] / 3);
  if (side[TAC]) damage += side[TAC] * types;
  if (side[FRI]) {
    damage += 6 * side[FRIGATE + die];
    healing += 2 * side[FRI];
  }
  healing += side[GUA];
  if (side[BAT]) {
    damage += 2 * side[BAT];
    healing += 3 * side[BAT];
  }
  if (side[EAR]) damage += 3 * side[EAR] * side[CAR];
  if (side[DRE]) {
    damage += 10 * side[DRE];
    healing += 2 * side[DRE];
  }
  if (side[LEV]) {
    damage += 10 * side[LEV];
    healing += 10 * side[LEV];
  }
  // Xenite
  if (side[HEL] || side[MAN]) {
    let xenites = side[XEN] + side[OXI] + side[AST];
    if (side[HVE]) {
      for (let i = 0; i < SHIP_COUNT; i++) {
        if (XENITES_INSIDE[i]) xenites += XENITES_INSIDE[i] * side[i];
      }
    }
    const pairs = xenites >> 1;
    damage += side[HEL] * pairs;
    healing += side[MAN] * Math.min(10, pairs);
  }
  const behind = side[HEALTH] < opponent[HEALTH];
  if (side[DSW]) healing += side[DSW] * (behind ? 6 : 3);
  if (side[AAR]) damage += side[AAR] * (behind ? 8 : 3);
  if (side[OXF] || side[ASF]) {
    const enemyTypes = countTypes(opponent);
    healing += enemyTypes * side[OXF];
    damage += enemyTypes * side[ASF];
  }
  if (side[SAC]) {
    damage += 2 * side[SAC];
    healing += 2 * side[SAC];
  }
  if (side[QUE]) {
    damage += 3 * side[QUE] * Math.max(0, side[SHIPS_MADE] - side[QUEEN_MADE]);
  }
  if (side[HVE]) {
    const ships = countShips(side);
    damage += ships * side[HVE];
    healing += ships * side[HVE];
  }
  // Centaur
  if (side[LEG]) {
    damage += side[LEG];
    healing += 2 * side[LEG];
  }
  if (side[TER]) healing += die * side[TER];
  if (side[FUR]) damage += die * side[FUR];
  if (side[KNO]) healing += 2 * side[KNO];
  if (side[ENT]) damage += 8 * side[ENT];
  if (side[POW]) {
    damage += 2 * side[POW];
    healing += 3 * side[POW];
  }
  if (side[DES]) damage += 2 * countShips(side) * side[DES];
  if (side[DOM]) healing += 2 * countShips(side) * side[DOM];
  // Ancient
  if (side[SPI]) healing += side[SPI] * side[SPI];
  if (side[CUB] && side[CUBE_DIE_USED]) damage += 4 * side[CUB];
  if (side[SOL]) healing += 3 * side[CHARGE_SLOT[SOL]];
  // Science Vessels double automatic amounts
  if (side[SCI] >= 1) healing *= 2;
  if (side[SCI] >= 3) damage *= 2;
  return {
    damage,
    healing,
    onceDamage: 8 * side[NEW_STARSHIPS] + 3 * side[NEW_HORNETS] + 3 * side[NEW_ANGERS],
    onceHealing: side[NEW_XENITES] + 3 * side[NEW_FEARS],
  };
}

// ---------------------------------------------------------------------------
// Charges
// ---------------------------------------------------------------------------

/** How many ships of a type still hold a charge. */
export function shipsWithCharge(side: Side, ship: number): number {
  const charges = CHARGE_SLOT[ship];
  let ships = 0;
  for (let n = 1; n <= FULL_CHARGES[ship]; n++) ships += side[charges + n];
  return ships;
}

/** How many ships of a type have no charges left. */
export const emptyShips = (side: Side, ship: number): number => side[CHARGE_SLOT[ship]];

/** Spends one charge from each of `count` ships, fullest first. */
function spendCharges(side: Side, ship: number, count: number): void {
  const charges = CHARGE_SLOT[ship];
  const before: number[] = [];
  for (let n = 0; n <= FULL_CHARGES[ship]; n++) before.push(side[charges + n]);
  let left = count;
  for (let n = FULL_CHARGES[ship]; n > 0 && left > 0; n--) {
    const spent = Math.min(left, before[n]);
    side[charges + n] -= spent;
    side[charges + n - 1] += spent;
    left -= spent;
  }
}

const maximumHealth = (side: Side): number => 35 + 5 * Math.min(3, side[SPI]);

/** What each side can expect this turn before damage-or-heal charges. */
export type Outlook = {
  damageDealt: number;
  healing: number;
  enemyHealing: number;
  enemyDamage: number;
};

export type DamageOrHeal = 'damage' | 'heal';
/** How a side uses its Interceptor, Antlion, Wisdom and Family charges. */
export type ChargePlan = {
  /** Wisdom and Family: every ship, every turn. Waiting only wastes turns. */
  steady: DamageOrHeal;
  /** Interceptors and Antlions have one charge each, so some may be kept. */
  single: DamageOrHeal;
  interceptors: number;
  antlions: number;
};
/** What a side has decided at the Charge step. Missing parts use the rules below. */
export type ChargeOrder = {
  plan?: ChargePlan;
  /** Energy already made this turn, if the engine has told us. */
  energy?: Energy;
};

/** Damage a side could add at once from charges it still holds. */
export const chargedDamage = (side: Side): number =>
  5 * shipsWithCharge(side, INT) + 3 * shipsWithCharge(side, ANT) +
  3 * shipsWithCharge(side, WIS) + 5 * shipsWithCharge(side, FAM);

/**
 * The usual way to use charges:
 * - everything as damage if that wins the game;
 * - single charges as healing if health is in danger, as many as it takes;
 * - otherwise only the single charges the plan wants spent, for example to
 *   empty two Antlions for a Sacrificial Pool.
 */
function planCharges(side: Side, opponent: Side, outlook: Outlook): ChargePlan {
  const interceptors = shipsWithCharge(side, INT);
  const antlions = shipsWithCharge(side, ANT);
  const wisdoms = shipsWithCharge(side, WIS);
  const families = shipsWithCharge(side, FAM) * countTypes(side);
  const myHealth = side[HEALTH] + outlook.healing - outlook.enemyDamage;
  const enemyHealth = opponent[HEALTH] + outlook.enemyHealing - outlook.damageDealt;
  const everything = 5 * interceptors + 3 * antlions + 3 * wisdoms + families;
  if (enemyHealth - everything <= 0) {
    return { steady: 'damage', single: 'damage', interceptors, antlions };
  }

  const wantsHealing = myHealth <= 14 || (myHealth < 26 && myHealth < opponent[HEALTH] - 6);
  const kind = wantsHealing ? 'heal' : 'damage';
  const safe = Math.max(8, outlook.enemyDamage + chargedDamage(opponent));
  const shortfall = safe + 1 - myHealth - (wantsHealing ? 4 * wisdoms + families : 0);
  if (shortfall > 0 && interceptors + antlions > 0) {
    const healers = Math.min(antlions, Math.ceil(shortfall / 4));
    return {
      steady: kind,
      single: 'heal',
      antlions: healers,
      interceptors: Math.min(interceptors, Math.ceil(Math.max(0, shortfall - 4 * healers) / 7)),
    };
  }
  const spent = Math.min(antlions, side[SINGLE_CHARGES_TO_SPEND]);
  return {
    steady: kind,
    single: kind,
    antlions: spent,
    interceptors: Math.min(interceptors, side[SINGLE_CHARGES_TO_SPEND] - spent),
  };
}

function useCharges(side: Side, opponent: Side, outlook: Outlook, plan?: ChargePlan): Amounts {
  if (!(side[INT] | side[ANT] | side[WIS] | side[FAM])) return [0, 0];
  const { steady, single, ...counts } = plan ?? planCharges(side, opponent, outlook);
  const interceptors = Math.min(counts.interceptors, shipsWithCharge(side, INT));
  const antlions = Math.min(counts.antlions, shipsWithCharge(side, ANT));
  const wisdoms = shipsWithCharge(side, WIS);
  const families = shipsWithCharge(side, FAM);
  spendCharges(side, INT, interceptors);
  spendCharges(side, ANT, antlions);
  spendCharges(side, WIS, wisdoms);
  spendCharges(side, FAM, families);

  const amounts: Amounts = [0, 0];
  const byType = families * countTypes(side);
  if (steady === 'damage') amounts[0] += 3 * wisdoms + byType;
  else amounts[1] += 4 * wisdoms + byType;
  if (single === 'damage') amounts[0] += 5 * interceptors + 3 * antlions;
  else amounts[1] += 7 * interceptors + 4 * antlions;
  return amounts;
}

/** The usual plan at the real Charge step. */
export function standardChargePlan(
  side: Side,
  opponent: Side,
  die: number,
  opponentDie: number,
  energy?: Energy,
  opponentEnergy?: Energy,
): ChargePlan {
  const a = copySide(side);
  const b = copySide(opponent);
  const mine = expectedAmounts(a, b, die, useSolarPowers(a, b, die, energy));
  const theirs = expectedAmounts(b, a, opponentDie, useSolarPowers(b, a, opponentDie, opponentEnergy));
  return planCharges(a, b, outlookFrom(mine, theirs));
}

const EQUAL_COST_PAIRS: Array<[number, number]> = [];
for (let mine = 0; mine < SHIP_COUNT; mine++) {
  for (let theirs = 0; theirs < SHIP_COUNT; theirs++) {
    if (
      !IS_UPGRADE[mine] && !IS_UPGRADE[theirs] &&
      LINE_COST[mine] === LINE_COST[theirs] && mine !== EQU && theirs !== EQU &&
      targetBase[mine] > 0 && targetBase[theirs] > 0
    ) {
      EQUAL_COST_PAIRS.push([mine, theirs]);
    }
  }
}
/** An Equality trade must gain at least this much target value. */
export const MINIMUM_TRADE_GAIN = 1.4;

function chooseTrades(side: Side, opponent: Side): Array<[number, number]> | null {
  let left = shipsWithCharge(side, EQU);
  if (!left) return null;
  const mine = copySide(side);
  const theirs = copySide(opponent);
  const trades: Array<[number, number]> = [];
  while (left-- > 0) {
    let bestGain = MINIMUM_TRADE_GAIN;
    let best: [number, number] | null = null;
    for (const pair of EQUAL_COST_PAIRS) {
      if (mine[pair[0]] > 0 && theirs[pair[1]] > 0) {
        const gain = targetValue(theirs, pair[1]) - targetValue(mine, pair[0]);
        if (gain > bestGain) {
          bestGain = gain;
          best = pair;
        }
      }
    }
    if (!best) break;
    trades.push(best);
    destroyShip(mine, best[0]);
    destroyShip(theirs, best[1]);
  }
  return trades.length ? trades : null;
}

function applyTrades(side: Side, opponent: Side, trades: Array<[number, number]>): void {
  for (const [mine, theirs] of trades) {
    if (side[mine] > 0) destroyShip(side, mine, opponent);
    if (opponent[theirs] > 0) destroyShip(opponent, theirs, side);
  }
  spendCharges(side, EQU, trades.length);
}

// ---------------------------------------------------------------------------
// Ancient Energy and Solar Powers
// ---------------------------------------------------------------------------

export type Energy = { red: number; green: number; blue: number };
export type SolarPlan = {
  damage: number;
  healing: number;
  /** Blue left over; Convert turns it into lines next turn. */
  blueLeft: number;
  vortexes: number;
  blackHoles: number;
};

/** Best use of an amount of Energy without Black Hole. */
function planWithoutBlackHole(
  red: number,
  green: number,
  blue: number,
  die: number,
  types: number,
): SolarPlan {
  const plan: SolarPlan = { damage: 0, healing: 0, blueLeft: blue, vortexes: 0, blackHoles: 0 };
  if (red >= 2 && green >= 2 && blue >= 2 && 2 * types >= 11) {
    plan.damage += 2 * types;
    plan.vortexes = 1;
    red -= 2;
    green -= 2;
    plan.blueLeft -= 2;
  }
  // Supernova (3 red) and Star Birth (3 green); leftovers are worth 1 each.
  const inThrees = (energy: number, bonus: number) =>
    Math.floor(energy / 3) * (die + bonus) + energy % 3;
  const splitDamage = inThrees(red, 3);
  const splitHealing = inThrees(green, 4);
  const siphon = Math.min(red, green);
  if (siphon >= 4) {
    const each = siphon >= 8 ? (siphon - 4) * 5 : 3 * siphon - 4;
    const damage = each + inThrees(red - siphon, 3);
    const healing = each + inThrees(green - siphon, 4);
    if (damage + healing > splitDamage + splitHealing) {
      plan.damage += damage;
      plan.healing += healing;
      return plan;
    }
  }
  plan.damage += splitDamage;
  plan.healing += splitHealing;
  return plan;
}

export function planSolarPowers(side: Side, opponent: Side, die: number, energy: Energy): SolarPlan {
  const types = countTypes(side);
  const { red, green, blue } = energy;
  const most = Math.min(red >> 2, green >> 2, blue >> 2);
  if (most <= 0 || side[BLACK_HOLE_WEIGHT] <= 0) {
    return planWithoutBlackHole(red, green, blue, die, types);
  }
  const cores = side[NEP] + side[PLU] + side[MER];
  const targets: number[] = [];
  const after = copySide(opponent);
  for (let i = 0; i < 2 * most; i++) {
    const target = bestTarget(after);
    if (target < 0) break;
    targets.push(targetValue(after, target));
    destroyShip(after, target);
  }
  let best: SolarPlan | null = null;
  let bestValue = -1;
  let destroyed = 0;
  for (let casts = 0; casts <= most; casts++) {
    if (casts) destroyed += (targets[2 * casts - 2] ?? 0) + (targets[2 * casts - 1] ?? 0);
    const plan = planWithoutBlackHole(red - 4 * casts, green - 4 * casts, blue - 4 * casts, die, types);
    const value = plan.damage + plan.healing + plan.blueLeft + casts * cores +
      destroyed * side[BLACK_HOLE_WEIGHT] / 2;
    if (value > bestValue) {
      bestValue = value;
      plan.blackHoles = casts;
      plan.damage += casts * cores;
      best = plan;
    }
  }
  return best!;
}

function chargedSolarGrids(side: Side): number {
  return shipsWithCharge(side, SOL);
}
/** Energy this turn. It is made fresh each turn and lost if unspent. */
export function energyThisTurn(side: Side, die: number): Energy {
  const grids = chargedSolarGrids(side);
  // Quantum Mystics are always set to 6.
  const mystics = die === 6 ? side[QUA] : 0;
  return {
    red: side[MER] + grids,
    green: side[PLU] + grids,
    blue: side[NEP] + grids + 2 * mystics,
  };
}
const mysticHealing = (side: Side, die: number): number => die === 6 ? 5 * side[QUA] : 0;

const NO_SOLAR: SolarPlan = { damage: 0, healing: 0, blueLeft: 0, vortexes: 0, blackHoles: 0 };
function useSolarPowers(side: Side, opponent: Side, die: number, known?: Energy): SolarPlan {
  if (!(side[MER] | side[PLU] | side[NEP] | side[SOL] | side[QUA])) return NO_SOLAR;
  let energy = known ?? energyThisTurn(side, die);
  if (!known) spendCharges(side, SOL, chargedSolarGrids(side));
  if (side[COPY_WANTED]) {
    let { blue } = energy;
    for (const ship of affordableCopies(side, opponent, blue)) {
      noteCopied(side, ship);
      blue -= COPY_COST[ship];
    }
    energy = { ...energy, blue };
  }
  const plan = planSolarPowers(side, opponent, die, energy);
  side[CONVERT_LINES] = plan.blueLeft;
  plan.healing += mysticHealing(side, die);
  return plan;
}

// ---------------------------------------------------------------------------
// Battle
// ---------------------------------------------------------------------------

export const SAVED_LINES_LIMIT = 12;
function saveLines(side: Side): void {
  const excess = side[LINES] + side[JOINING_LINES] - SAVED_LINES_LIMIT;
  if (excess > 0) {
    const joining = Math.min(excess, side[JOINING_LINES]);
    side[JOINING_LINES] -= joining;
    side[LINES] -= excess - joining;
  }
}

function dreadnoughtFighters(side: Side): void {
  // Ships made in the turn a Dreadnought is drawn count from that ship on.
  const made = side[SHIPS_MADE] - side[NEW_DREADNOUGHTS];
  if (!side[DRE] || made <= 0) return;
  for (let i = 0; i < made * side[DRE]; i++) addShip(side, FIG);
}

/** Damage and healing before damage-or-heal charges. */
function expectedAmounts(side: Side, opponent: Side, die: number, solar: SolarPlan): Amounts {
  const powers = automaticPowers(side, opponent, die);
  return [
    powers.damage + powers.onceDamage + solar.damage,
    powers.healing + powers.onceHealing + solar.healing,
  ];
}
const outlookFrom = (mine: Amounts, theirs: Amounts): Outlook => ({
  damageDealt: mine[0],
  healing: mine[1],
  enemyDamage: theirs[0],
  enemyHealing: theirs[1],
});

export const CONTINUES = 0, FIRST_WINS = 1, SECOND_WINS = 2, DRAWN = 3;

/** Reveal to Turn Resolution, once both sides have drawn. */
export function resolveBattle(a: Side, b: Side, dieA: number, dieB: number): number {
  resolveFirstStrike(a, b);
  return resolveCharges(a, b, dieA, dieB);
}

/** Everything between Reveal and the Charge step. */
export function resolveFirstStrike(a: Side, b: Side): void {
  dreadnoughtFighters(a);
  dreadnoughtFighters(b);
  if (a[NEW_REDEMPTIONS]) a[HEALTH] = maximumHealth(a);
  if (b[NEW_REDEMPTIONS]) b[HEALTH] = maximumHealth(b);
  if (a[NEW_DOMINATIONS]) steal(a, b);
  if (b[NEW_DOMINATIONS]) steal(b, a);
  if (a[NEW_POOLS] | a[THIRD_SPIRAL] | a[GUA] | b[NEW_POOLS] | b[THIRD_SPIRAL] | b[GUA]) {
    firstStrike(a, b);
    firstStrike(b, a);
  }
}

/** The Charge step to Turn Resolution. */
export function resolveCharges(
  a: Side,
  b: Side,
  dieA: number,
  dieB: number,
  orderA?: ChargeOrder,
  orderB?: ChargeOrder,
): number {
  const solarA = useSolarPowers(a, b, dieA, orderA?.energy);
  const solarB = useSolarPowers(b, a, dieB, orderB?.energy);
  const tradesA = a[EQU] ? chooseTrades(a, b) : null;
  const tradesB = b[EQU] ? chooseTrades(b, a) : null;
  const expectedA = expectedAmounts(a, b, dieA, solarA);
  const expectedB = expectedAmounts(b, a, dieB, solarB);
  const chargesA = useCharges(a, b, outlookFrom(expectedA, expectedB), orderA?.plan);
  const chargesB = useCharges(b, a, outlookFrom(expectedB, expectedA), orderB?.plan);
  if (tradesA || tradesB || solarA.blackHoles || solarB.blackHoles) {
    // These destroy ships after charges are declared, before automatic powers.
    if (tradesA) applyTrades(a, b, tradesA);
    if (tradesB) applyTrades(b, a, tradesB);
    blackHoles(b, solarA.blackHoles, a);
    blackHoles(a, solarB.blackHoles, b);
  }
  const powersA = automaticPowers(a, b, dieA);
  const powersB = automaticPowers(b, a, dieB);

  const damageA = powersA.damage + powersA.onceDamage + solarA.damage + chargesA[0];
  const healingA = powersA.healing + powersA.onceHealing + solarA.healing + chargesA[1];
  const damageB = powersB.damage + powersB.onceDamage + solarB.damage + chargesB[0];
  const healingB = powersB.healing + powersB.onceHealing + solarB.healing + chargesB[1];
  // Ship of Entropy costs its owner 3 health.
  a[HEALTH] = Math.min(maximumHealth(a), a[HEALTH] + healingA - damageB - 3 * a[ENT]);
  b[HEALTH] = Math.min(maximumHealth(b), b[HEALTH] + healingB - damageA - 3 * b[ENT]);
  saveLines(a);
  saveLines(b);
  if (a[HEALTH] > 0 && b[HEALTH] > 0) return CONTINUES;
  if (a[HEALTH] > 0) return FIRST_WINS;
  if (b[HEALTH] > 0) return SECOND_WINS;
  if (a[HEALTH] === b[HEALTH]) return DRAWN;
  return a[HEALTH] > b[HEALTH] ? FIRST_WINS : SECOND_WINS;
}
