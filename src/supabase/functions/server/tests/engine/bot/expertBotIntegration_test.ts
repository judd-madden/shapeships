/** Checks the wiring: choosing Expert, keeping it private, and playing it. */
import assert from 'node:assert/strict';
import { projectPublicSeatControllers } from '../../../engine/bot/botControllerProjection.ts';
import { runBotsUntilSettled } from '../../../engine/bot/botRunner.ts';
import { takeExpertBotStep } from '../../../engine/bot/expert/expertBot.ts';
import { applyIntent } from '../../../engine/intent/IntentReducer.ts';
import { createFreshComputerGameData } from '../../../routes/computer_game_factory.ts';
import { createRandom, phaseOf, submit, withDice } from './expertBotTestGames.ts';

const NOW = 1_000_000_000_000;
const QUICK = { draw: 150, carriers: 50, charges: 50 };

async function choose(payload: Record<string, unknown>, gameId = 'game') {
  const state = createFreshComputerGameData(gameId, 'human', 'Player', null);
  return await applyIntent(
    state,
    'human',
    { gameId, intentType: 'SPECIES_SUBMIT', turnNumber: 0, payload, nonce: 'choose' } as any,
    NOW,
  );
}
const botController = (state: any) =>
  Object.values(state.controllersByPlayerId).find((entry: any) => entry.kind === 'bot') as any;

Deno.test('a computer game is Normal unless Expert is asked for', async () => {
  for (const extra of [{}, { botDifficulty: 'normal' }]) {
    const result = await choose({ species: 'human', botSpecies: 'xenite', ...extra });
    assert.equal(result.ok, true);
    const controller = botController(result.state);
    assert.deepEqual(Object.keys(controller).sort(), ['chosenPlanId', 'kind', 'speciesId']);
  }
});

Deno.test('Expert is stored, and shown to players only once species are chosen', async () => {
  for (const botSpecies of ['human', 'xenite', 'centaur', 'ancient']) {
    const result = await choose({ species: 'human', botSpecies, botDifficulty: 'expert' });
    assert.equal(result.ok, true);
    const controller = botController(result.state);
    assert.equal(controller.difficulty, 'expert');
    assert.equal(typeof controller.chosenPlanId, 'string');
    const shown = (speciesSelectionResolved: boolean) =>
      Object.values(
        projectPublicSeatControllers(result.state.controllersByPlayerId, { speciesSelectionResolved }),
      ).find((entry) => entry.kind === 'bot') as any;
    assert.equal('difficulty' in shown(false), false);
    assert.equal(shown(true).difficulty, 'expert');
  }
});

Deno.test('an unknown difficulty is refused', async () => {
  for (const botDifficulty of ['brutal', '', null, 1]) {
    const result = await choose({ species: 'human', botSpecies: 'xenite', botDifficulty });
    assert.equal(result.ok, false);
    assert.equal(result.rejected?.code, 'BAD_PAYLOAD');
  }
});

Deno.test('difficulty is refused in a game between players', async () => {
  const state = createFreshComputerGameData('players', 'human', 'Player', null);
  for (const player of state.players) state.controllersByPlayerId[player.id] = { kind: 'human' };
  const result = await applyIntent(
    state,
    'human',
    {
      gameId: 'players',
      intentType: 'SPECIES_SUBMIT',
      turnNumber: 0,
      payload: { species: 'human', botDifficulty: 'expert' },
      nonce: 'choose',
    } as any,
    NOW,
  );
  assert.equal(result.ok, false);
  assert.equal(result.rejected?.code, 'BAD_PAYLOAD');
});

Deno.test('the bot runner plays an Expert seat to the end of a game', async () => {
  const skipped: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...parts: unknown[]) => void skipped.push(JSON.stringify(parts));
  await withDice(createRandom(5), async () => {
    for (const botSpecies of ['human', 'xenite', 'centaur', 'ancient']) {
      let nowMs = NOW;
      let state = (await choose(
        { species: 'human', botSpecies, botDifficulty: 'expert' },
        `runner-${botSpecies}`,
      )).state;
      for (let step = 0; state.status !== 'finished' && step < 2000; step++) {
        nowMs += 60_000;
        const bots = await runBotsUntilSettled({ state, nowMs });
        state = bots.state;
        for (const event of bots.events) {
          if (event.type === 'BOT_RUNNER_SKIPPED' || event.type === 'BOT_INTENT_REJECTED') {
            skipped.push(JSON.stringify(event));
          }
        }
        if (state.status === 'finished') break;
        if (state.missionChallengeAssignment?.introPending) {
          state = await submit(state, 'human', 'MISSION_INTRO_ACK', undefined, nowMs);
          continue;
        }
        if (state.gameData.turnData?.phaseHold) {
          state = await submit(state, 'human', 'CONTINUE_PHASE_HOLD', {}, nowMs);
          continue;
        }
        // The player's seat is played quickly by the same code.
        const result = await takeExpertBotStep({
          state,
          playerId: 'human',
          phaseKey: phaseOf(state),
          loopStep: step,
          budget: QUICK,
          nowMs,
        });
        if (result) state = result.state;
      }
      assert.equal(state.status, 'finished', `${botSpecies} did not finish`);
      assert.equal(botController(state).difficulty, 'expert');
    }
  }).finally(() => {
    console.warn = originalWarn;
  });
  assert.deepEqual(skipped, []);
});
