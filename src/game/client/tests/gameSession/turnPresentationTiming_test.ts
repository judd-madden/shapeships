import { expect, it } from 'vitest';
import { NORMAL, FAST, DICE_VISUAL_ROLL_DURATION_MS, TURN_PHASE_PRESENTATION_TIMING,
  TURN_START_DICE_PRESENTATION_DELAY_MS, TURN_START_DICE_SETTLED_DELAY_MS,
  getDiceFaceStepMs, getHealthResolutionMotionTimes } from '../../gameSession/clienteffects/turnPhasePresentationTiming';
import { HEALTH_BAR_ANIMATION_CONFIG, getHealthBarAnimationConfig } from '../../../display/healthBars/healthBarAnimationConfig';

it('keeps every Normal timing equal to the inspected baseline', () => {
  expect(DICE_VISUAL_ROLL_DURATION_MS).toBe(1000);
  expect(TURN_PHASE_PRESENTATION_TIMING).toEqual({ minimumVisibleMs: { diceRoll: 1000, turnResolution: 2000 },
    movementMs: { adjacent: 300, twoSteps: 360, threeOrMoreSteps: 420 }, turnWrapMs: { exit: 300, enter: 300 },
    movementEasing: 'cubic-bezier(0.22, 1, 0.36, 1)', availabilityFadeMs: 180 });
  expect(TURN_START_DICE_PRESENTATION_DELAY_MS).toBe(2600); expect(TURN_START_DICE_SETTLED_DELAY_MS).toBe(3600);
  expect(NORMAL).toEqual({ mode: 'NORMAL', turnResolutionHoldMs: 2000, turnWrapMs: { exit: 300, enter: 300 },
    diceStartDelayMs: 2600, diceRollMs: 1000, diceSettledDelayMs: 3600, diceFaceStepMs: 180,
    healthCard: { totalMs: 4000, exitEndMs: 3940, reverseScale: 0.8,
      card: { startMs: 0, durationMs: 360 }, digit: { startMs: 360, durationMs: 300, staggerMs: 70 },
      turnLabel: { startMs: 470, durationMs: 180 }, playerName: { startMs: 800, durationMs: 300 },
      playerOutcome: { startMs: 900, durationMs: 300 }, movementPx: 3,
      enterEase: 'cubic-bezier(0.16, 1, 0.3, 1)', exitEase: 'cubic-bezier(0.7, 0, 0.84, 0)' },
    healthBarDurationScale: 0.65, diceSoundLeadMs: 0, fleetFlash: { holdMs: 2000, fadeMs: 400 } });
  expect(HEALTH_BAR_ANIMATION_CONFIG).toEqual({ minimumMovementMs: 700, maximumMovementMs: 1400,
    handoverMs: 200, scaleTransitionMs: 350, previousMarkerMs: 300, finalSettleMs: 0, settledNumberTweenMs: 300,
    outcomeLetterFadeMs: 400, easing: [0.7, 0, 0.3, 1] });
  expect(getHealthBarAnimationConfig()).toEqual(HEALTH_BAR_ANIMATION_CONFIG);
  expect(getHealthBarAnimationConfig(NORMAL.healthBarDurationScale)).toMatchObject({ minimumMovementMs: 455,
    maximumMovementMs: 910, handoverMs: 130, scaleTransitionMs: 227.5, previousMarkerMs: 195, settledNumberTweenMs: 195, outcomeLetterFadeMs: 400 });
});
it('derives Fast deadlines and preserves the same number of visible dice faces', () => {
  expect(FAST.diceStartDelayMs).toBe(FAST.turnResolutionHoldMs + FAST.turnWrapMs.exit + FAST.turnWrapMs.enter);
  expect(FAST.diceSettledDelayMs).toBe(FAST.diceStartDelayMs + FAST.diceRollMs);
  expect(FAST.healthCard.totalMs).toBe(FAST.diceSettledDelayMs);
  expect(FAST.diceStartDelayMs - FAST.diceSoundLeadMs).toBe(620);
  for (const profile of [NORMAL, FAST]) {
    const faces = Array.from({ length: 10 }, (_, i) => i * getDiceFaceStepMs(profile.diceRollMs))
      .filter((ms) => ms < profile.diceRollMs);
    expect(faces).toHaveLength(6); expect(profile.diceFaceStepMs).toBe(getDiceFaceStepMs(profile.diceRollMs));
  }
  const timing = getHealthBarAnimationConfig(FAST.healthBarDurationScale);
  for (const [key, expected] of Object.entries({ minimumMovementMs: 315, maximumMovementMs: 630,
    handoverMs: 90, scaleTransitionMs: 157.5, previousMarkerMs: 135, settledNumberTweenMs: 135, outcomeLetterFadeMs: 400 })) {
    expect(timing[key as keyof typeof timing]).toBeCloseTo(expected);
  }
});
it('gives Fast outcomes an 800ms readable window and a 250ms exit ending at settle', () => {
  const card = FAST.healthCard;
  const outcome = getHealthResolutionMotionTimes(card, card.playerOutcome.startMs, card.playerOutcome.durationMs);
  expect(outcome.enterDelayMs + outcome.enterDurationMs).toBe(350);
  expect(outcome.exitDelayMs).toBe(1150);
  expect(outcome.exitDelayMs - outcome.enterDelayMs - outcome.enterDurationMs).toBe(800);
  const background = getHealthResolutionMotionTimes(card, card.card.startMs, card.card.durationMs);
  expect(background.exitDelayMs + background.exitDurationMs).toBe(1400);
  expect(card.exitEndMs - outcome.exitDelayMs).toBe(250);
});

it('pins server presentation allowance to both client READY profiles', async () => {
  const { CLOCK_PRESENTATION_MS_BY_MODE } = await import('../../../../supabase/functions/server/engine/clock/clockAllowance');
  expect(CLOCK_PRESENTATION_MS_BY_MODE).toEqual({ normal: 4000, fast: 1400 });
  expect(CLOCK_PRESENTATION_MS_BY_MODE.normal).toBe(Math.max(NORMAL.healthCard.totalMs, NORMAL.diceSettledDelayMs));
  expect(CLOCK_PRESENTATION_MS_BY_MODE.fast).toBe(Math.max(FAST.healthCard.totalMs, FAST.diceSettledDelayMs));
});
