/**
 * VIEW-MODEL CONSTRUCTION
 * 
 * Maps game state and derived values into the GameSessionViewModel.
 */

import type { ActionPanelId } from '../../display/actionPanel/ActionPanelRegistry';
import type { SpeciesId } from '../../../components/ui/primitives/buttons/SpeciesCardButton';
import type { ShipDefId } from '../../types/ShipTypes.engine';
import type { ShipChoiceGroupSpec, ShipChoicesPanelGroup } from '../../types/ShipChoiceTypes';
import type {
  ActionPanelTabVm,
  BattleLogHistoryResponse,
  BoardViewModel,
  BuildDrawingActionFamily,
  EvolverChoiceId,
  FleetAreaHealthDeltaFlashVm,
  GameSessionViewModel,
  GameSessionChatEntry,
  HealthResolutionPresentationVm,
  HudStatusTone,
  LeftRailDiceManipulationSlotViewModel,
  PublicTurnPhaseProgress,
  ReadyUxState,
  ThisTurnPresentationVm,
} from './types';
import {
  formatCountedShipChoiceHeading,
  getShipChoicePanelSpec,
} from '../../display/actionPanel/panels/ShipChoiceRegistry';
import { mapBattleLogTurns } from './battleLog';
import { deriveGameStatsViewModel } from './gameStats';
import { deriveMobileDiceModifierSlots } from './mobileDiceModifierSlots';
import {
  getAllocatedTargetIdsForRenderableAction,
  getRenderableActionChoiceIds,
  getRenderableActionRequiredTargetCount,
  getRenderableServerChoiceActions,
  isRenderableTargetedAction,
  isRenderableTargetedActionComplete,
} from './availableActions';
import type { CentaurChargeSubTabId } from './types';
import { deriveCubeDiceChoicePanelVm } from './cubeDiceChoice';
import type { DrawingStage } from './drawingPrelude';
import { derivePhasePresentation } from './phaseLabels';
import { deriveTurnPhaseVm } from './turnPhases';
import { deriveBuildDrawingReadyNote } from './clienteffects/turnStartPresentationGates';
import { mapChatEntryToLeftRailMessage } from './chatEntries';

function getNamedGroupHeading(
  phaseKey: string,
  heading: string,
  gameData: any
): string {
  const knoRerollPassIndex = gameData?.turnData?.knoRerollPassIndex;
  if (
    phaseKey === 'build.dice_roll' &&
    heading === 'Ark of Knowledge' &&
    (knoRerollPassIndex === 1 || knoRerollPassIndex === 2 || knoRerollPassIndex === 3)
  ) {
    return `Ark of Knowledge ${knoRerollPassIndex}`;
  }

  return heading;
}

function getTargetedActionButtons(args: {
  buttons: ShipChoiceGroupSpec['buttons'];
  action: any;
  sourceInstanceId: string;
  selectedChoiceIdBySourceInstanceId: Record<string, string>;
  allocatedDestroyTargetIdsBySourceInstanceId: Record<string, string[]>;
  allocatedDestroyTargetIdBySourceInstanceId: Record<string, string>;
}) {
  const {
    buttons,
    action,
    sourceInstanceId,
    selectedChoiceIdBySourceInstanceId,
    allocatedDestroyTargetIdsBySourceInstanceId,
    allocatedDestroyTargetIdBySourceInstanceId,
  } = args;

  if (!isRenderableTargetedAction(action)) {
    return buttons;
  }

  const selectedChoiceId = selectedChoiceIdBySourceInstanceId[sourceInstanceId];
  const hasAllocatedTarget =
    getAllocatedTargetIdsForRenderableAction(
      action,
      allocatedDestroyTargetIdsBySourceInstanceId,
      allocatedDestroyTargetIdBySourceInstanceId
    ).length === getRenderableActionRequiredTargetCount(action);

  return buttons.map((button) => {
    if (button.choiceId == null || button.choiceId !== selectedChoiceId) {
      return button;
    }

    if (button.requiresTargeting !== true) {
      return button;
    }

    return {
      ...button,
      instructionText: hasAllocatedTarget
        ? action.kind === 'paired_destroy_target'
          ? 'Will destroy both selected ships.'
          : 'Will destroy selected ship.'
        : button.instructionText,
    };
  });
}

function getProjectedChoiceAmount(
  action: { choices?: Array<{ choiceId?: string; projectedAmount?: number }> },
  choiceId: string
): number | null {
  if (!Array.isArray(action?.choices)) return null;

  const match = action.choices.find((choice) => choice?.choiceId === choiceId);
  const projectedAmount = match?.projectedAmount;

  if (typeof projectedAmount !== 'number' || !Number.isInteger(projectedAmount)) {
    return null;
  }

  return projectedAmount;
}

function getProjectedActionButtons(args: {
  buttons: ShipChoiceGroupSpec['buttons'];
  action: any;
  shipDefId: ShipDefId;
}) {
  const { buttons, action, shipDefId } = args;

  if (shipDefId !== 'FAM') {
    return buttons;
  }

  return buttons.map((button) => {
    if (button.choiceId !== 'damage' && button.choiceId !== 'heal') {
      return button;
    }

    const projectedAmount = getProjectedChoiceAmount(action, button.choiceId);
    if (projectedAmount == null) {
      return button;
    }

    return {
      ...button,
      label: button.choiceId === 'damage'
        ? `Deal ${projectedAmount} Damage`
        : `Heal ${projectedAmount}`,
    };
  });
}

export function mapGameSessionVm(args: {
  isBootstrapping: boolean;
  viewer: GameSessionViewModel['viewer'];
  matchupIntro: GameSessionViewModel['matchupIntro'];
  missionChallenge: GameSessionViewModel['missionChallenge'];
  winStreak: GameSessionViewModel['winStreak'];

  me: any;
  opponent: any;
  displayLeftPlayer: any;
  displayRightPlayer: any;
  displayLeftSpeciesLabel: string;
  displayRightSpeciesLabel: string;
  displayLeftSpeciesId: SpeciesId | null;
  displayRightSpeciesId: SpeciesId | null;

  p1HasJoined: boolean;
  p2HasJoined: boolean;

  p1IsReady: boolean;
  p2IsReady: boolean;
  
  p1ClockFormatted: string;
  p2ClockFormatted: string;
  clockIncrementSeconds: number | null;
  clockIncrementScopeKey: string | null;
  clockIncrementTurnNumber: number | null;

  p1StatusText?: string;
  p2StatusText?: string;

  p1StatusTone: HudStatusTone;
  p2StatusTone: HudStatusTone;

  turnNumber: number;
  phaseKey: string;
  phaseIcon: 'build' | 'battle';
  turnPhaseProgress: PublicTurnPhaseProgress | null;

  effectiveGameId: string | null;
  allPlayers: any[];

  activePanelId: ActionPanelId;
  tabs: ActionPanelTabVm[];
  buildCatalogue: GameSessionViewModel['actionPanel']['buildCatalogue'];
  drawingStage: DrawingStage;

  board: BoardViewModel;
  healthResolutionLockActive: boolean;
  healthResolutionPresentationActive: boolean;
  terminalHealthBarPresentationPending?: boolean;
  terminalShipEffectPresentationPending?: boolean;
  healthResolutionOverlay?: HealthResolutionPresentationVm;
  myFleetHealthDeltaFlash?: FleetAreaHealthDeltaFlashVm;
  opponentFleetHealthDeltaFlash?: FleetAreaHealthDeltaFlashVm;
  healthDeltaPresentationKey?: string;

  readyEnabled: boolean;
  readyDisabledReason: string | null;
  resumeSyncLocked: boolean;
  currentTurnDicePresentationSettled: boolean;

  battleLogHistory: BattleLogHistoryResponse | null;
  thisTurn: ThisTurnPresentationVm | null;
  presentedThisTurnStats: ThisTurnPresentationVm | null;

  getMajorPhaseLabel: (phaseKey: string) => string;
  getSubphaseLabelFromPhaseKey: (phaseKey: string) => string;
  
  chatEntries: GameSessionChatEntry[];
  controllersByPlayerId?: Record<string, { kind?: string; chosenPlanId?: string; difficulty?: string }>;

  // New params for menu/end-of-game panels
  isFinished: boolean;
  winnerPlayerId: string | null;
  resultReason:
    | 'decisive'
    | 'narrow'
    | 'mutual_destruction'
    | 'resignation'
    | 'timeout'
    | 'timeout_draw'
    | 'agreement'
    | null;
  
  // Ready UX state (SENDING/WAITING labels)
  readyUx: ReadyUxState;
  canUndoActions?: boolean;
  drawingSubmitInFlight?: boolean;
  
  // Server availableActions for charge panels
  availableActions: any[] | null;

  // Selection state for ship choice panels
  selectedChoiceIdBySourceInstanceId: Record<string, string>;
  allocatedDestroyTargetIdsBySourceInstanceId: Record<string, string[]>;
  allocatedDestroyTargetIdBySourceInstanceId: Record<string, string>;
  destroyTargetSatisfiedBySourceInstanceId: Record<string, boolean>;
  
  // Raw gameData for server truth
  gameData: any;
  shipsByPlayerId?: Record<string, any[]>;
  presentedChronoswarmRolls?: unknown[];
  presentedCubeDiceValueByPlayerId?: Record<string, unknown>;
  cubeDiceUsedByPlayerId?: Record<string, true>;
  
  // Left rail dice presentation (client-delayed during health lock)
  leftRailDiceValue: 1 | 2 | 3 | 4 | 5 | 6;
  leftRailDiceAnimateKey: number;
  leftRailChronoswarmAnimateKey: number;
  leftRailCubeAnimateKey: number;

  // Client-only build preview counts (used for special panels like Frigate trigger selection)
  buildPreviewCounts: Record<string, number>;

  // Client-only Frigate trigger selections (ordered list, length = buildPreviewCounts.FRI)
  frigateSelectedTriggers: number[];

  // Client-only Quantum Mystic selected numbers (ordered list, length = buildPreviewCounts.QUA)
  quantumMysticSelectedNumbers: number[];

  // Client-only Evolver selections (existing EVO instances + preview EVO rows)
  evolverRowIds: string[];
  evolverChoicesByRowId: Record<string, EvolverChoiceId>;
  buildDrawingFamilySwitch?: {
    activeFamily: BuildDrawingActionFamily;
    availableFamilies: BuildDrawingActionFamily[];
  };
  centaurChargeSubTab?: CentaurChargeSubTabId;
  centaurChargeAvailableTabs?: CentaurChargeSubTabId[];
  buildDrawingEconomyDisplay?: {
    ordinaryAvailable: number;
    joiningAvailable: number;
    projectedSavedOrdinary: number;
    projectedSavedJoining: number;
    projectedSavedCombined: number;
    projectedSavedWasCapped: boolean;
  } | null;
  heldDrawingProjection?: {
    ordinary: number;
    joining: number;
  } | null;
  committedDrawingProjection?: {
    ordinary: number;
    joining: number;
  } | null;
  ancientChargeDeclaration?: GameSessionViewModel['actionPanel']['ancientChargeDeclaration'];
  ancientCatalogueEnergy?: GameSessionViewModel['actionPanel']['ancientCatalogueEnergy'];
  ancientAutocastEnabled: boolean;
}): GameSessionViewModel {
  const {
    isBootstrapping,
    viewer,
    matchupIntro,
    missionChallenge,
    winStreak,
    me,
    opponent,
    displayLeftPlayer,
    displayRightPlayer,
    displayLeftSpeciesLabel,
    displayRightSpeciesLabel,
    displayLeftSpeciesId,
    displayRightSpeciesId,
    p1HasJoined,
    p2HasJoined,
    p1IsReady,
    p2IsReady,
    p1ClockFormatted,
    p2ClockFormatted,
    clockIncrementSeconds,
    clockIncrementScopeKey,
    clockIncrementTurnNumber,
    p1StatusText,
    p2StatusText,
    p1StatusTone,
    p2StatusTone,
    turnNumber,
    phaseKey,
    phaseIcon,
    turnPhaseProgress,
    effectiveGameId,
    allPlayers,
    activePanelId,
    tabs,
    buildCatalogue,
    drawingStage,
    board,
    healthResolutionPresentationActive,
    terminalHealthBarPresentationPending = false,
    terminalShipEffectPresentationPending = false,
    healthResolutionOverlay,
    myFleetHealthDeltaFlash,
    opponentFleetHealthDeltaFlash,
    healthDeltaPresentationKey,
    readyEnabled,
    readyDisabledReason,
    resumeSyncLocked,
    currentTurnDicePresentationSettled,
    battleLogHistory,
    thisTurn,
    presentedThisTurnStats,
    getMajorPhaseLabel,
    getSubphaseLabelFromPhaseKey,
    chatEntries,
    controllersByPlayerId,
    isFinished,
    winnerPlayerId,
    resultReason,
    readyUx,
    canUndoActions = false,
    drawingSubmitInFlight = false,
    availableActions,
    selectedChoiceIdBySourceInstanceId,
    allocatedDestroyTargetIdsBySourceInstanceId,
    allocatedDestroyTargetIdBySourceInstanceId,
    destroyTargetSatisfiedBySourceInstanceId,
    gameData,
    shipsByPlayerId = {},
    presentedChronoswarmRolls,
    presentedCubeDiceValueByPlayerId = {},
    cubeDiceUsedByPlayerId = {},
    leftRailDiceValue,
    leftRailDiceAnimateKey,
    leftRailChronoswarmAnimateKey,
    leftRailCubeAnimateKey,
    buildPreviewCounts,
    frigateSelectedTriggers,
    quantumMysticSelectedNumbers,
    evolverRowIds,
    evolverChoicesByRowId,
    buildDrawingFamilySwitch,
    centaurChargeSubTab,
    centaurChargeAvailableTabs,
    buildDrawingEconomyDisplay,
    heldDrawingProjection,
    committedDrawingProjection,
    ancientChargeDeclaration,
    ancientCatalogueEnergy,
    ancientAutocastEnabled,
  } = args;
  const isSpectator = viewer.isSpectator === true;
  
  // Map chat entries to LeftRail VM format
  const chatMessages = chatEntries.map(mapChatEntryToLeftRailMessage);

  // ============================================================================
  // E2) DERIVE DISPLAY NAMES (MY NAME FIRST)
  // ============================================================================
  
    const displayLeftName = displayLeftPlayer?.name || 'Player 1';
    const displayRightName = displayRightPlayer?.name || 'Player 2';
    const getDisplayPlayerIdentityKey = (player: any): string | null =>
      player?.id ?? player?.playerId ?? player?.sessionId ?? null;
    const displayLeftPlayerId = getDisplayPlayerIdentityKey(displayLeftPlayer);
    const displayRightPlayerId = getDisplayPlayerIdentityKey(displayRightPlayer);
    const cubeDiceAnimateKeyByPlayerId: Record<string, number> = {};

    const getCubeDiceSlotForPlayerId = (
      playerId: string | null
    ): LeftRailDiceManipulationSlotViewModel | null => {
      if (!playerId) return null;

      const value = presentedCubeDiceValueByPlayerId[playerId];
      if (
        typeof value !== 'number' ||
        !Number.isInteger(value) ||
        value < 1 ||
        value > 6
      ) {
        return null;
      }

      const diceValue = value as 1 | 2 | 3 | 4 | 5 | 6;
      const animateKey = leftRailCubeAnimateKey;
      cubeDiceAnimateKeyByPlayerId[playerId] = animateKey;

      return {
        sourceShipDefId: 'CUB',
        diceValues: [diceValue],
        animateKey,
        highlighted: cubeDiceUsedByPlayerId[playerId] === true,
      };
    };

    // Populate the mobile animation-key map regardless of desktop fleet eligibility.
    const leftCubeDiceSlot = getCubeDiceSlotForPlayerId(displayLeftPlayerId);
    const rightCubeDiceSlot = getCubeDiceSlotForPlayerId(displayRightPlayerId);

    // Use the same derivation as vm.gameCode (mapVm does not have `gameId`)
    const gameCode = effectiveGameId
        ? effectiveGameId.substring(0, 6).toUpperCase()
        : 'NOGAME';

    // Big heading
    const title = `${displayLeftName} vs ${displayRightName}`;

    const isExpertComputer = (player: any) =>
      controllersByPlayerId?.[player?.id]?.difficulty === 'expert';

    // Small line under it
    const inProgressSubtitle = `Shapeships Game #${gameCode} - Turn ${turnNumber}`;
    const battleLogVm = mapBattleLogTurns({
      appliedBonus: winStreak.appliedBonus,
      battleLogHistory,
      thisTurn,
      localPlayerId: displayLeftPlayer?.playerId ?? displayLeftPlayer?.id ?? displayLeftPlayer?.sessionId ?? null,
      localPlayerName: displayLeftName,
      opponentPlayerId: displayRightPlayer?.playerId ?? displayRightPlayer?.id ?? displayRightPlayer?.sessionId ?? null,
      opponentName: displayRightName,
    });
    const gameStats = deriveGameStatsViewModel({
      battleLogHistory,
      isFinished,
      displayLeftPlayer,
      displayRightPlayer,
      displayLeftName,
      displayRightName,
      isSpectator,
    });
  const turnPhases = deriveTurnPhaseVm({
    phaseKey,
    turnNumber,
    progress: turnPhaseProgress,
    isBootstrapping,
    isFinished,
    displayLeftSpeciesId,
    displayRightSpeciesId,
  });
  const playerEntries = Array.isArray(allPlayers)
    ? allPlayers.filter((player: any) => player?.role === 'player')
    : [];
  
  // ============================================================================
  // E4) SWITCH PANEL ID WHEN FINISHED
  // ============================================================================
  
  let finalActivePanelId = activePanelId;
  let finalTabs = tabs;
  
  if (isFinished && !healthResolutionPresentationActive && !terminalHealthBarPresentationPending && !terminalShipEffectPresentationPending) {
    if (finalActivePanelId === 'ap.menu.root') {
      finalActivePanelId = 'ap.end_of_game.result';
    }

    // Update Menu tab to point to end-of-game panel
    finalTabs = tabs.map(tab => {
      if (tab.tabId === 'tab.menu') {
        return {
          ...tab,
          targetPanelId: 'ap.end_of_game.result' as ActionPanelId,
        };
      }
      return tab;
    });
  }

  // ============================================================================
  // E5) RESULT BANNER BACKGROUND: WINNING SPECIES
  // ============================================================================
  
  // Map species to CSS var
  function speciesToBannerBgCssVar(species: SpeciesId | null): string {
    switch (species) {
      case 'human':
        return 'var(--shapeships-pastel-blue)';
      case 'xenite':
        return 'var(--shapeships-pastel-green)';
      case 'centaur':
        return 'var(--shapeships-pastel-red)';
      case 'ancient':
        return 'var(--shapeships-pastel-purple)';
      default:
        // Default to Human blue if species unknown
        return 'var(--shapeships-pastel-blue)';
    }
  }

  function normalizeSpecies(species: unknown): SpeciesId | null {
    switch (typeof species === 'string' ? species.toLowerCase() : null) {
      case 'human':
        return 'human';
      case 'xenite':
        return 'xenite';
      case 'centaur':
        return 'centaur';
      case 'ancient':
        return 'ancient';
      default:
        return null;
    }
  }
  
  // ============================================================================
  // E6) RESULT HEADLINE TEXT RULES
  // ============================================================================

  const winnerPlayer = winnerPlayerId
    ? allPlayers.find((player: any) =>
        player?.id === winnerPlayerId ||
        player?.playerId === winnerPlayerId ||
        player?.sessionId === winnerPlayerId
      ) ?? null
    : null;
  const displayLeftWon = Boolean(
    winnerPlayerId &&
    (
      winnerPlayerId === displayLeftPlayer?.playerId ||
      winnerPlayerId === displayLeftPlayer?.id ||
      winnerPlayerId === displayLeftPlayer?.sessionId
    )
  );
  const displayRightWon = Boolean(
    winnerPlayerId &&
    (
      winnerPlayerId === displayRightPlayer?.playerId ||
      winnerPlayerId === displayRightPlayer?.id ||
      winnerPlayerId === displayRightPlayer?.sessionId
    )
  );
  const winnerName = winnerPlayer?.name
    ?? (displayLeftWon ? displayLeftName : undefined)
    ?? (displayRightWon ? displayRightName : undefined)
    ?? 'Unknown player';
  const winnerSpeciesId =
    displayLeftWon
      ? displayLeftSpeciesId
      : displayRightWon
        ? displayRightSpeciesId
        : normalizeSpecies(winnerPlayer?.faction ?? winnerPlayer?.species);
  const viewerWon = Boolean(
    winnerPlayerId &&
    viewer.isPlayerViewer &&
    (
      winnerPlayerId === me?.playerId ||
      winnerPlayerId === me?.id ||
      winnerPlayerId === me?.sessionId
    )
  );
  const playerViewerLost = Boolean(
    winnerPlayerId &&
    viewer.isPlayerViewer &&
    !isSpectator &&
    !viewerWon
  );
  const viewerResultLabel = playerViewerLost ? 'Defeat' : 'Victory';

  let bannerText: string;
  let bannerBgCssVar: string;

  switch (resultReason) {
    case 'decisive':
      bannerText = `Decisive ${viewerResultLabel}! ${winnerName} wins!`;
      bannerBgCssVar = speciesToBannerBgCssVar(winnerSpeciesId);
      break;
    case 'narrow':
      bannerText = `Narrow ${viewerResultLabel}! ${winnerName} wins!`;
      bannerBgCssVar = speciesToBannerBgCssVar(winnerSpeciesId);
      break;
    case 'timeout':
      bannerText = `Time ${viewerResultLabel}! ${winnerName} wins!`;
      bannerBgCssVar = speciesToBannerBgCssVar(winnerSpeciesId);
      break;
    case 'resignation':
      bannerText = `${viewerResultLabel}! ${winnerName} wins!`;
      bannerBgCssVar = speciesToBannerBgCssVar(winnerSpeciesId);
      break;
    case 'agreement':
      bannerText = 'Draw by agreement! Live long and prosper.';
      bannerBgCssVar = 'var(--shapeships-grey-50)';
      break;
    case 'mutual_destruction':
      bannerText = 'Draw! You both blew up.';
      bannerBgCssVar = 'var(--shapeships-grey-50)';
      break;
    case 'timeout_draw':
      bannerText = 'Draw! Time expired.';
      bannerBgCssVar = 'var(--shapeships-grey-50)';
      break;
    default:
      if (winnerPlayerId) {
        bannerText = `${viewerResultLabel}! ${winnerName} wins!`;
        bannerBgCssVar = speciesToBannerBgCssVar(winnerSpeciesId);
      } else {
        bannerText = 'Draw!';
        bannerBgCssVar = 'var(--shapeships-grey-50)';
      }
      break;
  }

  const isDrawResult =
    resultReason === 'mutual_destruction' ||
    resultReason === 'agreement' ||
    resultReason === 'timeout_draw';

  const finalP1StatusText =
    !p1HasJoined
      ? undefined
      : !isFinished
        ? p1StatusText
        : !winnerPlayerId || isDrawResult
          ? 'Draw'
          : displayLeftWon
            ? 'Won'
            : 'Lost';

  const finalP2StatusText =
    !p2HasJoined
      ? undefined
      : !isFinished
        ? p2StatusText
        : !winnerPlayerId || isDrawResult
          ? 'Draw'
          : displayRightWon
            ? 'Won'
            : 'Lost';

  const finalP1StatusTone: HudStatusTone =
    !finalP1StatusText ? 'hidden' : (!isFinished && finalP1StatusText === 'Ready' ? 'ready' : 'neutral');

  const finalP2StatusTone: HudStatusTone =
    !finalP2StatusText ? 'hidden' : (!isFinished && finalP2StatusText === 'Ready' ? 'ready' : 'neutral');
  
  // ============================================================================
  // E7) RESULT META LINE STRINGS
  // ============================================================================
  
  const metaLeftText = `Game Over. ${turnNumber} ${turnNumber === 1 ? 'turn' : 'turns'}.`;
  const metaRightText = title; // Same title string as in-progress
  const rematchHelperText =
    opponent?.id != null && controllersByPlayerId?.[opponent.id]?.kind === 'bot'
      ? 'Play computer again'
      : 'Link will be posted in chat';
  
  // ============================================================================
  // DERIVE ACTION PANEL UI DATA (frigateDrawing, evolverDrawing, shipChoices)
  // ============================================================================

  // Helper: Get fleet count
  function getFleetCount(
    myFleet: Array<{ shipDefId: string; count: number }> | undefined,
    shipDefId: string
  ): number {
    if (!myFleet) return 0;
    const found = myFleet.find(e => e?.shipDefId === shipDefId);
    const n = found?.count;
    return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 0;
  }

  const myFleet = board.mode === 'board' ? board.myFleet : undefined;

  // Frigate drawing (build preview count, not fleet count)
  const frigateCount = Number.isInteger(buildPreviewCounts?.FRI) ? Math.max(0, buildPreviewCounts.FRI) : 0;
  const frigateDrawing = frigateCount > 0 ? { frigateCount, selectedTriggers: frigateSelectedTriggers } : undefined;

  const quantumMysticCount = Number.isInteger(buildPreviewCounts?.QUA) ? Math.max(0, buildPreviewCounts.QUA) : 0;
  const quantumMysticDrawing = quantumMysticCount > 0
    ? { quantumMysticCount, selectedNumbers: quantumMysticSelectedNumbers }
    : undefined;

  const evolverDrawing = evolverRowIds.length > 0
    ? {
        rows: evolverRowIds.map((rowId) => ({
          rowId,
          choiceId: evolverChoicesByRowId[rowId] ?? 'hold',
        })),
      }
    : undefined;

  // ============================================================================
  // READY BUTTON LABEL DERIVATION (CLIENT UX LAYER)
  // ============================================================================
  //
  // Goals:
  // - Server remains authority on readiness (p1IsReady/p2IsReady)
  // - Client can show "SENDING..." while awaiting the ready intent flow
  // - Client can show "WAITING..." when player was auto-readied because they have no actions
  //
  // IMPORTANT: ReadyButton primitive shows grey background only when selected=false and disabled=true.
  // Selected branch is always green in ReadyButton.tsx.
  // So for SENDING/WAITING we force selected=false.
  //
  // ============================================================================
  
  let readyButtonLabel = 'READY';
  let readyButtonNote: string | null = null;
  let finalReadyDisabled = !readyEnabled;
  let finalReadyDisabledReason = readyDisabledReason;
  let finalReadySelected = p1IsReady;
  let autoReadyWaiting = false;
  
  // Helper: detect whether I have any actionable input this phase
  // Conservative rule: any availableActions means "I have something".
  // In your current code, availableActions is authoritative for charge phases and null otherwise.
  // This is enough for the WAITING heuristic without server changes.
  const iHaveActionsThisPhase =
    (Array.isArray(availableActions) && availableActions.length > 0) ||
    ancientChargeDeclaration != null;
  
  if (isFinished) {
    // Game over: button shows "GAME OVER" and is disabled
    readyButtonLabel = 'GAME OVER';
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = 'Game over.';
  } else if (healthResolutionPresentationActive) {
    readyButtonLabel = 'RESOLVING';
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = null;
  } else if (resumeSyncLocked) {
    readyButtonLabel = 'SYNCING...';
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = null;
  } else if (readyUx?.sendingNow) {
    // Case 1: user clicked Ready and we are awaiting server validation/refresh
    readyButtonLabel =
      readyUx.sendingKind === 'ancient-autocast' ? 'AUTOCASTING...' : 'SENDING...';
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = null;
  } else {
    // Case 2: auto-ready because I have no actions; show WAITING if opponent not ready yet.
    //
    // Condition:
    // - server says I'm ready (p1IsReady)
    // - I did NOT explicitly click ready this phase (clickedThisPhase false)
    // - I have no actions this phase (no availableActions)
    // - opponent not ready (still waiting on them)
    autoReadyWaiting =
      p1IsReady &&
      !readyUx?.clickedThisPhase &&
      !iHaveActionsThisPhase &&
      !p2IsReady;
    
    if (autoReadyWaiting) {
      readyButtonLabel = 'WAITING...';
      finalReadyDisabled = true;
      finalReadySelected = false;
      finalReadyDisabledReason = null;
    }
  }

  const missionIntroSetupGateActive =
    phaseKey === 'setup.species_selection' &&
    board.mode === 'board' &&
    missionChallenge?.introPending === true;
  const phasePresentation = derivePhasePresentation({
    phaseKey,
    missionIntroSetupGateActive,
    isFinished,
    healthResolutionPresentationActive,
    isSpectator,
    drawingStageKind: drawingStage.kind,
    drawingEconomy: buildDrawingEconomyDisplay
      ? {
          ordinary: buildDrawingEconomyDisplay.ordinaryAvailable,
          joining: buildDrawingEconomyDisplay.joiningAvailable,
        }
      : null,
    heldDrawingProjection,
    committedDrawingProjection,
    requesterIsReady: p1IsReady,
    opponentIsReady: p2IsReady,
    hasAvailableActions: iHaveActionsThisPhase,
    ancientChargeStage: ancientChargeDeclaration?.stage ?? null,
  });
  const subphaseTitle = phasePresentation.title;
  const subphaseTitleSuffix = phasePresentation.titleSuffix;
  const mobileSubphaseTitleExtra: string | null = null;
  const subphaseSubheading = phasePresentation.subheading;

  if (!isFinished && phaseKey === 'build.drawing' && buildDrawingEconomyDisplay != null) {
    if (!healthResolutionPresentationActive && !readyUx?.sendingNow && !autoReadyWaiting && !p1IsReady) {
      readyButtonLabel = 'READY';
      readyButtonNote = deriveBuildDrawingReadyNote({
        phaseKey,
        drawingStageKind: drawingStage.kind,
        currentTurnDicePresentationSettled,
        economy: buildDrawingEconomyDisplay,
      });
    }
  }

  if (
    !isFinished &&
    phaseKey === 'build.drawing' &&
    !healthResolutionPresentationActive &&
    !readyUx?.sendingNow
  ) {
    if (drawingStage.kind === 'prelude') {
      readyButtonLabel = 'CONFIRM';
      readyButtonNote = null;
      finalReadySelected = false;
    } else if (drawingStage.kind === 'blocked') {
      readyButtonLabel = 'SYNCING...';
      readyButtonNote = null;
      finalReadyDisabled = true;
      finalReadySelected = false;
      finalReadyDisabledReason = null;
    } else if (drawingStage.kind === 'submitted') {
      readyButtonLabel = 'WAITING...';
      readyButtonNote = null;
      finalReadyDisabled = true;
      finalReadySelected = false;
      finalReadyDisabledReason = null;
    }
  }

  if (
    !isFinished &&
    phaseKey === 'battle.charge_declaration' &&
    ancientChargeDeclaration &&
    !readyUx?.sendingNow &&
    !autoReadyWaiting &&
    !p1IsReady
  ) {
    const remainingEnergy =
      ancientChargeDeclaration.provisionalEnergy.green +
      ancientChargeDeclaration.provisionalEnergy.red +
      ancientChargeDeclaration.provisionalEnergy.blue;
    if (
      ancientChargeDeclaration.stage === 'powers' &&
      ancientChargeDeclaration.selectorMode === 'blackHole'
    ) {
      readyButtonLabel = 'CONFIRM';
      readyButtonNote = null;
      finalReadySelected = false;
    } else if (
      ancientChargeDeclaration.stage === 'charges' &&
      ancientChargeDeclaration.chargesDirectSubmissionEligible
    ) {
      readyButtonLabel = 'AUTOCAST & READY';
      readyButtonNote = null;
    } else if (ancientChargeDeclaration.stage === 'charges') {
      readyButtonLabel = 'READY';
      readyButtonNote = 'Proceed to Powers';
    } else if (remainingEnergy > 0 && ancientChargeDeclaration.autocastEnabled) {
      readyButtonLabel = 'AUTOCAST & READY';
      readyButtonNote = null;
    } else {
      readyButtonLabel = 'READY';
      readyButtonNote = remainingEnergy > 0 ? 'Lose Energy' : null;
    }
  }

  if (!isFinished && phaseKey === 'battle.reveal') {
    readyButtonLabel = 'REVEALING';
    readyButtonNote = null;
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = null;
  } else if (!isFinished && phaseKey === 'battle.end_of_turn_resolution') {
    readyButtonLabel = 'RESOLVING';
    readyButtonNote = null;
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = null;
  }

  if (!isFinished && healthResolutionPresentationActive) {
    readyButtonLabel = 'RESOLVING';
    readyButtonNote = null;
    finalReadyDisabled = true;
    finalReadySelected = false;
    finalReadyDisabledReason = null;
  }

  const cubeDiceChoice = (() => {
    if (
      finalActivePanelId !== 'ap.build.dice_roll.cube' ||
      !Array.isArray(availableActions)
    ) {
      return undefined;
    }

    const cubeActions = getRenderableServerChoiceActions(
      phaseKey,
      availableActions
    ).filter(
      (action) => action.actionId === 'CUB#0' && action.shipDefId === 'CUB'
    );

    if (cubeActions.length !== 1) {
      if (cubeActions.length > 1) {
        console.error(
          `[mapVm] build.dice_roll: expected one CUB#0 aggregate action, received ${cubeActions.length}`
        );
      }
      return undefined;
    }

    const action = cubeActions[0];
    return deriveCubeDiceChoicePanelVm({
      action,
      selectedChoiceId:
        selectedChoiceIdBySourceInstanceId[action.sourceInstanceId],
    });
  })();
  
  // Ship choices (derive groups from registry spec)
  let shipChoices:
    | {
        groups: ShipChoicesPanelGroup[];
        selectedChoiceIdBySourceInstanceId?: Record<string, string>;
        centaurChargeTabs?: {
          activeTab: CentaurChargeSubTabId;
          availableTabs: CentaurChargeSubTabId[];
        };
      }
    | undefined;

  const shipChoiceSpec = getShipChoicePanelSpec(finalActivePanelId);

  if (shipChoiceSpec && shipChoiceSpec.kind === 'buttons') {
    // Check if this is a server-choice phase (use server availableActions)
    const isServerChoicePhase = 
      phaseKey === 'build.dice_roll' ||
      (phaseKey === 'build.drawing' &&
        finalActivePanelId === 'ap.build.drawing.prelude.carrier') ||
      phaseKey === 'battle.first_strike' ||
      phaseKey === 'battle.charge_declaration';

    const derivedGroups: ShipChoicesPanelGroup[] = [];

    if (isServerChoicePhase && Array.isArray(availableActions)) {
      // Server-choice phases: derive from authoritative availableActions
      const choiceActions = getRenderableServerChoiceActions(phaseKey, availableActions);

      // Build map of instanceId -> currentCharges for phase-start snapshot
      const chargesByInstanceId = new Map<string, number>();
      const myShips = gameData?.ships?.[me?.id] ?? [];
      const shipOrderByInstanceId = new Map<string, number>();
      for (const [shipIndex, ship] of myShips.entries()) {
        const instanceId = ship?.instanceId ?? ship?.id;
        if (instanceId) {
          if (!shipOrderByInstanceId.has(instanceId)) {
            shipOrderByInstanceId.set(instanceId, shipIndex);
          }
          chargesByInstanceId.set(instanceId, Number(ship?.chargesCurrent ?? 0));
        }
      }

      function sortActionsByFleetOrder<
        T extends { sourceInstanceId?: string; actionId?: string }
      >(actions: T[]): T[] {
        return [...actions].sort((a, b) => {
          const aOrder = shipOrderByInstanceId.get(a.sourceInstanceId ?? '');
          const bOrder = shipOrderByInstanceId.get(b.sourceInstanceId ?? '');
          const aKnown = aOrder != null;
          const bKnown = bOrder != null;

          if (aKnown && bKnown && aOrder !== bOrder) {
            return aOrder - bOrder;
          }

          if (aKnown !== bKnown) {
            return aKnown ? -1 : 1;
          }

          const actionIdCompare = (a.actionId ?? '').localeCompare(b.actionId ?? '');
          if (actionIdCompare !== 0) {
            return actionIdCompare;
          }

          return (a.sourceInstanceId ?? '').localeCompare(b.sourceInstanceId ?? '');
        });
      }

      for (const groupSpec of shipChoiceSpec.groups) {
        if (
          finalActivePanelId === 'ap.battle.charges.centaur' &&
          groupSpec.internalTab &&
          centaurChargeSubTab &&
          groupSpec.internalTab !== centaurChargeSubTab
        ) {
          continue;
        }

        if (groupSpec.kind === 'counted') {
          // Find all matching server actions for this shipDefId
          const matches = sortActionsByFleetOrder(
            choiceActions.filter(
              (a: any) => a.shipDefId === groupSpec.shipDefId
            )
          );

          if (matches.length === 0) continue;

          const count = matches.length;
          const heading = formatCountedShipChoiceHeading(groupSpec, count);
          const ships = matches.map((m: any) => ({
            shipDefId: groupSpec.shipDefId,
                buttons: getProjectedActionButtons({
                  buttons: getTargetedActionButtons({
                    buttons: groupSpec.buttons,
                    action: m,
                    sourceInstanceId: m.sourceInstanceId,
                    selectedChoiceIdBySourceInstanceId,
                    allocatedDestroyTargetIdsBySourceInstanceId,
                    allocatedDestroyTargetIdBySourceInstanceId,
                  }),
                  action: m,
              shipDefId: groupSpec.shipDefId,
            }),
            sourceInstanceId: m.sourceInstanceId,
            actionId: m.actionId,
            availableChoiceIds: getRenderableActionChoiceIds(m),
            currentCharges: chargesByInstanceId.get(m.sourceInstanceId) ?? null,
          }));

          derivedGroups.push({
            heading,
            ships,
            groupHelpText: groupSpec.groupHelpText,
          });
        } else if (groupSpec.kind === 'named') {
          // Named group: expand each ship per server action instance
          const expandedShips: Array<{
            shipDefId: ShipDefId;
            buttons: typeof groupSpec.ships[number]['buttons'];
            sourceInstanceId: string;
            actionId: string;
            availableChoiceIds: string[];
            currentCharges: number | null;
          }> = [];

          for (const ship of groupSpec.ships) {
            const matches = sortActionsByFleetOrder(
              choiceActions.filter(
                (a: any) => a.shipDefId === ship.shipDefId
              )
            );

            for (const m of matches) {
              expandedShips.push({
                shipDefId: ship.shipDefId,
                buttons: getProjectedActionButtons({
                  buttons: getTargetedActionButtons({
                    buttons: ship.buttons,
                    action: m,
                    sourceInstanceId: m.sourceInstanceId,
                    selectedChoiceIdBySourceInstanceId,
                    allocatedDestroyTargetIdsBySourceInstanceId,
                    allocatedDestroyTargetIdBySourceInstanceId,
                  }),
                  action: m,
                  shipDefId: ship.shipDefId,
                }),
                sourceInstanceId: m.sourceInstanceId,
                actionId: m.actionId,
                availableChoiceIds: getRenderableActionChoiceIds(m),
                currentCharges: chargesByInstanceId.get(m.sourceInstanceId) ?? null,
              });
            }
          }

          if (expandedShips.length > 0) {
            derivedGroups.push({
              heading: getNamedGroupHeading(phaseKey, groupSpec.heading, gameData),
              ships: expandedShips,
              groupHelpText: groupSpec.groupHelpText,
            });
          }
        }
      }
    } else {
      // NON-CHARGE PHASES: Derive from fleet counts (existing behavior)
      for (const groupSpec of shipChoiceSpec.groups) {
        if (groupSpec.kind === 'counted') {
          // Counted group: derive count from fleet
          const count = getFleetCount(myFleet, groupSpec.shipDefId);
          if (count === 0) continue; // skip if player has none

          const heading = formatCountedShipChoiceHeading(groupSpec, count);
          const ships = Array.from({ length: count }, () => ({
            shipDefId: groupSpec.shipDefId,
            buttons: groupSpec.buttons,
          }));

          derivedGroups.push({
            heading,
            ships,
            groupHelpText: groupSpec.groupHelpText,
          });
        } else if (groupSpec.kind === 'named') {
          // Named group: expand each ship by its fleet count
          const expandedShips: Array<{
            shipDefId: ShipDefId;
            buttons: typeof groupSpec.ships[number]['buttons'];
          }> = [];

          for (const ship of groupSpec.ships) {
            const count = getFleetCount(myFleet, ship.shipDefId);
            if (count === 0) continue; // skip if player has none

            // Expand to count instances
            for (let i = 0; i < count; i++) {
              expandedShips.push({
                shipDefId: ship.shipDefId,
                buttons: ship.buttons,
              });
            }
          }

          // Only include group if at least one ship present
          if (expandedShips.length > 0) {
            derivedGroups.push({
              heading: getNamedGroupHeading(phaseKey, groupSpec.heading, gameData),
              ships: expandedShips,
              groupHelpText: groupSpec.groupHelpText,
            });
          }
        }
      }
    }

    // Only set shipChoices if we have groups
    if (derivedGroups.length > 0) {
      shipChoices = {
        groups: derivedGroups,
        selectedChoiceIdBySourceInstanceId,
        centaurChargeTabs:
          finalActivePanelId === 'ap.battle.charges.centaur' &&
          centaurChargeSubTab &&
          Array.isArray(centaurChargeAvailableTabs) &&
          centaurChargeAvailableTabs.length > 0
            ? {
                activeTab: centaurChargeSubTab,
                availableTabs: centaurChargeAvailableTabs,
              }
            : undefined,
      };
    }
  }

  // Server-projected actions for the CURRENT phase (safe default)
  const availableActionsSafe = availableActions ?? [];
  const hasActionsForMe = Array.isArray(availableActionsSafe) && availableActionsSafe.length > 0;
  const currentPlayerId = me?.id ?? null;
  const activePlayers = playerEntries;
  const authoritativePendingDrawOffer = (() => {
    const pendingDrawOffer = gameData?.pendingDrawOffer;
    if (
      pendingDrawOffer &&
      typeof pendingDrawOffer.offererPlayerId === 'string' &&
      typeof pendingDrawOffer.offereePlayerId === 'string'
    ) {
      return pendingDrawOffer;
    }

    const legacyOfferedBy = gameData?.drawAgreement?.offeredBy;
    if (typeof legacyOfferedBy !== 'string' || legacyOfferedBy.length === 0) {
      return null;
    }

    const inferredOfferee = activePlayers.find((player: any) => player?.id !== legacyOfferedBy);
    if (!inferredOfferee?.id) {
      return null;
    }

    return {
      offererPlayerId: legacyOfferedBy,
      offereePlayerId: inferredOfferee.id,
      offeredTurnNumber: turnNumber,
    };
  })();
  const drawOffererName = (() => {
    if (!authoritativePendingDrawOffer) {
      return null;
    }

    const offererId = authoritativePendingDrawOffer.offererPlayerId;
    if (offererId === me?.id) {
      return me?.name ?? 'Player 1';
    }
    if (offererId === opponent?.id) {
      return opponent?.name ?? 'Player 2';
    }

    const matchingPlayer = activePlayers.find((player: any) => player?.id === offererId);
    return matchingPlayer?.name ?? 'Unknown player';
  })();
  const canRespondToDrawOffer =
    !isFinished &&
    currentPlayerId != null &&
    authoritativePendingDrawOffer?.offereePlayerId === currentPlayerId;
  const currentTurnLastDrawOffer =
    currentPlayerId != null
      ? gameData?.lastDrawOfferTurnByPlayerId?.[currentPlayerId]
      : null;
  const canOfferDraw =
    !isFinished &&
    me?.role === 'player' &&
    Boolean(opponent?.id) &&
    authoritativePendingDrawOffer == null &&
    currentTurnLastDrawOffer !== turnNumber;
  const canResign = !isFinished && me?.role === 'player';
  const getPlayerIdentityKey = (player: any): string | null =>
    player?.playerId ?? player?.id ?? player?.sessionId ?? null;
  const getPlayerIdentityKeys = (player: any): Set<string> => {
    const keys = [player?.playerId, player?.id, player?.sessionId]
      .filter((value): value is string => typeof value === 'string' && value.length > 0);
    return new Set(keys);
  };
  const menuMeIdentityKey = getPlayerIdentityKey(me);
  const menuMeIdentityKeys = getPlayerIdentityKeys(me);
  const onlyOneJoinedSeat = p1HasJoined !== p2HasJoined;
  const onlyJoinedPlayer = onlyOneJoinedSeat
    ? p1HasJoined
      ? me
      : p2HasJoined
        ? opponent
        : null
    : null;
  const onlyJoinedPlayerIdentityKey = getPlayerIdentityKey(onlyJoinedPlayer);
  const onlyJoinedPlayerMatchesViewer =
    menuMeIdentityKey != null &&
    onlyJoinedPlayerIdentityKey != null &&
    onlyJoinedPlayerIdentityKey === menuMeIdentityKey;
  const hasExplicitOpponentBotController = (() => {
    if (!controllersByPlayerId || typeof controllersByPlayerId !== 'object') {
      return false;
    }

    if (opponent?.id && controllersByPlayerId[opponent.id]?.kind === 'bot') {
      return true;
    }

    return Object.entries(controllersByPlayerId).some(([playerId, controller]) =>
      controller?.kind === 'bot' && !menuMeIdentityKeys.has(playerId)
    );
  })();
  const canAbortGame =
    !isFinished &&
    me?.role === 'player' &&
    onlyOneJoinedSeat &&
    onlyJoinedPlayerMatchesViewer &&
    !hasExplicitOpponentBotController;
  const largeChoicePanelOverrides = (() => {
    if (finalActivePanelId === 'ap.battle.first_strike.centaur') {
      const domActions = getRenderableServerChoiceActions(phaseKey, availableActions).filter(
        (action) => action.kind === 'destroy_target' && action.shipDefId === 'DOM'
      );

      if (domActions.length === 0) {
        return undefined;
      }

      const domAction =
        domActions.find((action) =>
          destroyTargetSatisfiedBySourceInstanceId[action.sourceInstanceId] !== true
        ) ?? domActions[0];

      const requiredTargetCount = getRenderableActionRequiredTargetCount(domAction);
      const isComplete = isRenderableTargetedActionComplete({
        action: domAction,
        selectedChoiceIdBySourceInstanceId,
        allocatedDestroyTargetIdsBySourceInstanceId,
        allocatedDestroyTargetIdBySourceInstanceId,
      });

      if (!isComplete && requiredTargetCount === 2) {
        return { instruction: 'You must select two basic enemy ships on the battlefield to steal!' };
      }

      if (!isComplete) {
        return { instruction: 'You must select one basic enemy ship on the battlefield to steal!' };
      }

      return {
        instruction: requiredTargetCount === 2
          ? 'Steal opponent ships'
          : 'Steal opponent ship',
      };
    }

    if (finalActivePanelId !== 'ap.battle.first_strike.xenite') {
      return undefined;
    }

    const sacActions = getRenderableServerChoiceActions(phaseKey, availableActions).filter(
      (action) => action.kind === 'destroy_target' && action.shipDefId === 'SAC'
    );

    if (sacActions.length === 0) {
      return undefined;
    }

    const currentSacAction =
      sacActions.find((action) =>
        destroyTargetSatisfiedBySourceInstanceId[action.sourceInstanceId] !== true
      ) ?? sacActions[0];

    const currentSourceInstanceId =
      typeof currentSacAction?.sourceInstanceId === 'string'
        ? currentSacAction.sourceInstanceId
        : null;

    const meId = typeof me?.id === 'string' ? me.id : null;
    const myFleet = meId ? gameData?.ships?.[meId] ?? [] : [];
    const sacBuiltThisTurnIds = Array.isArray(myFleet)
      ? myFleet
        .filter((ship: any) =>
          ship?.shipDefId === 'SAC' &&
          ship?.createdTurn === turnNumber &&
          typeof ship?.instanceId === 'string'
        )
        .map((ship: any) => ship.instanceId as string)
      : [];
    const sacBuiltThisTurnIdSet = new Set(sacBuiltThisTurnIds);

    const unresolvedSourceInstanceIds = sacActions
      .map((action) => action?.sourceInstanceId)
      .filter(
        (sourceInstanceId): sourceInstanceId is string =>
          typeof sourceInstanceId === 'string' && sourceInstanceId.length > 0
      );

    const onceOnlyFired = gameData?.powerMemory?.onceOnlyFired;
    const resolvedSourceInstanceIds: string[] = [];
    if (onceOnlyFired && typeof onceOnlyFired === 'object') {
      for (const [memoryKey, didFire] of Object.entries(onceOnlyFired as Record<string, unknown>)) {
        if (didFire !== true || !memoryKey.endsWith('::SAC#0')) continue;
        const sourceInstanceId = memoryKey.slice(0, -'::SAC#0'.length);
        if (!sacBuiltThisTurnIdSet.has(sourceInstanceId)) continue;
        resolvedSourceInstanceIds.push(sourceInstanceId);
      }
    }

    const fullStableSacSourceInstanceIds = Array.from(
      new Set([...unresolvedSourceInstanceIds, ...resolvedSourceInstanceIds])
    ).sort((a, b) => a.localeCompare(b));

    let title = 'Sacrificial Pool';
    if (fullStableSacSourceInstanceIds.length > 1 && currentSourceInstanceId) {
      const ordinalIndex = fullStableSacSourceInstanceIds.indexOf(currentSourceInstanceId);
      if (ordinalIndex >= 0) {
        title = `Sacrificial Pool ${ordinalIndex + 1}`;
      }
    }

    return {
      title,
      instruction: 'You must destroy an enemy basic ship.',
    };
  })();

  
  const vm: GameSessionViewModel = {
    displayLeftSpeciesId,
    displayRightSpeciesId,
    isBootstrapping,
    viewer,
    matchupIntro,
    missionChallenge,
    gameStats,
    thisTurn,
    presentedThisTurnStats,
    turnPhases,
    turnPhasePresentation: {
      presentedMilestone: turnPhases.currentMilestone,
      presentedTurnNumber: turnPhases.turnNumber,
      slabPositionIndex: turnPhases.currentMilestone == null
        ? null
        : turnPhases.milestones.findIndex((milestone) => milestone.id === turnPhases.currentMilestone),
      wrapStage: 'idle',
      headingContext: turnPhases.context,
      movementDurationMs: 0,
      movementEasing: 'linear',
      reducedMotion: false,
    },
    
    hud: {
      clockIncrementSeconds,
      clockIncrementScopeKey,
      clockIncrementTurnNumber,
      p1Name: displayLeftName,
      p1Species: displayLeftSpeciesLabel,
      p1IsExpertComputer: isExpertComputer(displayLeftPlayer),
      p1IsOnline: true,
      p1Clock: p1ClockFormatted, // Placeholder clock
      p1IsReady,
      p1StatusText: finalP1StatusText,
      p1StatusTone: finalP1StatusTone,
      
      p2Name: isSpectator ? displayRightName : (p2HasJoined ? displayRightName : 'Waiting...'),
      p2Species: displayRightSpeciesLabel,
      p2IsExpertComputer: isExpertComputer(displayRightPlayer),
      p2IsOnline: true,
      p2Clock: p2ClockFormatted, // Placeholder clock
      p2IsReady,
      p2StatusText: finalP2StatusText,
      p2StatusTone: finalP2StatusTone,
    },
    
    leftRail: {
      diceValue: leftRailDiceValue,
      diceAnimateKey: leftRailDiceAnimateKey,
      diceManipulationSlots: (() => {
        const authoritativeShipsByPlayerId =
          gameData?.ships ??
          gameData?.gameData?.ships ??
          {};

        function isDiceModifierDisplayEligibleForCurrentTurn(ship: any): boolean {
          const createdTurn = ship?.createdTurn;
          if (!Number.isInteger(createdTurn)) return true;
          return createdTurn < turnNumber;
        }

        const chronoswarmRolls = Array.isArray(presentedChronoswarmRolls)
          ? presentedChronoswarmRolls.filter(
              (roll: unknown): roll is 1 | 2 | 3 | 4 | 5 | 6 =>
                typeof roll === 'number' && Number.isInteger(roll) && roll >= 1 && roll <= 6
            )
          : [];

        function getHelpersForPlayer(
          playerId: string | null,
          cubeSlot: LeftRailDiceManipulationSlotViewModel | null
        ): LeftRailDiceManipulationSlotViewModel[] {
          const ships = playerId ? authoritativeShipsByPlayerId[playerId] : [];
          const presentShipDefIds = new Set(
            (Array.isArray(ships) ? ships : [])
              .filter(isDiceModifierDisplayEligibleForCurrentTurn)
              .map((ship: any) => String(ship?.shipDefId ?? ''))
          );
          const helpers: LeftRailDiceManipulationSlotViewModel[] = [];

          if (presentShipDefIds.has('KNO')) {
            helpers.push({ sourceShipDefId: 'KNO' });
          }
          if (presentShipDefIds.has('LEV')) {
            helpers.push({ sourceShipDefId: 'LEV', diceValues: [6] });
          }
          if (presentShipDefIds.has('CUB') && cubeSlot) {
            helpers.push(cubeSlot);
          }
          if (presentShipDefIds.has('CHR')) {
            helpers.push({
              sourceShipDefId: 'CHR',
              diceValues: chronoswarmRolls,
              animateKey: leftRailChronoswarmAnimateKey,
            });
          }

          return helpers;
        }

        return {
          left: getHelpersForPlayer(displayLeftPlayerId, leftCubeDiceSlot),
          right: getHelpersForPlayer(displayRightPlayerId, rightCubeDiceSlot),
        };
      })(),
      turn: turnNumber,
      phase: getMajorPhaseLabel(phaseKey),
      phaseIcon,
      subphase: getSubphaseLabelFromPhaseKey(phaseKey),
      gameCode: effectiveGameId ? effectiveGameId.substring(0, 6).toUpperCase() : 'NOGAME',
      chatMessages,
      drawOffer:
        authoritativePendingDrawOffer && drawOffererName
          ? {
              fromPlayer: drawOffererName,
              canRespond: canRespondToDrawOffer,
            }
          : null,
      ...battleLogVm,
    },
    
    board: board.mode === 'board'
      ? {
          ...board,
          mobileDiceModifierSlots: deriveMobileDiceModifierSlots({
            shipsByPlayerId,
            topPlayerId: displayRightPlayerId,
            bottomPlayerId: displayLeftPlayerId,
            turnNumber,
            chronoswarmRolls: presentedChronoswarmRolls,
            chronoswarmAnimateKey: leftRailChronoswarmAnimateKey,
            cubeDiceValueByPlayerId: presentedCubeDiceValueByPlayerId,
            cubeDiceAnimateKeyByPlayerId,
            cubeDiceUsedByPlayerId,
          }),
          myFleetHealthDeltaFlash,
          opponentFleetHealthDeltaFlash,
          healthDeltaPresentationKey,
        }
      : board,
    
    bottomActionRail: {
      // Future: build.drawing custom heading "X/Y lines available" + breakdown "Saved + Bonus + Dice" must come from server-authoritative fields (do not compute client-side).
      // Future: charge declaration subtexts should be gated by server-projected availability (e.g. availableActions / boolean), not guessed client-side.
      subphaseTitle,
      subphaseTitleSuffix,
      mobileSubphaseTitleExtra,
      subphaseSubheading,
      canUndoActions,
      drawingSubmitInFlight,
      readyButtonVisible: !isFinished && !isSpectator,
      readyButtonLabel,
      readyButtonNote,
      nextPhaseLabel: 'NEXT PHASE',
      readyDisabled: finalReadyDisabled,
      readyDisabledReason: finalReadyDisabledReason,
      readySelected: finalReadySelected,
      spectatorCount: allPlayers.filter((p: any) => p?.role === 'spectator').length,
      isSpectatorViewer: isSpectator,
    },
    
    actionPanel: {
      activePanelId: finalActivePanelId,
      tabs: finalTabs,
      buildCatalogue,
      drawingStage,
      menu: {
        title,
        opponentIsExpertComputer: isExpertComputer(displayRightPlayer),
        subtitle: inProgressSubtitle,
        turnNumber,
        phaseKey,
        isSpectator,
        hasActionsForMe,
        canOfferDraw,
        canResign,
        canAbortGame,
        shipPowersSpecies: !isFinished &&
          !phaseKey.startsWith('setup.') &&
          displayLeftSpeciesId != null &&
          displayRightSpeciesId != null
            ? { left: displayLeftSpeciesId, right: displayRightSpeciesId }
            : null,
      },
      terminalPresentationPending: isFinished && (healthResolutionPresentationActive || terminalHealthBarPresentationPending || terminalShipEffectPresentationPending),
      endOfGame: isFinished ? {
        bannerText,
        bannerBgCssVar,
        metaLeftText,
        metaRightText,
        rematchHelperText,
      } : undefined,
      healthResolutionOverlay,
      tabInteractionLocked: healthResolutionPresentationActive,
      frigateDrawing,
      quantumMysticDrawing,
      evolverDrawing,
      ancientChargeDeclaration,
      ancientCatalogueEnergy,
      ancientAutocastEnabled,
      cubeDiceChoice,
      shipChoices,
      phaseLocalFamilySwitch:
        buildDrawingFamilySwitch && finalActivePanelId !== 'ap.menu.root'
          ? {
              phase: 'build.drawing' as const,
              activeFamily: buildDrawingFamilySwitch.activeFamily,
              availableFamilies: buildDrawingFamilySwitch.availableFamilies,
            }
          : undefined,
      largeChoicePanel: largeChoicePanelOverrides,
      availableActions: availableActionsSafe,
      selectedChoiceIdBySourceInstanceId,
    },
    winStreak,
  };

  return vm;
}
