/**
 * Bottom Action Rail
 * Info bar with Subphase Info, Ready controls, and Misc info
 * NO LOGIC - displays view-model data only (Pass 1.25)
 */

import { ReadyButton } from '../../../components/ui/primitives/buttons/ReadyButton';
import { AnimatedEllipsisText } from '../../../components/ui/primitives/AnimatedEllipsisText';
import type { BottomActionRailViewModel, GameSessionActions } from '../../client/useGameSession';
import type { MainPhaseControl } from '../shared/mainPhaseControl';
import { HoverTextLabel } from '../shared/HoverTextLabel';

interface BottomActionRailProps {
  vm: BottomActionRailViewModel;
  actions: GameSessionActions;
  mainPhaseControl: MainPhaseControl;
}

export function BottomActionRail({ vm, actions, mainPhaseControl }: BottomActionRailProps) {
  const isBack = mainPhaseControl.mode === 'back';
  const isGameOver = vm.subphaseTitle === 'Game Over';

  return (
    <div
      className="content-stretch flex flex-col lg:flex-row items-start justify-between relative shrink-0 w-full"
      data-name="Bottom Action Rail"
    >
      {/* Subphase Info */}
      <div className="basis-auto lg:basis-0 grow min-h-px min-w-px relative shrink-0 w-full lg:w-auto" data-name="Subphase Info">
        <div className="content-stretch flex flex-col gap-[3px] items-start leading-[normal] pl-[20px] pr-0 py-0 relative text-white w-full min-[768px]:max-[1599px]:pl-[12px]">
          <p
            aria-hidden={isGameOver || undefined}
            className={`font-black relative shrink-0  w-full text-[30px] 2xl:text-[36px] ${isGameOver ? ' invisible' : ''}`}
          >
            {vm.subphaseTitle}
            {vm.subphaseTitleSuffix ? (
              <span className="font-normal"> {vm.subphaseTitleSuffix}</span>
            ) : null}
          </p>
          <p
            className="font-normal relative shrink-0 text-[16px] w-full min-[768px]:max-[1599px]:text-[13px]"
          >
            <AnimatedEllipsisText text={vm.subphaseSubheading} />{vm.canUndoActions && (
              <HoverTextLabel
                text="Reset your actions from this Building phase"
                placement="bottom"
                renderTrigger={(triggerProps) => (
                  <button
                    {...triggerProps}
                    type="button"
                    className="relative z-[1] ml-[16px] inline-block shrink-0 whitespace-nowrap cursor-pointer font-normal leading-[normal] text-[16px] text-white underline decoration-solid [text-underline-position:from-font] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white min-[768px]:max-[1599px]:text-[13px] before:absolute before:inset-x-0 before:-inset-y-[5px] before:content-['']"
                    onClick={actions.onUndoActions}
                  >
                    Undo
                  </button>
                )}
              />
            )}
          </p>
        </div>
      </div>

      {/* Ready Wrapper */}
      <div
        className="content-stretch flex gap-[20px] items-center justify-center pb-0 pt-[16px] px-0 relative shrink-0 min-[768px]:max-[1599px]:gap-[12px]"
        data-name="Ready Wrapper"
      >
        <div className="w-[130px] min-[768px]:max-[1599px]:w-[40px]" />
        {isGameOver ? (
          <p className="flex h-[50px] w-[300px] shrink-0 items-center justify-center font-black leading-[normal] text-[36px] text-white min-[768px]:max-[1599px]:text-[30px]">
            {vm.subphaseTitle}
          </p>
        ) : vm.readyButtonVisible ? (
          <div className="w-[300px] ">
            <ReadyButton
              label={isBack ? 'BACK' : vm.readyButtonLabel}
              selected={isBack ? false : vm.readySelected}
              disabled={isBack ? false : vm.readyDisabled || vm.readySelected}
              note={isBack
                ? undefined
                : (vm.readyDisabled ? vm.readyDisabledReason : vm.readyButtonNote) ?? undefined}
              variant={isBack ? 'back' : 'ready'}
              onClick={mainPhaseControl.onActivate}
            />
          </div>
        ) : (
          // Keep layout stable when hidden
          <div className="w-[300px]" />
        )}
        <p
          className="font-bold leading-[normal] relative shrink-0 text-[0px] text-[16px] text-white w-[130px] min-[768px]:max-[1599px]:w-[40px]"
        >
        </p>
      </div>

      {/* Misc */}
      <div
        className="basis-auto lg:basis-0 content-stretch flex flex-col grow items-start min-h-px min-w-px pb-0 pt-[10px] px-0 relative shrink-0 w-full lg:w-auto"
        data-name="Misc"
      >
        {vm.spectatorCount > 0 && (
          <p
            className="font-normal leading-[normal] relative shrink-0 text-[16px] text-right text-white w-full"
          >
            {vm.isSpectatorViewer
              ? `You are spectating. ${vm.spectatorCount} total spectator${vm.spectatorCount !== 1 ? 's' : ''}`
              : `${vm.spectatorCount} spectator${vm.spectatorCount !== 1 ? 's' : ''}`}
          </p>
        )}
      </div>
    </div>
  );
}
