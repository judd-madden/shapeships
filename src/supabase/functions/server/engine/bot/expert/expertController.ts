/**
 * Expert computer opponent: the difficulty choice and where it is kept.
 *
 * Difficulty lives on the bot seat's controller. botControllerProjection.ts
 * shows it to players once both species are chosen, like the bot's species.
 */
import type { SeatController } from '../botTypes.ts';

export type BotDifficulty = 'normal' | 'expert';

export const isBotDifficulty = (value: unknown): value is BotDifficulty =>
  value === 'normal' || value === 'expert';

export const isExpertBotController = (controller: any): boolean =>
  controller?.kind === 'bot' && controller?.difficulty === 'expert';

/**
 * Normal Ancient bots pick a plan on their first draw. An Expert seat never
 * reaches that step, so it is given a plan to fall back on.
 */
const ANCIENT_FALLBACK_PLAN_ID = 'anc_big_standard_econ';

type BotController = Extract<SeatController, { kind: 'bot' }>;

/** Normal leaves the controller exactly as it is today. */
export function withBotDifficulty(
  controller: BotController,
  difficulty: BotDifficulty | undefined,
): BotController {
  if (difficulty !== 'expert') return controller;
  return {
    ...controller,
    chosenPlanId: controller.chosenPlanId ?? ANCIENT_FALLBACK_PLAN_ID,
    difficulty,
  };
}
