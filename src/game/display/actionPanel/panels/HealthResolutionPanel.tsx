import type { CSSProperties } from 'react';
import type {
  HealthResolutionPresentationVm,
  HealthResolutionSideVm,
} from '../../../client/gameSession/types';
import { NORMAL, getHealthResolutionMotionTimes, type HealthResolutionMotion } from '../../../client/gameSession/clienteffects/turnPhasePresentationTiming';

interface HealthResolutionPanelProps {
  vm: HealthResolutionPresentationVm;
  layout?: 'desktop' | 'mobile';
}

type HealthResolutionMotionStyle = CSSProperties &
  Record<
    | '--ss-hr-enter-delay'
    | '--ss-hr-enter-duration'
    | '--ss-hr-exit-delay'
    | '--ss-hr-exit-duration'
    | '--ss-hr-enter-ease'
    | '--ss-hr-exit-ease',
    string
  >;

type HealthResolutionRootStyle = CSSProperties & {
  '--ss-hr-movement': string;
};

type HealthResolutionNumberStyle = CSSProperties & {
  '--ss-hr-digit-tracking': string;
};

function getMotionStyle(timing: HealthResolutionMotion, forwardStartMs: number, forwardDurationMs: number): HealthResolutionMotionStyle {
  const { exitDelayMs: reverseStartMs, exitDurationMs: reverseDurationMs } =
    getHealthResolutionMotionTimes(timing, forwardStartMs, forwardDurationMs);

  return {
    '--ss-hr-enter-delay': `${forwardStartMs}ms`,
    '--ss-hr-enter-duration': `${forwardDurationMs}ms`,
    '--ss-hr-exit-delay': `${reverseStartMs}ms`,
    '--ss-hr-exit-duration': `${reverseDurationMs}ms`,
    '--ss-hr-enter-ease': timing.enterEase,
    '--ss-hr-exit-ease': timing.exitEase,
  };
}

function getValueColor(side: HealthResolutionSideVm): string {
  switch (side.valueTone) {
    case 'damage':
      return 'var(--shapeships-pastel-red)';
    case 'heal':
      return 'var(--shapeships-pastel-green)';
    case 'neutral':
    default:
      return 'var(--shapeships-grey-50)';
  }
}

type PlayerMotion = 'desktop-left' | 'desktop-right';

function OutcomeLine({
  side,
  layout,
  motion,
  timing,
}: {
  timing: HealthResolutionMotion;
  side: HealthResolutionSideVm;
  layout: 'desktop' | 'mobile';
  motion: PlayerMotion;
}) {
  return (
    <p
      className={`ss-health-resolution-player-line ss-health-resolution-player-line--${motion} max-w-full font-normal leading-none text-white ${
        layout === 'mobile'
          ? 'whitespace-normal text-[22px]'
          : 'whitespace-nowrap text-[clamp(26px,2.9vw,44px)]'
      }`}
      style={{
        ...getMotionStyle(timing,
          timing.playerOutcome.startMs,
          timing.playerOutcome.durationMs,
        ),
      }}
    >
      <span>{side.prefixText}</span>
      <span className="font-bold" style={{ color: getValueColor(side) }}>
        {side.valueText}
      </span>
      <span>{side.suffixText}</span>
    </p>
  );
}

function PlayerResult({
  side,
  layout,
  alignment,
  motion,
  timing,
}: {
  timing: HealthResolutionMotion;
  side: HealthResolutionSideVm;
  layout: 'desktop' | 'mobile';
  alignment: 'left' | 'right';
  motion: PlayerMotion;
}) {
  const isMobile = layout === 'mobile';

  return (
    <div
      className={`flex w-full min-w-0 max-w-full flex-col ${
        isMobile ? 'gap-[4px]' : 'gap-[24px]'
      } ${alignment === 'right' ? 'items-end text-right' : 'items-start text-left'}`}
    >
      <p
        className={`ss-health-resolution-player-line ss-health-resolution-player-line--${motion} w-full truncate font-medium leading-none text-white ${
          isMobile ? 'text-[14px]' : 'text-[clamp(18px,1.7vw,26px)]'
        }`}
        style={{
          ...getMotionStyle(timing,
            timing.playerName.startMs,
            timing.playerName.durationMs,
          ),
        }}
      >
        {side.nameText}
      </p>
      <OutcomeLine side={side} layout={layout} motion={motion} timing={timing} />
    </div>
  );
}

function TurnCard({
  turnNumber,
  layout,
  isTerminalTurn,
  timing,
}: {
  timing: HealthResolutionMotion;
  turnNumber: number;
  layout: 'desktop' | 'mobile';
  isTerminalTurn: boolean;
}) {
  const digits = String(turnNumber).split('');
  const isTerminalVariant = isTerminalTurn;
  const usesTeenNumberAdjustment = turnNumber >= 10 && turnNumber <= 19;
  const numberStyle: HealthResolutionNumberStyle = {
    '--ss-hr-digit-tracking': usesTeenNumberAdjustment ? '0' : '-1px',
    ...(usesTeenNumberAdjustment
      ? { transform: `translateX(${layout === 'mobile' ? '0' : '-3px'})` }
      : {}),
  };
  const cardMotionStyle: HealthResolutionMotionStyle = {
    ...getMotionStyle(timing,
      timing.card.startMs,
      timing.card.durationMs,
    ),
    ...(isTerminalVariant
      ? {
          background: 'var(--shapeships-black)',
          boxShadow: 'inset 0 0 0 3px var(--shapeships-white)',
        }
      : {}),
  };
  const turnLabelMotionStyle = getMotionStyle(timing,
    timing.turnLabel.startMs,
    timing.turnLabel.durationMs,
  );

  const content = (
    <>
      <div
        aria-hidden="true"
        className="ss-health-resolution-card-background"
        style={cardMotionStyle}
      />
      <p
        className={`ss-health-resolution-turn-label relative z-10 font-medium leading-none ${
          layout === 'mobile' ? 'text-[13px]' : 'text-[clamp(18px,1.7vw,26px)]'
        }`}
        style={turnLabelMotionStyle}
      >
        Turn
      </p>
      <p
        className={`ss-health-resolution-number-row relative z-10 flex font-black leading-none ${
          layout === 'mobile' ? 'text-[75px]' : 'text-[clamp(90px,9.8vw,150px)]'
        }`}
        style={numberStyle}
      >
        {digits.map((digit, digitIndex) => {
          const digitForwardStartMs =
            timing.digit.startMs +
            digitIndex * timing.digit.staggerMs;

          return (
            <span
              key={`${digitIndex}-${digit}`}
              className="ss-health-resolution-digit"
              style={getMotionStyle(timing,
                digitForwardStartMs,
                timing.digit.durationMs,
              )}
            >
              {digit}
            </span>
          );
        })}
      </p>
    </>
  );

  if (layout === 'mobile') {
    return (
      <div
        className={`relative flex min-w-[110px] flex-col items-center justify-center gap-0 rounded-[10px] px-[20px] py-[15px] text-center ${
          isTerminalVariant ? 'text-white' : 'text-black'
        }`}
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center gap-0 rounded-[20px] text-center ${
        isTerminalVariant ? 'text-white' : 'text-black'
      }`}
      style={{
        minWidth: 'clamp(160px, 16vw, 250px)',
        paddingInline: 'clamp(20px, 2.6vw, 40px)',
        paddingBlock: 'clamp(20px, 2vw, 30px)',
      }}
    >
      {content}
    </div>
  );
}

export function HealthResolutionPanel({ vm, layout = 'desktop' }: HealthResolutionPanelProps) {
  const timing = (vm.timingProfile ?? NORMAL).healthCard;
  const rootStyle: HealthResolutionRootStyle = {
    '--ss-hr-movement': `${timing.movementPx}px`,
  };

  if (layout === 'mobile') {
    return (
      <div
        className="relative flex w-full items-center justify-center overflow-hidden bg-black px-[12px] border-t border-[var(--shapeships-grey-70)] mt-[-1px] h-[calc(100%+1px)] sm:h-full"
        style={rootStyle}
      >
        <div className="grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)_minmax(110px,auto)_minmax(0,1fr)] items-center gap-[16px]">
          <div className="w-full min-w-0">
            <PlayerResult
              timing={timing}
              side={vm.left}
              layout="mobile"
              alignment="right"
              motion="desktop-left"
            />
          </div>

          <TurnCard
            timing={timing}
            turnNumber={vm.displayTurnNumber}
            layout="mobile"
            isTerminalTurn={vm.isTerminalTurn}
          />

          <div className="w-full min-w-0">
            <PlayerResult
              timing={timing}
              side={vm.right}
              layout="mobile"
              alignment="left"
              motion="desktop-right"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex size-full items-center justify-center overflow-hidden rounded-[8px] bg-black px-[clamp(12px,2vw,40px)]"
      style={rootStyle}
    >
      <div
        className="grid w-full max-w-[1300px] items-center"
        style={{
          gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
          columnGap: 'clamp(20px, 3vw, 50px)',
        }}
      >
        <div className="w-full min-w-0">
          <PlayerResult
            timing={timing}
            side={vm.left}
            layout="desktop"
            alignment="right"
            motion="desktop-left"
          />
        </div>

        <TurnCard
          timing={timing}
          turnNumber={vm.displayTurnNumber}
          layout="desktop"
          isTerminalTurn={vm.isTerminalTurn}
        />

        <div className="w-full min-w-0">
          <PlayerResult
            timing={timing}
            side={vm.right}
            layout="desktop"
            alignment="left"
            motion="desktop-right"
          />
        </div>
      </div>
    </div>
  );
}
