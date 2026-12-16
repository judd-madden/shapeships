/** Server-owned presentation grace. No browser, transport or engine dependencies. */
export type PresentationMode = 'normal' | 'fast';

export const CLOCK_PRESENTATION_MS_BY_MODE = { normal: 4_000, fast: 1_400 } as const;
export const CLOCK_NETWORK_MARGIN_MS = 1_000;

export interface ClockAllowanceTiming {
  turnNumber: number;
  releasedAtMs: number;
  chargeStartsAtMsByPlayerId: Record<string, number>;
}

export interface ClockAllowance extends ClockAllowanceTiming {
  modeByPlayerId: Record<string, PresentationMode>;
}

export function parsePresentationMode(value: unknown): PresentationMode | undefined {
  return value === 'normal' || value === 'fast' ? value : undefined;
}

export function getCurrentClockAllowance(state: any): ClockAllowanceTiming | undefined {
  const allowance = state?.gameData?.clock?.allowance;
  const turnNumber = state?.turnNumber ?? state?.gameData?.turnNumber ?? 0;
  return allowance?.turnNumber === turnNumber ? allowance : undefined;
}

/** Additive public fields stay absent for legacy turns, including stale latches. */
export function projectClockChargeStarts(state: any): {
  chargeStartsAtMsByPlayerId?: Record<string, number>;
} {
  const allowance = getCurrentClockAllowance(state);
  return allowance
    ? { chargeStartsAtMsByPlayerId: { ...allowance.chargeStartsAtMsByPlayerId } }
    : {};
}

/** Only phase release calls this. Reads and declarations cannot renew a latch. */
export function latchClockAllowance<T extends { gameData?: any }>(state: T, releasedAtMs: number): T {
  const clock = state.gameData?.clock;
  if (!clock) return state;
  const turnNumber = (state as any).turnNumber ?? state.gameData?.turnNumber ?? 0;
  if (clock.allowance?.turnNumber === turnNumber) return state;
  const modeByPlayerId: Record<string, PresentationMode> = {};
  const chargeStartsAtMsByPlayerId: Record<string, number> = {};
  for (const player of (state as any).players ?? []) {
    if (player?.role !== 'player') continue;
    if ((state as any).controllersByPlayerId?.[player.id]?.kind === 'bot') {
      chargeStartsAtMsByPlayerId[player.id] = releasedAtMs;
      continue;
    }
    const mode = parsePresentationMode(clock.presentationModeByPlayerId?.[player.id]) ?? 'normal';
    modeByPlayerId[player.id] = mode;
    chargeStartsAtMsByPlayerId[player.id] = releasedAtMs +
      Math.min(CLOCK_PRESENTATION_MS_BY_MODE[mode], CLOCK_PRESENTATION_MS_BY_MODE.normal) +
      CLOCK_NETWORK_MARGIN_MS;
  }
  const allowance: ClockAllowance = { turnNumber, releasedAtMs, modeByPlayerId, chargeStartsAtMsByPlayerId };
  return { ...state, gameData: { ...state.gameData, clock: { ...clock, allowance } } };
}

/** Preserve legacy clock fields without exposing declarations or internal latches. */
export function stripClockAllowanceMetadata(state: any): any {
  const clock = state?.gameData?.clock;
  if (!clock || (!Object.hasOwn(clock, 'presentationModeByPlayerId') && !Object.hasOwn(clock, 'allowance'))) {
    return state;
  }
  const { presentationModeByPlayerId: _modes, allowance: _allowance, ...publicClock } = clock;
  return { ...state, gameData: { ...state.gameData,
    clock: { ...publicClock, ...projectClockChargeStarts(state) } } };
}
