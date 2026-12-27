import type { ComponentProps } from 'react';
import { AudioToggle } from './AudioToggle';
import { VolumeSlider } from './VolumeSlider';

interface AudioVolumeControlProps extends Omit<ComponentProps<typeof VolumeSlider>, 'className'> {
  enabled: boolean;
  onToggle: () => void;
  iconClassName: string;
  labelClassName: string;
  gapClassName: string;
  sliderClassName: string;
}

export function AudioVolumeControl({
  enabled, onToggle, label, iconClassName, labelClassName, gapClassName, sliderClassName, ...sliderProps
}: AudioVolumeControlProps) {
  return (
    <div className="flex shrink-0 flex-col items-start">
      <AudioToggle
        enabled={enabled} onToggle={onToggle} label={label}
        iconClassName={iconClassName} labelClassName={labelClassName} gapClassName={gapClassName}
      />
      <VolumeSlider {...sliderProps} label={`${label} volume`} className={sliderClassName} />
    </div>
  );
}
