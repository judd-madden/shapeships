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
  className?: string;
  toggleClassName?: string;
}

export function AudioVolumeControl({
  enabled, onToggle, label, iconClassName, labelClassName, gapClassName, sliderClassName,
  className = '', toggleClassName = '', ...sliderProps
}: AudioVolumeControlProps) {
  return (
    <div className={`flex shrink-0 flex-col items-start ${className}`}>
      <AudioToggle
        enabled={enabled} onToggle={onToggle} label={label}
        iconClassName={iconClassName} labelClassName={labelClassName} gapClassName={gapClassName} className={toggleClassName}
      />
      <VolumeSlider {...sliderProps} label={`${label} volume`} className={sliderClassName} />
    </div>
  );
}
