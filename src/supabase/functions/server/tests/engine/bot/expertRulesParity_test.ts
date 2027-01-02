/**
 * The Expert bot thinks with its own fast copy of the rules. This plays games
 * in the real engine and checks that the copy predicts each next turn.
 *
 * If this fails after a rules or ship change, make the same change in
 * engine/bot/expert/expertRules.ts. The message lists what differed.
 */
import assert from 'node:assert/strict';
import { buildPayload } from '../../../engine/bot/expert/expertBot.ts';
import { parseLine, playLine, type StrategyLine } from '../../../engine/bot/expert/expertLines.ts';
import {
  BLACK_HOLE_WEIGHT as BLACK_HOLE,
  COPY_WANTED,
  copySide,
  HEALTH,
  JOINING_LINES,
  LINES,
  MOST_COPIES,
  resolveBattle,
  SHIP,
  SHIP_COUNT,
  SHIP_IDS,
  shipsWithCharge,
  SINGLE_CHARGES_TO_SPEND,
  SPEND_ALL,
  type Side,
  startTurn,
} from '../../../engine/bot/expert/expertRules.ts';
import { countBuilt } from '../../../engine/bot/expert/expertSearch.ts';
import { getDie, readSide } from '../../../engine/bot/expert/expertState.ts';
import { SHARED_LINES, STRATEGY_LINES } from '../../../engine/bot/expert/expertStrategies.ts';
import type { BotSpeciesId } from '../../../engine/bot/botTypes.ts';
import {
  createRandom,
  otherSeat,
  playGame,
  type Seat,
  SEATS,
  SPECIES,
  withDice,
} from './expertBotTestGames.ts';

const NO_THINKING = { draw: 0, carriers: 0, charges: 0 };
const CHARGED = ['INT', 'ANT', 'WIS', 'FAM', 'EQU', 'GUA'].map((id) => SHIP[id]);

function allLines(species: BotSpeciesId): StrategyLine[] {
  const shared = SHARED_LINES.filter((entry) => entry[0] === species).map((entry) => entry[2]);
  const bred = Object.entries(STRATEGY_LINES)
    .filter(([matchup]) => matchup.startsWith(species))
    .flatMap(([, lines]) => lines.map((entry) => entry[1]));
  return [...shared, ...bred].map((data, index) => parseLine(species, `${species} ${index}`, data));
}

function differences(expected: Side, actual: Side): string[] {
  const found: string[] = [];
  const compare = (name: string, left: number, right: number) => {
    if (left !== right) found.push(`${name} expected ${left}, was ${right}`);
  };
  for (let ship = 0; ship < SHIP_COUNT; ship++) compare(SHIP_IDS[ship], expected[ship], actual[ship]);
  compare('health', expected[HEALTH], actual[HEALTH]);
  compare('lines', expected[LINES] + expected[JOINING_LINES], actual[LINES] + actual[JOINING_LINES]);
  return found;
}

Deno.test('the fast rules copy predicts the real engine', async () => {
  const random = createRandom(27);
  const counts = { plain: 0, plainSame: 0, charged: 0, chargedSame: 0 };
  const examples: string[] = [];
  await withDice(random, async () => {
    for (let game = 0; game < 80; game++) {
      const species = { a: SPECIES[game % 4], b: SPECIES[(game >> 2) % 4] };
      const pick = (id: BotSpeciesId) => {
        const lines = allLines(id);
        return lines[Math.floor(random() * lines.length)];
      };
      const lines: Record<Seat, StrategyLine> = { a: pick(species.a), b: pick(species.b) };
      let predicted: { sides: Record<Seat, Side>; charged: boolean; turn: number } | null = null;

      await playGame({
        species,
        gameId: `parity-${game}`,
        budget: NO_THINKING,
        mostTurns: 30,
        winStreak: game % 5 === 0 ? 3 : 0,
        onTurn: (state) => {
          if (!predicted || predicted.turn !== state.gameData.turnNumber - 1) return;
          const rolls = state.gameData.turnData.chronoswarmRolls ?? [];
          for (const seat of SEATS) {
            const expected = predicted.sides[seat];
            startTurn(expected, {
              main: getDie(state, seat),
              chronoswarm: [rolls[0] ?? 1, rolls[1] ?? 1, rolls[2] ?? 1],
            });
            const found = differences(expected, readSide(state, seat));
            if (predicted.charged) {
              counts.charged++;
              if (!found.length) counts.chargedSame++;
            } else {
              counts.plain++;
              if (!found.length) counts.plainSame++;
              else examples.push(`${species[seat]} turn ${predicted.turn}: ${found.join(', ')}`);
            }
          }
        },
        onDraw: (state) => {
          const before = { a: readSide(state, 'a'), b: readSide(state, 'b') };
          const after = {} as Record<Seat, Side>;
          for (const seat of SEATS) {
            countBuilt(before[seat]);
            after[seat] = copySide(before[seat]);
            const other = otherSeat(seat);
            playLine(after[seat], before[other], lines[seat], getDie(state, seat), getDie(state, other));
            // With no thinking, the bot weighs Black Hole targets normally.
            after[seat][BLACK_HOLE] = species[seat] === 'ANC' ? 2 : 0;
            // It also spends every charge.
            after[seat][SINGLE_CHARGES_TO_SPEND] = SPEND_ALL;
            // And it copies nothing.
            after[seat].fill(0, COPY_WANTED, COPY_WANTED + MOST_COPIES);
          }
          const payloads = {
            a: buildPayload(before.a, after.a, getDie(state, 'a')),
            b: buildPayload(before.b, after.b, getDie(state, 'b')),
          };
          const charged = SEATS.some((seat) =>
            CHARGED.some((ship) => shipsWithCharge(after[seat], ship) > 0)
          );
          resolveBattle(after.a, after.b, getDie(state, 'a'), getDie(state, 'b'));
          predicted = { sides: after, charged, turn: state.gameData.turnNumber };
          return payloads;
        },
      });
    }
  });

  assert.ok(counts.plain > 800 && counts.charged > 400, 'too few turns compared');
  const report = `\n${examples.slice(0, 12).join('\n')}`;
  // Turns where either side can choose what to do with charges differ a little
  // more often, because the two layers can break ties differently.
  assert.ok(counts.plainSame / counts.plain >= 0.985, `plain turns differ:${report}`);
  assert.ok(counts.chargedSame / counts.charged >= 0.95, 'turns with charges differ too often');
});
