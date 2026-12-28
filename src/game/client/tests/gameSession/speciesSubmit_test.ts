declare const Deno: {
  test(name: string, fn: () => void | Promise<void>): void;
};

import { expect, test, vi } from 'vitest';
import { buildSpeciesSubmitPayload, runSpeciesConfirmFlow } from '../../gameSession/intents';

function assertEquals(actual: unknown, expected: unknown, message = 'values differ'): void {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`${message}\nactual: ${actualJson}\nexpected: ${expectedJson}`);
  }
}

Deno.test('computer species submit carries transient completed Mission IDs', () => {
  assertEquals(
    buildSpeciesSubmitPayload({
      selectedSpecies: 'human',
      botSpecies: 'xenite',
      completedMissionIds: ['mission-a', 'mission-b'],
    }),
    {
      species: 'human',
      botSpecies: 'xenite',
      completedMissionIds: ['mission-a', 'mission-b'],
    },
  );
  assertEquals(
    buildSpeciesSubmitPayload({
      selectedSpecies: 'human',
      botSpecies: 'ancient',
    }),
    {
      species: 'human',
      botSpecies: 'ancient',
      completedMissionIds: [],
    },
  );
});

Deno.test('multiplayer species submit remains canonical reveal-shaped', () => {
  assertEquals(
    buildSpeciesSubmitPayload({
      selectedSpecies: 'centaur',
      completedMissionIds: ['mission-a'],
    }),
    { species: 'centaur' },
  );
});

test.each(['normal', undefined] as const)('computer difficulty %s preserves the Normal request shape', (botDifficulty) => {
  const payload = buildSpeciesSubmitPayload({
    selectedSpecies: 'human', botSpecies: 'centaur', botDifficulty,
    completedMissionIds: ['mission-a'],
  });
  expect(payload).toEqual({ species: 'human', botSpecies: 'centaur', completedMissionIds: ['mission-a'] });
  expect(Object.hasOwn(payload, 'botDifficulty')).toBe(false);
});

test('Expert adds difficulty to the computer request and preserves Mission IDs', () => {
  expect(buildSpeciesSubmitPayload({
    selectedSpecies: 'human', botSpecies: 'centaur', botDifficulty: 'expert',
    completedMissionIds: ['mission-a'],
  })).toEqual({
    species: 'human', botSpecies: 'centaur', botDifficulty: 'expert', completedMissionIds: ['mission-a'],
  });
});

test.each(['normal', 'expert', undefined] as const)('multiplayer omits difficulty %s and Mission IDs', (botDifficulty) => {
  const payload = buildSpeciesSubmitPayload({ selectedSpecies: 'centaur', botDifficulty, completedMissionIds: ['mission-a'] });
  expect(payload).toEqual({ species: 'centaur' });
  expect(Object.hasOwn(payload, 'botDifficulty')).toBe(false);
});

test.each(['normal', 'expert', undefined] as const)('confirmation forwards difficulty %s in the existing single submit', async (botDifficulty) => {
  const submitIntent = vi.fn<Parameters<typeof runSpeciesConfirmFlow>[0]['submitIntent']>(async () =>
    new Response(JSON.stringify({ ok: true, events: [] }), { status: 200 }));
  const refreshGameStateOnce = vi.fn(async () => {});
  const makeCommitHash = vi.fn(async () => 'unused-hash');
  const result = await runSpeciesConfirmFlow({
    selectedSpecies: 'human', botSpecies: 'centaur', botDifficulty,
    completedMissionIds: ['mission-a'], phaseKey: 'setup.species_selection',
    phaseInstanceKey: '0::setup.species_selection', effectiveGameId: 'game', turnNumber: 0,
    speciesCommitDoneByPhase: {}, speciesRevealDoneByPhase: {},
    setSpeciesCommitDoneByPhase: vi.fn(), setSpeciesRevealDoneByPhase: vi.fn(),
    speciesCommitCache: { setCache: vi.fn(), getCache: () => ({}), clearCache: vi.fn() },
    generateNonce: () => 'nonce', makeCommitHash, submitIntent,
    appendEvents: vi.fn(), refreshGameStateOnce, mySessionId: 'player', bumpDiceRollSeq: vi.fn(),
    getLatestRawState: () => ({
      players: [{ id: 'player', role: 'player' }],
      gameData: { turnData: { commitments: { SPECIES_0: { player: { hasCommitted: true, hasRevealed: true } } } } },
    }),
  });
  expect(result).toBe(true);
  expect(submitIntent).toHaveBeenCalledTimes(1);
  expect(refreshGameStateOnce).toHaveBeenCalledTimes(1);
  expect(makeCommitHash).not.toHaveBeenCalled();
  const request = submitIntent.mock.calls[0][0];
  expect(request).toEqual({
    gameId: 'game', intentType: 'SPECIES_SUBMIT', turnNumber: 0, nonce: 'nonce',
    payload: {
      species: 'human', botSpecies: 'centaur',
      ...(botDifficulty === 'expert' ? { botDifficulty: 'expert' } : {}),
      completedMissionIds: ['mission-a'],
    },
  });
  expect(Object.hasOwn(request.payload, 'botDifficulty')).toBe(botDifficulty === 'expert');
});
