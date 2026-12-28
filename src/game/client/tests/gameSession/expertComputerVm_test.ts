import { expect, test } from 'vitest';
import { mapGameSessionVm } from '../../gameSession/mapVm';

type MapperArgs = Parameters<typeof mapGameSessionVm>[0];
const p1 = { id: 'p1', role: 'player', name: 'Judd', species: 'human' };
const p2 = { id: 'p2', role: 'player', name: 'Computer', species: 'ancient' };

function mapperArgs(overrides: Partial<MapperArgs> = {}): MapperArgs {
  return {
    isBootstrapping: false,
    viewer: { viewerMode: 'p1_player', isSpectator: false, isPlayerViewer: true, p1Name: p1.name, p2Name: p2.name },
    matchupIntro: null,
    missionChallenge: null,
    winStreak: {
      currentCount: 0, displayCount: 0, streakState: 'hidden', shouldShowContent: false,
      appliedBonus: { count: 0, recipientPlayerId: null, recipientSide: null, turnOneHoverEligible: false },
      reset: { serverCanRestart: false, canSubmit: false, busy: false, retryAvailable: false, error: null },
    },
    me: p1,
    opponent: p2,
    displayLeftPlayer: p1,
    displayRightPlayer: p2,
    displayLeftSpeciesLabel: 'Human',
    displayRightSpeciesLabel: 'Ancient',
    displayLeftSpeciesId: 'human',
    displayRightSpeciesId: 'ancient',
    p1HasJoined: true,
    p2HasJoined: true,
    p1IsReady: false,
    p2IsReady: false,
    p1ClockFormatted: '00:00',
    p2ClockFormatted: '00:00',
    clockIncrementSeconds: null,
    clockIncrementScopeKey: null,
    clockIncrementTurnNumber: null,
    p1StatusTone: 'hidden',
    p2StatusTone: 'hidden',
    turnNumber: 5,
    phaseKey: 'build.dice_roll',
    phaseIcon: 'build',
    turnPhaseProgress: null,
    effectiveGameId: 'test-game',
    allPlayers: [p1, p2],
    activePanelId: 'ap.menu.root',
    tabs: [],
    buildCatalogue: {
      context: 'reference_only', unavailableExplanation: null, canAddShipById: {},
      displayCostByShipId: {}, eligibilityByShipId: {}, catalogueChallengeIndicator: null,
    },
    drawingStage: { kind: 'passive' },
    board: {
      mode: 'board', mySpeciesId: 'human', opponentSpeciesId: 'ancient', turnNumber: 5,
      showTurnStartEconomyPresentation: false,
      myHealth: 25, opponentHealth: 25, myMaxHealth: 25, opponentMaxHealth: 25,
      myFleet: [], opponentFleet: [], myVoidFleet: [], opponentVoidFleet: [],
      myAncientSolarEntries: [], opponentAncientSolarEntries: [],
      myFleetRenderOrder: [], opponentFleetRenderOrder: [],
      mobileDiceModifierSlots: { top: null, bottom: null },
      fleetAnim: { my: {}, opponent: {} },
      myLastTurnHeal: 0, myLastTurnDamage: 0, myLastTurnNet: 0,
      opponentLastTurnHeal: 0, opponentLastTurnDamage: 0, opponentLastTurnNet: 0,
      myLastDamageBreakdownRows: [], opponentLastDamageBreakdownRows: [],
      myLastHealingBreakdownRows: [], opponentLastHealingBreakdownRows: [],
      myBonusLines: 0, opponentBonusLines: 0, myBonusLinesOnEven: 0, opponentBonusLinesOnEven: 0,
      myDisplayedSavedLines: 0, opponentDisplayedSavedLines: 0,
      myDisplayedSavedJoiningLines: 0, opponentDisplayedSavedJoiningLines: 0,
      mySavedJoiningLines: 0, opponentSavedJoiningLines: 0,
      myJoiningBonusLines: 0, opponentJoiningBonusLines: 0,
      myBonusBreakdownRows: [], opponentBonusBreakdownRows: [],
      activationStaggerPlan: { myIndexByShipId: {}, opponentIndexByShipId: {} },
      presentedOpponentRevealBlurSeq: 0,
    },
    healthResolutionLockActive: false,
    healthResolutionPresentationActive: false,
    readyEnabled: true,
    readyDisabledReason: null,
    resumeSyncLocked: false,
    currentTurnDicePresentationSettled: true,
    battleLogHistory: null,
    thisTurn: null,
    presentedThisTurnStats: null,
    getMajorPhaseLabel: () => 'Build',
    getSubphaseLabelFromPhaseKey: () => 'Dice roll',
    chatEntries: [],
    isFinished: false,
    winnerPlayerId: null,
    resultReason: null,
    readyUx: { clickedThisPhase: false, sendingNow: false, sendingKind: null },
    availableActions: [],
    selectedChoiceIdBySourceInstanceId: {},
    allocatedDestroyTargetIdsBySourceInstanceId: {},
    allocatedDestroyTargetIdBySourceInstanceId: {},
    destroyTargetSatisfiedBySourceInstanceId: {},
    gameData: { ships: {} },
    shipsByPlayerId: {},
    presentedChronoswarmRolls: [2, 4, 6],
    presentedCubeDiceValueByPlayerId: { p1: 3, p2: 5 },
    leftRailDiceValue: 2,
    leftRailDiceAnimateKey: 7,
    leftRailChronoswarmAnimateKey: 11,
    leftRailCubeAnimateKey: 13,
    buildPreviewCounts: {},
    frigateSelectedTriggers: [],
    quantumMysticSelectedNumbers: [],
    evolverRowIds: [],
    evolverChoicesByRowId: {},
    ancientAutocastEnabled: false,
    ...overrides,
  };
}

test.each([false, true])('Expert projection is visible to players and spectators (%s)', (isSpectator) => {
  const args = mapperArgs({ controllersByPlayerId: { p1: { kind: 'player' }, p2: { kind: 'bot', difficulty: 'expert' } } });
  args.viewer = { ...args.viewer, viewerMode: isSpectator ? 'spectator' : 'p1_player', isSpectator, isPlayerViewer: !isSpectator };
  const vm = mapGameSessionVm(args);
  expect(vm.hud.p1IsExpertComputer).toBe(false);
  expect(vm.hud.p2IsExpertComputer).toBe(true);
  expect(vm.actionPanel.menu.opponentIsExpertComputer).toBe(true);
  expect(vm.hud.p1Name).toBe('Judd');
  expect(vm.hud.p2Name).toBe('Computer');
  expect(vm.hud.p1Species).toBe('Human');
  expect(vm.hud.p2Species).toBe('Ancient');
  expect(vm.actionPanel.menu.title).toBe('Judd vs Computer');
});

const normalControllers: Array<MapperArgs['controllersByPlayerId']> = [
  undefined, {}, { p1: { kind: 'player' }, p2: { kind: 'bot' } },
];

test.each(normalControllers)(
  'Normal, multiplayer and unresolved projections have no Expert flags (%j)', (controllersByPlayerId) => {
    const vm = mapGameSessionVm(mapperArgs({ controllersByPlayerId }));
    expect(vm.hud.p1IsExpertComputer).toBe(false);
    expect(vm.hud.p2IsExpertComputer).toBe(false);
    expect(vm.actionPanel.menu.opponentIsExpertComputer).toBe(false);
  },
);

test('Expert HUD flags follow display seats when the computer is on the left', () => {
  const args = mapperArgs({
    displayLeftPlayer: p2, displayRightPlayer: p1,
    displayLeftSpeciesLabel: 'Ancient', displayRightSpeciesLabel: 'Human',
    displayLeftSpeciesId: 'ancient', displayRightSpeciesId: 'human',
    controllersByPlayerId: { p1: { kind: 'player' }, p2: { kind: 'bot', difficulty: 'expert' } },
  });
  const vm = mapGameSessionVm(args);
  expect(vm.hud.p1IsExpertComputer).toBe(true);
  expect(vm.hud.p2IsExpertComputer).toBe(false);
  expect(vm.actionPanel.menu.opponentIsExpertComputer).toBe(false);
});

test('Expert presentation leaves Game Over metadata and the shared title unchanged', () => {
  const vm = mapGameSessionVm(mapperArgs({
    isFinished: true, winnerPlayerId: 'p1', resultReason: 'decisive',
    controllersByPlayerId: { p2: { kind: 'bot', difficulty: 'expert' } },
  }));
  expect(vm.actionPanel.menu.title).toBe('Judd vs Computer');
  expect(vm.actionPanel.endOfGame?.metaRightText).toBe('Judd vs Computer');
  expect(vm.hud.p2Species).toBe('Ancient');
});
