/** Plays whole games in the real engine for the Expert bot tests. */
import { applyIntent } from '../../../engine/intent/IntentReducer.ts';
import { type ExpertBudget, takeExpertBotStep } from '../../../engine/bot/expert/expertBot.ts';
import type { BotSpeciesId } from '../../../engine/bot/botTypes.ts';
import { projectDrawingPreludeRequesterSummary } from '../../../engine/state/drawingPreludeProjection.ts';
import { createFreshComputerGameData } from '../../../routes/computer_game_factory.ts';

export const SPECIES: readonly BotSpeciesId[] = ['HUM', 'XEN', 'CEN', 'ANC'];
const FACTIONS: Record<BotSpeciesId, string> = {
  HUM: 'human',
  XEN: 'xenite',
  CEN: 'centaur',
  ANC: 'ancient',
};
export const SEATS = ['a', 'b'] as const;
export type Seat = typeof SEATS[number];
export const otherSeat = (seat: Seat): Seat => seat === 'a' ? 'b' : 'a';

/** Repeatable random numbers from 0 to 1. */
export function createRandom(seed: number): () => number {
  let value = Math.imul(seed ^ 0x9e3779b9, 0x45d9f3b) | 0 || 1;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 4294967296;
  };
}

/** Runs a test with repeatable server dice. */
export async function withDice<T>(random: () => number, run: () => Promise<T>): Promise<T> {
  const original = Object.getOwnPropertyDescriptor(crypto, 'getRandomValues');
  Object.defineProperty(crypto, 'getRandomValues', {
    configurable: true,
    value: (array: Uint8Array) => {
      for (let i = 0; i < array.length; i++) array[i] = Math.floor(random() * 256);
      return array;
    },
  });
  try {
    return await run();
  } finally {
    if (original) Object.defineProperty(crypto, 'getRandomValues', original);
    else delete (crypto as any).getRandomValues;
  }
}

export const phaseOf = (state: any): string =>
  `${state.gameData.currentPhase}.${state.gameData.currentSubPhase}`;
const isReady = (state: any, seat: Seat): boolean =>
  (state.gameData.phaseReadiness ?? []).some((entry: any) =>
    entry.playerId === seat && entry.currentStep === phaseOf(state) && entry.isReady
  );
export const wantsDraw = (state: any, seat: Seat): boolean =>
  phaseOf(state) === 'build.drawing' && !isReady(state, seat) &&
  projectDrawingPreludeRequesterSummary(state, seat)?.status === 'complete';

const hasCarriersToUse = (state: any, seat: Seat): boolean =>
  phaseOf(state) === 'build.drawing' &&
  projectDrawingPreludeRequesterSummary(state, seat)?.status === 'awaiting_actions';

export async function submit(
  state: any,
  seat: string,
  intentType: string,
  payload: unknown,
  nowMs: number,
): Promise<any> {
  const result = await applyIntent(
    state,
    seat,
    {
      gameId: state.gameId,
      intentType,
      turnNumber: state.gameData.turnNumber,
      payload,
      nonce: `${seat}:${intentType}:${nowMs}`,
    } as any,
    nowMs,
  );
  if (!result.ok) throw new Error(`${seat} ${intentType}: ${JSON.stringify(result.rejected)}`);
  return result.state;
}

export type GameOptions = {
  species: Record<Seat, BotSpeciesId>;
  gameId: string;
  budget?: ExpertBudget;
  mostTurns?: number;
  /** Extra lines on turn 1 for seat b, as after a run of wins. */
  winStreak?: number;
  /** Called at the start of each Drawing step, before Carriers. */
  onTurn?: (state: any) => void;
  /** Called when both seats are about to draw. Return payloads to use instead of the bot's. */
  onDraw?: (state: any) => Record<Seat, unknown> | null;
  /** Called before every step a bot takes. */
  onStep?: (state: any, seat: Seat, phaseKey: string) => void;
};

/** Both seats are Expert bots unless onDraw supplies the draws. */
export async function playGame(options: GameOptions): Promise<{ state: any; steps: number }> {
  let nowMs = 1_000_000_000_000;
  let state = createFreshComputerGameData(options.gameId, 'a', 'A', null);
  state.players[1].id = 'b';
  state.controllersByPlayerId = { a: { kind: 'human' }, b: { kind: 'human' } };
  state.gameData.ships = { a: [], b: [] };
  state.gameData.winStreakBonus = {
    appliedCount: options.winStreak ?? 0,
    recipientPlayerId: 'b',
  };
  for (const seat of SEATS) {
    state = await submit(state, seat, 'SPECIES_SUBMIT', {
      species: FACTIONS[options.species[seat]],
    }, nowMs);
  }

  let steps = 0;
  let turnSeen = -1;
  while (state.status !== 'finished' && state.gameData.turnNumber <= (options.mostTurns ?? 40)) {
    nowMs += 60_000;
    if (state.gameData.turnData?.phaseHold) {
      state = await submit(state, 'a', 'CONTINUE_PHASE_HOLD', {}, nowMs);
      continue;
    }
    const phaseKey = phaseOf(state);
    if (phaseKey === 'build.drawing' && state.gameData.turnNumber !== turnSeen) {
      turnSeen = state.gameData.turnNumber;
      options.onTurn?.(state);
    }
    if (options.onDraw && SEATS.every((seat) => wantsDraw(state, seat))) {
      const draws = options.onDraw(state);
      if (draws) {
        for (const seat of SEATS) state = await submit(state, seat, 'BUILD_SUBMIT', draws[seat], nowMs);
        continue;
      }
    }
    // Carriers first, so that both seats reach their draw together.
    const seat = SEATS.find((candidate) => hasCarriersToUse(state, candidate)) ??
      SEATS.find((candidate) => !isReady(state, candidate));
    if (!seat) throw new Error(`Nobody can act in ${phaseKey}`);
    options.onStep?.(state, seat, phaseKey);
    const result = await takeExpertBotStep({
      state,
      playerId: seat,
      phaseKey,
      loopStep: steps,
      budget: options.budget,
      nowMs,
    });
    if (!result) throw new Error(`Expert bot passed on ${phaseKey} for ${options.species[seat]}`);
    state = result.state;
    steps++;
  }
  return { state, steps };
}
