import type { ActionPanelViewModel, GameSessionActions, GameSessionViewModel, TurnPhasePresentationVm, TurnPhaseVm } from '../../../client/useGameSession';
import { AudioToggle, AudioVolumeControl, Checkbox, GameMenuButton } from '../../../../components/ui/primitives';
import { useAudioChannel } from '../../../client/audio/useAudioChannel';
import { ChallengeIcon } from '../../../../components/ui/primitives/icons/ChallengeIcon';
import { MobileTakeoverShell } from './MobileTakeoverShell';
import { isShipPowersButtonShown } from '../../shipPowers/shipPowersLayout';
import { TurnPhaseList } from '../../shared/TurnPhaseList';
import { ExpertSuffix } from '../../shared/ExpertSuffix';
import { WinStreakPanelContent } from '../../winStreak/WinStreakContent';
import { canSubmitInGameWinStreakReset, getInGameWinStreakResetAction, shouldShowWinStreakContent } from '../../winStreak/winStreakPresentation';

interface MobileMenuTakeoverProps {
  vm: ActionPanelViewModel['menu'];
  turnPhasesVm: TurnPhaseVm;
  turnPhasePresentation: TurnPhasePresentationVm;
  actions: GameSessionActions;
  winStreak: GameSessionViewModel['winStreak'];
  showChallengeAction: boolean;
  onOpenChallenge: () => void;
  onOpenShipPowers: () => void;
  onClose: () => void;
  onReturnToMainMenu: () => void;
  fastModeEnabled: boolean;
  onFastModeEnabledChange: (checked: boolean) => void;
  onToggleFastMode: () => void;
}

function MobilePreferenceToggle({
  label,
  checked,
  onChange,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center gap-[7px]">
      <Checkbox
        className="size-[30px]"
        checked={checked}
        onChange={onChange}
      />
      <button
        type="button"
        onClick={onToggle}
        className="text-[16px] font-bold leading-none text-white transition-opacity active:opacity-80"
      >
        {label}
      </button>
    </div>
  );
}

export function MobileMenuTakeover({
  vm,
  turnPhasesVm,
  turnPhasePresentation,
  actions,
  winStreak,
  showChallengeAction,
  onOpenChallenge,
  onOpenShipPowers,
  onClose,
  onReturnToMainMenu,
  fastModeEnabled,
  onFastModeEnabledChange,
  onToggleFastMode,
}: MobileMenuTakeoverProps) {
  const music = useAudioChannel('music');
  const sound = useAudioChannel('sound');
  const slidersAvailable = music.slidersAvailable;
  const dangerAction = vm.canAbortGame
    ? {
        disabled: false,
        confirmLabel: 'Abort Game (Confirm)',
        label: 'Abort Game',
        onClick: onReturnToMainMenu,
      }
    : {
        disabled: !vm.canResign,
        confirmLabel: 'Resign Game (Confirm)',
        label: 'Resign Game',
        onClick: actions.onResignGame,
      };

  return (
    <MobileTakeoverShell
      title="Menu"
      onClose={onClose}
      bodyClassName="flex flex-col"
    >
      <div className="flex min-h-full flex-col">
        <div className="flex grow shrink-0 flex-col items-center justify-center px-[16px] pb-[20px] pt-[8px]">

          <div className="flex w-full flex-col items-center gap-[8px]">
            <p
              className="max-w-full text-center text-[24px] font-bold leading-[28px] text-white"
            >
              {vm.title}
              {vm.opponentIsExpertComputer ? <ExpertSuffix /> : null}
            </p>
            <p
              className="max-w-full text-center text-[16px] font-bold leading-[20px] text-white"
            >
              {vm.subtitle}
            </p>
          </div>

          <div className="mt-[20px] flex w-full flex-col items-center gap-[14px]">
            {isShipPowersButtonShown(vm.phaseKey) && (
              <GameMenuButton
                className="h-[54px] w-[260px] max-w-full"
                disabled={vm.shipPowersSpecies == null}
                onClick={onOpenShipPowers}
              >
                All Ship Powers
              </GameMenuButton>
            )}
            {vm.isSpectator ? (
              <GameMenuButton
                className="h-[54px] w-[260px] max-w-full"
                onClick={onReturnToMainMenu}
              >
                Back to Main Menu
              </GameMenuButton>
            ) : (
              <>
                <GameMenuButton
                  className="h-[54px] w-[260px] max-w-full"
                  disabled={!vm.canOfferDraw}
                  requiresConfirm={true}
                  confirmLabel="Offer Draw (Confirm)"
                  onClick={actions.onOfferDraw}
                >
                  Offer Draw
                </GameMenuButton>

                <GameMenuButton
                  className="h-[54px] w-[260px] max-w-full"
                  disabled={dangerAction.disabled}
                  requiresConfirm={true}
                  confirmLabel={dangerAction.confirmLabel}
                  onClick={dangerAction.onClick}
                >
                  {dangerAction.label}
                </GameMenuButton>

                {showChallengeAction ? (
                  <GameMenuButton
                    className="h-[54px] w-[260px] max-w-full"
                    onClick={onOpenChallenge}
                  >
                    <span className="flex items-center gap-[10px]">
                      <ChallengeIcon className="h-[28px] w-auto text-black" />
                      <span>Mission</span>
                    </span>
                  </GameMenuButton>
                ) : null}
              </>
            )}
          </div>
        </div>

          <div className={slidersAvailable ? 'mb-[24px] flex flex-col items-center justify-center gap-y-[12px]' : 'flex flex-wrap items-center justify-center gap-x-[26px] gap-y-[12px] mb-[24px]'}>
            {slidersAvailable ? (
              <div className="flex items-center justify-center gap-[32px]">
                {[{ label: 'Music', channel: music }, { label: 'Sound', channel: sound }].map(({ label, channel }) => (
                  <AudioVolumeControl
                    key={label} label={label} enabled={channel.enabled} value={channel.value}
                    onToggle={channel.toggle} onValueChange={channel.setValue}
                    onGestureStart={channel.beginGesture} onGestureEnd={channel.endGesture} onGestureCancel={channel.cancelGesture}
                    onCommit={channel.commitGesture}
                    iconClassName="size-[24px]" gapClassName="gap-[7px]"
                    labelClassName="text-[18px] font-normal leading-none" sliderClassName="h-[36px] w-[104px]"
                  />
                ))}
              </div>
            ) : (
              <>
                <AudioToggle
                  label="Music"
                  enabled={music.enabled}
                  onToggle={music.toggle}
                  gapClassName="gap-[7px]"
                  labelClassName="text-[16px] font-bold leading-none"
                />
                <AudioToggle
                  label="Sound"
                  enabled={sound.enabled}
                  onToggle={sound.toggle}
                  gapClassName="gap-[7px]"
                  labelClassName="text-[16px] font-bold leading-none"
                />
              </>
            )}
            <MobilePreferenceToggle
              label="Fast Mode"
              checked={fastModeEnabled}
              onChange={onFastModeEnabledChange}
              onToggle={onToggleFastMode}
            />
          </div>
        {shouldShowWinStreakContent(winStreak) ? (
          <div className="w-full border-t-1 border-[var(--shapeships-grey-70)] px-[18px] pt-[20px] pb-[24px]">
            <WinStreakPanelContent
              vm={winStreak}
              canReset={canSubmitInGameWinStreakReset(winStreak, vm.canResign)}
              onReset={getInGameWinStreakResetAction(actions)}
              onRetryRecovery={actions.onRetryWinStreakReset}
            />
          </div>
        ) : null}
        <div className="w-full grow shrink-0 bg-[var(--shapeships-grey-90)] px-[18px] py-[22px]">
          <h2 className="mb-[16px] text-[16px] font-bold text-[var(--shapeships-white)]">Turn Phases</h2>
          <TurnPhaseList vm={turnPhasesVm} presentation={turnPhasePresentation} />
        </div>
      </div>
    </MobileTakeoverShell>
  );
}
