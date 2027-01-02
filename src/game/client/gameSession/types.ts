/**
 * gameSession/types
 * -----------------
 * Extracted view-model and action types from useGameSession.ts.
 * Type-only module (no runtime code).
 */

import type { ActionPanelId } from '../../display/actionPanel/ActionPanelRegistry';
import type { SpeciesId } from '../../../components/ui/primitives/buttons/SpeciesCardButton';
import type { ShipDefId } from '../../types/ShipTypes.engine';
import type { ShipChoicesPanelGroup } from '../../types/ShipChoiceTypes';
import type { FleetAnimVM } from '../../display/graphics/animation';
import type { ActivationStaggerPlan } from '../../display/graphics/animation-stagger';
import type { ProvisionalShipEligibility } from './provisionalBuild';
import type { DrawingStage } from './drawingPrelude';
import type {
  AncientManualSolarCast,
  AncientSolarSelectorMode,
  FixedAncientManualSolarPowerId,
} from './ancient/ancientChargeDeclaration';
import type { AncientSolarHoverValue } from './ancient/ancientSolarHoverValues';
import type { MatchupIntroViewModel } from './matchupIntro';
import type { WinStreakGameViewModel } from '../winStreak/types';

export type ReadySendingKind = 'default' | 'ancient-autocast';

export type ReadyUxState = {
  clickedThisPhase: boolean; // user explicitly clicked Ready in this phase instance
  sendingNow: boolean;       // client is awaiting server response for the Ready flow
  sendingKind: ReadySendingKind | null; // semantic submission captured when sending starts
};

export type ViewerMode = 'p1_player' | 'p2_player' | 'spectator' | 'unknown';

export type PlayerSeatKey = 'p1' | 'p2';

export interface ViewerSeatModel {
  allPlayers: any[];
  playerUsers: any[];
  viewerMode: ViewerMode;
  isViewerPlayer: boolean;
  isViewerSpectator: boolean;
  p1: any | null;
  p2: any | null;
  viewerParticipant: any | null;
  me: any | null;
  opponent: any | null;
  p1ReadyKey: string | null;
  p2ReadyKey: string | null;
  meReadyKey: string | null;
  opponentReadyKey: string | null;
}

export interface GameSessionViewerViewModel {
  viewerMode: ViewerMode;
  isSpectator: boolean;
  isPlayerViewer: boolean;
  p1Name: string;
  p2Name: string;
}

export type AuthoritativeStateSource = 'game_state' | 'intent_success' | 'intent_failure';

export interface FullStateRequestContext {
  gameId: string | null;
  viewerId: string | null;
  isCurrent: () => boolean;
}

export interface FullIntentViewReply {
  ok: true;
  stateViewVersion: 1;
  state: any;
}

export interface AuthoritativeStateApplyMeta {
  context?: FullStateRequestContext;
  source: AuthoritativeStateSource;
  requestSeq?: number;
  unlockEligible?: boolean;
}

export interface GameStateRequestMeta {
  context?: FullStateRequestContext;
  requestSeq: number;
  unlockEligible: boolean;
  resumeLockActivationRequestSeq: number | null;
}

export interface GameStateClockSnapshot {
  chargeStartsAtMsByPlayerId?: Record<string, number>;
  remainingMsByPlayerId: Record<string, number>;
  clocksAreLive: boolean;
  serverNowMs: number;
}

export interface GameStateHeadResponse {
  gameId: string;
  stateRevision: number;
  status: string;
  turnNumber: number;
  phaseKey: string;
  clock: GameStateClockSnapshot | null;
}

export interface AcceptedFullStateFingerprint {
  stateRevision: number;
  status: string;
  turnNumber: number;
  phaseKey: string;
}

export type EvolverChoiceId = 'hold' | 'oxite' | 'asterite';
export type CentaurChargeSubTabId = 'charges' | 'ship_of_equality';
export type BuildDrawingActionFamily = 'evolver' | 'frigate' | 'quantum_mystic';
export type FirstStrikeActionFamily =
  | 'domination'
  | 'sacrificial_pool'
  | 'spiral'
  | 'guardian';

export type HudStatusTone = 'ready' | 'neutral' | 'hidden';

export type LeftRailDiceManipulationShipDefId = 'LEV' | 'KNO' | 'CHR' | 'CUB';
export type MobileDiceModifierShipDefId = LeftRailDiceManipulationShipDefId;

export interface BattleLogTurnPlayerSummary {
  playerId: string;
  name: string;
  healthEnd: number;
  /** Optional for older archives; presence alone does not establish cap provenance. */
  maxHealthEnd?: number;
  healthDelta: number;
  fleetValueEnd: number;
}

export type BattleLogAnalysisBreakdownRow =
  | {
      rowKind: 'ship';
      label: string;
      count?: number;
      amount: number;
    }
  | {
      rowKind: 'solar_power';
      solarPowerId: LiveRowAncientSolarPowerId;
      label: string;
      count: number;
      amount: number;
    }
  | {
      rowKind: 'adjustment';
      label: string;
      amount: number;
    };

export interface BattleLogTurnPlayerAnalysis {
  damageTaken: number;
  healReceived: number;
  netHealthDelta: number;
  savedLinesEnd: number;
  savedJoiningLinesEnd: number;
  damageDealtBreakdown?: BattleLogAnalysisBreakdownRow[];
  healingReceivedBreakdown?: BattleLogAnalysisBreakdownRow[];
}

export interface BattleLogTurnSummary {
  turnNumber: number;
  diceValue: number | null;
  players: BattleLogTurnPlayerSummary[];
  buildLinesByPlayerId: Record<string, string[]>;
  battleLinesByPlayerId: Record<string, string[]>;
  analysisByPlayerId?: Record<string, BattleLogTurnPlayerAnalysis>;
}

export interface BattleLogHistoryResponse {
  gameId: string;
  revision: number;
  completedTurnCount: number;
  turns: BattleLogTurnSummary[];
}

export interface PublicTurnPhaseProgress {
  turnNumber: number;
  firstStrike: { expected: boolean; occurred: boolean };
  charges: { expected: boolean; occurred: boolean };
}

export type TurnPhaseMilestoneId =
  | 'dice_roll'
  | 'drawing'
  | 'first_strike'
  | 'charges'
  | 'turn_resolution';

export interface TurnPhaseMilestoneVm {
  id: TurnPhaseMilestoneId;
  label: string;
  isMandatory: boolean;
  isAvailable: boolean;
  hasOccurred: boolean;
}

export interface TurnPhaseVm {
  turnNumber: number | null;
  currentMilestone: TurnPhaseMilestoneId | null;
  context: TurnPhaseContext;
  milestones: TurnPhaseMilestoneVm[];
}

export type TurnPhaseContext = 'bootstrap' | 'species_selection' | 'turn';

export type TurnPhaseWrapStage = 'idle' | 'exit' | 'reposition' | 'enter';

export interface TurnPhasePresentationVm {
  presentedMilestone: TurnPhaseMilestoneId | null;
  presentedTurnNumber: number | null;
  slabPositionIndex: number | null;
  wrapStage: TurnPhaseWrapStage;
  headingContext: TurnPhaseContext;
  movementDurationMs: number;
  movementEasing: string;
  reducedMotion: boolean;
}

export interface GameStatsPlayerTurnViewModel {
  playerId: string;
  label: string;
  healthEnd: number;
  healthDelta: number;
  healingReceived: number;
  damageTaken: number;
  damageDealt: number;
  fleetValueEnd: number;
}

export interface GameStatsTurnViewModel {
  turnNumber: number;
  viewer: GameStatsPlayerTurnViewModel;
  opponent: GameStatsPlayerTurnViewModel;
  row2Net: number;
  row3Net: number;
}

export interface GameStatsPlayerSummaryViewModel {
  label: string;
  finalHealth: number;
  totalHealing: number;
  totalDamage: number;
  finalFleetValue: number;
}

export interface GameStatsViewModel {
  turnCount: number;
  turns: GameStatsTurnViewModel[];
  summary: {
    viewer: GameStatsPlayerSummaryViewModel;
    opponent: GameStatsPlayerSummaryViewModel;
  };
  labels: {
    viewerHealth: string;
    opponentHealth: string;
    viewerHealing: string;
    opponentDamage: string;
    viewerDamage: string;
    opponentHealing: string;
    viewerFleetValue: string;
    opponentFleetValue: string;
  };
  scaleHints: {
    pressureMax: number;
    fleetValueMax: number;
    healthFloor: number;
  };
}

export type GameSessionChatEntry =
  | {
      id?: string;
      type: 'message';
      playerId?: string;
      playerName?: string;
      content: string;
      timestamp: number;
    }
  | {
      id?: string;
      type: 'system';
      content: string;
      timestamp: number;
    }
  | {
      id?: string;
      type: 'rematch_invite';
      playerId?: string;
      playerName?: string;
      content: string;
      newGameId: string | null;
      timestamp: number;
    }
  | {
      id?: string;
      type: 'spectator_presence';
      presence: 'joined' | 'left';
      playerId: string;
      playerName: string;
      timestamp: number;
    };

export type LeftRailChatMessageVm =
  | {
      type: 'player';
      playerName: string;
      text: string;
    }
  | {
      type: 'system';
      text: string;
    }
  | {
      type: 'rematch_invite';
      text: string;
      targetGameId: string | null;
    }
  | {
      type: 'spectator_presence';
      presence: 'joined' | 'left';
      playerName: string;
    };

export type BattleLogTokenVm =
  | {
      kind: 'text';
      text: string;
    }
  | {
      kind: 'multiplier';
      text: 'x';
    }
  | {
      kind: 'ship';
      text: string;
      shipDefId: string;
      allowUpgradeColor: boolean;
      upgradeColorName?: string | null;
    };

export interface BattleLogLineVm {
  tokens: BattleLogTokenVm[];
  variant?: 'saved';
}

export interface BattleLogTurnSideVm {
  healthEnd: number;
  healthDelta: number;
  buildLines: BattleLogLineVm[];
  battleLines: BattleLogLineVm[];
}

export interface BattleLogTurnVm {
  turnNumber: number;
  diceValue: number | null;
  showBuildSection: boolean;
  showBattleSection: boolean;
  me: BattleLogTurnSideVm;
  opponent: BattleLogTurnSideVm;
}

export interface BattleLogThisTurnSideVm {
  buildLines: BattleLogLineVm[];
  battleLines: BattleLogLineVm[];
}

export interface BattleLogThisTurnVm {
  turnNumber: number;
  showBuildSection: boolean;
  showBattleSection: boolean;
  me: BattleLogThisTurnSideVm;
  opponent: BattleLogThisTurnSideVm;
}

export type ThisTurnMetricVm =
  | { state: 'concealed' | 'pending'; turnNumber: number }
  | { state: 'unavailable'; turnNumber: number; reason?: string }
  | {
      state: 'zero' | 'value';
      turnNumber: number;
      source:
        | 'estimated'
        | 'turn_start_baseline'
        | 'privacy_frozen'
        | 'held_actual'
        | 'last_actual'
        | 'final_actual';
      estimateMode?: 'base' | 'with_autocast';
      chargeDeclarationUncertain?: boolean;
      /** Another Solar Power is affordable, so this Autocast estimate may not happen. */
      otherSolarPowersPossible?: boolean;
      chargeDeclarationIdentity?: {
        declarationFingerprint: string;
        sourceContextKey: string;
      };
      total: number;
      rows: BoardStatBreakdownRowVm[];
    };

export interface ThisTurnMetricPairVm {
  current: ThisTurnMetricVm;
  last: ThisTurnMetricVm;
}

export interface ThisTurnPlayerMetricsVm {
  playerId: string | null;
  damage: ThisTurnMetricPairVm;
  healing: ThisTurnMetricPairVm;
}

export type ThisTurnBuildRowUnitSource =
  | 'public'
  | 'requester_capture'
  | 'local_draft'
  | 'canonical_preview'
  | 'canonical_committed';

export interface ThisTurnBuildRowUnitVm {
  source: ThisTurnBuildRowUnitSource;
  draftFingerprint?: string;
  lines: BattleLogLineVm[];
  hasShipBuildLine: boolean;
  hasUnknownBuildLine: boolean;
}

export interface ThisTurnLiveSideVm {
  buildRowUnits: ThisTurnBuildRowUnitVm[];
  battleLines: BattleLogLineVm[];
  buildVisibility: 'visible' | 'concealed';
  showSavedWhenEmpty: boolean;
}

export interface ThisTurnLiveLogVm {
  turnNumber: number;
  diceValue: number | null;
  lifecycle: 'live' | 'held' | 'archived';
  me: ThisTurnLiveSideVm;
  opponent: ThisTurnLiveSideVm;
}

export interface ThisTurnResolutionSnapshot {
  gameId: string;
  resolvedTurnNumber: number;
  isTerminalTurn: boolean;
  me: ThisTurnPlayerMetricsVm;
  opponent: ThisTurnPlayerMetricsVm;
  liveLog: ThisTurnLiveLogVm | null;
}

/** Additive resolution-time metadata, paired with existing last-turn aggregate maps. */
export interface ResolvedHealthResolutionMetadata {
  readonly resolvedTurnNumber: number;
  readonly finalHealthByPlayerId: Readonly<Record<string, number>>;
  readonly maxHealthByPlayerId: Readonly<Record<string, number>>;
}

export interface ResolvedHealthIdentity {
  readonly gameId: string;
  readonly viewerId: string;
  readonly viewerRole: 'player' | 'spectator';
  readonly leftPlayerId: string;
  readonly rightPlayerId: string;
}

export interface ResolvedHealthSide {
  readonly playerId: string;
  readonly startHealth: number;
  readonly damageTaken: number;
  readonly grossHealingReceived: number;
  readonly finalHealth: number;
  readonly actualNetDelta: number;
  readonly maxHealth: number;
  /** Explanatory position only; never a canonical outcome. */
  readonly damageStageHealth: number;
}

export interface ResolvedHealthOutcome {
  readonly isTerminal: boolean;
  readonly winnerPlayerId: string | null;
  readonly resultReason: string | null;
  /** Full-state envelopes can omit this scalar; null preserves an explicitly invalid value. */
  readonly result?: 'win' | 'draw' | null;
}

export interface ResolvedHealthSnapshot {
  readonly identity: Readonly<ResolvedHealthIdentity>;
  readonly continuityKey: string;
  readonly presentationKey: string;
  readonly resolvedTurnNumber: number;
  readonly source: 'intent' | 'poll';
  readonly eligibility: 'live';
  readonly left: Readonly<ResolvedHealthSide>;
  readonly right: Readonly<ResolvedHealthSide>;
  readonly outcome: Readonly<ResolvedHealthOutcome>;
}

export type ResolvedHealthPresentation =
  | { readonly mode: 'live'; readonly snapshot: ResolvedHealthSnapshot }
  | {
      readonly mode: 'settled';
      readonly identity: Readonly<ResolvedHealthIdentity>;
      readonly left: { readonly playerId: string; readonly health: number; readonly previousHealth: number; readonly maxHealth: number | null };
      readonly right: { readonly playerId: string; readonly health: number; readonly previousHealth: number; readonly maxHealth: number | null };
      readonly outcome: Readonly<ResolvedHealthOutcome>;
    };

/** Runtime facts for presentation ownership, independent of live-source release. */
export interface ResolvedHealthSessionPresentation {
  readonly identity: Readonly<ResolvedHealthIdentity>;
  readonly continuityKey: string;
  readonly observedResolvedTurnNumber: number | null;
  /** False while an intent's captured finals are ahead of the current authoritative DTO. */
  readonly settledIncludesLiveResolution?: boolean;
  readonly settled: Extract<ResolvedHealthPresentation, { mode: 'settled' }> | null;
}

/** A presentation receipt only; it cannot change a canonical result or phase. */
export type ResolvedHealthCompletionIdentity = Pick<ResolvedHealthSnapshot,
  'identity' | 'continuityKey' | 'presentationKey' | 'resolvedTurnNumber'>;

export interface ThisTurnPresentationVm {
  turnNumber: number;
  phaseKey: string;
  /** Settled inspection provenance; absent on the original live capture VM. */
  resolvedBreakdownPeriod?: {
    turnNumber: number;
    slot: 'current' | 'last';
    kind: 'final_turn' | 'last_turn';
  } | null;
  liveLog: ThisTurnLiveLogVm | null;
  me: ThisTurnPlayerMetricsVm;
  opponent: ThisTurnPlayerMetricsVm;
  archiveHandoff: {
    turnNumber: number;
    state: 'pending' | 'deferred';
  } | null;
  mobile: {
    pairKey: string;
    opponentDetail: 'last' | 'this_turn';
  };
}

export interface LeftRailDiceManipulationSlotViewModel {
  sourceShipDefId: LeftRailDiceManipulationShipDefId;
  diceValues?: Array<1 | 2 | 3 | 4 | 5 | 6>;
  animateKey?: number | string;
  highlighted?: boolean;
}

export interface MobileDiceModifierSlotViewModel {
  sourceShipDefId: MobileDiceModifierShipDefId;
  diceValues?: Array<1 | 2 | 3 | 4 | 5 | 6>;
  animateKey?: number | string;
  highlighted?: boolean;
}

export interface MobileDiceModifierSlotsViewModel {
  top: MobileDiceModifierSlotViewModel | null;
  bottom: MobileDiceModifierSlotViewModel | null;
}

export interface HudViewModel {
  clockIncrementSeconds: number | null;
  clockIncrementScopeKey: string | null;
  clockIncrementTurnNumber: number | null;

  // Player 1 (local, always left)
  p1Name: string;
  p1Species: string;
  p1IsExpertComputer?: boolean;
  p1IsOnline: boolean;
  p1Clock: string; // "MM:SS"
  p1IsReady: boolean;
  p1StatusText?: string;       // "Ready" or subphase label; undefined hides pill
  p1StatusTone: HudStatusTone; // ready | neutral | hidden
  
  // Player 2 (opponent, always right)
  p2Name: string;
  p2Species: string;
  p2IsExpertComputer?: boolean;
  p2IsOnline: boolean;
  p2Clock: string; // "MM:SS"
  p2IsReady: boolean;
  p2StatusText?: string;
  p2StatusTone: HudStatusTone;
}

export interface LeftRailViewModel {
  diceRollDurationMs?: number;
  // Dice
  diceValue: 1 | 2 | 3 | 4 | 5 | 6;
  diceAnimateKey: number; // increments on each DICE_ROLLED event (drives animation)
  diceManipulationSlots: {
    left: LeftRailDiceManipulationSlotViewModel[];
    right: LeftRailDiceManipulationSlotViewModel[];
  };
  
  // Phase card
  turn: number;
  phase: string; // "BUILD PHASE", "BATTLE PHASE"
  phaseIcon: 'build' | 'battle';
  subphase: string;
  
  // Chat
  gameCode: string;
  chatMessages: LeftRailChatMessageVm[];
  drawOffer: {
    fromPlayer: string;
    canRespond: boolean;
  } | null;
  
  // Battle log
  battleLogNames: {
    me: string;
    opponent: string;
  };
  battleLogThisTurn: BattleLogThisTurnVm | null;
  battleLogStartMessage: string | null;
  battleLogTurns: BattleLogTurnVm[];
  battleLogCompletedTurnCount: number;
}

export interface BoardFleetSummary {
  shipDefId: string;
  count: number;

  /**
   * Semantic fleet bucket identity.
   * - default: shipDefId
   * - maxCharges=1 split: `${shipDefId}__charges_1` / `${shipDefId}__charges_0`
   * - maxCharges>1 active: `${shipDefId}__inst_${instanceId}`
   * - maxCharges>1 depleted bucket: `${shipDefId}__charges_0`
   *
   * This remains the semantic key used by targeting and preview lookup paths.
   */
  stackKey: string;

  /**
   * Live board/render identity.
   * Owned by client-runtime reconciliation and used for React keys, FLIP, and
   * animation bookkeeping.
   */
  renderKey: string;

  /**
   * Lightweight runtime metadata used to reconcile render identity across
   * semantic stack changes.
   */
  memberInstanceIds: string[];

  /**
   * Optional condition (used later for graphics selection).
   * Only required for charge-split/bucket stacks.
   */
  condition?: 'charges_1' | 'charges_0';

  /**
   * Current charge count for maxCharges>1 active instance entries.
   * Used to select charges_X graphic variant (e.g. charges_6, charges_4, charges_0).
   * Only populated for active instances with maxCharges > 1.
   */
  currentCharges?: number | null;

  /**
   * Optional small caption rendered under the ship graphic.
   * Purely presentational (client-side).
   */
  caption?: string | null;
}

export type BoardTargetSelectedTone = 'red' | 'cyan' | 'purple';

export interface BoardShipEffectVm {
  activationKey: string;
  instanceId: string;
  kind: 'destroy' | 'steal' | 'copy';
  sourceShipDefId?: string;
}

export interface ShipEffectAudioVm {
  scopeKey: string;
  impactKey: string | null;
  suppressedVoidInstanceIds: string[];
  authoritativeVoidInstanceIds: string[];
  baseline: boolean;
}

export interface BoardDestroyTargetState {
  isTargetable: boolean;
  isHovered: boolean;
  isSelected: boolean;
  selectedTone?: BoardTargetSelectedTone;
}

export interface BoardDestroyTargetingViewModel {
  activeSourceInstanceId: string | null;
  targetStatesBySide: {
    my: Record<string, BoardDestroyTargetState>;
    opponent: Record<string, BoardDestroyTargetState>;
  };
  previewShipDefIdBySide: {
    my: Partial<Record<string, ShipDefId>>;
    opponent: Partial<Record<string, ShipDefId>>;
  };
}

export type LiveRowAncientSolarPowerId =
  | 'SLIF'
  | 'SSTA'
  | 'SAST'
  | 'SSUP'
  | 'SCON'
  | 'SSIP'
  | 'SVOR'
  | 'SBLA'
  | 'SSIM';

export type BoardStatBreakdownRowVm =
  | {
      rowKind: 'ship';
      label: string;
      count?: number;
      amount: number;
      amountText: string;
    }
  | {
      rowKind: 'solar_power';
      solarPowerId: LiveRowAncientSolarPowerId;
      label: string;
      count: number;
      amount: number;
      amountText: string;
    }
  | {
      rowKind: 'adjustment';
      label: string;
      amount: number;
      amountText: string;
    };

export type AncientSolarDisplaySourceMode =
  | 'manual'
  | 'autocast'
  | 'cube_destruction';

export interface AncientSimulacrumDisplayPresentation {
  copiedShipDefId: ShipDefId;
  /** Historical field name; now the fresh copy's definition-backed charges. */
  capturedStartOfBattleCharges?: number;
  selectedNumber?: number;
}

interface BaseAncientSolarDisplayEntry {
  displayKey: string;
  authoritativeLedgerEntryId?: string;
  order: number;
  sourceMode: AncientSolarDisplaySourceMode;
  isLocalPreview: boolean;
  targetMarker?: {
    tone: BoardTargetSelectedTone;
    targetInstanceIds: string[];
  };
}

export type AncientSolarDisplayEntry =
  | (BaseAncientSolarDisplayEntry & {
      solarPowerId: Exclude<LiveRowAncientSolarPowerId, 'SSIM'>;
      simulacrumPresentation?: never;
      effectCaption?: number;
    })
  | (BaseAncientSolarDisplayEntry & {
      solarPowerId: 'SSIM';
      simulacrumPresentation: AncientSimulacrumDisplayPresentation;
      effectCaption?: never;
    });

export type BoardViewModel =
  | {
      mode: 'choose_species';
      selectedSpecies: SpeciesId;
      isComputerGame: boolean;
      selectedBotSpecies: ComputerBotSpeciesId;
      selectedBotDifficulty: ComputerDifficulty;
      gameUrl: string;
      isSpectator: boolean;
      canConfirmSpecies: boolean;
      isSpeciesSelectionComplete: boolean;
      speciesConfirmationPending: boolean;
      submittedSpecies: SpeciesId | null;
      speciesControlsLocked: boolean;
      isSpeciesConfirmedForDisplay: boolean;
      confirmDisabledReason?: string;
    }
  | {
      mode: 'board';
      mySpeciesId: SpeciesId;
      opponentSpeciesId: SpeciesId;
      
      turnNumber: number;
      showTurnStartEconomyPresentation: boolean;
      myHealth: number;
      opponentHealth: number;
      myMaxHealth: number;
      opponentMaxHealth: number;
      myFleet: BoardFleetSummary[];
      opponentFleet: BoardFleetSummary[];
      /** Live viewer-safe value, including build preview and materialisation holds. */
      presentedFleetValue?: { my: number; opponent: number };
      myVoidFleet: BoardFleetSummary[];
      opponentVoidFleet: BoardFleetSummary[];
      myAncientSolarEntries: AncientSolarDisplayEntry[];
      opponentAncientSolarEntries: AncientSolarDisplayEntry[];
      myFleetRenderOrder: string[];
      opponentFleetRenderOrder: string[];
      mobileDiceModifierSlots: MobileDiceModifierSlotsViewModel;
      myFleetHealthDeltaFlash?: FleetAreaHealthDeltaFlashVm;
      opponentFleetHealthDeltaFlash?: FleetAreaHealthDeltaFlashVm;
      healthDeltaPresentationKey?: string;
      fleetAnim: FleetAnimVM; // Animation tokens (DEF/FIG only)
      
      // Last turn deltas (server-authoritative)
      myLastTurnHeal: number;
      myLastTurnDamage: number;
      myLastTurnNet: number;
      opponentLastTurnHeal: number;
      opponentLastTurnDamage: number;
      opponentLastTurnNet: number;
      myLastDamageBreakdownRows: BoardStatBreakdownRowVm[];
      opponentLastDamageBreakdownRows: BoardStatBreakdownRowVm[];
      myLastHealingBreakdownRows: BoardStatBreakdownRowVm[];
      opponentLastHealingBreakdownRows: BoardStatBreakdownRowVm[];
      
      // Bonus lines (server-authoritative)
      myBonusLines: number;
      opponentBonusLines: number;
      myBonusLinesOnEven: number;
      opponentBonusLinesOnEven: number;
      myDisplayedSavedLines: number;
      opponentDisplayedSavedLines: number;
      myDisplayedSavedJoiningLines: number;
      opponentDisplayedSavedJoiningLines: number;
      mySavedJoiningLines: number;
      opponentSavedJoiningLines: number;
      myJoiningBonusLines: number;
      opponentJoiningBonusLines: number;
      myBonusBreakdownRows: BoardStatBreakdownRowVm[];
      opponentBonusBreakdownRows: BoardStatBreakdownRowVm[];
      
      // Animation stagger plan
      activationStaggerPlan: ActivationStaggerPlan;

      // Client-only one-shot presentation trigger for left/my reveal blur
      presentedMyRevealBlurSeq?: number;

      // Client-only one-shot presentation trigger for opponent reveal blur
      presentedOpponentRevealBlurSeq: number;

      // Client-only targeting affordances derived from server-provided validTargets
      destroyTargeting?: BoardDestroyTargetingViewModel;
      shipEffects?: { my: Record<string, BoardShipEffectVm>; opponent: Record<string, BoardShipEffectVm> };
      retainedShipRenderKeys?: { my: string[]; opponent: string[] };
      shipEffectAudio?: ShipEffectAudioVm;
    };

// Type alias for choose species board mode
export type ChooseSpeciesBoardVm = Extract<BoardViewModel, { mode: 'choose_species' }>;

export interface BottomActionRailViewModel {
  // Subphase info
  subphaseTitle: string; // e.g., "Subphase information"
  subphaseTitleSuffix?: string | null;
  mobileSubphaseTitleExtra?: string | null;
  subphaseSubheading: string;
  
  // Ready controls
  canUndoActions: boolean;
  drawingSubmitInFlight: boolean;
  /** If false, BottomActionRail must not render the Ready button at all (game finished). */
  readyButtonVisible: boolean;
  readyButtonLabel: string; // e.g., "READY", "WAITING", "GAME OVER"
  readyButtonNote: string | null;
  nextPhaseLabel: string; // e.g., "BATTLE PHASE"
  readyDisabled: boolean;
  readyDisabledReason: string | null;
  
  // NEW: server-authoritative ready indicator for button selected state
  readySelected: boolean;
  
  // Misc
  spectatorCount: number;
  isSpectatorViewer: boolean;
}

// Action Panel Tab ID (fixed set of reference tabs)
export type ActionPanelTabId =
  | 'tab.catalog.selected'   // choose_species mode only
  | 'tab.catalog.self'       // in-game reference tab
  | 'tab.catalog.opponent'   // in-game reference tab (conditional)
  | 'tab.actions'            // ship choice actions (conditional)
  | 'tab.menu';

export interface ActionPanelTabVm {
  tabId: ActionPanelTabId;
  label: string;              // e.g. "[Species 1]" "[Species 2]" "Menu"
  visible: boolean;           // opponent tab hidden when same species
  targetPanelId: ActionPanelId; // which panel this tab jumps to
  needsAttention?: boolean;    // pulses: a ship in this catalogue can be built now
}

export type HealthResolutionValueTone = 'damage' | 'heal' | 'neutral';

export interface HealthResolutionSideVm {
  nameText: string;
  prefixText: string;
  valueText: string;
  suffixText: string;
  valueTone: HealthResolutionValueTone;
}

export interface HealthResolutionPresentationVm {
  timingProfile?: import('./clienteffects/turnPhasePresentationTiming').TurnPresentationTimingProfile;
  presentationKey: string;
  resolvedTurnNumber: number;
  displayTurnNumber: number;
  isTerminalTurn: boolean;
  left: HealthResolutionSideVm;
  right: HealthResolutionSideVm;
}

export interface FleetAreaHealthDeltaFlashVm {
  presentationKey: string;
  tone: 'heal' | 'damage' | 'max';
  peakOpacity: number;
}

export interface ActionPanelBuildCatalogueViewModel {
  context: 'buildable' | 'reference_only' | 'unavailable';
  unavailableExplanation: 'build_in_drawing_phase' | null;
  canAddShipById: Partial<Record<ShipDefId, boolean>>;
  displayCostByShipId: Partial<Record<ShipDefId, number>>;
  eligibilityByShipId: Partial<Record<ShipDefId, ProvisionalShipEligibility>>;
  catalogueChallengeIndicator: {
    shipDefId: ShipDefId;
    condition: 'with' | 'without';
  } | null;
}

export type AncientCatalogueEnergyMode = 'reference' | 'dormant' | 'active';

export interface AncientCatalogueEnergyDisplay {
  mode: AncientCatalogueEnergyMode;
  pool: {
    green: number;
    red: number;
    blue: number;
  };
  capacity: {
    green: number;
    red: number;
    blue: number;
  };
}

export type CubeDiceChoiceId =
  | 'main'
  | `cube:${string}`;

export type CubeDiceValue =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6;

export interface CubeDiceChoiceOptionVm {
  choiceId: CubeDiceChoiceId;
  kind: 'main' | 'cube';
  value: CubeDiceValue;
  sourceInstanceId?: string;
}

export interface CubeDiceChoicePanelVm {
  sourceInstanceId: string;
  selectedChoiceId: CubeDiceChoiceId;
  mainChoice: CubeDiceChoiceOptionVm & {
    choiceId: 'main';
    kind: 'main';
  };
  cubeChoices: Array<
    CubeDiceChoiceOptionVm & {
      choiceId: `cube:${string}`;
      kind: 'cube';
      sourceInstanceId: string;
    }
  >;
}

export interface ActionPanelViewModel {
  /** Delays result takeovers only; canonical endOfGame remains available. */
  terminalPresentationPending?: boolean;
  activePanelId: ActionPanelId;
  tabs: ActionPanelTabVm[];
  buildCatalogue: ActionPanelBuildCatalogueViewModel;
  drawingStage?: DrawingStage;
  menu: {
    title: string;
    opponentIsExpertComputer?: boolean;
    subtitle: string;

    // Turn Flow widget (Menu panel)
    turnNumber: number;
    phaseKey: string;
    isSpectator: boolean;
    hasActionsForMe: boolean;
    canOfferDraw: boolean;
    canResign: boolean;
    canAbortGame?: boolean;
    shipPowersSpecies?: { left: SpeciesId; right: SpeciesId } | null;
  };
  endOfGame?: {
    bannerText: string;
    bannerBgCssVar: string; // "var(--shapeships-...)"
    metaLeftText: string;
    metaRightText: string;
    rematchHelperText: string;
  };
  healthResolutionOverlay?: HealthResolutionPresentationVm;
  tabInteractionLocked?: boolean;

  // NEW (UI-derivations for panels)
  frigateDrawing?: { frigateCount: number; selectedTriggers: number[] };
  quantumMysticDrawing?: { quantumMysticCount: number; selectedNumbers: number[] };
  evolverDrawing?: {
    rows: Array<{
      rowId: string;
      choiceId: EvolverChoiceId;
    }>;
  };
  cubeDiceChoice?: CubeDiceChoicePanelVm;

  shipChoices?: {
    groups: ShipChoicesPanelGroup[];
    selectedChoiceIdBySourceInstanceId?: Record<string, string>;
    centaurChargeTabs?: {
      activeTab: CentaurChargeSubTabId;
      availableTabs: CentaurChargeSubTabId[];
    };
  };

  ancientChargeDeclaration?: {
    stage: 'charges' | 'powers';
    hadChargeStage: boolean;
    entryDisposition: 'unresolved' | 'manual' | 'auto-submitting';
    manualOnlyPauseRequired: boolean;
    chargesDirectSubmissionEligible: boolean;
    provisionalEnergy: {
      green: number;
      red: number;
      blue: number;
    };
    provisionalEnergyCapacity: {
      green: number;
      red: number;
      blue: number;
    };
    localManualSolarCasts: AncientManualSolarCast[];
    canCastManualSolarPowerById: Record<FixedAncientManualSolarPowerId, boolean>;
    solarHoverValuesById: Partial<Record<ShipDefId, AncientSolarHoverValue>>;
    selectorMode: AncientSolarSelectorMode | null;
    siphonSelector: {
      maxSpend: number;
      canOpen: boolean;
    };
    simulacrumSelector: {
      canOpen: boolean;
      blueAvailable: number;
      hoveredPreviewBlueCost: number | null;
      hasLegalTargetBeforeAffordability: boolean;
    };
    blackHoleSelector: {
      canOpen: boolean;
      requiredTargetCount: number;
      selectedTargetCount: number;
      damagePreview: number;
    };
    autocastEnabled: boolean;
    attemptUnresolved: boolean;
    rejectionRecoveryPending: boolean;
  };

  ancientCatalogueEnergy?: AncientCatalogueEnergyDisplay;
  ancientAutocastEnabled: boolean;

  phaseLocalFamilySwitch?: {
    phase: 'build.drawing';
    activeFamily: BuildDrawingActionFamily;
    availableFamilies: BuildDrawingActionFamily[];
  };

  largeChoicePanel?: {
    title?: string;
    instruction?: string;
  };

  // Server-projected actions for this phase (empty array when none)
  availableActions: any[];

  // Selection state for server-choice panels
  selectedChoiceIdBySourceInstanceId: Record<string, string>;
}

export interface GameSessionViewModel {
  turnPresentation?: import('./clienteffects/turnPhasePresentationTiming').TurnPresentationCapture | null;
  diceSoundSchedule?: import('./clienteffects/turnPhasePresentationTiming').TurnDiceSoundSchedule | null;
  /** Viewer-safe authoritative species, before presentation defaults or previews. */
  displayLeftSpeciesId?: SpeciesId | null;
  displayRightSpeciesId?: SpeciesId | null;
  /** Presentation data only; authoritative stats/effects retain their inputs. */
  resolvedHealth?: ResolvedHealthPresentation | null;
  resolvedHealthSession?: ResolvedHealthSessionPresentation | null;
  isBootstrapping: boolean; // true until valid server state with valid phaseKey
  viewer: GameSessionViewerViewModel;
  matchupIntro: MatchupIntroViewModel | null;
  missionChallenge: MissionChallengeViewModel | null;
  gameStats: GameStatsViewModel | null;
  thisTurn: ThisTurnPresentationVm | null;
  presentedThisTurnStats: ThisTurnPresentationVm | null;
  turnPhases: TurnPhaseVm;
  turnPhasePresentation: TurnPhasePresentationVm;
  hud: HudViewModel;
  leftRail: LeftRailViewModel;
  board: BoardViewModel;
  bottomActionRail: BottomActionRailViewModel;
  actionPanel: ActionPanelViewModel;
  winStreak: WinStreakGameViewModel;
}

// ============================================================================
// ACTION CALLBACKS
// ============================================================================

export interface GameSessionActions {
  onShipEffectImpact?: (activationKey: string) => void;
  onShipEffectComplete?: (activationKey: string, instanceId: string) => void;
  onReadyToggle: () => void;
  onUndoActions: () => void;
  onOpenMenu: () => void;
  onSetMinimizeMissionsThisSession: (enabled: boolean) => void;
  onAcknowledgeMissionIntro: () => void;
  onActionPanelTabClick: (tabId: ActionPanelTabId) => void;
  onShipClick: (shipId: string) => void;
  onSendChat: (text: string) => void;
  onLeaveSpectator: () => Promise<void>;
  onAcceptDraw: () => void;
  onRefuseDraw: () => void;
  onOpenBattleLogFullscreen: () => void;
  onSelectSpecies: (species: SpeciesId) => void;
  onSelectBotSpecies: (species: ComputerBotSpeciesId) => void;
  onSelectBotDifficulty: (difficulty: ComputerDifficulty) => void;
  onConfirmSpecies: () => void;
  onCopyGameUrl: () => void;
  onBuildShip: (shipDefId: ShipDefId) => void; // Chunk 6: Local build preview
  onOfferDraw: () => void;
  onResignGame: () => void;
  onRematch: () => void;
  onResetWinStreak: () => Promise<void>;
  onRetryWinStreakReset: () => Promise<void>;
  onJoinRematchInvite?: (gameId: string) => void;
  onDownloadBattleLog: () => void;
  onSelectShipChoiceForInstance: (sourceInstanceId: string, choiceId: string) => void;
  onCastAncientSolarPower: (solarPowerId: FixedAncientManualSolarPowerId) => void;
  onOpenAncientSolarSelector: (mode: AncientSolarSelectorMode) => void;
  onCancelAncientSolarSelector: () => void;
  onCastAncientSiphon: (lockedAmount: number) => void;
  onSetAncientAutocastEnabled: (enabled: boolean) => void;
  onSelectCentaurChargeSubTab: (tabId: CentaurChargeSubTabId) => void;
  onSelectFrigateTrigger: (frigateIndex: number, triggerNumber: number) => void;
  onSelectQuantumMysticNumber: (quantumMysticIndex: number, selectedNumber: number) => void;
  onSelectEvolverChoice: (rowId: string, choiceId: EvolverChoiceId) => void;
  onSelectBuildDrawingFamily?: (family: BuildDrawingActionFamily) => void;
  onBoardBackgroundMouseDown: () => void;
  onDestroyTargetStackHoverChange: (side: 'my' | 'opponent', stackKey: string | null) => void;
  onDestroyTargetStackMouseDown: (side: 'my' | 'opponent', stackKey: string) => void;
}
export type ComputerBotSpeciesId = SpeciesId;
export type ComputerDifficulty = 'normal' | 'expert';

export interface MissionChallengeMissionViewModel {
  id: string;
  year: number;
  title: string;
  location: string;
  author: string;
  paragraphs: string[];
  findingIds: string[];
}

export interface MissionChallengeResultViewModel {
  missionSucceeded: boolean;
  fleetConditionMet: boolean;
  challengeSucceeded: boolean;
}

export interface MissionChallengeViewModel {
  mission: MissionChallengeMissionViewModel;
  challenge: {
    shipDefId: ShipDefId;
    condition: 'with' | 'without';
  };
  introPending: boolean;
  isIntroAcknowledgementPending: boolean;
  shouldPresentInitialIntro: boolean;
  isFinished: boolean;
  result: MissionChallengeResultViewModel | null;
  minimizeMissionsThisSession: boolean;
}
