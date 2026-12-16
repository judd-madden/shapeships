import type { CSSProperties } from 'react';
import {
  calculateHealthBarLegend,
  type HealthBarOrientation,
  type PreparedHealthBarScale,
} from './healthBarScale';
import {
  calculateHealthBarGeometry, healthBarAxisLength, healthBarValuePosition,
  type HealthBarPresentationState, type HealthBarSide,
} from './healthBarPresentation';
import type { HealthBarTransitionLabel } from './healthBarScaleTransition';
import type { HealthBarOutcomeLabel, HealthBarOutcomePresentation } from './healthBarOutcomePresentation';

/** Gap from mapped zero toward positive health; owner-tunable, independent of health endpoints. */
const HEALTH_BAR_OUTCOME_DESKTOP_ZERO_OFFSET_PX = 8;
const HEALTH_BAR_OUTCOME_MOBILE_ZERO_OFFSET_PX = 8;

/** Align the desktop zero line with the visual centre of the legend's 0 glyph. */
const DESKTOP_LEGEND_ZERO_LINE_OFFSET_PX = -1;

interface HealthBarSharedProps {
  readonly scale: Readonly<PreparedHealthBarScale>;
  readonly orientation: HealthBarOrientation;
  /** Usable inner length; the track adds 2px padding at either end. */
  readonly axisLength: number;
  /** Prepared transition ticks; static callers keep the existing automatic legend. */
  readonly legendLabels?: readonly HealthBarTransitionLabel[];
  /** Live mobile's 10px legend lane; gallery and desktop defaults stay unchanged. */
  readonly compactMobile?: boolean;
}

export interface HealthBarProps extends HealthBarSharedProps {
  readonly side: HealthBarSide;
  readonly state: HealthBarPresentationState;
  readonly label: string;
  /** Physical mobile edge, independent of the logical side used to select the cap. */
  readonly mobileMarkerEdge?: 'top' | 'bottom';
  readonly outcome?: HealthBarOutcomeLabel | null;
  readonly outcomeOpacity?: number;
}

export function HealthBar({ scale, side, state, orientation, axisLength, label, mobileMarkerEdge,
  outcome, outcomeOpacity = 1 }: HealthBarProps) {
  const geometry = calculateHealthBarGeometry(scale, side, state, orientation, axisLength);
  const desktop = orientation === 'desktop';
  const cap = side === 'left' ? scale.leftCap : scale.rightCap;
  const description = [
    `${label}: displayed health ${state.health}`,
    cap.value === null ? 'maximum unknown' : `maximum ${cap.value}`,
    state.red ? `red interval ${state.red.from} to ${state.red.to}` : null,
    state.green ? `green interval ${state.green.from} to ${state.green.to}` : null,
    state.previous === undefined ? null : `last turn ${state.previous}`,
    outcome?.description,
  ].filter(Boolean).join('; ');
  const outcomeStyle: CSSProperties = desktop
    ? { left: geometry.width / 2, top: geometry.zeroPosition - HEALTH_BAR_OUTCOME_DESKTOP_ZERO_OFFSET_PX,
      transform: 'translate(-50%, -100%)', fontSize: 12 }
    : { left: geometry.zeroPosition + HEALTH_BAR_OUTCOME_MOBILE_ZERO_OFFSET_PX, top: geometry.height / 2,
      transform: 'translateY(-50%)', fontSize: 9 };
  const white = geometry.white;
  const whiteClip = white ? `inset(${white.top}px ${geometry.width - white.left - white.width}px ${
    geometry.height - white.top - white.height}px ${white.left}px)` : undefined;
  const markerStyle = (position: number, size: number): CSSProperties => desktop
    ? { left: side === 'left' ? 30 : -2 - size, top: position - size / 2, width: size, height: size }
    : { left: position - size / 2, top: (mobileMarkerEdge ?? (side === 'left' ? 'top' : 'bottom')) === 'top'
      ? -2 - size : 16, width: size, height: size };

  return (
    <div role="img" aria-label={description} data-health-bar={side} data-orientation={orientation}
      className="relative shrink-0 overflow-visible"
      style={{ width: geometry.width, height: geometry.height, background: desktop
        ? 'linear-gradient(to bottom, var(--shapeships-grey-90) 0%, #101010 80%, #101010 100%)'
        : 'var(--shapeships-grey-90)' }}>
      {geometry.white && <div aria-hidden="true" data-health-layer="white" className="absolute bg-white" style={{ ...geometry.white }} />}
      {geometry.red && <div aria-hidden="true" data-health-layer="red" className="absolute bg-[var(--shapeships-red)]" style={{ ...geometry.red }} />}
      {geometry.green && <div aria-hidden="true" data-health-layer="green" className="absolute bg-[var(--shapeships-green)]" style={{ ...geometry.green }} />}
      {geometry.capPosition !== null && (
        <span aria-hidden="true" data-health-marker="cap" className="absolute text-[var(--shapeships-grey-50)]"
          style={markerStyle(geometry.capPosition, 4)}>
          <svg width="4" height="4" viewBox="0 0 4 4">
            <path d={desktop ? 'M0 2H4' : 'M2 0V4'} stroke="currentColor" />
          </svg>
        </span>
      )}
      {geometry.compressionPosition !== null && (
        <span aria-hidden="true" data-health-marker="compression" className="absolute text-[var(--shapeships-grey-50)]"
          style={markerStyle(geometry.compressionPosition, 6)}>
          <svg width="6" height="6" viewBox="0 0 6 6">
            <path d="M0 4L2 0M3 6L5 2" stroke="currentColor" />
          </svg>
        </span>
      )}
      {geometry.previous && <div aria-hidden="true" data-health-marker="previous"
        className="absolute bg-[var(--shapeships-grey-50)]" style={{ ...geometry.previous }} />}
      {outcome && (
        <div aria-hidden="true" data-health-outcome={outcome.letters}
          className="pointer-events-none absolute inset-0 select-none" style={{ opacity: outcomeOpacity }}>
          <span data-health-outcome-contrast="track" className="absolute whitespace-nowrap font-bold leading-none text-white"
            style={outcomeStyle}>{outcome.letters}</span>
          {white && <div data-health-outcome-clip="white" className="absolute inset-0" style={{ clipPath: whiteClip }}>
            <span data-health-outcome-contrast="fill" className="absolute whitespace-nowrap font-bold leading-none text-[#101010]"
              style={outcomeStyle}>{outcome.letters}</span>
          </div>}
        </div>
      )}
      <div aria-hidden="true" data-health-marker="zero" className="absolute bg-white" style={{ ...geometry.zero }} />
    </div>
  );
}

export function HealthBarLegend({ scale, orientation, axisLength, legendLabels, compactMobile = false }: HealthBarSharedProps) {
  const desktop = orientation === 'desktop';
  const compact = !desktop && compactMobile;
  const length = healthBarAxisLength(axisLength);
  const labels = legendLabels ?? calculateHealthBarLegend(scale, { orientation, axisLength: length });
  const zeroPosition = desktop ? healthBarValuePosition(scale, 0, 'desktop', length) : null;
  return (
    <div
        aria-label="Shared health scale"
        data-health-legend={orientation}
        className={`relative shrink-0 overflow-visible leading-none text-[var(--shapeships-grey-50)]  ${
          desktop ? 'font-normal w-[36px] xl:w-[42px] 2xl:w-[52px] min-[120rem]:w-[76px]'
            : 'font-medium'
        }`}
        style={{
          ...(!desktop ? { width: length + 4 } : {}),
          height: desktop ? length + 4 : compact ? 10 : 18,
          fontSize: desktop ? 12 : 9,
        }}
      >
      {zeroPosition !== null && (
        <span aria-hidden="true" data-health-legend-zero="desktop"
          className="pointer-events-none absolute inset-x-[4px] h-px -translate-y-1/2"
          style={{ top: zeroPosition + DESKTOP_LEGEND_ZERO_LINE_OFFSET_PX, opacity: 0.7,
            background: 'linear-gradient(to right, transparent, var(--shapeships-grey-70) 50%, transparent)' }} />
      )}
      {labels.map((tick) => (
        <span key={tick.value} data-health-tick={tick.value} className={`absolute whitespace-nowrap${desktop ? ' bg-black px-[2px]' : ''}${compact ? '' : ' py-[2px]'}`}
          style={{ opacity: 'opacity' in tick && typeof tick.opacity === 'number' ? tick.opacity : 1, ...(desktop
            ? { top: healthBarValuePosition(scale, tick.value, orientation, length)!, left: '50%', transform: 'translate(-50%, -50%)' }
            : { left: healthBarValuePosition(scale, tick.value, orientation, length)!, top: '50%', transform: 'translate(-50%, -50%)' }) }}>
          {tick.label}
        </span>
      ))}
    </div>
  );
}

export interface HealthBarPairProps extends HealthBarSharedProps {
  readonly left: HealthBarPresentationState;
  readonly right: HealthBarPresentationState;
  readonly leftLabel: string;
  readonly rightLabel: string;
  readonly outcome?: HealthBarOutcomePresentation | null;
}

export function HealthBarPair({ left, right, leftLabel, rightLabel, outcome, ...shared }: HealthBarPairProps) {
  return (
    <div data-health-pair={shared.orientation}
      className={shared.orientation === 'desktop' ? 'flex items-start' : 'flex flex-col items-start'}>
      <HealthBar {...shared} side="left" state={left} label={leftLabel}
        outcome={outcome?.left} outcomeOpacity={outcome?.opacity} />
      <HealthBarLegend {...shared} />
      <HealthBar {...shared} side="right" state={right} label={rightLabel}
        outcome={outcome?.right} outcomeOpacity={outcome?.opacity} />
    </div>
  );
}
