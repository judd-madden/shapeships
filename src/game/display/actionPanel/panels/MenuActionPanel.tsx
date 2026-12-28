/**
 * Menu Action Panel
 * Shown when vm.activePanelId === 'ap.menu.root'
 * Displays in-progress game menu with draw offer and resign options
 */

import { AudioToggle, AudioVolumeControl, Checkbox } from '../../../../components/ui/primitives';
import { useAudioChannel } from '../../../client/audio/useAudioChannel';
import { GameMenuButton } from '../../../../components/ui/primitives/buttons/GameMenuButton';
import { ChallengeIcon } from '../../../../components/ui/primitives/icons/ChallengeIcon';
import { ExpertSuffix } from '../../shared/ExpertSuffix';

interface MenuActionPanelProps {
  title: string;     // "Shapeships Game: {me} v {opponent}"
  opponentIsExpertComputer?: boolean;
  subtitle: string;  // "In Progress. Turn {n}."
  isSpectator: boolean;
  showShipPowers: boolean;
  canOpenShipPowers: boolean;
  onOpenShipPowers?: () => void;
  canOfferDraw: boolean;
  canResign: boolean;
  canAbortGame: boolean;
  onOfferDraw: () => void;
  onResignGame: () => void;
  onAbortGame: () => void;
  onReturnToMainMenu: () => void;
  showChallengeAction: boolean;
  onOpenChallenge?: () => void;
  fastModeEnabled: boolean;
  onFastModeEnabledChange: (checked: boolean) => void;
}

export function MenuActionPanel({
  title,
  opponentIsExpertComputer = false,
  subtitle,
  isSpectator,
  showShipPowers,
  canOpenShipPowers,
  onOpenShipPowers,
  canOfferDraw,
  canResign,
  canAbortGame,
  onOfferDraw,
  onResignGame,
  onAbortGame,
  onReturnToMainMenu,
  showChallengeAction,
  onOpenChallenge,
  fastModeEnabled,
  onFastModeEnabledChange,
}: MenuActionPanelProps) {
  const music = useAudioChannel('music');
  const sound = useAudioChannel('sound');
  const slidersAvailable = music.slidersAvailable;
  const dangerAction = canAbortGame
    ? {
        disabled: false,
        confirmLabel: 'Abort Game (Confirm)',
        label: 'Abort Game',
        onClick: onAbortGame,
      }
    : {
        disabled: !canResign,
        confirmLabel: 'Resign Game (Confirm)',
        label: 'Resign Game',
        onClick: onResignGame,
      };

  return (
    <div className="relative flex size-full items-center justify-center">
      <div className="content-stretch relative flex shrink-0 flex-col items-center">
        <p className="relative shrink-0 text-center text-[24px] font-bold leading-[normal] text-white">
          {title}
          {opponentIsExpertComputer ? <ExpertSuffix /> : null}
        </p>

        <p className={`relative ${slidersAvailable ? 'mt-[12px] 2xl:mt-[20px]' : 'mt-[20px]'} shrink-0 text-center text-[16px] font-bold leading-[normal] text-white`}>
          {subtitle}
        </p>

        <div className={`content-stretch relative ${slidersAvailable ? 'mt-[12px] 2xl:mt-[20px]' : 'mt-[20px]'} flex w-full shrink-0 items-center justify-center gap-[20px] pt-[8px]`}>
          {isSpectator ? (
            <>
              {showShipPowers && (
                <GameMenuButton disabled={!canOpenShipPowers || !onOpenShipPowers} onClick={onOpenShipPowers}>
                  All Ship Powers
                </GameMenuButton>
              )}
              <GameMenuButton onClick={onReturnToMainMenu}>
                Back to Main Menu
              </GameMenuButton>
            </>
          ) : (
            <>
              {showChallengeAction ? (
                <GameMenuButton
                  className="!w-[150px] !px-[20px]"
                  onClick={onOpenChallenge}
                >
                  <span className="flex items-center gap-[10px]">
                    <ChallengeIcon className="h-[28px] w-auto text-black" />
                    <span>Mission</span>
                  </span>
                </GameMenuButton>
              ) : null}
              {showShipPowers && (
                <GameMenuButton disabled={!canOpenShipPowers || !onOpenShipPowers} onClick={onOpenShipPowers}>
                  All Ship Powers
                </GameMenuButton>
              )}

              <GameMenuButton
                disabled={!canOfferDraw}
                requiresConfirm={true}
                confirmLabel="Offer Draw (Confirm)"
                onClick={onOfferDraw}
              >
                Offer Draw
              </GameMenuButton>

              <GameMenuButton
                disabled={dangerAction.disabled}
                requiresConfirm={true}
                confirmLabel={dangerAction.confirmLabel}
                onClick={dangerAction.onClick}
              >
                {dangerAction.label}
              </GameMenuButton>

            </>
          )}
        </div>

        <div className={`${slidersAvailable ? 'mt-[20px] 2xl:mt-[32px]' : 'mt-[32px]'} flex items-center justify-center gap-[32px]`}>
          {slidersAvailable ? (
            [{ label: 'Music', channel: music }, { label: 'Sound', channel: sound }].map(({ label, channel }) => (
              <AudioVolumeControl
                key={label} label={label} enabled={channel.enabled} value={channel.value}
                onToggle={channel.toggle} onValueChange={channel.setValue}
                onGestureStart={channel.beginGesture} onGestureEnd={channel.endGesture} onGestureCancel={channel.cancelGesture}
                onCommit={channel.commitGesture}
                iconClassName="size-[24px]" gapClassName="gap-[6px]"
                labelClassName="text-[18px] font-normal leading-none" sliderClassName="h-[28px] w-[150px]"
              />
            ))
          ) : (
            <>
              <AudioToggle
                enabled={music.enabled}
                onToggle={music.toggle}
                label="Music"
                gapClassName="gap-[4px] sm:gap-[6px]"
                labelClassName="text-[18px] font-bold leading-none"
              />
              <AudioToggle
                enabled={sound.enabled}
                onToggle={sound.toggle}
                label="Sound"
                gapClassName="gap-[4px] sm:gap-[6px]"
                labelClassName="text-[18px] font-bold leading-none"
              />
            </>
          )}
          <Checkbox
            checked={fastModeEnabled}
            onChange={onFastModeEnabledChange}
            label="Fast Mode"
            labelClassName="text-[18px] font-bold leading-none text-white"
          />
        </div>
      </div>
    </div>
  );
}
