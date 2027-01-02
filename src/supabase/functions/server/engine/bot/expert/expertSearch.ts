/**
 * Expert computer opponent: choosing a move.
 *
 * Every candidate is a complete draw for this turn plus the line to follow
 * afterwards. Each one is played out to the end of the game many times against
 * the opponent's likely lines, with random dice. Half the candidates are
 * dropped after each round, so most of the effort goes into the close calls.
 *
 * Only public information comes in: both fleets, health, lines and dice as
 * they stand at the start of Drawing. The opponent's submitted draw is never
 * read.
 */
import type { BotSpeciesId } from '../botTypes.ts';
import { DRAW_RATES, STRATEGY_LINES, SHARED_LINES } from './expertStrategies.ts';
import {
  antlionsToEmpty,
  carrierChooser,
  evolveXenites,
  keepPlansHidden,
  noteCopies,
  parseLine,
  playLine,
  type StrategyLine,
} from './expertLines.ts';
import {
  affordableCopies,
  automaticPowers,
  BLACK_HOLE_WEIGHT,
  BUILT,
  canDraw,
  type CarrierChooser,
  type ChargeOrder,
  type ChargePlan,
  CONTINUES,
  copySide,
  createSide,
  drawShip,
  energyThisTurn,
  FIRST_WINS,
  HEALTH,
  IS_UPGRADE,
  JOINING_LINES,
  LINE_COST,
  LINES,
  PARTS,
  resolveBattle,
  resolveCharges,
  SAVED_LINES_LIMIT,
  SECOND_WINS,
  SHIP,
  SHIP_COUNT,
  shipsOfSpecies,
  shipsWithCharge,
  SINGLE_CHARGES_TO_SPEND,
  SPEND_ALL,
  standardChargePlan,
  type Side,
  startTurn,
  useCarriers,
  wantsReroll,
} from './expertRules.ts';

const { DEF, FIG, CAR, KNO, CUB, XEN, OXI, AST } = SHIP;
const { INT, ANT, WIS, FAM } = SHIP;
const { ANG, FEA, STA, EQU, GUA, COM, MAN, PLU, MER } = SHIP;
const { ORB, BAT, BUG, ZEN, OXF, ASF, QUE, VIG, RED, POW, DOM } = SHIP;

/** How much thinking goes into one draw, in imagined games. */
export const DRAW_BUDGET = 1500;
/** The same for one use of Carriers, and for one Charge step. */
export const CARRIER_BUDGET = 400;
export const CHARGE_BUDGET = 400;
/**
 * Stop thinking about a draw after this long, whatever is left of the budget.
 * Carriers and Charges get half of it. One request can hold all three, so the
 * most it can take is twice this, against a server limit of 2 seconds.
 */
const TIME_LIMIT_MS = 500;
/** Extra games to settle whether to save lines, and the time kept for them. */
const SAVING_SHARE = 0.6;
const SAVING_TIME_MS = 150;
/** Saving over a growth ship has to be ahead by this many standard errors. */
const SAVING_CONFIDENCE = 1;

const SPECIES_SHIPS: Record<BotSpeciesId, number[]> = {
  HUM: shipsOfSpecies('Human'),
  XEN: shipsOfSpecies('Xenite'),
  CEN: shipsOfSpecies('Centaur'),
  ANC: shipsOfSpecies('Ancient'),
};

/**
 * Ships whose timing is a choice: they act once, or keep a charge until it is
 * wanted. Every other ship gives something each turn, so sooner is better.
 */
const TIMING_SHIPS = [ANG, FEA, STA, XEN, ANT, INT, EQU, GUA, COM, MAN];
/** Two to four spare lines often do more towards a bigger ship next turn. */
const SMALL_SHIPS = [DEF, FIG, PLU, MER];
/** These make lines or ships every turn, so a turn's wait costs the most. */
const GROWTH_SHIPS = [ORB, CAR, BAT, BUG, ZEN, OXF, ASF, QUE, VIG, RED, POW, DOM];

const MOST_LINES = 14;
const MOST_OPPONENT_LINES = 8;
/** How often the opponent is imagined to draw like an ordinary player. */
const HABIT_SHARE = 0.35;
const MOST_FUTURE_TURNS = 34;

// ---------------------------------------------------------------------------
// Dice
// ---------------------------------------------------------------------------

let randomState = 1;
/** Scrambled, so that nearby seeds give unrelated dice. */
function seedRandom(seed: number): void {
  let value = Math.imul(seed ^ seed >>> 16, 0x45d9f3b);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  randomState = (value ^ value >>> 16) | 0 || 1;
}
function random(): number {
  randomState ^= randomState << 13;
  randomState ^= randomState >>> 17;
  randomState ^= randomState << 5;
  return (randomState >>> 0) / 4294967296;
}
const rollDie = (): number => 1 + ((random() * 6) | 0);

function rollMainDie(a: Side, b: Side): number {
  let die = rollDie();
  for (const side of [a, b]) {
    for (let rerolls = side[KNO]; rerolls > 0; rerolls--) {
      if (wantsReroll(side, die)) die = rollDie();
    }
  }
  return die;
}
function rollCubes(side: Side): number {
  let best = 0;
  for (let i = 0; i < side[CUB]; i++) best = Math.max(best, rollDie());
  return best;
}

// ---------------------------------------------------------------------------
// Lines and habits
// ---------------------------------------------------------------------------

type WeightedLine = { readonly line: StrategyLine; readonly weight: number };

const sharedLines = SHARED_LINES.map(([species, name, data]) => parseLine(species, name, data));
const matchupLines = new Map<string, WeightedLine[]>();
for (const [matchup, lines] of Object.entries(STRATEGY_LINES)) {
  const species = matchup.slice(0, 3) as BotSpeciesId;
  matchupLines.set(
    matchup,
    lines.map(([weight, data], index) => ({
      weight,
      line: parseLine(species, `${matchup} ${index + 1}`, data),
    })),
  );
}

function linesFor(species: BotSpeciesId, opponent: BotSpeciesId): StrategyLine[] {
  return [
    ...(matchupLines.get(`${species}-${opponent}`) ?? []).map((entry) => entry.line),
    ...sharedLines.filter((line) => line.species === species),
  ].slice(0, MOST_LINES);
}

/**
 * Ancient's copying lines count only once it owns a copied ship. Until then it
 * draws for its own ships, and chooseCharges() decides whether a first copy is
 * worth it.
 */
function canFollow(line: StrategyLine, side: Side, opponent: BotSpeciesId): boolean {
  return !line.copiesShips || SPECIES_SHIPS[opponent].some((ship) => side[ship] > 0);
}

/** How often winning players draw each ship when they can, by stage of game. */
type Habits = { upgrades: Array<[number, number]>; basics: Array<[number, number]> };
const habitsBySpecies = Object.fromEntries(
  Object.entries(DRAW_RATES).map(([species, stages]) => [
    species,
    stages.map((rates): Habits => {
      const upgrades: Array<[number, number]> = [];
      const basics: Array<[number, number]> = [];
      for (const [id, rate] of Object.entries(rates)) {
        (IS_UPGRADE[SHIP[id]] ? upgrades : basics).push([SHIP[id], rate]);
      }
      upgrades.sort((left, right) => LINE_COST[right[0]] - LINE_COST[left[0]]);
      return { upgrades, basics };
    }),
  ]),
) as Record<BotSpeciesId, Habits[]>;

function stageOfGame(turn: number): number {
  return turn <= 2 ? 0 : turn <= 4 ? 1 : turn <= 6 ? 2 : turn <= 9 ? 3 : turn <= 13 ? 4 : 5;
}

/** Draws at random, the way winning players tend to. */
function playHabit(side: Side, species: BotSpeciesId, turn: number, die: number): void {
  if (species === 'ANC') side[BLACK_HOLE_WEIGHT] = 2;
  side[SINGLE_CHARGES_TO_SPEND] = SPEND_ALL;
  evolveXenites(side, -1);
  const { upgrades, basics } = habitsBySpecies[species][stageOfGame(turn)];
  for (const [ship, rate] of upgrades) {
    if (canDraw(side, ship) && random() < rate) drawShip(side, ship, die);
  }
  const start = (random() * basics.length) | 0;
  for (let i = 0; i < basics.length; i++) {
    const [ship, rate] = basics[(i + start) % basics.length];
    while (side[LINES] > 1 && canDraw(side, ship) && random() < rate) drawShip(side, ship, die);
  }
  for (const [ship, rate] of upgrades) {
    if (canDraw(side, ship) && random() < rate) drawShip(side, ship, die);
  }
}
const habitCarriers: CarrierChooser = (side) =>
  side[HEALTH] <= 14 || side[DEF] < 2 ? DEF : side[FIG] < 2 || random() >= 0.5 ? FIG : DEF;

/**
 * Works out how many of each ship a side has built from its fleet alone:
 * ships on the board plus the parts inside its upgrades. Lines use this to
 * see how far through their build order they are.
 */
export function countBuilt(side: Side): void {
  for (let ship = 0; ship < SHIP_COUNT; ship++) side[BUILT + ship] = side[ship];
  const addParts = (ship: number, count: number) => {
    for (const [part, , each] of PARTS[ship]) {
      side[BUILT + part] += count * each;
      addParts(part, count * each);
    }
  };
  for (let ship = 0; ship < SHIP_COUNT; ship++) {
    if (IS_UPGRADE[ship] && side[ship] > 0) addParts(ship, side[ship]);
  }
  side[BUILT + XEN] += side[BUILT + OXI] + side[BUILT + AST];
}

// ---------------------------------------------------------------------------
// Guessing the opponent
// ---------------------------------------------------------------------------

/** Ships a line has usually built by each turn, for matching it to a fleet. */
const expectedShips = new Map<StrategyLine, Float32Array[]>();
const LAST_EXPECTED_TURN = 24;
function shipsByTurn(line: StrategyLine): Float32Array[] {
  const known = expectedShips.get(line);
  if (known) return known;
  const samples = 6;
  const byTurn: Float32Array[] = [];
  for (let turn = 0; turn <= LAST_EXPECTED_TURN; turn++) byTurn.push(new Float32Array(SHIP_COUNT));
  const nobody = createSide();
  seedRandom(7);
  for (let sample = 0; sample < samples; sample++) {
    const side = createSide();
    for (let turn = 1; turn <= LAST_EXPECTED_TURN; turn++) {
      const die = startTurn(side, {
        main: rollDie(),
        chronoswarm: [rollDie(), rollDie(), rollDie()],
        cube: rollDie(),
      });
      if (side[CAR]) useCarriers(side, carrierChooser(line));
      playLine(side, nobody, line, die, die);
      const excess = side[LINES] + side[JOINING_LINES] - SAVED_LINES_LIMIT;
      if (excess > 0) side[LINES] -= excess;
      for (let ship = 0; ship < SHIP_COUNT; ship++) byTurn[turn][ship] += side[BUILT + ship] / samples;
    }
  }
  expectedShips.set(line, byTurn);
  return byTurn;
}

type OpponentLines = { lines: Array<{ line: StrategyLine; upTo: number }>; total: number };

/**
 * A line that keeps drawing what this fleet is made of. Real players do not
 * always follow a strong line, and this one always fits.
 */
function moreOfTheSame(side: Side, species: BotSpeciesId): StrategyLine | null {
  const spent = SPECIES_SHIPS[species]
    .filter((ship) => ship !== OXI && ship !== AST && side[ship] > 0)
    .map((ship) => ({ ship, lines: side[ship] * LINE_COST[ship] }))
    .sort((left, right) => right.lines - left.lines)
    .slice(0, 4);
  if (!spent.length) return null;
  // A handful of ships, in proportion to the lines spent on each.
  const total = spent.reduce((sum, entry) => sum + entry.lines, 0);
  const tail = spent.flatMap(({ ship, lines }) =>
    Array<number>(Math.max(1, Math.round(4 * lines / total))).fill(ship)
  );
  return {
    name: 'more of the same',
    species,
    order: [],
    tail,
    safetyTurns: 0,
    spare: spent[0].ship,
    carriers: 0,
    blackHoleWeight: species === 'ANC' ? 2 : 0,
    copiesShips: false,
  };
}
const MORE_OF_THE_SAME_WEIGHT = 0.05;

/** The opponent's likely lines, weighted by how well each fits their fleet. */
function likelyLines(
  opponent: Side,
  species: BotSpeciesId,
  against: BotSpeciesId,
  turn: number,
): OpponentLines {
  const candidates = [
    ...(matchupLines.get(`${species}-${against}`) ?? []).map(({ line, weight }) => ({
      line,
      weight: weight + 0.03,
    })),
    ...sharedLines.filter((line) => line.species === species).map((line) => ({ line, weight: 0.05 })),
  ];
  if (turn > 1) {
    for (const candidate of candidates) {
      const expected = shipsByTurn(candidate.line)[Math.min(LAST_EXPECTED_TURN, turn - 1)];
      let difference = 0;
      let size = 1;
      for (let ship = 0; ship < SHIP_COUNT; ship++) {
        const built = opponent[BUILT + ship];
        difference += LINE_COST[ship] * Math.abs(built - expected[ship]);
        size += LINE_COST[ship] * (built + expected[ship]);
      }
      candidate.weight *= Math.exp(-4 * difference / size);
    }
  }
  const same = moreOfTheSame(opponent, species);
  if (same) candidates.push({ line: same, weight: MORE_OF_THE_SAME_WEIGHT });
  candidates.sort((left, right) => right.weight - left.weight);
  let total = 0;
  const lines = candidates.slice(0, MOST_OPPONENT_LINES).map(({ line, weight }) => ({
    line,
    upTo: total += weight,
  }));
  return { lines, total };
}

function imagineOpponentLine(opponent: OpponentLines): StrategyLine | null {
  if (!opponent.lines.length || random() < HABIT_SHARE) return null;
  const pick = random() * opponent.total;
  return (opponent.lines.find((entry) => entry.upTo >= pick) ?? opponent.lines[0]).line;
}

// ---------------------------------------------------------------------------
// Imagined games
// ---------------------------------------------------------------------------

type Setting = {
  species: BotSpeciesId;
  opponentSpecies: BotSpeciesId;
  turn: number;
  die: number;
  opponentDie: number;
};

function draw(
  side: Side,
  opponent: Side,
  line: StrategyLine | null,
  species: BotSpeciesId,
  turn: number,
  die: number,
  opponentDie: number,
): void {
  if (line) playLine(side, opponent, line, die, opponentDie);
  else playHabit(side, species, turn, die);
}

/** Plays from the start of a turn to the end. 1 = win, 0 = loss. */
function playOut(
  a: Side,
  b: Side,
  line: StrategyLine | null,
  opponentLine: StrategyLine | null,
  setting: Setting,
  result: number,
): number {
  const carriersA = line ? carrierChooser(line) : habitCarriers;
  const carriersB = opponentLine ? carrierChooser(opponentLine) : habitCarriers;
  let turn = setting.turn;
  for (let i = 0; result === CONTINUES && i < MOST_FUTURE_TURNS; i++) {
    turn++;
    const main = rollMainDie(a, b);
    const chronoswarm = [rollDie(), rollDie(), rollDie()] as const;
    const dieA = startTurn(a, { main, chronoswarm, cube: rollCubes(a) });
    const dieB = startTurn(b, { main, chronoswarm, cube: rollCubes(b) });
    if (a[CAR]) useCarriers(a, carriersA, b);
    if (b[CAR]) useCarriers(b, carriersB, a);
    const before = copySide(a);
    draw(a, b, line, setting.species, turn, dieA, dieB);
    draw(b, before, opponentLine, setting.opponentSpecies, turn, dieB, dieA);
    result = resolveBattle(a, b, dieA, dieB);
  }
  if (result === FIRST_WINS) return 1;
  if (result === SECOND_WINS) return 0;
  return result === CONTINUES ? judgeUnfinished(a, b) : 0.5;
}

/** Worth of a game that is still going: who is closer to breaking through. */
function judgeUnfinished(a: Side, b: Side): number {
  const mine = automaticPowers(a, b, 3);
  const theirs = automaticPowers(b, a, 3);
  const lead = (mine.damage - theirs.healing) - (theirs.damage - mine.healing);
  return 0.5 + 0.3 * lead / (Math.abs(lead) + 30);
}

/** One imagined game, starting from our finished draw for this turn. */
function imagineGame(
  drawn: Side,
  before: Side,
  opponent: Side,
  line: StrategyLine | null,
  opponentLines: OpponentLines,
  setting: Setting,
): number {
  const a = copySide(drawn);
  if (line) a[SINGLE_CHARGES_TO_SPEND] = antlionsToEmpty(a, line);
  const b = copySide(opponent);
  const opponentLine = imagineOpponentLine(opponentLines);
  draw(b, before, opponentLine, setting.opponentSpecies, setting.turn, setting.opponentDie, setting.die);
  const result = resolveBattle(a, b, setting.die, setting.opponentDie);
  return playOut(a, b, line, opponentLine, setting, result);
}

/** Same dice for every candidate, so luck does not decide between them. */
function seedGame(seed: number, game: number): void {
  seedRandom((seed + game * 7919) | 0 || 7);
  random();
  random();
}

// ---------------------------------------------------------------------------
// Choosing a draw
// ---------------------------------------------------------------------------

export type Position = Setting & {
  /** Our side at the start of Drawing, after Carriers. */
  side: Side;
  /** The opponent as everyone can see them. */
  opponent: Side;
  /** Same seed and position, same move. */
  seed: number;
};

export type DrawDecision = {
  /** Our side after the chosen draw. BUILT slots show what was drawn. */
  side: Side;
  line: StrategyLine | null;
  /** Share of imagined games won. */
  estimate: number;
};

type Candidate = {
  side: Side;
  line: StrategyLine | null;
  draw: string;
  wins: number;
  games: number;
};

const rate = (candidate: Candidate): number => candidate.wins / Math.max(1, candidate.games);
const byRate = (left: Candidate, right: Candidate): number => rate(right) - rate(left);

function describeDraw(drawn: Side, before: Side): string {
  let text = '';
  for (let ship = 0; ship < SHIP_COUNT; ship++) {
    const count = drawn[BUILT + ship] - before[BUILT + ship];
    if (count) text += `${ship}x${count},`;
  }
  return drawn[BLACK_HOLE_WEIGHT] ? `${text}h${drawn[BLACK_HOLE_WEIGHT]}` : text;
}

export function chooseDraw(position: Position, budget = DRAW_BUDGET): DrawDecision {
  const { species, opponentSpecies, turn, die, opponentDie, seed } = position;
  const deadline = performance.now() + TIME_LIMIT_MS - SAVING_TIME_MS;
  const me = copySide(position.side);
  const opponent = copySide(position.opponent);
  countBuilt(me);
  countBuilt(opponent);
  const opponentLines = likelyLines(opponent, opponentSpecies, species, turn);

  const all = new Map<string, Candidate>();
  const add = (side: Side, line: StrategyLine | null, list?: Candidate[]) => {
    keepPlansHidden(side, me, opponent, line, die, opponentDie);
    const drawText = describeDraw(side, me);
    const key = `${drawText}|${line ? line.name : 'habit'}`;
    if (all.has(key)) return;
    const candidate = { side, line, draw: drawText, wins: 0, games: 0 };
    all.set(key, candidate);
    list?.push(candidate);
  };
  const canBlackHole = (side: Side, least: number) => {
    const energy = energyThisTurn(side, die);
    return energy.red >= least && energy.green >= least && energy.blue >= least;
  };
  const considerBlackHole = species === 'ANC' && canBlackHole(me, 2);
  const addDraw = (side: Side, line: StrategyLine | null) => {
    add(side, line);
    if (considerBlackHole && canBlackHole(side, 4)) {
      const other = copySide(side);
      other[BLACK_HOLE_WEIGHT] = side[BLACK_HOLE_WEIGHT] ? 0 : 4;
      add(other, line);
    }
  };

  seedRandom(seed || 1);
  for (const line of linesFor(species, opponentSpecies)) {
    if (!canFollow(line, me, opponentSpecies)) continue;
    const side = copySide(me);
    playLine(side, opponent, line, die, opponentDie);
    addDraw(side, line);
  }
  for (let i = 0; i < 10; i++) {
    const side = copySide(me);
    playHabit(side, species, turn, die);
    addDraw(side, null);
  }
  add(copySide(me), null);

  let field = [...all.values()];
  const rounds = Math.max(1, Math.ceil(Math.log2(field.length)));
  let gamesPlayed = 0;
  const imagine = (candidate: Candidate, games: number) => {
    for (let i = 0; i < games; i++) {
      if (performance.now() > deadline) return;
      seedGame(seed, gamesPlayed + i);
      candidate.wins += imagineGame(candidate.side, me, opponent, candidate.line, opponentLines, position);
      candidate.games++;
    }
  };

  for (let round = 0; field.length > 1 && round < rounds; round++) {
    const games = Math.max(4, Math.floor(budget / rounds / field.length));
    for (const candidate of field) imagine(candidate, games);
    if (round === 0) {
      // Mix the best draws with the best lines, then try small detours.
      field.sort(byRate);
      const bestLines = [...new Set(field.map((candidate) => candidate.line))].slice(0, 3);
      const extra: Candidate[] = [];
      for (const { side } of field.slice(0, 6)) {
        for (const line of bestLines) add(side, line, extra);
      }
      addDetours(me, opponent, bestLines, position, (side, line) => add(side, line, extra));
      for (const candidate of extra) imagine(candidate, games);
      field = field.concat(extra);
    }
    gamesPlayed += games;
    field = field.filter((candidate) => candidate.games > 0).sort(byRate);
    field = field.slice(0, Math.ceil(field.length / 2));
    if (performance.now() > deadline) break;
  }

  let best = field[0] ?? [...all.values()][0];
  const unbuilt = steadyShips(species).filter((ship) => canDraw(best.side, ship));
  if (unbuilt.length && best.games) {
    const spenders: Candidate[] = [];
    for (const ship of unbuilt) {
      const side = copySide(best.side);
      drawShip(side, ship, die);
      if (best.line) playLine(side, opponent, best.line, die, opponentDie);
      side[BLACK_HOLE_WEIGHT] = best.side[BLACK_HOLE_WEIGHT];
      add(side, best.line, spenders);
    }
    const others = [...all.values()].filter(({ side, games }) =>
      games > 0 && !steadyShips(species).some((ship) => canDraw(side, ship))
    );
    for (const other of others.sort(byRate)) {
      if (spenders.length >= unbuilt.length + 3) break;
      if (!spenders.some(({ draw }) => draw === other.draw)) spenders.push(other);
    }
    const play = (candidate: Candidate, game: number) => {
      seedGame(seed, gamesPlayed + game);
      return imagineGame(candidate.side, me, opponent, candidate.line, opponentLines, position);
    };
    const growing = unbuilt.some((ship) => GROWTH_SHIPS.includes(ship));
    const outOfTime = () => performance.now() > deadline + SAVING_TIME_MS;
    best = saveOrSpend(
      best, spenders, budget * SAVING_SHARE, growing ? SAVING_CONFIDENCE : 0, play, outOfTime,
    );
  }
  return { side: best.side, line: best.line, estimate: best.games ? rate(best) : 0.5 };
}

/** Ships worth building as soon as there are lines for them. */
const steadyShips = (species: BotSpeciesId): number[] =>
  SPECIES_SHIPS[species].filter((ship) =>
    !TIMING_SHIPS.includes(ship) && !SMALL_SHIPS.includes(ship)
  );

/**
 * Save the lines, or put them to work now? The two are often so close that the
 * main search settles it by luck, and the bot builds a ship a turn after it
 * could have. So ask again with more games: first find the best draw that
 * spends, then play it against the one that saves on the same, fresh dice.
 */
function saveOrSpend(
  saver: Candidate,
  spenders: Candidate[],
  budget: number,
  confidence: number,
  play: (candidate: Candidate, game: number) => number,
  outOfTime: () => boolean,
): Candidate {
  if (spenders.length === 0) return saver;
  let field = spenders.map((candidate) => ({ candidate, wins: 0 }));
  const rounds = Math.ceil(Math.log2(field.length));
  let game = 0;
  for (let round = 0; round < rounds; round++) {
    const last = game + Math.ceil(budget / 2 / rounds / field.length);
    for (; game < last && !outOfTime(); game++) {
      for (const option of field) option.wins += play(option.candidate, game);
    }
    field.sort((left, right) => right.wins - left.wins);
    field = field.slice(0, Math.ceil(field.length / 2));
  }
  const [{ candidate: spender }] = field;
  const leads: number[] = [];
  while (leads.length < budget / 4 && !outOfTime()) {
    leads.push(play(saver, game) - play(spender, game));
    game++;
  }
  return isClearlyAhead(leads, confidence) ? saver : spender;
}

/** Whether results compared game by game are better by more than luck. */
function isClearlyAhead(gains: number[], confidence: number): boolean {
  const count = gains.length;
  if (count < 2) return false;
  const mean = gains.reduce((sum, gain) => sum + gain, 0) / count;
  const spread = gains.reduce((sum, gain) => sum + (gain - mean) ** 2, 0) / (count - 1);
  return mean > confidence * Math.sqrt(spread / count);
}

/** One, two or many of a single ship first, then a good line with the rest. */
function addDetours(
  me: Side,
  opponent: Side,
  bestLines: Array<StrategyLine | null>,
  position: Position,
  add: (side: Side, line: StrategyLine) => void,
): void {
  const lines = bestLines.filter((line): line is StrategyLine => line !== null).slice(0, 2);
  const { species, opponentSpecies } = position;
  // Ancient can also draw the opponent's upgrades, once it has copied the parts.
  const ships = species === 'ANC'
    ? [...SPECIES_SHIPS.ANC, ...SPECIES_SHIPS[opponentSpecies].filter((ship) => IS_UPGRADE[ship])]
    : SPECIES_SHIPS[species];
  for (const ship of ships) {
    for (const line of lines) {
      for (const [most, least] of [[1, 1], [2, 2], [9, 3]]) {
        const side = copySide(me);
        if (IS_UPGRADE[ship]) evolveXenites(side, ship);
        let drawn = 0;
        while (drawn < most && canDraw(side, ship)) {
          drawShip(side, ship, position.die);
          drawn++;
        }
        if (drawn < least) continue;
        playLine(side, opponent, line, position.die, position.opponentDie);
        add(side, line);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Choosing for Carriers
// ---------------------------------------------------------------------------

/** Our own lines that suit the position: the strongest, and the best fit. */
function linesToContinue(side: Side, position: Position, most: number): StrategyLine[] {
  const { species, opponentSpecies, turn } = position;
  const fitting = likelyLines(side, species, opponentSpecies, turn).lines
    .map((entry) => entry.line)
    .filter((line) => line.order.length > 0 && canFollow(line, side, opponentSpecies));
  const usual = linesFor(species, opponentSpecies).filter((line) => canFollow(line, side, opponentSpecies));
  return [...new Set([...fitting.slice(0, 2), ...usual])].slice(0, most);
}

/** Tries each way of using every Carrier this turn and keeps the best. */
export function chooseCarriers(position: Position, budget = CARRIER_BUDGET): CarrierChooser {
  const { species, opponentSpecies, turn, die, opponentDie, seed } = position;
  const deadline = performance.now() + TIME_LIMIT_MS / 2;
  const me = copySide(position.side);
  const opponent = copySide(position.opponent);
  countBuilt(me);
  countBuilt(opponent);
  const opponentLines = likelyLines(opponent, opponentSpecies, species, turn);
  const lines = linesToContinue(me, position, 5);
  const options: CarrierChooser[] = [
    () => DEF,
    () => FIG,
    ...lines.slice(0, 2).map(carrierChooser),
    habitCarriers,
  ];
  const games = Math.max(8, Math.floor(budget / options.length / lines.length));
  let best = options[0];
  let bestRate = -1;
  const tried = new Set<string>();
  for (const option of options) {
    seedRandom(seed || 1);
    const before = copySide(me);
    useCarriers(before, option, opponent);
    const outcome = describeDraw(before, me);
    if (tried.has(outcome)) continue;
    tried.add(outcome);
    for (const line of lines) {
      const drawn = copySide(before);
      playLine(drawn, opponent, line, die, opponentDie);
      let wins = 0;
      let played = 0;
      for (; played < games && performance.now() < deadline; played++) {
        seedGame(seed, played);
        wins += imagineGame(drawn, before, opponent, line, opponentLines, position);
      }
      if (played && wins / played > bestRate) {
        bestRate = wins / played;
        best = option;
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Choosing at the Charge step
// ---------------------------------------------------------------------------

/**
 * Another plan must beat the usual one by this many standard errors, over the
 * same imagined games, so that luck does not decide.
 */
const CHARGE_CONFIDENCE = 1.5;

export type ChargeDecision = {
  plan: ChargePlan;
  blackHoleWeight: number;
  /** Ancient: copy the ships this line wants. */
  copyFor?: StrategyLine | null;
};
type ChargeOption = ChargeDecision & { results: number[] };

/** Every sensible way to use the charges on the board. */
function chargePlans(side: Side): ChargePlan[] {
  const kinds = ['damage', 'heal'] as const;
  const interceptors = shipsWithCharge(side, INT);
  const antlions = shipsWithCharge(side, ANT);
  const steady = shipsWithCharge(side, WIS) + shipsWithCharge(side, FAM) > 0;
  const singles = new Map<string, Omit<ChargePlan, 'steady'>>();
  const allowed: Array<[number, number]> = [
    [0, 0], [0, 1], [0, 2], [0, antlions], [1, 0], [interceptors, 0], [interceptors, antlions],
  ];
  for (const [useInterceptors, useAntlions] of allowed) {
    if (useInterceptors > interceptors || useAntlions > antlions) continue;
    for (const single of useInterceptors + useAntlions ? kinds : kinds.slice(0, 1)) {
      singles.set(`${single}${useInterceptors},${useAntlions}`, {
        single,
        interceptors: useInterceptors,
        antlions: useAntlions,
      });
    }
  }
  return (steady ? kinds : kinds.slice(0, 1)).flatMap((kind) =>
    [...singles.values()].map((plan) => ({ steady: kind, ...plan }))
  );
}

/**
 * Damage or healing for charges, which Interceptors and Antlions to keep, how
 * freely to cast Black Hole, and which ships to copy with Simulacrum. Both
 * fleets have been revealed by now, so only the opponent's own charges are a
 * guess.
 */
export function chooseCharges(
  position: Position,
  energy?: ChargeOrder['energy'],
  opponentEnergy?: ChargeOrder['energy'],
  budget = CHARGE_BUDGET,
): ChargeDecision {
  const { species, opponentSpecies, turn, die, opponentDie, seed } = position;
  const me = copySide(position.side);
  const opponent = copySide(position.opponent);
  countBuilt(me);
  countBuilt(opponent);
  if (opponentSpecies === 'ANC') opponent[BLACK_HOLE_WEIGHT] = 2;
  const thinking = budget > 0;
  const lines = thinking ? linesToContinue(me, position, 3) : [];
  me[SINGLE_CHARGES_TO_SPEND] = thinking ? antlionsToEmpty(me, lines[0]) : SPEND_ALL;
  const usual: ChargeOption = {
    plan: standardChargePlan(me, opponent, die, opponentDie, energy, opponentEnergy),
    blackHoleWeight: 2,
    copyFor: null,
    results: [],
  };
  if (!thinking) return usual;

  let options = [usual];
  if ([INT, ANT, WIS, FAM].some((ship) => shipsWithCharge(me, ship) > 0)) {
    options.push(...chargePlans(me).map((plan) => ({ ...usual, plan, results: [] })));
  }
  if (energy && Math.min(energy.red, energy.green, energy.blue) >= 4) {
    options.push(...[0, 4].map((blackHoleWeight) => ({ ...usual, blackHoleWeight, results: [] })));
  }
  if (species === 'ANC' && energy?.blue) {
    const { blue } = energy;
    const copiesFor = (line: StrategyLine | null): string => {
      noteCopies(me, opponent, line);
      return affordableCopies(me, opponent, blue).join();
    };
    const tried = new Set([copiesFor(null)]);
    for (const line of linesFor(species, opponentSpecies)) {
      const copies = copiesFor(line);
      if (!tried.has(copies)) options.push({ ...usual, copyFor: line, results: [] });
      tried.add(copies);
    }
  }
  if (options.length === 1) return usual;

  const deadline = performance.now() + TIME_LIMIT_MS / 2;
  const opponentOrder: ChargeOrder = { energy: opponentEnergy };
  const opponentLines = likelyLines(opponent, opponentSpecies, species, turn);
  const total = (option: ChargeOption) => option.results.reduce((sum, result) => sum + result, 0);
  const rounds = 3;
  let game = 0;
  for (let round = 0; round < rounds && options.length > 1; round++) {
    const games = Math.max(6, Math.floor(budget / rounds / options.length));
    for (const last = game + games; game < last && performance.now() < deadline; game++) {
      for (const option of options) {
        // Half the games follow the line the copies are for.
        const line = option.copyFor && game % 2 === 0 ? option.copyFor : lines[game % lines.length];
        seedGame(seed, game);
        const opponentLine = imagineOpponentLine(opponentLines);
        const a = copySide(me);
        const b = copySide(opponent);
        a[BLACK_HOLE_WEIGHT] = option.blackHoleWeight;
        noteCopies(a, b, option.copyFor);
        const order = { plan: option.plan, energy };
        const result = resolveCharges(a, b, die, opponentDie, order, opponentOrder);
        option.results.push(playOut(a, b, line, opponentLine, position, result));
      }
    }
    const others = options.slice(1).sort((left, right) => total(right) - total(left));
    options = [usual, ...others.slice(0, Math.max(1, Math.ceil(others.length / 3)))];
  }

  // Compare game by game: both played the same ones.
  const [, best] = options;
  const gains = best.results.map((result, index) => result - usual.results[index]);
  return isClearlyAhead(gains, CHARGE_CONFIDENCE) ? best : usual;
}
