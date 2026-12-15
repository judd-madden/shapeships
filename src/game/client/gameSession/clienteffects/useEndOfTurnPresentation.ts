import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  BoardViewModel,
  BoardStatBreakdownRowVm,
  FleetAreaHealthDeltaFlashVm,
  HealthResolutionPresentationVm,
  HealthResolutionSideVm,
  ThisTurnResolutionSnapshot,
  ResolvedHealthSnapshot,
} from '../types';
import { createResolvedHealthState, getHealthResolutionPresentationKey, transitionResolvedHealth } from '../resolvedHealth';
export { getHealthResolutionPresentationKey } from '../resolvedHealth';
import {
  FAST, NORMAL,
  type TurnPresentationCapture, type TurnDiceSoundSchedule,
} from './turnPhasePresentationTiming';
import {
  classifyFirstTurnDiceSignature,
  createTurnStartEconomyPresentationState,
  getTurnStartEconomyPresentationKey,
  holdTurnStartDiceModifierPresentation,
  normalizeTurnStartDiceModifierPresentation,
  settleTurnStartEconomyPresentation,
  shouldHoldTurnStartFleetMaterialisation,
  syncTurnStartEconomyPresentation,
  type TurnStartDiceModifierPresentation,
  type TurnStartEconomyPresentation,
} from './turnStartPresentationGates';

export type ReactUpdateDiagnostic = (
  label: string,
  read: () => Record<string, string | number | boolean | null>,
  dependencies?: Record<string, unknown>,
) => void;

/** Diagnostic reads and callbacks must never interrupt the existing dispatch path. */
export function recordReactUpdateDiagnostic(
  record: ReactUpdateDiagnostic | undefined,
  ...args: Parameters<ReactUpdateDiagnostic>
): void {
  if (!record) return;
  try { record(...args); } catch { /* Diagnostics are observation only. */ }
}

export interface ContinueAuthoritativePhaseHoldArgs {
  holdSignature: string;
  holdUntilMs: number;
  holdTurnNumber: number;
}

export type ContinueAuthoritativePhaseHoldOutcome = 'released' | 'still_holding' | 'retry';

const MAX_HEALTH_FLASH_PEAK_OPACITY = 0.30;

export interface EndOfTurnHealthPresentationInput {
  boardMode: BoardViewModel['mode'];
  viewerRole: 'player' | 'spectator' | 'unknown';
  meName: string;
  opponentName: string;
  myHealth: number;
  opponentHealth: number;
  myMaxHealth: number;
  opponentMaxHealth: number;
  hasExplicitProjectedMaxHealth: boolean;
  myLastTurnNet: number;
  opponentLastTurnNet: number;
  spectatorHasTwoPlayers: boolean;
  spectatorLeftName: string;
  spectatorRightName: string;
  spectatorLeftNet: number;
  spectatorRightNet: number;
}

export interface HealthResolutionPresentationTrigger {
  signature: string;
  resolvedTurnKey: string;
  displayTurnNumber: number;
  isTerminalTurn: boolean;
  healthPresentation: EndOfTurnHealthPresentationInput;
}

export interface EndOfTurnLeftRailInput {
  authoritativeDiceValue: 1 | 2 | 3 | 4 | 5 | 6;
  authoritativeDiceSignature: string | null;
  authoritativeChronoswarmRolls: unknown[] | undefined;
  authoritativeCubeDiceValueByPlayerId: Record<string, unknown>;
}

export type ThisTurnResolutionSnapshotEvent =
  | { type: 'capture'; snapshot: ThisTurnResolutionSnapshot }
  | { type: 'game_changed' }
  | { type: 'turn_start_published'; gameId: string; turnNumber: number };

export function transitionThisTurnResolutionSnapshot(
  current: ThisTurnResolutionSnapshot | null,
  event: ThisTurnResolutionSnapshotEvent,
): ThisTurnResolutionSnapshot | null {
  if (event.type === 'capture') return event.snapshot;
  if (event.type === 'game_changed') return null;
  if (
    current &&
    current.gameId === event.gameId &&
    !current.isTerminalTurn &&
    event.turnNumber > current.resolvedTurnNumber
  ) {
    return null;
  }
  return current;
}

interface UseEndOfTurnPresentationArgs {
  onReactDiagnostic?: ReactUpdateDiagnostic;
  effectiveGameId: string | null;
  hasMatchingAuthoritativeGameId: boolean;
  phaseKey: string;
  turnNumber: number;
  isFinished: boolean;
  isBootstrapping: boolean;
  authoritativeHoldPhaseKey: string | null;
  authoritativeHoldReason: string | null;
  authoritativeHoldUntilMs: number | null;
  healthResolutionPresentationTrigger?: HealthResolutionPresentationTrigger | null;
  thisTurnResolutionTrigger?: ThisTurnResolutionSnapshot | null;
  resolvedHealthCandidate?: ResolvedHealthSnapshot | null;
  resolvedHealthContinuityKey?: string | null;
  resolvedHealthPendingTurnNumber?: number | null;
  healthPresentation: EndOfTurnHealthPresentationInput;
  leftRail: EndOfTurnLeftRailInput;
  economyPresentation: TurnStartEconomyPresentation<BoardStatBreakdownRowVm> | null;
  fastModeEnabled?: boolean;
  continueAuthoritativePhaseHold: (
    args: ContinueAuthoritativePhaseHoldArgs
  ) => Promise<ContinueAuthoritativePhaseHoldOutcome>;
}

interface AuthoritativePhaseHoldVm {
  phaseKey: string;
  holdReason: string;
  holdUntilMs: number;
  turnNumber: number;
  signature: string;
}

function clearTimer(timerRef: { current: ReturnType<typeof setTimeout> | null }): void {
  if (timerRef.current) {
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

export function buildPhaseHoldSignature(args: {
  gameId: string;
  turnNumber: number;
  phaseKey: string;
  holdReason: string;
  holdUntilMs: number;
}): string {
  return JSON.stringify(args);
}

function createHealthResolutionSide(args: {
  subjectName: string;
  net: number;
  useYouCopy: boolean;
}): HealthResolutionSideVm {
  const { subjectName, net, useYouCopy } = args;
  const subject = useYouCopy ? 'You' : subjectName;

  if (net < 0) {
    return {
      nameText: subject,
      prefixText: `Take${useYouCopy ? '' : 's'} `,
      valueText: String(Math.abs(net)),
      suffixText: ' damage',
      valueTone: 'damage',
    };
  }

  if (net > 0) {
    return {
      nameText: subject,
      prefixText: `Heal${useYouCopy ? '' : 's'} `,
      valueText: String(net),
      suffixText: '',
      valueTone: 'heal',
    };
  }

  return {
    nameText: subject,
    prefixText: '',
    valueText: '\u00B10',
    suffixText: '',
    valueTone: 'neutral',
  };
}

function buildHealthResolutionPresentationSnapshot(args: {
  presentationKey: string;
  resolvedTurnNumber: number;
  displayTurnNumber: number;
  isTerminalTurn: boolean;
  healthPresentation: EndOfTurnHealthPresentationInput;
}): HealthResolutionPresentationVm | null {
  const {
    presentationKey,
    resolvedTurnNumber,
    displayTurnNumber,
    isTerminalTurn,
    healthPresentation,
  } = args;

  if (
    healthPresentation.boardMode !== 'board' ||
    !healthPresentation.hasExplicitProjectedMaxHealth
  ) {
    return null;
  }

  if (healthPresentation.viewerRole === 'player') {
    return {
      presentationKey,
      resolvedTurnNumber,
      displayTurnNumber,
      isTerminalTurn,
      left: createHealthResolutionSide({
        subjectName: healthPresentation.meName,
        net: healthPresentation.myLastTurnNet,
        useYouCopy: true,
      }),
      right: createHealthResolutionSide({
        subjectName: healthPresentation.opponentName,
        net: healthPresentation.opponentLastTurnNet,
        useYouCopy: false,
      }),
    };
  }

  if (!healthPresentation.spectatorHasTwoPlayers) {
    return null;
  }

  return {
    presentationKey,
    resolvedTurnNumber,
    displayTurnNumber,
    isTerminalTurn,
    left: createHealthResolutionSide({
      subjectName: healthPresentation.spectatorLeftName,
      net: healthPresentation.spectatorLeftNet,
      useYouCopy: false,
    }),
    right: createHealthResolutionSide({
      subjectName: healthPresentation.spectatorRightName,
      net: healthPresentation.spectatorRightNet,
      useYouCopy: false,
    }),
  };
}

function getHealthDeltaFlashPeakOpacity(netDelta: number): number {
  const amount = Math.min(35, Math.abs(netDelta));
  const peakOpacity =
    amount <= 0
      ? 0
      : 0.05 + ((amount - 1) / 34) * 0.95;

  if (peakOpacity <= 0) {
    return 0;
  }

  return Math.min(1, Math.max(0.05, peakOpacity));
}

function buildFleetAreaHealthDeltaFlashSnapshot(args: {
  presentationKey: string;
  health: number;
  maxHealth: number;
  netDelta: number;
}): FleetAreaHealthDeltaFlashVm | null {
  const { presentationKey, health, maxHealth, netDelta } = args;

  if (health >= maxHealth) {
    return {
      presentationKey,
      tone: 'max',
      peakOpacity: MAX_HEALTH_FLASH_PEAK_OPACITY,
    };
  }

  if (netDelta === 0) {
    return null;
  }

  return {
    presentationKey,
    tone: netDelta > 0 ? 'heal' : 'damage',
    peakOpacity: getHealthDeltaFlashPeakOpacity(netDelta),
  };
}

function buildFleetAreaHealthDeltaFlashSnapshots(args: {
  presentationKey: string;
  healthPresentation: EndOfTurnHealthPresentationInput;
}): {
  my?: FleetAreaHealthDeltaFlashVm;
  opponent?: FleetAreaHealthDeltaFlashVm;
} {
  const { presentationKey, healthPresentation } = args;

  const canShowFleetAreaFlashes =
    healthPresentation.viewerRole === 'player' ||
    (
      healthPresentation.viewerRole === 'spectator' &&
      healthPresentation.spectatorHasTwoPlayers
    );

  if (healthPresentation.boardMode !== 'board' || !canShowFleetAreaFlashes) {
    return {};
  }

  return {
    my: buildFleetAreaHealthDeltaFlashSnapshot({
      presentationKey,
      health: healthPresentation.myHealth,
      maxHealth: healthPresentation.myMaxHealth,
      netDelta: healthPresentation.myLastTurnNet,
    }) ?? undefined,
    opponent: buildFleetAreaHealthDeltaFlashSnapshot({
      presentationKey,
      health: healthPresentation.opponentHealth,
      maxHealth: healthPresentation.opponentMaxHealth,
      netDelta: healthPresentation.opponentLastTurnNet,
    }) ?? undefined,
  };
}

export function useEndOfTurnPresentation(args: UseEndOfTurnPresentationArgs) {
  const {
    onReactDiagnostic,
    effectiveGameId,
    hasMatchingAuthoritativeGameId,
    phaseKey,
    turnNumber,
    isFinished,
    isBootstrapping,
    authoritativeHoldPhaseKey,
    authoritativeHoldReason,
    authoritativeHoldUntilMs,
    healthResolutionPresentationTrigger,
    thisTurnResolutionTrigger,
    resolvedHealthCandidate,
    resolvedHealthContinuityKey = null,
    resolvedHealthPendingTurnNumber,
    healthPresentation,
    leftRail,
    economyPresentation,
    fastModeEnabled = false,
    continueAuthoritativePhaseHold,
  } = args;
  const capturesRef = useRef<{ gameId: string | null; turns: Map<string, TurnPresentationCapture> }>({
    gameId: effectiveGameId, turns: new Map(),
  });
  if (capturesRef.current.gameId !== effectiveGameId) {
    capturesRef.current = { gameId: effectiveGameId, turns: new Map() };
  }
  function captureTurn(nextTurn: number, isTerminal: boolean, resolvedTurn: number | null): TurnPresentationCapture {
    const key = `${effectiveGameId}::${isTerminal ? 'terminal' : 'turn'}::${isTerminal ? resolvedTurn : nextTurn}`;
    const existing = capturesRef.current.turns.get(key);
    if (existing) return existing;
    const captured = Object.freeze({ key, gameId: effectiveGameId ?? '', turnNumber: nextTurn,
      resolvedTurnNumber: resolvedTurn, isTerminal, releasedAtMs: Date.now(), profile: fastModeEnabled ? FAST : NORMAL });
    capturesRef.current.turns.set(key, captured);
    return captured;
  }
  // Capture before the display's health controller can accept this identity on its first layout effect.
  const newerHealthCandidate = resolvedHealthCandidate && resolvedHealthCandidate.resolvedTurnNumber >
    Number(healthResolutionPresentationTrigger?.resolvedTurnKey ?? 0) ? resolvedHealthCandidate : null;
  const resolutionCapture = effectiveGameId && hasMatchingAuthoritativeGameId && !isBootstrapping
    ? newerHealthCandidate
      ? captureTurn(newerHealthCandidate.resolvedTurnNumber + (newerHealthCandidate.outcome.isTerminal ? 0 : 1),
          newerHealthCandidate.outcome.isTerminal, newerHealthCandidate.resolvedTurnNumber)
      : healthResolutionPresentationTrigger
      ? captureTurn(healthResolutionPresentationTrigger.displayTurnNumber, healthResolutionPresentationTrigger.isTerminalTurn,
          Number(healthResolutionPresentationTrigger.resolvedTurnKey))
      : resolvedHealthCandidate
        ? captureTurn(resolvedHealthCandidate.resolvedTurnNumber + (resolvedHealthCandidate.outcome.isTerminal ? 0 : 1),
            resolvedHealthCandidate.outcome.isTerminal, resolvedHealthCandidate.resolvedTurnNumber)
        : null
    : null;
  const [turnPresentation, setTurnPresentation] = useState<TurnPresentationCapture | null>(null);
  const [diceSoundSchedule, setDiceSoundSchedule] = useState<TurnDiceSoundSchedule | null>(null);
  const activeHealthCaptureRef = useRef<TurnPresentationCapture | null>(null);
  const economyPresentationKey =
    getTurnStartEconomyPresentationKey(economyPresentation);

  const phaseHoldContinuationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseHoldContinuationInFlightSignatureRef = useRef<string | null>(null);
  const phaseHoldContinuationCompletedSignatureRef = useRef<string | null>(null);
  const currentAuthoritativeHoldSignatureRef = useRef<string | null>(null);
  const healthResolutionOverlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnStartDicePresentationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turnStartDiceSettledTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSeenHealthResolutionOverlayHoldSignatureRef = useRef<string | null>(null);
  const lastSeenHealthResolutionTriggerSignatureRef = useRef<string | null>(null);
  const startedHealthPresentationIdentitiesRef = useRef<Set<string>>(new Set());
  const activeHealthResolutionOverlayPresentationKeyRef = useRef<string | null>(null);
  const pendingAuthoritativeLeftRailDiceRef = useRef<{
    value: 1 | 2 | 3 | 4 | 5 | 6;
    signature: string;
    turnNumber: number;
    modifiers: TurnStartDiceModifierPresentation;
  } | null>(null);
  const lastSeenAuthoritativeLeftRailDiceSignatureRef = useRef<string | null>(null);
  const lastPresentedLeftRailReleaseTurnRef = useRef<number | null>(null);
  const observedEligibleNoDiceSignatureRef = useRef(false);
  const scheduledTurnStartDicePresentationRef = useRef<{
    gameId: string;
    signature: string;
    turnNumber: number;
    value: 1 | 2 | 3 | 4 | 5 | 6;
    modifiers: TurnStartDiceModifierPresentation;
  } | null>(null);
  const activeTurnStartDicePresentationRef = useRef<{
    gameId: string;
    turnNumber: number;
    modifiers: TurnStartDiceModifierPresentation;
  } | null>(null);
  const scheduledTurnStartDiceSettledRef = useRef<{
    gameId: string;
    turnNumber: number;
  } | null>(null);
  const currentGameIdRef = useRef(effectiveGameId);
  const currentTurnNumberRef = useRef(turnNumber);
  const currentFinishedRef = useRef(isFinished);

  const [healthResolutionOverlay, setHealthResolutionOverlay] =
    useState<HealthResolutionPresentationVm | undefined>(undefined);
  const [thisTurnResolutionSnapshot, setThisTurnResolutionSnapshot] =
    useState<ThisTurnResolutionSnapshot | null>(null);
  const committedThisTurnResolutionSnapshotRef = useRef(thisTurnResolutionSnapshot);
  useLayoutEffect(() => {
    committedThisTurnResolutionSnapshotRef.current = thisTurnResolutionSnapshot;
  });
  const [resolvedHealthState, setResolvedHealthState] = useState(createResolvedHealthState);
  // Publish a complete capture on this commit, before dice publication can release
  // its source. The reducer still rejects captures arriving after that boundary.
  const presentedResolvedHealthState = transitionResolvedHealth(resolvedHealthState, {
    type: 'sync', continuityKey: resolvedHealthContinuityKey, candidate: resolvedHealthCandidate,
    observedResolvedTurnNumber: resolvedHealthPendingTurnNumber,
  });
  useLayoutEffect(() => {
    recordReactUpdateDiagnostic(args.onReactDiagnostic, 'resolution.health.sync.dispatch', () => ({
      unchanged: presentedResolvedHealthState === resolvedHealthState,
      resolvedTurn: resolvedHealthCandidate?.resolvedTurnNumber ?? null,
      pendingTurn: resolvedHealthPendingTurnNumber ?? null,
    }), { continuity: resolvedHealthContinuityKey, candidate: resolvedHealthCandidate,
      pendingTurn: resolvedHealthPendingTurnNumber });
    setResolvedHealthState((current) => transitionResolvedHealth(current, {
      type: 'sync', continuityKey: resolvedHealthContinuityKey, candidate: resolvedHealthCandidate,
      observedResolvedTurnNumber: resolvedHealthPendingTurnNumber,
    }));
  }, [resolvedHealthContinuityKey, resolvedHealthCandidate, resolvedHealthPendingTurnNumber]);
  const [fleetAreaHealthDeltaFlashes, setFleetAreaHealthDeltaFlashes] =
    useState<{
      my?: FleetAreaHealthDeltaFlashVm;
      opponent?: FleetAreaHealthDeltaFlashVm;
    }>({});
  const [healthDeltaPresentationKey, setHealthDeltaPresentationKey] = useState<string | undefined>(undefined);
  const [presentedLeftRailDiceValue, setPresentedLeftRailDiceValue] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [presentedChronoswarmRolls, setPresentedChronoswarmRolls] =
    useState<TurnStartDiceModifierPresentation['chronoswarmRolls']>([]);
  const [presentedCubeDiceValueByPlayerId, setPresentedCubeDiceValueByPlayerId] =
    useState<TurnStartDiceModifierPresentation['cubeDiceValueByPlayerId']>({});
  const [presentedLeftRailDiceAnimateSeq, setPresentedLeftRailDiceAnimateSeq] = useState(0);
  const [presentedChronoswarmAnimateSeq, setPresentedChronoswarmAnimateSeq] = useState(0);
  const [presentedCubeAnimateSeq, setPresentedCubeAnimateSeq] = useState(0);
  const [presentedTurnReleaseKey, setPresentedTurnReleaseKey] = useState(0);
  const [presentedTurnReleaseTurnNumber, setPresentedTurnReleaseTurnNumber] = useState<number | null>(null);
  const [presentedTurnDiceSettledKey, setPresentedTurnDiceSettledKey] = useState(0);
  const [presentedTurnDiceSettledTurnNumber, setPresentedTurnDiceSettledTurnNumber] = useState<number | null>(null);
  const [economyPresentationState, setEconomyPresentationState] =
    useState(() => createTurnStartEconomyPresentationState({
      gameId: effectiveGameId,
      turnNumber: economyPresentation == null ? null : turnNumber,
      economy: economyPresentation,
    }));

  const healthAuthoritativePhaseHold: AuthoritativePhaseHoldVm | null =
    effectiveGameId &&
    hasMatchingAuthoritativeGameId &&
    !isBootstrapping &&
    healthPresentation.boardMode === 'board' &&
    phaseKey === 'battle.end_of_turn_resolution' &&
    authoritativeHoldPhaseKey === 'battle.end_of_turn_resolution' &&
    authoritativeHoldReason === 'end_of_turn_health' &&
    typeof authoritativeHoldUntilMs === 'number'
      ? {
          phaseKey: authoritativeHoldPhaseKey,
          holdReason: authoritativeHoldReason,
          holdUntilMs: authoritativeHoldUntilMs,
          turnNumber,
          signature: buildPhaseHoldSignature({
            gameId: effectiveGameId,
            turnNumber,
            phaseKey: authoritativeHoldPhaseKey,
            holdReason: authoritativeHoldReason,
            holdUntilMs: authoritativeHoldUntilMs,
          }),
        }
      : null;
  const battleRevealAuthoritativePhaseHold: AuthoritativePhaseHoldVm | null =
    effectiveGameId &&
    hasMatchingAuthoritativeGameId &&
    !isBootstrapping &&
    healthPresentation.viewerRole === 'player' &&
    phaseKey === 'battle.reveal' &&
    authoritativeHoldPhaseKey === 'battle.reveal' &&
    authoritativeHoldReason === 'battle_reveal' &&
    typeof authoritativeHoldUntilMs === 'number'
      ? {
          phaseKey: authoritativeHoldPhaseKey,
          holdReason: authoritativeHoldReason,
          holdUntilMs: authoritativeHoldUntilMs,
          turnNumber,
          signature: buildPhaseHoldSignature({
            gameId: effectiveGameId,
            turnNumber,
            phaseKey: authoritativeHoldPhaseKey,
            holdReason: authoritativeHoldReason,
            holdUntilMs: authoritativeHoldUntilMs,
          }),
        }
      : null;
  const matchupIntroAuthoritativePhaseHold: AuthoritativePhaseHoldVm | null =
    effectiveGameId &&
    hasMatchingAuthoritativeGameId &&
    !isBootstrapping &&
    healthPresentation.viewerRole === 'player' &&
    phaseKey === 'setup.species_selection' &&
    authoritativeHoldPhaseKey === 'setup.species_selection' &&
    authoritativeHoldReason === 'matchup_intro' &&
    typeof authoritativeHoldUntilMs === 'number'
      ? {
          phaseKey: authoritativeHoldPhaseKey,
          holdReason: authoritativeHoldReason,
          holdUntilMs: authoritativeHoldUntilMs,
          turnNumber,
          signature: buildPhaseHoldSignature({
            gameId: effectiveGameId,
            turnNumber,
            phaseKey: authoritativeHoldPhaseKey,
            holdReason: authoritativeHoldReason,
            holdUntilMs: authoritativeHoldUntilMs,
          }),
        }
      : null;
  const authoritativePhaseHold =
    matchupIntroAuthoritativePhaseHold ??
    healthAuthoritativePhaseHold ??
    battleRevealAuthoritativePhaseHold;

  const healthAuthoritativeHoldActive = healthAuthoritativePhaseHold != null;
  const healthResolutionLockActive = healthAuthoritativeHoldActive;
  const turnStartFleetMaterialisationHoldActive =
    shouldHoldTurnStartFleetMaterialisation({
      isSameGame: currentGameIdRef.current === effectiveGameId,
      turnNumber,
      previouslyObservedTurnNumber: currentTurnNumberRef.current,
      releaseTurnNumber: presentedTurnReleaseTurnNumber,
      settledTurnNumber: presentedTurnDiceSettledTurnNumber,
    });
  currentGameIdRef.current = effectiveGameId;
  currentTurnNumberRef.current = turnNumber;
  currentFinishedRef.current = isFinished;
  currentAuthoritativeHoldSignatureRef.current = authoritativePhaseHold?.signature ?? null;

  function startHealthResolutionPresentation(
    presentationHealthInput: EndOfTurnHealthPresentationInput,
    resolvedTurnKey: string,
    displayTurnNumber: number,
    isTerminalTurn: boolean
  ): string | null {
    if (!effectiveGameId) {
      return null;
    }

    const resolvedTurnNumber = Number(resolvedTurnKey);
    if (!Number.isInteger(resolvedTurnNumber) || resolvedTurnNumber < 1) {
      return null;
    }

    const presentationKey = getHealthResolutionPresentationKey(
      effectiveGameId,
      resolvedTurnKey,
    );
    const capture = captureTurn(displayTurnNumber, isTerminalTurn, resolvedTurnNumber);
    const nextOverlay = buildHealthResolutionPresentationSnapshot({
      presentationKey,
      resolvedTurnNumber,
      displayTurnNumber,
      isTerminalTurn,
      healthPresentation: presentationHealthInput,
    });

    if (nextOverlay == null) {
      return null;
    }

    const nextFleetAreaHealthDeltaFlashes = buildFleetAreaHealthDeltaFlashSnapshots({
      presentationKey, healthPresentation: presentationHealthInput,
    });

    activeHealthResolutionOverlayPresentationKeyRef.current = presentationKey;
    activeHealthCaptureRef.current = capture;
    setTurnPresentation(capture);
    setHealthResolutionOverlay({ ...nextOverlay, timingProfile: capture.profile });
    setFleetAreaHealthDeltaFlashes(nextFleetAreaHealthDeltaFlashes);
    setHealthDeltaPresentationKey(presentationKey);
    clearTimer(healthResolutionOverlayTimerRef);
    healthResolutionOverlayTimerRef.current = setTimeout(() => {
      healthResolutionOverlayTimerRef.current = null;

      if (activeHealthResolutionOverlayPresentationKeyRef.current !== presentationKey) {
        return;
      }

      // Normal expiry, terminal Fast expiry, or R1's safety expiry if Fast never settles.
      activeHealthResolutionOverlayPresentationKeyRef.current = null;
      activeHealthCaptureRef.current = null;
      setHealthResolutionOverlay(undefined);
      if (capture.profile.mode === 'NORMAL') setFleetAreaHealthDeltaFlashes({});
    }, capture.profile.mode === 'FAST' && !isTerminalTurn
      ? Math.max(0, capture.releasedAtMs + NORMAL.healthCard.totalMs - Date.now())
      : capture.profile.healthCard.totalMs);

    return presentationKey;
  }

  function schedulePhaseHoldContinuationRetry(
    continuationArgs: ContinueAuthoritativePhaseHoldArgs,
    delayMs: number
  ): void {
    clearTimer(phaseHoldContinuationTimerRef);
    phaseHoldContinuationTimerRef.current = setTimeout(() => {
      phaseHoldContinuationTimerRef.current = null;
      void runPhaseHoldContinuation(continuationArgs);
    }, delayMs);
  }

  async function runPhaseHoldContinuation(
    continuationArgs: ContinueAuthoritativePhaseHoldArgs
  ): Promise<void> {
    const { holdSignature, holdUntilMs } = continuationArgs;

    if (
      currentAuthoritativeHoldSignatureRef.current !== holdSignature ||
      phaseHoldContinuationCompletedSignatureRef.current === holdSignature ||
      phaseHoldContinuationInFlightSignatureRef.current === holdSignature
    ) {
      return;
    }

    phaseHoldContinuationInFlightSignatureRef.current = holdSignature;

    try {
      const outcome = await continueAuthoritativePhaseHold(continuationArgs);
      phaseHoldContinuationInFlightSignatureRef.current = null;

      if (currentAuthoritativeHoldSignatureRef.current !== holdSignature) {
        return;
      }

      if (outcome === 'released') {
        phaseHoldContinuationCompletedSignatureRef.current = holdSignature;
        return;
      }

      schedulePhaseHoldContinuationRetry(
        continuationArgs,
        outcome === 'still_holding'
          ? Math.max(150, holdUntilMs - Date.now() + 50)
          : 400
      );
    } catch {
      phaseHoldContinuationInFlightSignatureRef.current = null;

      if (currentAuthoritativeHoldSignatureRef.current !== holdSignature) {
        return;
      }

      schedulePhaseHoldContinuationRetry(continuationArgs, 400);
    }
  }

  useEffect(() => {
    clearTimer(phaseHoldContinuationTimerRef);
    clearTimer(healthResolutionOverlayTimerRef);
    clearTimer(turnStartDicePresentationTimerRef);
    clearTimer(turnStartDiceSettledTimerRef);
    setHealthResolutionOverlay(undefined);
    setThisTurnResolutionSnapshot((current) =>
      transitionThisTurnResolutionSnapshot(current, { type: 'game_changed' })
    );
    setFleetAreaHealthDeltaFlashes({});
    setHealthDeltaPresentationKey(undefined);
    setTurnPresentation(null);
    setDiceSoundSchedule(null);
    activeHealthCaptureRef.current = null;
    setPresentedLeftRailDiceValue(1);
    setPresentedChronoswarmRolls([]);
    setPresentedCubeDiceValueByPlayerId({});
    setPresentedLeftRailDiceAnimateSeq(0);
    setPresentedChronoswarmAnimateSeq(0);
    setPresentedCubeAnimateSeq(0);
    setPresentedTurnReleaseKey(0);
    setPresentedTurnReleaseTurnNumber(null);
    setPresentedTurnDiceSettledKey(0);
    setPresentedTurnDiceSettledTurnNumber(null);
    setEconomyPresentationState(createTurnStartEconomyPresentationState({
      gameId: effectiveGameId,
      turnNumber: economyPresentation == null ? null : turnNumber,
      economy: economyPresentation,
    }));
    phaseHoldContinuationInFlightSignatureRef.current = null;
    phaseHoldContinuationCompletedSignatureRef.current = null;
    currentAuthoritativeHoldSignatureRef.current = null;
    lastSeenHealthResolutionOverlayHoldSignatureRef.current = null;
    lastSeenHealthResolutionTriggerSignatureRef.current = null;
    startedHealthPresentationIdentitiesRef.current.clear();
    activeHealthResolutionOverlayPresentationKeyRef.current = null;
    pendingAuthoritativeLeftRailDiceRef.current = null;
    lastSeenAuthoritativeLeftRailDiceSignatureRef.current = null;
    lastPresentedLeftRailReleaseTurnRef.current = null;
    observedEligibleNoDiceSignatureRef.current = false;
    scheduledTurnStartDicePresentationRef.current = null;
    activeTurnStartDicePresentationRef.current = null;
    scheduledTurnStartDiceSettledRef.current = null;
  }, [effectiveGameId]);

  useLayoutEffect(() => {
    if (
      !thisTurnResolutionTrigger ||
      !effectiveGameId ||
      thisTurnResolutionTrigger.gameId !== effectiveGameId
    ) {
      return;
    }
    recordReactUpdateDiagnostic(args.onReactDiagnostic, 'resolution.snapshot.capture.dispatch', () => ({
      equivalent: JSON.stringify(thisTurnResolutionSnapshot) === JSON.stringify(thisTurnResolutionTrigger),
      resolvedTurn: thisTurnResolutionTrigger.resolvedTurnNumber,
    }), { gameId: effectiveGameId, trigger: thisTurnResolutionTrigger });
    // Guard before scheduling equivalent work, without making publication-driven
    // snapshot release retrigger capture of an unchanged stored trigger.
    if (JSON.stringify(committedThisTurnResolutionSnapshotRef.current) === JSON.stringify(thisTurnResolutionTrigger)) return;
    setThisTurnResolutionSnapshot((current) => {
      if (JSON.stringify(current) === JSON.stringify(thisTurnResolutionTrigger)) {
        return current;
      }
      return transitionThisTurnResolutionSnapshot(current, {
        type: 'capture',
        snapshot: thisTurnResolutionTrigger,
      });
    });
  }, [effectiveGameId, thisTurnResolutionTrigger]);

  useLayoutEffect(() => {
    setEconomyPresentationState((current) =>
      syncTurnStartEconomyPresentation(current, {
        gameId: effectiveGameId,
        turnNumber: economyPresentation == null ? null : turnNumber,
        economy: economyPresentation,
      })
    );
  }, [effectiveGameId, economyPresentationKey, turnNumber]);

  useEffect(() => {
    return () => {
      clearTimer(phaseHoldContinuationTimerRef);
      clearTimer(healthResolutionOverlayTimerRef);
      clearTimer(turnStartDicePresentationTimerRef);
      clearTimer(turnStartDiceSettledTimerRef);
      scheduledTurnStartDicePresentationRef.current = null;
      scheduledTurnStartDiceSettledRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (!healthResolutionPresentationTrigger) {
      return;
    }

    const triggerSignature = healthResolutionPresentationTrigger.signature;
    if (lastSeenHealthResolutionTriggerSignatureRef.current === triggerSignature) {
      return;
    }

    if (!effectiveGameId) {
      return;
    }

    const resolvedTurnKey = healthResolutionPresentationTrigger.resolvedTurnKey;
    const presentationIdentity = `${effectiveGameId}::${resolvedTurnKey}`;
    if (startedHealthPresentationIdentitiesRef.current.has(presentationIdentity)) {
      lastSeenHealthResolutionTriggerSignatureRef.current = triggerSignature;
      return;
    }

    const presentationKey = startHealthResolutionPresentation(
      healthResolutionPresentationTrigger.healthPresentation,
      resolvedTurnKey,
      healthResolutionPresentationTrigger.displayTurnNumber,
      healthResolutionPresentationTrigger.isTerminalTurn
    );
    if (presentationKey == null) {
      return;
    }

    startedHealthPresentationIdentitiesRef.current.add(presentationIdentity);
    lastSeenHealthResolutionTriggerSignatureRef.current = triggerSignature;
  }, [
    healthResolutionPresentationTrigger,
    effectiveGameId,
  ]);

  useEffect(() => {
    if (!healthAuthoritativePhaseHold) {
      return;
    }

    const holdSignature = healthAuthoritativePhaseHold.signature;
    if (lastSeenHealthResolutionOverlayHoldSignatureRef.current === holdSignature) {
      return;
    }

    if (!effectiveGameId) {
      return;
    }

    const resolvedTurnKey = String(healthAuthoritativePhaseHold.turnNumber);
    const presentationIdentity = `${effectiveGameId}::${resolvedTurnKey}`;
    if (startedHealthPresentationIdentitiesRef.current.has(presentationIdentity)) {
      lastSeenHealthResolutionOverlayHoldSignatureRef.current = holdSignature;
      return;
    }

    // Current servers clear this legacy hold during end-of-turn auto-advance. If
    // an older persisted game still supplies it, the held state is a
    // pre-transition snapshot: terminal games stay on the resolved turn while
    // non-terminal games are advancing into the next turn.
    const legacyDisplayTurnNumber = isFinished
      ? healthAuthoritativePhaseHold.turnNumber
      : healthAuthoritativePhaseHold.turnNumber + 1;
    const presentationKey = startHealthResolutionPresentation(
      healthPresentation,
      resolvedTurnKey,
      legacyDisplayTurnNumber,
      isFinished
    );
    if (presentationKey == null) {
      return;
    }

    startedHealthPresentationIdentitiesRef.current.add(presentationIdentity);
    lastSeenHealthResolutionOverlayHoldSignatureRef.current = holdSignature;
  }, [
    healthAuthoritativePhaseHold?.signature,
    effectiveGameId,
    isFinished,
    healthPresentation.boardMode,
    healthPresentation.viewerRole,
    healthPresentation.meName,
    healthPresentation.opponentName,
    healthPresentation.myHealth,
    healthPresentation.opponentHealth,
    healthPresentation.myMaxHealth,
    healthPresentation.opponentMaxHealth,
    healthPresentation.hasExplicitProjectedMaxHealth,
    healthPresentation.myLastTurnNet,
    healthPresentation.opponentLastTurnNet,
    healthPresentation.spectatorHasTwoPlayers,
    healthPresentation.spectatorLeftName,
    healthPresentation.spectatorRightName,
    healthPresentation.spectatorLeftNet,
    healthPresentation.spectatorRightNet,
    turnNumber,
  ]);

  function releasePresentedTurn(nextTurnNumber: number): void {
    setTurnPresentation(captureTurn(nextTurnNumber, false, nextTurnNumber === 1 ? null : nextTurnNumber - 1));
    recordReactUpdateDiagnostic(args.onReactDiagnostic, 'resolution.turn.release.dispatch', () => ({
      publishedTurn: nextTurnNumber,
    }));
    setPresentedTurnReleaseTurnNumber(nextTurnNumber);
    setPresentedTurnReleaseKey((previousKey) => previousKey + 1);
  }

  function releasePresentedTurnStartDice(args: {
    gameId: string;
    turnNumber: number;
    value: 1 | 2 | 3 | 4 | 5 | 6;
    modifiers: TurnStartDiceModifierPresentation;
    animateMainDie: boolean;
    animateChronoswarmDice: boolean;
    animateCubeDice: boolean;
  }): void {
    const {
      gameId,
      turnNumber: publishedTurnNumber,
      value,
      modifiers,
      animateMainDie,
      animateChronoswarmDice,
      animateCubeDice,
    } = args;
    recordReactUpdateDiagnostic(onReactDiagnostic, 'resolution.dice.publish.dispatch', () => ({
      publishedTurn: publishedTurnNumber, value, animateMainDie, animateChronoswarmDice, animateCubeDice,
    }));
    setPresentedLeftRailDiceValue(value);
    setPresentedChronoswarmRolls(modifiers.chronoswarmRolls);
    setPresentedCubeDiceValueByPlayerId(modifiers.cubeDiceValueByPlayerId);
    if (animateMainDie) {
      setPresentedLeftRailDiceAnimateSeq((prev) => prev + 1);
    }
    if (animateChronoswarmDice && modifiers.chronoswarmRolls.length > 0) {
      setPresentedChronoswarmAnimateSeq((prev) => prev + 1);
    }
    if (animateCubeDice && Object.keys(modifiers.cubeDiceValueByPlayerId).length > 0) {
      setPresentedCubeAnimateSeq((prev) => prev + 1);
    }
    setThisTurnResolutionSnapshot((current) =>
      transitionThisTurnResolutionSnapshot(current, {
        type: 'turn_start_published',
        gameId,
        turnNumber: publishedTurnNumber,
      })
    );
    // N+1 DTO arrival does not release N. Use the same publication seam as Phase 18.
    setResolvedHealthState((current) => transitionResolvedHealth(current, {
      type: 'turn_start_published', continuityKey: resolvedHealthContinuityKey,
      gameId, turnNumber: publishedTurnNumber,
    }));
  }

  function schedulePresentedTurnStartDiceSettled(args: {
    gameId: string;
    turnNumber: number;
    capture: TurnPresentationCapture;
  }): void {
    clearTimer(turnStartDiceSettledTimerRef);
    const identity = { gameId: args.gameId, turnNumber: args.turnNumber };
    scheduledTurnStartDiceSettledRef.current = identity;
    turnStartDiceSettledTimerRef.current = setTimeout(() => {
      turnStartDiceSettledTimerRef.current = null;

      if (
        scheduledTurnStartDiceSettledRef.current !== identity ||
        currentGameIdRef.current !== identity.gameId ||
        currentTurnNumberRef.current !== identity.turnNumber ||
        currentFinishedRef.current
      ) {
        return;
      }

      scheduledTurnStartDiceSettledRef.current = null;
      const activePresentation = activeTurnStartDicePresentationRef.current;
      if (
        activePresentation?.gameId === identity.gameId &&
        activePresentation.turnNumber === identity.turnNumber
      ) {
        setPresentedChronoswarmRolls(activePresentation.modifiers.chronoswarmRolls);
        setPresentedCubeDiceValueByPlayerId(
          activePresentation.modifiers.cubeDiceValueByPlayerId
        );
        activeTurnStartDicePresentationRef.current = null;
      }
      setEconomyPresentationState((current) =>
        settleTurnStartEconomyPresentation(current, identity.turnNumber)
      );
      // One release owns Fast's card, Drawing gates, materialisation and deferred economy.
      if (args.capture.profile.mode === 'FAST' && activeHealthCaptureRef.current?.key === args.capture.key) {
        clearTimer(healthResolutionOverlayTimerRef);
        activeHealthCaptureRef.current = null;
        activeHealthResolutionOverlayPresentationKeyRef.current = null;
        setHealthResolutionOverlay(undefined);
      }
      setPresentedTurnDiceSettledTurnNumber(identity.turnNumber);
      setPresentedTurnDiceSettledKey((previousKey) => previousKey + 1);
    }, args.capture.profile.diceRollMs);
  }

  function schedulePresentedTurnStartDice(args: {
    gameId: string;
    value: 1 | 2 | 3 | 4 | 5 | 6;
    signature: string;
    turnNumber: number;
    modifiers: TurnStartDiceModifierPresentation;
  }): void {
    clearTimer(turnStartDicePresentationTimerRef);
    clearTimer(turnStartDiceSettledTimerRef);
    scheduledTurnStartDiceSettledRef.current = null;
    activeTurnStartDicePresentationRef.current = null;
    const identity = {
      gameId: args.gameId,
      signature: args.signature,
      turnNumber: args.turnNumber,
      value: args.value,
      modifiers: args.modifiers,
    };
    const capture = captureTurn(args.turnNumber, false, args.turnNumber === 1 ? null : args.turnNumber - 1);
    const delayMs = capture.profile.mode === 'FAST'
      ? Math.max(0, capture.releasedAtMs + capture.profile.diceStartDelayMs - Date.now())
      : capture.profile.diceStartDelayMs;
    const rollAtMs = Date.now() + delayMs;
    if (capture.profile.mode === 'FAST') setDiceSoundSchedule({ key: capture.key,
      cueAtMs: rollAtMs - capture.profile.diceSoundLeadMs, rollAtMs,
      settledAtMs: rollAtMs + capture.profile.diceRollMs });
    else setDiceSoundSchedule(null);
    scheduledTurnStartDicePresentationRef.current = identity;
    turnStartDicePresentationTimerRef.current = setTimeout(() => {
      turnStartDicePresentationTimerRef.current = null;

      if (
        scheduledTurnStartDicePresentationRef.current !== identity ||
        currentGameIdRef.current !== identity.gameId ||
        currentTurnNumberRef.current !== identity.turnNumber ||
        currentFinishedRef.current ||
        lastSeenAuthoritativeLeftRailDiceSignatureRef.current !== identity.signature
      ) {
        return;
      }

      scheduledTurnStartDicePresentationRef.current = null;
      activeTurnStartDicePresentationRef.current = {
        gameId: identity.gameId,
        turnNumber: identity.turnNumber,
        modifiers: identity.modifiers,
      };
      releasePresentedTurnStartDice({
        gameId: identity.gameId,
        turnNumber: identity.turnNumber,
        value: identity.value,
        modifiers: identity.modifiers,
        animateMainDie: true,
        animateChronoswarmDice: true,
        animateCubeDice: true,
      });
      if (capture.profile.mode === 'FAST') setDiceSoundSchedule((current) => current?.key === capture.key
        ? { ...current, rollAtMs: Date.now(), settledAtMs: Date.now() + capture.profile.diceRollMs } : current);
      schedulePresentedTurnStartDiceSettled({
        gameId: identity.gameId,
        turnNumber: identity.turnNumber,
        capture,
      });
    }, delayMs);
  }

  function releasePresentedLeftRailTurn(args: {
    gameId: string;
    value: 1 | 2 | 3 | 4 | 5 | 6;
    signature: string;
    turnNumber: number;
    modifiers: TurnStartDiceModifierPresentation;
    animateMainDie: boolean;
    forceTurnStartPresentation?: boolean;
  }): void {
    const {
      gameId,
      value,
      signature,
      turnNumber: nextTurnNumber,
      modifiers,
      animateMainDie,
      forceTurnStartPresentation = false,
    } = args;
    const previousPresentedTurn = lastPresentedLeftRailReleaseTurnRef.current;

    if (!animateMainDie) {
      releasePresentedTurnStartDice({
        gameId,
        turnNumber: nextTurnNumber,
        value,
        modifiers,
        animateMainDie: false,
        animateChronoswarmDice: false,
        animateCubeDice: false,
      });
      setPresentedTurnDiceSettledTurnNumber(nextTurnNumber);
      lastPresentedLeftRailReleaseTurnRef.current = nextTurnNumber;
      return;
    }

    if (previousPresentedTurn != null && nextTurnNumber < previousPresentedTurn) {
      return;
    }

    const isLaterTurnTransition =
      previousPresentedTurn != null && nextTurnNumber > previousPresentedTurn;
    lastPresentedLeftRailReleaseTurnRef.current = nextTurnNumber;

    if (!isLaterTurnTransition && !forceTurnStartPresentation) {
      releasePresentedTurnStartDice({
        gameId,
        turnNumber: nextTurnNumber,
        value,
        modifiers,
        animateMainDie: true,
        animateChronoswarmDice: false,
        animateCubeDice: false,
      });
      return;
    }

    releasePresentedTurn(nextTurnNumber);
    setPresentedTurnDiceSettledTurnNumber(null);
    const heldModifiers = holdTurnStartDiceModifierPresentation({
      presented: {
        chronoswarmRolls: presentedChronoswarmRolls,
        cubeDiceValueByPlayerId: presentedCubeDiceValueByPlayerId,
      },
      authoritative: modifiers,
    });
    setPresentedChronoswarmRolls(heldModifiers.chronoswarmRolls);
    setPresentedCubeDiceValueByPlayerId(heldModifiers.cubeDiceValueByPlayerId);
    schedulePresentedTurnStartDice({
      gameId,
      value,
      signature,
      turnNumber: nextTurnNumber,
      modifiers,
    });
  }

  useLayoutEffect(() => {
    const canObserveAuthoritativeDice =
      !!effectiveGameId &&
      hasMatchingAuthoritativeGameId &&
      !isBootstrapping &&
      !isFinished;

    if (
      canObserveAuthoritativeDice &&
      phaseKey === 'setup.species_selection' &&
      !leftRail.authoritativeDiceSignature
    ) {
      observedEligibleNoDiceSignatureRef.current = true;
    }

    if (
      !canObserveAuthoritativeDice ||
      !leftRail.authoritativeDiceSignature
    ) {
      clearTimer(turnStartDicePresentationTimerRef);
      clearTimer(turnStartDiceSettledTimerRef);
      scheduledTurnStartDicePresentationRef.current = null;
      scheduledTurnStartDiceSettledRef.current = null;
      activeTurnStartDicePresentationRef.current = null;
      setDiceSoundSchedule((current) => current === null ? current : null);
      return;
    }

    const modifiers = normalizeTurnStartDiceModifierPresentation({
      chronoswarmRolls: leftRail.authoritativeChronoswarmRolls,
      cubeDiceValueByPlayerId: leftRail.authoritativeCubeDiceValueByPlayerId,
    });
    const nextSnapshot = {
      value: leftRail.authoritativeDiceValue,
      signature: leftRail.authoritativeDiceSignature,
      turnNumber,
      modifiers,
    } as const;

    if (lastSeenAuthoritativeLeftRailDiceSignatureRef.current == null) {
      lastSeenAuthoritativeLeftRailDiceSignatureRef.current = leftRail.authoritativeDiceSignature;
      pendingAuthoritativeLeftRailDiceRef.current = null;
      const firstSignatureDisposition = classifyFirstTurnDiceSignature({
        observedEligibleNoSignature: observedEligibleNoDiceSignatureRef.current,
      });
      observedEligibleNoDiceSignatureRef.current = false;
      releasePresentedLeftRailTurn({
        gameId: effectiveGameId,
        value: leftRail.authoritativeDiceValue,
        signature: leftRail.authoritativeDiceSignature,
        turnNumber,
        modifiers,
        animateMainDie: firstSignatureDisposition === 'present_roll',
        forceTurnStartPresentation: firstSignatureDisposition === 'present_roll',
      });
      return;
    }

    const scheduledTurnStartDice = scheduledTurnStartDicePresentationRef.current;
    if (
      scheduledTurnStartDice?.gameId === effectiveGameId &&
      scheduledTurnStartDice.turnNumber === turnNumber
    ) {
      scheduledTurnStartDice.signature = nextSnapshot.signature;
      scheduledTurnStartDice.value = nextSnapshot.value;
      scheduledTurnStartDice.modifiers = nextSnapshot.modifiers;
      lastSeenAuthoritativeLeftRailDiceSignatureRef.current =
        leftRail.authoritativeDiceSignature;
      pendingAuthoritativeLeftRailDiceRef.current = null;
      return;
    }

    const activeTurnStartDice = activeTurnStartDicePresentationRef.current;
    if (
      activeTurnStartDice?.gameId === effectiveGameId &&
      activeTurnStartDice.turnNumber === turnNumber
    ) {
      activeTurnStartDice.modifiers = nextSnapshot.modifiers;
      return;
    }

    const pendingTurnStartDice = pendingAuthoritativeLeftRailDiceRef.current;
    if (pendingTurnStartDice?.turnNumber === turnNumber) {
      pendingTurnStartDice.value = nextSnapshot.value;
      pendingTurnStartDice.signature = nextSnapshot.signature;
      pendingTurnStartDice.modifiers = nextSnapshot.modifiers;
      return;
    }

    if (lastSeenAuthoritativeLeftRailDiceSignatureRef.current === leftRail.authoritativeDiceSignature) {
      setPresentedChronoswarmRolls(nextSnapshot.modifiers.chronoswarmRolls);
      setPresentedCubeDiceValueByPlayerId(
        nextSnapshot.modifiers.cubeDiceValueByPlayerId
      );
      return;
    }

    lastSeenAuthoritativeLeftRailDiceSignatureRef.current = leftRail.authoritativeDiceSignature;

    clearTimer(turnStartDicePresentationTimerRef);
    scheduledTurnStartDicePresentationRef.current = null;

    if (healthAuthoritativeHoldActive) {
      pendingAuthoritativeLeftRailDiceRef.current = nextSnapshot;
      return;
    }

    pendingAuthoritativeLeftRailDiceRef.current = null;
    releasePresentedLeftRailTurn({
      gameId: effectiveGameId,
      value: nextSnapshot.value,
      signature: nextSnapshot.signature,
      turnNumber: nextSnapshot.turnNumber,
      modifiers: nextSnapshot.modifiers,
      animateMainDie: true,
    });
  }, [
    effectiveGameId,
    hasMatchingAuthoritativeGameId,
    healthAuthoritativeHoldActive,
    isBootstrapping,
    isFinished,
    leftRail.authoritativeDiceSignature,
    leftRail.authoritativeDiceValue,
    leftRail.authoritativeChronoswarmRolls,
    leftRail.authoritativeCubeDiceValueByPlayerId,
    turnNumber,
  ]);

  useLayoutEffect(() => {
    if (healthAuthoritativeHoldActive || !effectiveGameId || isFinished) {
      return;
    }

    const pendingSnapshot = pendingAuthoritativeLeftRailDiceRef.current;
    if (pendingSnapshot == null) {
      return;
    }

    pendingAuthoritativeLeftRailDiceRef.current = null;
    releasePresentedLeftRailTurn({
      gameId: effectiveGameId,
      value: pendingSnapshot.value,
      signature: pendingSnapshot.signature,
      turnNumber: pendingSnapshot.turnNumber,
      modifiers: pendingSnapshot.modifiers,
      animateMainDie: true,
    });
  }, [effectiveGameId, healthAuthoritativeHoldActive, isFinished]);

  useEffect(() => {
    clearTimer(phaseHoldContinuationTimerRef);

    if (!authoritativePhaseHold) {
      return;
    }

    const holdSignature = authoritativePhaseHold.signature;
    if (
      phaseHoldContinuationCompletedSignatureRef.current === holdSignature ||
      phaseHoldContinuationInFlightSignatureRef.current === holdSignature
    ) {
      return;
    }

    const delayMs = Math.max(0, authoritativePhaseHold.holdUntilMs - Date.now() + 50);
    phaseHoldContinuationTimerRef.current = setTimeout(() => {
      phaseHoldContinuationTimerRef.current = null;
      void runPhaseHoldContinuation({
        holdSignature,
        holdUntilMs: authoritativePhaseHold.holdUntilMs,
        holdTurnNumber: authoritativePhaseHold.turnNumber,
      });
    }, delayMs);

    return () => {
      clearTimer(phaseHoldContinuationTimerRef);
    };
  }, [
    authoritativePhaseHold?.holdUntilMs,
    authoritativePhaseHold?.signature,
    authoritativePhaseHold?.turnNumber,
    continueAuthoritativePhaseHold,
  ]);

  return {
    turnPresentation,
    resolutionPresentation: resolutionCapture,
    diceSoundSchedule,
    diceRollDurationMs: turnPresentation?.profile.diceRollMs ?? NORMAL.diceRollMs,
    healthResolutionLockActive,
    resolvedHealthSnapshot: presentedResolvedHealthState.snapshot,
    thisTurnResolutionSnapshot,
    healthResolutionOverlay,
    myFleetHealthDeltaFlash: fleetAreaHealthDeltaFlashes.my,
    opponentFleetHealthDeltaFlash: fleetAreaHealthDeltaFlashes.opponent,
    healthDeltaPresentationKey,
    leftRailDiceValue: presentedLeftRailDiceValue,
    presentedChronoswarmRolls,
    presentedCubeDiceValueByPlayerId,
    leftRailDiceAnimateKey: presentedLeftRailDiceAnimateSeq,
    leftRailChronoswarmAnimateKey: presentedChronoswarmAnimateSeq,
    leftRailCubeAnimateKey: presentedCubeAnimateSeq,
    turnStartFleetMaterialisationHoldActive,
    presentedTurnReleaseKey,
    presentedTurnReleaseTurnNumber,
    presentedTurnDiceSettledKey,
    presentedTurnDiceSettledTurnNumber,
    presentedEconomy: economyPresentationState.presented,
  };
}
