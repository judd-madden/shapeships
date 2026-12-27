import assert from 'node:assert/strict';
import { takeExpertBotStep } from '../../../engine/bot/expert/expertBot.ts';
import { chooseDraw } from '../../../engine/bot/expert/expertSearch.ts';
import { HEALTH } from '../../../engine/bot/expert/expertRules.ts';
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
