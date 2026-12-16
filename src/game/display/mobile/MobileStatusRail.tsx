import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Dice } from '../../../components/ui/primitives';
import type {
  BoardViewModel,
  GameSessionViewModel,
  HudStatusTone,
  HudViewModel,
  LeftRailViewModel,
} from '../../client/useGameSession';
import { MobileDiceModifierSlots } from './MobileDiceModifierSlots';
import { ClockWithIncrement } from '../shared/ClockWithIncrement';
import { formatHealthChange } from '../layout/boardStage/healthBreakdownPresentation';
import { HealthBar, HealthBarLegend } from '../healthBars/HealthBar';
import { useHealthDeltaTransition } from '../healthBars/healthDeltaPulse';
import { getResolvedHealthIdentityKey } from '../../client/gameSession/resolvedHealth';
import {
  useHealthBarLegend, useMobileHealthBarAxisLength, type SessionHealthBarPresentation,
} from '../healthBars/useSessionHealthBarPresentation';
import {
  buildMobileHealthPoolMetrics,
  MOBILE_STATUS_STAT_ORDER,
  type MobileHudMetricPairVm,
} from './mobileStatPresentation';

type MobileBoardViewModel = Extract<BoardViewModel, { mode: 'board' }>;
type MobileRowPosition = 'top' | 'bottom';

interface MobileStatusRailProps {
  healthBarPresentation: SessionHealthBarPresentation | null;
  topRowRef?: RefObject<HTMLDivElement | null>;
  bottomRowRef?: RefObject<HTMLDivElement | null>;
  hudVm: HudViewModel;
  boardVm: MobileBoardViewModel;
  leftRailVm: LeftRailViewModel;
  thisTurn: GameSessionViewModel['thisTurn'];
  mobileDiceModifierSlots: MobileBoardViewModel['mobileDiceModifierSlots'];
  firstTurnBuildHelperEligible?: boolean;
  firstTurnBuildHelperDismissSignal?: number;
  onFirstTurnBuildHelperDismiss?: () => void;
  topHealthAnchorRef?: RefObject<HTMLButtonElement | null>;
  bottomHealthAnchorRef?: RefObject<HTMLButtonElement | null>;
  topStatsAnchorRef?: RefObject<HTMLButtonElement | null>;
  bottomStatsAnchorRef?: RefObject<HTMLButtonElement | null>;
  healthDeltaVisible?: boolean;
  popoverExpanded?: boolean;
  onPopoverToggle?: () => void;
}

export interface MobileStatusRailRowData {
  name: string;
  statusText: string;
  statusTone: HudStatusTone;
  isOnline: boolean;
  health?: number;
  maxHealth?: number | null;
  healthNumberCharacters?: number;
  netDelta?: number;
  healing?: MobileHudMetricPairVm;
  damage?: MobileHudMetricPairVm;
  bonus?: number;
  joiningBonus?: number;
  savedLines?: number;
  savedJoiningLines?: number;
}

interface MobileStatusRailFrameProps {
  topRow: MobileStatusRailRowData;
  bottomRow: MobileStatusRailRowData;
  showDeltas?: boolean;
  deltaKey?: string;
  animateDelta?: boolean;
  settledDelta?: boolean;
  topClock: string;
  bottomClock: string;
  clockIncrementSeconds?: number | null;
  clockIncrementScopeKey?: string | null;
  clockIncrementTurnNumber?: number | null;
  diceValue: LeftRailViewModel['diceValue'];
  diceAnimateKey: number;
  diceRollDurationMs?: number;
  healthBars?: ReactNode;
  statusColumnRef?: RefObject<HTMLDivElement | null>;
  mobileDiceModifierSlots?: MobileBoardViewModel['mobileDiceModifierSlots'];
  firstTurnBuildHelperEligible?: boolean;
  firstTurnBuildHelperDismissSignal?: number;
  onFirstTurnBuildHelperDismiss?: () => void;
  topRowRef?: RefObject<HTMLDivElement | null>;
  bottomRowRef?: RefObject<HTMLDivElement | null>;
  topHealthAnchorRef?: RefObject<HTMLButtonElement | null>;
  bottomHealthAnchorRef?: RefObject<HTMLButtonElement | null>;
  topStatsAnchorRef?: RefObject<HTMLButtonElement | null>;
  bottomStatsAnchorRef?: RefObject<HTMLButtonElement | null>;
  popoverExpanded?: boolean;
  onPopoverToggle?: () => void;
}

const EMPTY_MOBILE_DICE_MODIFIER_SLOTS: MobileBoardViewModel['mobileDiceModifierSlots'] = {
  top: null,
  bottom: null,
};

/** Owner-tunable pill values; the row keeps its existing reservation. */
const MOBILE_HEALTH_DELTA_PILL = 'inline-flex min-h-[16px] h-[16px] min-w-[26px] items-center justify-center rounded-[3px] px-[2px] text-[14px] font-bold leading-[16px] text-[var(--shapeships-black)]';

const FIRST_TURN_BUILD_HELPER_SHOW_DELAY_MS = 500;
const FIRST_TURN_BUILD_HELPER_FADE_MS = 150;

export function MobileStatusRail({
  healthBarPresentation,
  topRowRef,
  bottomRowRef,
  hudVm,
  boardVm,
  leftRailVm,
  thisTurn,
  mobileDiceModifierSlots,
  firstTurnBuildHelperEligible = false,
  firstTurnBuildHelperDismissSignal = 0,
  onFirstTurnBuildHelperDismiss,
  topHealthAnchorRef,
  bottomHealthAnchorRef,
  topStatsAnchorRef,
  bottomStatsAnchorRef,
  healthDeltaVisible,
  popoverExpanded = false,
  onPopoverToggle,
}: MobileStatusRailProps) {
  const statusColumnRef = useRef<HTMLDivElement | null>(null);
  const axisLength = useMobileHealthBarAxisLength(statusColumnRef);
  const legendLabels = useHealthBarLegend(healthBarPresentation, axisLength, 'mobile');
  const settledDelta = !healthBarPresentation || (healthBarPresentation.deltaSettled === true &&
    healthBarPresentation.numbers.left === boardVm.myHealth && healthBarPresentation.numbers.right === boardVm.opponentHealth);
  const capturedDelta = settledDelta ? null : healthBarPresentation?.delta;
  const numberCharacters = (side: 'left' | 'right') => {
    const captured = healthBarPresentation?.sequence?.snapshot[side];
    return captured ? Math.max(String(Math.round(captured.startHealth)).length,
      String(Math.round(captured.finalHealth)).length) : undefined;
  };
  const opponentDisplayedBonus = boardVm.opponentBonusLines;
  const myDisplayedBonus = boardVm.myBonusLines;

  const opponentStatus: MobileStatusRailRowData = {
    name: hudVm.p2Name,
    statusText: hudVm.p2StatusText ?? '',
    statusTone: hudVm.p2StatusTone,
    isOnline: hudVm.p2IsOnline,
    health: Math.round(healthBarPresentation?.numbers.right ?? boardVm.opponentHealth),
    maxHealth: healthBarPresentation?.scale.rightCap.value,
    healthNumberCharacters: numberCharacters('right'),
    netDelta: capturedDelta?.right ?? boardVm.opponentLastTurnNet,
    ...buildMobileHealthPoolMetrics(thisTurn, 'opponent'),
    bonus: boardVm.showTurnStartEconomyPresentation
      ? opponentDisplayedBonus
      : undefined,
    joiningBonus: boardVm.showTurnStartEconomyPresentation
      ? boardVm.opponentJoiningBonusLines
      : undefined,
    savedLines: boardVm.showTurnStartEconomyPresentation
      ? boardVm.opponentDisplayedSavedLines
      : undefined,
    savedJoiningLines: boardVm.showTurnStartEconomyPresentation
      ? boardVm.opponentDisplayedSavedJoiningLines
      : undefined,
  };

  const currentPlayerStatus: MobileStatusRailRowData = {
    name: hudVm.p1Name,
    statusText: hudVm.p1StatusText ?? '',
    statusTone: hudVm.p1StatusTone,
    isOnline: hudVm.p1IsOnline,
    health: Math.round(healthBarPresentation?.numbers.left ?? boardVm.myHealth),
    maxHealth: healthBarPresentation?.scale.leftCap.value,
    healthNumberCharacters: numberCharacters('left'),
    netDelta: capturedDelta?.left ?? boardVm.myLastTurnNet,
    ...buildMobileHealthPoolMetrics(thisTurn, 'me'),
    bonus: boardVm.showTurnStartEconomyPresentation
      ? myDisplayedBonus
      : undefined,
    joiningBonus: boardVm.showTurnStartEconomyPresentation
      ? boardVm.myJoiningBonusLines
      : undefined,
    savedLines: boardVm.showTurnStartEconomyPresentation
      ? boardVm.myDisplayedSavedLines
      : undefined,
    savedJoiningLines: boardVm.showTurnStartEconomyPresentation
      ? boardVm.myDisplayedSavedJoiningLines
      : undefined,
  };
  const showDeltas = capturedDelta ? capturedDelta.visible : (!healthBarPresentation || settledDelta) &&
    (healthDeltaVisible ?? (boardVm.turnNumber > 1 || boardVm.healthDeltaPresentationKey != null));
  // Keep logical player/cap ownership intact; only the visual row order is reversed.
  const healthBars = (
    <div data-health-pair="mobile" className="pointer-events-none flex h-[46px] gap-[3px] py-[1px] w-full shrink-0 flex-col items-start overflow-visible">
      {healthBarPresentation ? (
        <>
          <HealthBar scale={healthBarPresentation.scale} orientation="mobile" axisLength={axisLength}
            outcome={healthBarPresentation.outcome?.right} outcomeOpacity={healthBarPresentation.outcome?.opacity}
            side="right" state={healthBarPresentation.right} label={`${opponentStatus.name} health`} mobileMarkerEdge="top" />
          <HealthBarLegend scale={healthBarPresentation.scale} orientation="mobile" axisLength={axisLength}
            legendLabels={legendLabels} compactMobile />
          <HealthBar scale={healthBarPresentation.scale} orientation="mobile" axisLength={axisLength}
            outcome={healthBarPresentation.outcome?.left} outcomeOpacity={healthBarPresentation.outcome?.opacity}
            side="left" state={healthBarPresentation.left} label={`${currentPlayerStatus.name} health`} mobileMarkerEdge="bottom" />
        </>
      ) : (
        <div aria-hidden="true" className="flex w-full flex-col">
          <div className="h-[14px] w-full shrink-0 bg-[var(--shapeships-grey-90)]" />
          <div className="h-[10px] w-full shrink-0" />
          <div className="h-[14px] w-full shrink-0 bg-[var(--shapeships-grey-90)]" />
        </div>
      )}
    </div>
  );

  return (
    <MobileStatusRailFrame
      key={healthBarPresentation?.scale.identity
        ? getResolvedHealthIdentityKey(healthBarPresentation.scale.identity) : leftRailVm.gameCode}
      topRowRef={topRowRef}
      bottomRowRef={bottomRowRef}
      topRow={opponentStatus}
      bottomRow={currentPlayerStatus}
      showDeltas={showDeltas}
      deltaKey={!showDeltas ? 'hidden' : capturedDelta?.visible ? 'resolution:' + capturedDelta.key : 'stable'}
      animateDelta={capturedDelta?.visible === true}
      settledDelta={settledDelta}
      topClock={hudVm.p2Clock}
      bottomClock={hudVm.p1Clock}
      clockIncrementSeconds={hudVm.clockIncrementSeconds}
      clockIncrementScopeKey={hudVm.clockIncrementScopeKey}
      clockIncrementTurnNumber={hudVm.clockIncrementTurnNumber}
      diceValue={leftRailVm.diceValue}
      diceAnimateKey={leftRailVm.diceAnimateKey}
      diceRollDurationMs={leftRailVm.diceRollDurationMs}
      healthBars={healthBars}
      statusColumnRef={statusColumnRef}
      mobileDiceModifierSlots={mobileDiceModifierSlots}
      firstTurnBuildHelperEligible={firstTurnBuildHelperEligible}
      firstTurnBuildHelperDismissSignal={firstTurnBuildHelperDismissSignal}
      onFirstTurnBuildHelperDismiss={onFirstTurnBuildHelperDismiss}
      topHealthAnchorRef={topHealthAnchorRef}
      bottomHealthAnchorRef={bottomHealthAnchorRef}
      topStatsAnchorRef={topStatsAnchorRef}
      bottomStatsAnchorRef={bottomStatsAnchorRef}
      popoverExpanded={popoverExpanded}
      onPopoverToggle={onPopoverToggle}
    />
  );
}

export function MobileStatusRailFrame({
  topRow,
  bottomRow,
  showDeltas = true,
  deltaKey = 'stable',
  animateDelta = false,
  settledDelta = false,
  topClock,
  bottomClock,
  clockIncrementSeconds = null,
  clockIncrementScopeKey = null,
  clockIncrementTurnNumber = null,
  diceValue,
  diceAnimateKey,
  diceRollDurationMs,
  healthBars,
  statusColumnRef,
  mobileDiceModifierSlots = EMPTY_MOBILE_DICE_MODIFIER_SLOTS,
  firstTurnBuildHelperEligible = false,
  firstTurnBuildHelperDismissSignal = 0,
  onFirstTurnBuildHelperDismiss,
  topRowRef,
  bottomRowRef,
  topHealthAnchorRef,
  bottomHealthAnchorRef,
  topStatsAnchorRef,
  bottomStatsAnchorRef,
  popoverExpanded = false,
  onPopoverToggle,
}: MobileStatusRailFrameProps) {
  const [isFirstTurnBuildHelperMounted, setIsFirstTurnBuildHelperMounted] = useState(false);
  const [isFirstTurnBuildHelperVisible, setIsFirstTurnBuildHelperVisible] = useState(false);
  const firstTurnBuildHelperShowTimeoutRef = useRef<number | null>(null);
  const firstTurnBuildHelperDismissTimeoutRef = useRef<number | null>(null);
  const hasRequestedFirstTurnBuildHelperDismissRef = useRef(false);

  function clearFirstTurnBuildHelperShowTimeout() {
    if (firstTurnBuildHelperShowTimeoutRef.current !== null) {
      window.clearTimeout(firstTurnBuildHelperShowTimeoutRef.current);
      firstTurnBuildHelperShowTimeoutRef.current = null;
    }
  }

  function clearFirstTurnBuildHelperDismissTimeout() {
    if (firstTurnBuildHelperDismissTimeoutRef.current !== null) {
      window.clearTimeout(firstTurnBuildHelperDismissTimeoutRef.current);
      firstTurnBuildHelperDismissTimeoutRef.current = null;
    }
  }

  const requestFirstTurnBuildHelperDismiss = useCallback(() => {
    if (hasRequestedFirstTurnBuildHelperDismissRef.current) {
      return;
    }

    hasRequestedFirstTurnBuildHelperDismissRef.current = true;
    onFirstTurnBuildHelperDismiss?.();
  }, [onFirstTurnBuildHelperDismiss]);

  useEffect(() => {
    return () => {
      clearFirstTurnBuildHelperShowTimeout();
      clearFirstTurnBuildHelperDismissTimeout();
    };
  }, []);

  useEffect(() => {
    if (firstTurnBuildHelperDismissSignal === 0) {
      return;
    }

    setIsFirstTurnBuildHelperMounted(true);
    clearFirstTurnBuildHelperShowTimeout();
    clearFirstTurnBuildHelperDismissTimeout();
    setIsFirstTurnBuildHelperVisible(false);
    hasRequestedFirstTurnBuildHelperDismissRef.current = true;

    firstTurnBuildHelperDismissTimeoutRef.current = window.setTimeout(() => {
      firstTurnBuildHelperDismissTimeoutRef.current = null;
      setIsFirstTurnBuildHelperMounted(false);
    }, FIRST_TURN_BUILD_HELPER_FADE_MS);
  }, [firstTurnBuildHelperDismissSignal]);

  useEffect(() => {
    if (!firstTurnBuildHelperEligible) {
      clearFirstTurnBuildHelperShowTimeout();
      clearFirstTurnBuildHelperDismissTimeout();
      setIsFirstTurnBuildHelperMounted(false);
      setIsFirstTurnBuildHelperVisible(false);
      hasRequestedFirstTurnBuildHelperDismissRef.current = false;
      return;
    }

    if (firstTurnBuildHelperDismissSignal > 0) {
      clearFirstTurnBuildHelperShowTimeout();
      return;
    }

    clearFirstTurnBuildHelperShowTimeout();
    clearFirstTurnBuildHelperDismissTimeout();
    setIsFirstTurnBuildHelperMounted(true);
    setIsFirstTurnBuildHelperVisible(false);
    hasRequestedFirstTurnBuildHelperDismissRef.current = false;

    firstTurnBuildHelperShowTimeoutRef.current = window.setTimeout(() => {
      firstTurnBuildHelperShowTimeoutRef.current = null;
      setIsFirstTurnBuildHelperVisible(true);
    }, FIRST_TURN_BUILD_HELPER_SHOW_DELAY_MS);

    return () => {
      clearFirstTurnBuildHelperShowTimeout();
    };
  }, [firstTurnBuildHelperEligible, firstTurnBuildHelperDismissSignal]);

  useEffect(() => {
    if (
      !firstTurnBuildHelperEligible ||
      !isFirstTurnBuildHelperMounted ||
      !isFirstTurnBuildHelperVisible ||
      !onFirstTurnBuildHelperDismiss
    ) {
      return;
    }

    function handleDocumentPointerDown() {
      requestFirstTurnBuildHelperDismiss();
    }

    document.addEventListener('pointerdown', handleDocumentPointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown, true);
    };
  }, [
    firstTurnBuildHelperEligible,
    isFirstTurnBuildHelperMounted,
    isFirstTurnBuildHelperVisible,
    onFirstTurnBuildHelperDismiss,
    requestFirstTurnBuildHelperDismiss,
  ]);

  return (
    <div className="relative shrink-0 w-full py-[2px]">
      <MobileDiceModifierSlots slots={mobileDiceModifierSlots} rollDurationMs={diceRollDurationMs} />
      <div className="flex items-stretch gap-[12px] px-[14px] w-full">
        <div ref={statusColumnRef} className="flex-1 min-w-0 flex flex-col gap-[3px]">
          <MobilePlayerStatusRow
            rowRef={topRowRef}
            healthAnchorRef={topHealthAnchorRef}
            statsAnchorRef={topStatsAnchorRef}
            row={topRow}
            position="top"
            showDeltas={showDeltas}
            deltaKey={deltaKey}
            animateDelta={animateDelta}
            settledDelta={settledDelta}
            popoverExpanded={popoverExpanded}
            onPopoverToggle={onPopoverToggle}
          />
          {healthBars ?? (
            <div className="h-px w-full bg-gradient-to-r from-transparent via-white to-transparent opacity-70" />
          )}
          <MobilePlayerStatusRow
            rowRef={bottomRowRef}
            healthAnchorRef={bottomHealthAnchorRef}
            statsAnchorRef={bottomStatsAnchorRef}
            row={bottomRow}
            position="bottom"
            showDeltas={showDeltas}
            deltaKey={deltaKey}
            animateDelta={animateDelta}
            settledDelta={settledDelta}
            popoverExpanded={popoverExpanded}
            onPopoverToggle={onPopoverToggle}
          />
        </div>

        <div className="shrink-0 w-[56px] flex flex-col items-center justify-center gap-[4px] py-[1px]">
          <span className="w-[56px] text-center text-[15px] font-bold leading-4 text-[var(--shapeships-grey-50)]">
            <ClockWithIncrement
              clock={topClock}
              incrementSeconds={clockIncrementSeconds}
              scopeKey={clockIncrementScopeKey}
              turnNumber={clockIncrementTurnNumber}
              variant="mobile"
            />
          </span>
          <div className="relative flex items-center justify-center">
            <Dice
              value={diceValue}
              animateKey={diceAnimateKey}
              rollDurationMs={diceRollDurationMs}
              className="w-[52px] h-[52px]"
              enableRotate={false}
            />
            {isFirstTurnBuildHelperMounted && (
              <div
                className="pointer-events-none absolute right-0 top-[calc(100%+32px)] z-[30]"
                style={{
                  opacity: isFirstTurnBuildHelperVisible ? 1 : 0,
                  transition: `opacity ${FIRST_TURN_BUILD_HELPER_FADE_MS}ms ease-out`,
                }}
              >
                <button
                  type="button"
                  className="pointer-events-auto relative flex w-[180px] max-w-[200px] flex-col gap-2.5 rounded-[10px] bg-[var(--shapeships-pastel-green)] p-[12px] text-left text-[var(--shapeships-black)]"
                  onClick={requestFirstTurnBuildHelperDismiss}
                >
                  <span
                    aria-hidden="true"
                    className="absolute right-[18px] top-[-5px] size-[10px] rotate-45 bg-[var(--shapeships-pastel-green)]"
                  />
                  <span
                    className="text-[14px] font-black leading-[16px]"
                  >
                    The dice gives lines to both players.
                  </span>
                  <span className="flex flex-col gap-2.5">
                    <span
                      className="text-[12px] font-normal leading-[14px]"
                    >
                      You start with <span className="font-bold">3 saved lines</span>.
                    </span>
                    <span
                      className="text-[12px] font-normal leading-[14px]"
                    >
                      Spend lines to build ships. Unspent lines are saved.
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>
          <span className="w-[56px] text-center text-[15px] font-bold leading-4 text-white">
            <ClockWithIncrement
              clock={bottomClock}
              incrementSeconds={clockIncrementSeconds}
              scopeKey={clockIncrementScopeKey}
              turnNumber={clockIncrementTurnNumber}
              variant="mobile"
            />
          </span>
        </div>
      </div>
    </div>
  );
}

function MobilePlayerStatusRow({
  rowRef,
  healthAnchorRef,
  statsAnchorRef,
  row,
  position,
  showDeltas,
  deltaKey,
  animateDelta,
  settledDelta,
  popoverExpanded,
  onPopoverToggle,
}: {
  rowRef?: RefObject<HTMLDivElement | null>;
  healthAnchorRef?: RefObject<HTMLButtonElement | null>;
  statsAnchorRef?: RefObject<HTMLButtonElement | null>;
  row: MobileStatusRailRowData;
  position: MobileRowPosition;
  showDeltas: boolean;
  deltaKey: string;
  animateDelta: boolean;
  settledDelta: boolean;
  popoverExpanded: boolean;
  onPopoverToggle?: () => void;
}) {
  const health = row.health;
  const delta = useHealthDeltaTransition({ value: row.netDelta ?? 0,
    visible: row.netDelta !== undefined && showDeltas, key: deltaKey, animate: animateDelta, settled: settledDelta });
  const netDelta = delta.value;
  const hasHealth = health !== undefined;
  const hasNetDelta = row.netDelta !== undefined;
  const shouldShowNetDelta = delta.visible;
  const interactive = onPopoverToggle !== undefined;

  return (
    <div
      ref={rowRef}
      className={position === 'top' ? 'flex items-end w-full' : 'flex items-start w-full'}
    >
      <div className="flex-1 min-w-0 flex items-center justify-between gap-[6px]">
        <div className="flex flex-1 min-w-0 items-center gap-[5px]">
          <button
            ref={healthAnchorRef}
            type="button"
            disabled={!interactive}
            aria-expanded={interactive ? popoverExpanded : undefined}
            aria-label={`Show health breakdown for ${row.name}${hasHealth
              ? `. Health ${health}, maximum ${row.maxHealth ?? 'unknown'}, change ${shouldShowNetDelta ? formatHealthChange(netDelta) : 'pending'}` : ''}`}
            onClick={interactive ? onPopoverToggle : undefined}
            className="flex min-w-[38px] shrink-0 touch-manipulation flex-col items-center bg-transparent p-0 text-center font-bold tabular-nums whitespace-nowrap disabled:cursor-default"
          >
            <span className={`text-[26px] leading-[26px] ${hasHealth ? 'text-white' : 'text-transparent'}`}
              style={row.healthNumberCharacters ? { minWidth: `${row.healthNumberCharacters}ch` } : undefined}>
              {hasHealth ? health : 0}
            </span>
            <span key={delta.key} aria-hidden={!shouldShowNetDelta}
              style={delta.style}
              className={`${MOBILE_HEALTH_DELTA_PILL} relative z-[1] ${getNetDeltaClassName(netDelta)} ${shouldShowNetDelta ? 'opacity-100' : 'pointer-events-none opacity-0'} ${delta.animationClassName}`}>
              {hasNetDelta ? formatHealthChange(netDelta) : 0}
            </span>
          </button>

          <div className="flex flex-1 min-w-0 flex-col gap-[1px]">
            <div className="flex h-[19px] w-full min-w-0 items-center gap-[4px]">
              <OnlineDot isOnline={row.isOnline} />
              <span className="min-w-0 flex-1 truncate text-[17px] leading-[19px] text-white">
                {row.name}
              </span>
            </div>
            <div className="flex h-[16px] items-center pl-[11px]">
              <span className={`truncate text-[13px] font-bold leading-4 ${getStatusClassName(row.statusTone)}`}>
                {row.statusText || <span aria-hidden="true">&nbsp;</span>}
              </span>
            </div>
          </div>
        </div>

        <button
          ref={statsAnchorRef}
          type="button"
          disabled={!interactive}
          aria-expanded={interactive ? popoverExpanded : undefined}
          aria-label={`Show stat breakdowns for ${row.name}`}
          onClick={interactive ? onPopoverToggle : undefined}
          className="grid shrink-0 touch-manipulation grid-cols-[minmax(28px,max-content)_minmax(28px,max-content)_minmax(24px,max-content)_minmax(24px,max-content)] items-start gap-[3px] bg-transparent p-0 text-center font-normal whitespace-nowrap disabled:cursor-default"
        >
          {MOBILE_STATUS_STAT_ORDER.map((stat) => {
            if (stat === 'saved') {
              return (
                <MobileStackedStat
                  key={stat}
                  value={row.savedLines}
                  joiningValue={row.savedJoiningLines}
                  toneClassName="text-white"
                />
              );
            }

            if (stat === 'bonus') {
              return (
                <MobileStackedStat
                  key={stat}
                  value={row.bonus}
                  joiningValue={row.joiningBonus}
                  toneClassName="text-[var(--shapeships-pastel-blue)]"
                />
              );
            }

            return (
              <MobilePairedStat
                key={stat}
                value={stat === 'damage' ? row.damage : row.healing}
                toneClassName={
                  stat === 'damage'
                    ? 'text-[var(--shapeships-pastel-red)]'
                    : 'text-[var(--shapeships-pastel-green)]'
                }
              />
            );
          })}
        </button>
      </div>
    </div>
  );
}

function MobileStackedStat({
  value,
  joiningValue,
  toneClassName,
}: {
  value?: number;
  joiningValue?: number;
  toneClassName: string;
}) {
  const hasValue = value !== undefined;

  return (
    <span className={`flex flex-col items-center justify-end ${hasValue ? toneClassName : 'text-transparent'}`}>
      <span className="text-[15px]">{value ?? 0}</span>
      <span className="text-[10px] leading-[10px]">{joiningValue && joiningValue > 0 ? `${joiningValue}j` : ''}</span>
    </span>
  );
}

function MobilePairedStat({
  value,
  toneClassName,
}: {
  value?: MobileHudMetricPairVm;
  toneClassName: string;
}) {
  const hasValue = value !== undefined;

  return (
    <span className={`flex flex-col items-center justify-end ${hasValue ? toneClassName : 'text-transparent'}`}>
      <span className="text-[15px]">{value?.currentText ?? 0}</span>
      <span className="text-[10px] leading-[10px] opacity-80">{value?.lastText ?? 0}</span>
    </span>
  );
}

function OnlineDot({ isOnline }: { isOnline: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-[7px] shrink-0 rounded-full ${
        isOnline ? 'bg-[var(--shapeships-green)]' : 'bg-[var(--shapeships-grey-50)]'
      }`}
    />
  );
}

function getNetDeltaClassName(value?: number): string {
  if (value === undefined) {
    return 'bg-[var(--shapeships-grey-50)]';
  }

  if (value > 0) {
    return 'bg-[var(--shapeships-pastel-green)]';
  }

  if (value < 0) {
    return 'bg-[var(--shapeships-pastel-red)]';
  }

  return 'bg-[var(--shapeships-grey-50)]';
}

function getStatusClassName(tone: HudStatusTone): string {
  if (tone === 'ready') {
    return 'text-[var(--shapeships-pastel-green)]';
  }

  if (tone === 'hidden') {
    return 'text-transparent';
  }

  return 'text-white';
}
