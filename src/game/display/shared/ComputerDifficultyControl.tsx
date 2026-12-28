import { RadioButton } from '../../../components/ui/primitives/controls/RadioButton';
import type { ComputerDifficulty } from '../../client/useGameSession';

const DIFFICULTY_OPTIONS: ReadonlyArray<{ difficulty: ComputerDifficulty; label: string }> = [
  { difficulty: 'normal', label: 'Normal' },
  { difficulty: 'expert', label: 'Expert' },
];

interface ComputerDifficultyControlProps {
  selectedDifficulty: ComputerDifficulty;
  disabled: boolean;
  onSelectDifficulty: (difficulty: ComputerDifficulty) => void;
  /** Compact fits the phone species screen. */
  compact?: boolean;
}

/** Difficulty choice shown under the computer species menu. */
export function ComputerDifficultyControl({
  selectedDifficulty,
  disabled,
  onSelectDifficulty,
  compact = false,
}: ComputerDifficultyControlProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Computer difficulty"
      className={`flex items-center justify-center whitespace-nowrap leading-none text-white ${
        compact ? 'h-[36px] gap-[14px] text-[15px]' : 'gap-[24px] text-[20px]'
      }`}
    >
      <span>Difficulty:</span>
      {DIFFICULTY_OPTIONS.map(({ difficulty, label }) => (
        <label
          key={difficulty}
          className={`flex items-center ${compact ? 'h-[36px] gap-[4px]' : 'gap-[6px]'} ${
            disabled ? 'cursor-default' : 'cursor-pointer'
          }`}
        >
          <RadioButton
            selected={selectedDifficulty === difficulty}
            disabled={disabled}
            onClick={() => onSelectDifficulty(difficulty)}
            className={`shrink-0 disabled:cursor-default ${compact ? 'size-[28px]!' : ''}`}
          />
          <span>{label}</span>
        </label>
      ))}
    </div>
  );
}
