import type { TurnPhaseMilestoneId } from '../types';

export const DICE_VISUAL_ROLL_DURATION_MS = 1000;

export const TURN_PHASE_PRESENTATION_TIMING = {
  minimumVisibleMs: {
    diceRoll: DICE_VISUAL_ROLL_DURATION_MS,
    turnResolution: 2000,
  },
  movementMs: {
    adjacent: 300,
    twoSteps: 360,
    threeOrMoreSteps: 420,
  },
  turnWrapMs: {
    exit: 300,
    enter: 300,
  },
  movementEasing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  availabilityFadeMs: 180,
} as const;

export const TURN_START_DICE_PRESENTATION_DELAY_MS =
  TURN_PHASE_PRESENTATION_TIMING.minimumVisibleMs.turnResolution +
  TURN_PHASE_PRESENTATION_TIMING.turnWrapMs.exit +
  TURN_PHASE_PRESENTATION_TIMING.turnWrapMs.enter;

export const TURN_START_DICE_SETTLED_DELAY_MS =
  TURN_START_DICE_PRESENTATION_DELAY_MS + DICE_VISUAL_ROLL_DURATION_MS;

export interface HealthResolutionMotion {
  readonly totalMs: number;
  readonly exitEndMs: number;
  readonly reverseScale: number;
  readonly card: Readonly<{ startMs: number; durationMs: number }>;
  readonly digit: Readonly<{ startMs: number; durationMs: number; staggerMs: number }>;
  readonly turnLabel: Readonly<{ startMs: number; durationMs: number }>;
  readonly playerName: Readonly<{ startMs: number; durationMs: number }>;
  readonly playerOutcome: Readonly<{ startMs: number; durationMs: number }>;
  readonly movementPx: number;
  readonly enterEase: string;
  readonly exitEase: string;
}
export interface TurnPresentationTimingProfile {
  readonly mode: 'NORMAL' | 'FAST';
  readonly turnResolutionHoldMs: number;
  readonly turnWrapMs: typeof TURN_PHASE_PRESENTATION_TIMING.turnWrapMs;
  readonly diceStartDelayMs: number;
  readonly diceRollMs: number;
  readonly diceSettledDelayMs: number;
  readonly diceFaceStepMs: number;
  readonly healthCard: HealthResolutionMotion;
  readonly healthBarDurationScale: number;
  readonly diceSoundLeadMs: number;
  readonly fleetFlash: Readonly<{ holdMs: number; fadeMs: number }>;
}
const normalCard: HealthResolutionMotion = Object.freeze({
  totalMs: 4000, exitEndMs: 3940, reverseScale: 0.8,
  card: Object.freeze({ startMs: 0, durationMs: 360 }),
  digit: Object.freeze({ startMs: 360, durationMs: 300, staggerMs: 70 }),
  turnLabel: Object.freeze({ startMs: 470, durationMs: 180 }),
  playerName: Object.freeze({ startMs: 800, durationMs: 300 }),
  playerOutcome: Object.freeze({ startMs: 900, durationMs: 300 }),
  movementPx: 3, enterEase: 'cubic-bezier(0.16, 1, 0.3, 1)', exitEase: 'cubic-bezier(0.7, 0, 0.84, 0)',
});
export const DICE_FACE_FLASH_COUNT = Object.freeze({ normal: 6, fast: 4 });

export function getDiceFaceFlashCount(rollDurationMs: number): number {
  return rollDurationMs <= 500 ? DICE_FACE_FLASH_COUNT.fast : DICE_FACE_FLASH_COUNT.normal;
}

export function getDiceFaceStepMs(rollDurationMs: number): number {
  return rollDurationMs / getDiceFaceFlashCount(rollDurationMs);
}
function profile(mode: TurnPresentationTimingProfile['mode']): TurnPresentationTimingProfile {
  const fast = mode === 'FAST';
  const turnResolutionHoldMs = fast ? 300 : TURN_PHASE_PRESENTATION_TIMING.minimumVisibleMs.turnResolution;
  const turnWrapMs = TURN_PHASE_PRESENTATION_TIMING.turnWrapMs;
  const diceStartDelayMs = turnResolutionHoldMs + turnWrapMs.exit + turnWrapMs.enter;
  const diceRollMs = fast ? 500 : DICE_VISUAL_ROLL_DURATION_MS;
  const diceSettledDelayMs = diceStartDelayMs + diceRollMs;
  return Object.freeze({ mode, turnResolutionHoldMs, turnWrapMs, diceStartDelayMs, diceRollMs, diceSettledDelayMs,
    diceFaceStepMs: getDiceFaceStepMs(diceRollMs),
    healthCard: fast ? Object.freeze({ ...normalCard, totalMs: diceSettledDelayMs,
      exitEndMs: diceSettledDelayMs, reverseScale: 5 / 7,
      card: Object.freeze({ startMs: 0, durationMs: 100 }),
      digit: Object.freeze({ startMs: 100, durationMs: 90, staggerMs: 20 }),
      turnLabel: Object.freeze({ startMs: 140, durationMs: 60 }),
      playerName: Object.freeze({ startMs: 220, durationMs: 80 }),
      playerOutcome: Object.freeze({ startMs: 250, durationMs: 100 }),
    }) : normalCard,
    healthBarDurationScale: fast ? 0.45 : 0.65, diceSoundLeadMs: fast ? 280 : 0,
    fleetFlash: Object.freeze({ holdMs: 2000, fadeMs: 400 }),
  });
}
export const NORMAL = profile('NORMAL');
export const FAST = profile('FAST');

/** Local presentation ownership only; never sent to the server or account sync. */
export interface TurnPresentationCapture {
  readonly key: string;
  readonly gameId: string;
  readonly turnNumber: number;
  readonly resolvedTurnNumber: number | null;
  readonly isTerminal: boolean;
  readonly releasedAtMs: number;
  readonly profile: TurnPresentationTimingProfile;
}
export interface TurnDiceSoundSchedule {
  readonly key: string;
  readonly cueAtMs: number;
  readonly rollAtMs: number;
  readonly settledAtMs: number;
}
export function getHealthResolutionMotionTimes(motion: HealthResolutionMotion, startMs: number, durationMs: number) {
  return { enterDelayMs: startMs, enterDurationMs: durationMs,
    exitDelayMs: motion.exitEndMs - (startMs + durationMs) * motion.reverseScale,
    exitDurationMs: durationMs * motion.reverseScale };
}

const MILESTONE_INDEX: Record<TurnPhaseMilestoneId, number> = {
  dice_roll: 0,
  drawing: 1,
  first_strike: 2,
  charges: 3,
  turn_resolution: 4,
};

export function getTurnPhaseMilestoneIndex(id: TurnPhaseMilestoneId | null): number {
  return id == null ? -1 : MILESTONE_INDEX[id];
}

export function getTurnPhaseMovementDurationMs(
  from: TurnPhaseMilestoneId | null,
  to: TurnPhaseMilestoneId | null
): number {
  const distance = Math.abs(getTurnPhaseMilestoneIndex(to) - getTurnPhaseMilestoneIndex(from));
  if (distance <= 1) return TURN_PHASE_PRESENTATION_TIMING.movementMs.adjacent;
  if (distance === 2) return TURN_PHASE_PRESENTATION_TIMING.movementMs.twoSteps;
  return TURN_PHASE_PRESENTATION_TIMING.movementMs.threeOrMoreSteps;
}
