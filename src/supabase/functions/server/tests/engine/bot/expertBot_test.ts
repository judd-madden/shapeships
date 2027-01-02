import assert from 'node:assert/strict';
import { takeExpertBotStep } from '../../../engine/bot/expert/expertBot.ts';
import { antlionsToEmpty, noteCopies, parseLine, playLine } from '../../../engine/bot/expert/expertLines.ts';
import { chooseCharges, chooseDraw, countBuilt } from '../../../engine/bot/expert/expertSearch.ts';
import {
  addShip,
  affordableCopies,
  canDraw,
  COPY_COST,
  createSide,
  HEALTH,
  JOINING_LINES,
  LINES,
  resolveCharges,
  SHIP,
  type Side,
  startTurn,
} from '../../../engine/bot/expert/expertRules.ts';
import { readDrawingPosition } from '../../../engine/bot/expert/expertState.ts';
import { createRandom, playGame, SPECIES, withDice } from './expertBotTestGames.ts';

const QUICK = { draw: 200, carriers: 60, charges: 60 };

Deno.test('Expert plays whole games as every species without an illegal move', async () => {
  await withDice(createRandom(1), async () => {
    for (const a of SPECIES) {
      for (const b of SPECIES) {
        // playGame throws if the bot passes on a step or has an intent rejected.
        const { state } = await playGame({ species: { a, b }, gameId: `${a}-${b}`, budget: QUICK });
        assert.ok(state.status === 'finished' || state.gameData.turnNumber > 40, `${a}-${b} stopped`);
      }
    }
  });
});

Deno.test('Expert cannot see a submitted draw or unrevealed Carrier ships', async () => {
  let compared = 0;
  await withDice(createRandom(2), async () => {
    await playGame({
      species: { a: 'HUM', b: 'HUM' },
      gameId: 'hidden',
      budget: QUICK,
      mostTurns: 8,
      onDraw: (state) => {
        const honest = readDrawingPosition(state, 'b');
        const tampered = structuredClone(state);
        tampered.gameData.ships.a.push({
          instanceId: 'secret',
          shipDefId: 'FIG',
          createdTurn: state.gameData.turnNumber,
        });
        tampered.gameData.turnData.commitments = { secret: { a: 'everything' } };
        assert.deepEqual(readDrawingPosition(tampered, 'b'), honest);
        compared++;
        return null;
      },
    });
  });
  assert.ok(compared > 3);
});

Deno.test('Expert makes the same move again for the same position', async () => {
  let position: ReturnType<typeof readDrawingPosition> | undefined;
  await withDice(createRandom(3), () =>
    playGame({
      species: { a: 'CEN', b: 'XEN' },
      gameId: 'repeat',
      budget: QUICK,
      mostTurns: 5,
      onDraw: (state) => {
        position = readDrawingPosition(state, 'b');
        return null;
      },
    }));
  assert.ok(position);
  assert.deepEqual(chooseDraw(position, 200), chooseDraw(position, 200));
});

Deno.test('Expert takes a win that is on the board', async () => {
  await withDice(createRandom(4), () =>
    playGame({
      species: { a: 'HUM', b: 'CEN' },
      gameId: 'finish',
      budget: QUICK,
      mostTurns: 3,
      onDraw: (state) => {
        const position = readDrawingPosition(state, 'b');
        position.opponent[HEALTH] = 1;
        assert.ok(chooseDraw(position, 400).estimate > 0.5);
        return null;
      },
    }));
});

Deno.test('Expert hands over to the Normal bot when the state is not usable', async () => {
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    const broken = { gameId: 'broken', players: [], gameData: { turnNumber: 1, turnData: {} } };
    for (const phaseKey of ['build.drawing', 'battle.first_strike', 'battle.charge_declaration']) {
      const result = await takeExpertBotStep({
        state: broken,
        playerId: 'b',
        phaseKey,
        loopStep: 0,
        nowMs: 1,
      });
      assert.equal(result, null);
    }
  } finally {
    console.warn = originalWarn;
  }
});

// ---------------------------------------------------------------------------
// Habits asked for after playing against it
// ---------------------------------------------------------------------------

function sideWith(ships: string, lines: number): Side {
  const side = createSide();
  for (const id of ships.split(' ').filter(Boolean)) addShip(side, SHIP[id]);
  side[LINES] = lines;
  countBuilt(side);
  return side;
}

Deno.test('Families and Wisdoms use a charge every turn', async () => {
  let checked = 0;
  await withDice(createRandom(6), async () => {
    for (const b of SPECIES) {
      const held = new Map<string, number>();
      await playGame({
        species: { a: 'CEN', b },
        gameId: `steady-${b}`,
        budget: QUICK,
        onStep: (state, seat, phaseKey) => {
          if (phaseKey !== 'battle.charge_declaration' || seat !== 'a' || held.size) return;
          for (const ship of state.gameData.ships.a) {
            if (['FAM', 'WIS'].includes(ship.shipDefId) && ship.chargesCurrent > 0) {
              held.set(ship.instanceId, ship.chargesCurrent);
            }
          }
        },
        onTurn: (state) => {
          for (const ship of state.gameData.ships.a) {
            const before = held.get(ship.instanceId);
            if (before === undefined) continue;
            assert.equal(ship.chargesCurrent, before - 1, `${ship.shipDefId} kept its charge`);
            checked++;
          }
          held.clear();
        },
      });
    }
  });
  assert.ok(checked > 10);
});

Deno.test('a lone Antlion keeps its charge in a quiet opening', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { plan } = chooseCharges({
      side: sideWith('XEN ANT', 2),
      opponent: sideWith('DEF DEF FIG', 3),
      species: 'XEN',
      opponentSpecies: 'HUM',
      turn: 2,
      die: 4,
      opponentDie: 4,
      seed: seed * 977,
    });
    assert.equal(plan.antlions, 0);
  }
});

Deno.test('Antlions are emptied once there are enough for the next upgrade', () => {
  const line = parseLine('XEN', 'test', ['ANT ANT XEN SAC', 'XEN', 0, 'XEN', 0, 0]);
  assert.equal(antlionsToEmpty(sideWith('XEN ANT', 0), line), 0);
  assert.equal(antlionsToEmpty(sideWith('XEN ANT ANT', 0), line), 2);
});

function drawWith(plan: string, species: 'HUM' | 'CEN', ships: string, lines: number, enemyHealth = 25): Side {
  const line = parseLine(species, 'test', [plan, species === 'HUM' ? 'DEF' : 'VIG', 0, 'VIG', 0, 0]);
  const side = sideWith(ships, lines);
  const opponent = sideWith('XEN XEN', 3);
  opponent[HEALTH] = enemyHealth;
  playLine(side, opponent, line, 4, 4);
  return side;
}

Deno.test('a Commander for a Guardian is kept hidden until it is useful', () => {
  // Not enough for the Guardian yet: save, and show nothing.
  const waiting = drawWith('DEF DEF GUA', 'HUM', 'DEF DEF', 7);
  assert.equal(waiting[SHIP.COM], 0);
  assert.equal(waiting[LINES], 7);
  // Enough for both: draw them together.
  assert.equal(drawWith('DEF DEF GUA', 'HUM', 'DEF DEF', 8)[SHIP.GUA], 1);
  // With three Fighters a Commander is useful at once.
  assert.equal(drawWith('DEF DEF GUA', 'HUM', 'DEF DEF FIG FIG FIG', 7)[SHIP.COM], 1);
  // A Dreadnought costs more than can be saved, so its Commander comes early.
  assert.equal(drawWith('COM DRE', 'HUM', 'DEF DEF', 7)[SHIP.COM], 1);
});

Deno.test('Angers and Fears are saved for when they matter', () => {
  // Turn 1 with 5 lines: nothing to gain from showing an Anger.
  const opening = drawWith('ANG ANG FUR', 'CEN', '', 5);
  assert.equal(opening[SHIP.ANG], 0);
  assert.equal(opening[LINES], 5);
  // Enough for the whole Ark of Fury: draw it all at once.
  assert.equal(drawWith('ANG ANG FUR', 'CEN', '', 10)[SHIP.FUR], 1);
  // An Anger that wins the game is drawn.
  assert.ok(drawWith('VIG', 'CEN', '', 5, 3)[SHIP.ANG] >= 1);
});

Deno.test('a Bug Breeder is rarely left for next turn when there are lines for it now', () => {
  const positions = [
    { ships: '', theirs: '', opponentSpecies: 'XEN', lines: 6, turn: 1 },
    { ships: 'XEN ANT', theirs: 'FEA VIG', opponentSpecies: 'CEN', lines: 7, turn: 3 },
    { ships: 'XEN BUG', theirs: 'ORB DEF', opponentSpecies: 'HUM', lines: 7, turn: 4 },
  ] as const;
  let saved = 0;
  for (const { ships, theirs, opponentSpecies, lines, turn } of positions) {
    for (let seed = 1; seed <= 20; seed++) {
      const { side } = chooseDraw({
        side: sideWith(ships, lines),
        opponent: sideWith(theirs, lines),
        species: 'XEN',
        opponentSpecies,
        turn,
        die: 1 + seed % 6,
        opponentDie: 1 + seed % 6,
        seed: seed * 9173,
      }, 500);
      if (canDraw(side, SHIP.BUG)) saved++;
    }
  }
  // Saving is still allowed when it is clearly better. It was 20 of 60 by luck.
  assert.ok(saved <= 8, `saved ${saved} of 60`);
});

Deno.test('Simulacrum in the fast rules makes two ships, for the line cost + 1', () => {
  const line = parseLine('ANC', 'test', ['LEG', 'PLU', 0, 'PLU', 0, 0]);
  const side = sideWith(Array(10).fill('NEP').join(' '), 0);
  const opponent = sideWith('LEG FEA', 0);
  noteCopies(side, opponent, line);
  assert.deepEqual(affordableCopies(side, opponent, 8), []);
  assert.deepEqual(affordableCopies(side, opponent, 9), [SHIP.LEG]);

  resolveCharges(side, opponent, 3, 3);
  const before = side[JOINING_LINES];
  assert.equal(side[SHIP.LEG], 0);
  startTurn(side, { main: 3, chronoswarm: [1, 1, 1] });
  assert.equal(side[SHIP.LEG], 2);
  assert.equal(side[JOINING_LINES] - before, 8);

  // Both copies have to fit, and Ancient ships can't be copied.
  const vigors = parseLine('ANC', 'test', ['VIG VIG VIG VIG', 'PLU', 0, 'PLU', 0, 0]);
  for (const [owned, copies] of [['VIG VIG', 1], ['VIG VIG VIG', 0]] as const) {
    const full = sideWith(owned, 0);
    const enemy = sideWith('VIG VIG VIG', 0);
    noteCopies(full, enemy, vigors);
    assert.equal(affordableCopies(full, enemy, 50).length, copies, owned);
  }
  for (const id of ['PLU', 'MER', 'NEP', 'QUA', 'SPI', 'SOL', 'CUB']) {
    assert.equal(COPY_COST[SHIP[id]], Infinity, id);
  }
});

Deno.test('Expert copies ships with Simulacrum, and both copies arrive', async () => {
  let casts = 0;
  await withDice(createRandom(8), async () => {
    for (let game = 0; game < 10; game++) {
      const b = game % 5 ? 'HUM' : 'ANC';
      await playGame({
        species: { a: 'ANC', b },
        gameId: `copies-${game}`,
        budget: QUICK,
        onTurn: (state) => {
          const { turnNumber, ships, ancient } = state.gameData;
          for (const copy of ancient?.pendingSimulacrumCopies ?? []) {
            if (copy.materializationTurnNumber !== turnNumber) continue;
            assert.notEqual(b, 'ANC', 'Ancient ships cannot be copied');
            const arrived = [copy.materializedInstanceId, copy.repeatedMaterializedInstanceId]
              .map((id) => ships[copy.ownerPlayerId].find((ship: any) => ship.instanceId === id));
            assert.deepEqual(
              arrived.map((ship) => ship?.shipDefId),
              [copy.copiedShipDefId, copy.copiedShipDefId],
            );
            casts++;
          }
        },
      });
    }
  });
  assert.ok(casts > 0, 'never copied anything');
});
