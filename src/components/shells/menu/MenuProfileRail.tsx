import { type ComponentType, type Ref } from 'react';
import { useAudioChannel } from '../../../game/client/audio/useAudioChannel';
import { HoverTextLabel } from '../../../game/display/shared/HoverTextLabel';
import { AudioVolumeControl } from '../../ui/primitives/controls/AudioVolumeControl';
import { BarChartIcon } from '../../ui/primitives/icons/BarChartIcon';
import { ExitToAppIcon } from '../../ui/primitives/icons/ExitToAppIcon';
import { OnlineStatusIcon } from '../../ui/primitives/icons/OnlineStatusIcon';
import { VerifiedUserIcon } from '../../ui/primitives/icons/VerifiedUserIcon';
import { VolumeOffIcon } from '../../ui/primitives/icons/VolumeOffIcon';
import { VolumeUpIcon } from '../../ui/primitives/icons/VolumeUpIcon';
import { FitSingleLineText } from '../../ui/primitives/layout/FitSingleLineText';
import type { MenuIdentity } from './menuIdentity';

// Large phones (380-639px) with volume sliders: two short rows, each icon beside its label.
// The invisible ::before keeps the stacked actions easy to tap.
const COMPACT_ACTION = 'min-[380px]:max-sm:relative min-[380px]:max-sm:h-[22px] min-[380px]:max-sm:w-auto min-[380px]:max-sm:flex-row min-[380px]:max-sm:whitespace-nowrap min-[380px]:max-sm:before:absolute min-[380px]:max-sm:before:inset-x-0 min-[380px]:max-sm:before:-inset-y-[4px]';

interface RailActionProps {
  label: string;
  icon: ComponentType<{ className?: string }>;
  color?: string;
  onClick?: () => void;
  pressed?: boolean;
  inactive?: boolean;
  tooltip?: string;
  compact?: boolean;
}

function RailAction({
  label, icon: Icon, color = 'text-shapeships-white', onClick, pressed, inactive, tooltip, compact,
}: RailActionProps) {
  return (
    <div className="relative flex min-w-0 items-center justify-center">
      {/* Always wrapped, so the button keeps focus when its tooltip is removed. */}
      <HoverTextLabel
        text={tooltip}
        disabled={!tooltip}
        size="roomy"
        placement="bottom"
        renderTrigger={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            aria-pressed={pressed}
            aria-disabled={inactive || undefined}
            onClick={inactive ? undefined : onClick}
            className={`flex w-min flex-col items-center justify-center gap-[4px] text-center text-[14px] font-normal leading-[1.15] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-shapeships-pastel-purple min-[400px]:max-xl:w-auto min-[400px]:max-xl:whitespace-nowrap md:text-[16px] xl:w-auto xl:flex-row xl:gap-[6px] xl:text-[18px] ${compact ? COMPACT_ACTION : ''} ${inactive ? 'cursor-default' : 'cursor-pointer'} ${color}`}
          >
            <Icon className="size-[20px] shrink-0 md:size-[24px]" />
            <span>{label}</span>
          </button>
        )}
      />
    </div>
  );
}

interface MenuProfileRailProps {
  profileRef?: Ref<HTMLElement>;
  identity: MenuIdentity;
  onChangeName: () => void;
  onLogout: () => void;
  onClaimName: () => void;
  claimNameOpen?: boolean;
}

export function MenuProfileRail({ identity, onChangeName, onLogout, onClaimName, claimNameOpen = false, profileRef }: MenuProfileRailProps) {
  const music = useAudioChannel('music');
  const sound = useAudioChannel('sound');
  const slidersAvailable = music.slidersAvailable;
  const claimed = identity.status === 'claimed';

  return (
    <section ref={profileRef} aria-label="Player profile" className="w-full rounded-[8px] border-2 border-shapeships-grey-70 bg-black">
      <div className="relative flex flex-col rounded-[10px] bg-shapeships-grey-90/40 xl:min-h-[108px] xl:flex-row xl:items-center">
        <div className="relative flex min-h-[54px] min-w-0 items-center gap-[8px] px-[20px] py-[12px] md:min-h-[94px] md:gap-[16px] md:px-[40px] md:py-[24px] xl:self-stretch xl:py-0 xl:pr-[84px]">
          <div aria-hidden="true" className="absolute inset-0 rounded-t-[6px] bg-black xl:rounded-l-[6px] xl:rounded-tr-none xl:[clip-path:polygon(0_0,100%_0,calc(100%_-_60px)_100%,0_100%)]" />
          <div className="relative flex min-w-0 items-center gap-[8px] md:gap-[16px]">
            <OnlineStatusIcon status="online" className="size-[14px]! md:size-[22px]!" />
            <div className="flex min-w-0 items-center gap-[8px] md:gap-[12px]">
              <FitSingleLineText
                text={identity.displayName}
                title={identity.displayName}
                maxFontSize={46}
                minFontSize={12}
                className="text-[26px] font-normal leading-normal text-shapeships-white min-[380px]:max-sm:leading-[30px] md:text-[46px]"
              />
              {claimed && <VerifiedUserIcon className="size-[20px] shrink-0 text-shapeships-pastel-purple md:size-[32px]" />}
            </div>
          </div>
        </div>
        <div className={`relative flex min-h-[88px] items-center justify-evenly rounded-b-[6px] bg-shapeships-grey-90 py-[16px] xl:ml-auto xl:shrink-0 xl:justify-start xl:rounded-b-none xl:rounded-r-[6px] xl:bg-transparent xl:px-[40px] xl:py-0 ${slidersAvailable
          ? 'min-[380px]:max-sm:gap-[12px] min-[380px]:max-sm:px-[16px] min-[380px]:max-xl:min-h-0 sm:max-xl:py-[18px]'
          : 'min-[400px]:max-xl:min-h-0 min-[400px]:max-xl:py-[18px]'}`}>
          <div className={`flex items-center justify-center gap-[24px] xl:gap-[36px] ${slidersAvailable ? 'min-[380px]:max-sm:shrink-0 min-[380px]:max-sm:flex-col min-[380px]:max-sm:items-start min-[380px]:max-sm:gap-[8px]' : ''}`}>
            {claimed ? (
              <>
                <RailAction compact={slidersAvailable} label="Logout" icon={ExitToAppIcon} onClick={onLogout} />
                <RailAction compact={slidersAvailable} label="My&nbsp;Stats" icon={BarChartIcon} inactive color="text-shapeships-grey-50" tooltip="Stats coming soon" />
              </>
            ) : (
              <>
                <RailAction compact={slidersAvailable} label="Change Name" icon={ExitToAppIcon} onClick={onChangeName} />
                <RailAction compact={slidersAvailable} label="Claim Name" icon={VerifiedUserIcon} color="text-shapeships-pastel-purple" onClick={onClaimName} tooltip={claimNameOpen ? undefined : 'Protect your name with a password. No email required.'} />
              </>
            )}
          </div>
          <div aria-hidden="true" className={slidersAvailable
            ? 'h-auto w-px self-stretch bg-shapeships-grey-70 xl:mx-[40px] xl:h-[52px] xl:w-[2px] xl:self-center'
            : 'h-[54px] w-px bg-shapeships-grey-70 min-[400px]:max-xl:h-[42px] xl:mx-[40px] xl:h-[52px] xl:w-[2px]'} />
          {slidersAvailable ? (
            <div className="flex flex-col items-start justify-center gap-[4px] min-[380px]:max-sm:min-w-0 min-[380px]:max-sm:flex-1 min-[380px]:max-sm:items-stretch min-[380px]:max-sm:gap-[8px] sm:flex-row sm:gap-[32px]">
              {[{ label: 'Music', channel: music }, { label: 'Sound', channel: sound }].map(({ label, channel }) => (
                <AudioVolumeControl
                  key={label} label={label} enabled={channel.enabled} value={channel.value}
                  onToggle={channel.toggle} onValueChange={channel.setValue}
                  onGestureStart={channel.beginGesture} onGestureEnd={channel.endGesture} onGestureCancel={channel.cancelGesture}
                  onCommit={channel.commitGesture}
                  iconClassName="size-[20px] md:size-[24px]" gapClassName="gap-[6px] min-[380px]:max-sm:gap-[4px]"
                  labelClassName="text-[14px] font-normal leading-none md:text-[16px] xl:text-[18px]"
                  className="min-[380px]:max-sm:h-[22px] min-[380px]:max-sm:flex-row min-[380px]:max-sm:items-center min-[380px]:max-sm:gap-[10px]"
                  toggleClassName="min-[380px]:max-sm:w-[64px] min-[380px]:max-sm:shrink-0"
                  sliderClassName="h-[28px] w-[121px] min-[380px]:max-sm:w-auto min-[380px]:max-sm:min-w-0 min-[380px]:max-sm:flex-1 sm:w-[104px]"
                />
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-[24px] xl:gap-[36px]">
              <RailAction
                label="Music"
                icon={music.enabled ? VolumeUpIcon : VolumeOffIcon}
                color={music.enabled ? 'text-shapeships-white' : 'text-shapeships-grey-50'}
                pressed={music.enabled}
                onClick={music.toggle}
              />
              <RailAction
                label="Sound"
                icon={sound.enabled ? VolumeUpIcon : VolumeOffIcon}
                color={sound.enabled ? 'text-shapeships-white' : 'text-shapeships-grey-50'}
                pressed={sound.enabled}
                onClick={sound.toggle}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
