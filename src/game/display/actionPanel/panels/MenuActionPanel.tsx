/**
 * Menu Action Panel
 * Shown when vm.activePanelId === 'ap.menu.root'
 * Displays in-progress game menu with draw offer and resign options
 */

import { AudioToggle, Checkbox } from '../../../../components/ui/primitives';
import { usePlayerPreference } from '../../../client/preferences/usePlayerPreference';
import { setPreference } from '../../../client/preferences/playerPreferences';
import { GameMenuButton } from '../../../../components/ui/primitives/buttons/GameMenuButton';
import { ChallengeIcon } from '../../../../components/ui/primitives/icons/ChallengeIcon';

interface MenuActionPanelProps {
  title: string;     // "Shapeships Game: {me} v {opponent}"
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
  soundEnabled: boolean;
  fastModeEnabled: boolean;
  onSoundEnabledChange: (checked: boolean) => void;
  onFastModeEnabledChange: (checked: boolean) => void;
}

export function MenuActionPanel({
  title,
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
  soundEnabled,
  fastModeEnabled,
  onSoundEnabledChange,
  onFastModeEnabledChange,
}: MenuActionPanelProps) {
  const musicEnabled = usePlayerPreference('musicEnabled');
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
        </p>

        <p className="relative mt-[20px] shrink-0 text-center text-[16px] font-bold leading-[normal] text-white">
          {subtitle}
        </p>

        <div className="content-stretch relative mt-[20px] flex w-full shrink-0 items-center justify-center gap-[20px] pt-[8px]">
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

        <div className="mt-[32px] flex items-center justify-center gap-[32px]">
          <AudioToggle
            enabled={musicEnabled}
            onToggle={() => setPreference('musicEnabled', !musicEnabled)}
            label="Music"
            gapClassName="gap-[4px] sm:gap-[6px]"
            labelClassName="text-[18px] font-bold leading-none"
          />
          <AudioToggle
            enabled={soundEnabled}
            onToggle={() => onSoundEnabledChange(!soundEnabled)}
            label="Sound"
            gapClassName="gap-[4px] sm:gap-[6px]"
            labelClassName="text-[18px] font-bold leading-none"
          />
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
