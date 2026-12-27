import type { CSSProperties } from 'react';

interface VolumeSliderProps {
  value: number;
  label: string;
  onValueChange: (value: number) => void;
  onGestureStart: (source: 'pointer' | 'key') => void;
  onGestureEnd: () => void;
  onGestureCancel: () => void;
  onCommit?: (source: 'pointer' | 'key') => void;
  className?: string;
}

export function VolumeSlider({
  value, label, onValueChange, onGestureStart, onGestureEnd, onGestureCancel, onCommit, className = '',
}: VolumeSliderProps) {
  return (
    <input
      type="range"
      min={0}
      max={100}
      step={1}
      value={value}
      aria-label={label}
      aria-valuetext={value === 0 ? 'Off' : `${value}%`}
      style={{ '--volume-fill': `calc(11px + (100% - 22px) * ${value} / 100)` } as CSSProperties}
      onInput={(event) => onValueChange(Number(event.currentTarget.value))}
      onPointerDown={() => onGestureStart('pointer')}
      onPointerUp={() => { onCommit?.('pointer'); onGestureEnd(); }}
      onPointerCancel={onGestureCancel}
      onLostPointerCapture={onGestureEnd}
      onBlur={onGestureEnd}
      onKeyUp={() => { onCommit?.('key'); onGestureEnd(); }}
      onKeyDown={(event) => {
        if (!event.repeat) onGestureStart('key');
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 5
          : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -5 : 0;
        if (!delta) return;
        event.preventDefault();
        onValueChange(Math.max(0, Math.min(100, Number(event.currentTarget.value) + delta)));
      }}
      className={`m-0 block cursor-pointer touch-pan-y appearance-none border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-shapeships-pastel-purple
        [&::-webkit-slider-runnable-track]:h-[10px] [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:border-0 [&::-webkit-slider-runnable-track]:[background:linear-gradient(to_right,var(--shapeships-white)_var(--volume-fill),var(--shapeships-grey-70)_var(--volume-fill))]
        [&::-webkit-slider-thumb]:mt-[-6px] [&::-webkit-slider-thumb]:size-[22px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0 [&::-webkit-slider-thumb]:bg-shapeships-grey-20
        [&::-moz-range-track]:h-[10px] [&::-moz-range-track]:rounded-full [&::-moz-range-track]:border-0 [&::-moz-range-track]:[background:linear-gradient(to_right,var(--shapeships-white)_var(--volume-fill),var(--shapeships-grey-70)_var(--volume-fill))]
        [&::-moz-range-progress]:bg-transparent [&::-moz-range-thumb]:size-[22px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-shapeships-grey-20 ${className}`}
    />
  );
}
