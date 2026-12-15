type ControllerState = {
  controllersByPlayerId?: Record<string, { kind?: unknown } | null> | null;
  gameData?: {
    controllersByPlayerId?: Record<string, { kind?: unknown } | null> | null;
  } | null;
};

export function hasBotController(rawState: unknown): boolean {
  const state = rawState as ControllerState | null | undefined;
  const controllers = state?.controllersByPlayerId ?? state?.gameData?.controllersByPlayerId;
  return Boolean(controllers && Object.values(controllers).some(controller => controller?.kind === 'bot'));
}

export function isReducedComputerPollingEligible(
  rawState: unknown,
  myRole: 'player' | 'spectator' | 'unknown',
): boolean {
  return myRole === 'player' && hasBotController(rawState);
}
