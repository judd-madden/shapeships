import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatedEllipsisText } from '../../../components/ui/primitives/AnimatedEllipsisText';
import { CopiedToast } from '../../../components/ui/primitives/CopiedToast';
import type { SpeciesId } from '../../../components/ui/primitives/buttons/SpeciesCardButton';
import { BlackCarrierIcon } from '../../../components/ui/primitives/icons/BlackCarrierIcon';
import { BlackMercuryCoreIcon } from '../../../components/ui/primitives/icons/BlackMercuryCoreIcon';
import { BlackShipOfWisdomIcon } from '../../../components/ui/primitives/icons/BlackShipOfWisdomIcon';
import { BlackXeniteIcon } from '../../../components/ui/primitives/icons/BlackXeniteIcon';
import { ChevronDown } from '../../../components/ui/primitives/icons/ChevronDown';
import { CopyIcon } from '../../../components/ui/primitives/icons/CopyIcon';
import type {
  BoardViewModel,
  BottomActionRailViewModel,
  ComputerBotSpeciesId,
  ComputerDifficulty,
  GameSessionActions,
  HudStatusTone,
  HudViewModel,
  LeftRailViewModel,
} from '../../client/useGameSession';
import { MobileStatusRailFrame, type MobileStatusRailRowData } from './MobileStatusRail';
import { ComputerDifficultyControl } from '../shared/ComputerDifficultyControl';

type MobileChooseSpeciesViewModel = Extract<BoardViewModel, { mode: 'choose_species' }>;

interface MobileSpeciesSelectionViewProps {
  hudVm: HudViewModel;
  boardVm: MobileChooseSpeciesViewModel;
  leftRailVm: LeftRailViewModel;
  actions: Pick<GameSessionActions, 'onSelectSpecies' | 'onSelectBotSpecies' | 'onSelectBotDifficulty' | 'onCopyGameUrl'>;
}

interface MobileSpeciesConfirmPhaseProps {
  boardVm: MobileChooseSpeciesViewModel;
  bottomActionRailVm: BottomActionRailViewModel;
  actions: Pick<GameSessionActions, 'onConfirmSpecies'>;
}

interface MobileSpeciesOption {
  speciesId: SpeciesId;
  title: string;
  blurb: string;
  backgroundClassName: string;
  icon: ReactNode;
}

const MOBILE_SPECIES_OPTIONS: MobileSpeciesOption[] = [
  {
    speciesId: 'human',
    title: 'HUMAN',
    blurb: 'Geometric ships.',
    backgroundClassName: 'bg-[var(--shapeships-pastel-blue)]',
    icon: <BlackCarrierIcon className="h-[28px] w-[34px]" color="black" />,
  },
  {
    speciesId: 'xenite',
    title: 'XENITE',
    blurb: 'Letter-based ships.',
    backgroundClassName: 'bg-[var(--shapeships-pastel-green)]',
    icon: <BlackXeniteIcon className="h-[30px] w-[30px]" color="black" />,
  },
  {
    speciesId: 'centaur',
    title: 'CENTAUR',
    blurb: 'Circular ships.',
    backgroundClassName: 'bg-[var(--shapeships-pastel-red)]',
    icon: <BlackShipOfWisdomIcon className="h-[34px] w-[34px]" color="black" />,
  },
  {
    speciesId: 'ancient',
    title: 'ANCIENT',
    blurb: 'Glyphs and Solar Powers.',
    backgroundClassName: 'bg-[var(--shapeships-pastel-purple)]',
    icon: <BlackMercuryCoreIcon className="h-[38px] w-[22px]" color="black" />,
  },
];

const MOBILE_COMPUTER_SPECIES_OPTIONS: Array<{ species: ComputerBotSpeciesId; label: string }> = [
  { species: 'human', label: 'HUMAN' },
  { species: 'xenite', label: 'XENITE' },
  { species: 'centaur', label: 'CENTAUR' },
  { species: 'ancient', label: 'ANCIENT' },
];

export function MobileSpeciesSelectionView({
  hudVm,
  boardVm,
  leftRailVm,
  actions,
}: MobileSpeciesSelectionViewProps) {
  return (
    <div className="flex-1 min-h-0 flex flex-col w-full">
      {boardVm.isComputerGame ? (
        <MobileComputerSpeciesRegion
          selectedSpecies={boardVm.selectedBotSpecies}
          disabled={boardVm.isSpectator || boardVm.speciesControlsLocked}
          onSelectSpecies={actions.onSelectBotSpecies}
          {...(!boardVm.isSpectator ? {
            selectedDifficulty: boardVm.selectedBotDifficulty,
            onSelectDifficulty: actions.onSelectBotDifficulty,
          } : {})}
        />
      ) : (
        <MobileShareGameUrlRegion gameUrl={boardVm.gameUrl} onCopyGameUrl={actions.onCopyGameUrl} />
      )}
      {!boardVm.isComputerGame ? (
        <MobileSpeciesStatusRail hudVm={hudVm} boardVm={boardVm} leftRailVm={leftRailVm} />
      ) : null}
      <MobileChooseSpeciesRegion boardVm={boardVm} onSelectSpecies={actions.onSelectSpecies} />
    </div>
  );
}

export function MobileSpeciesConfirmPhase({
  boardVm,
  bottomActionRailVm,
  actions,
}: MobileSpeciesConfirmPhaseProps) {
  const confirmationSpeciesName =
    (boardVm.submittedSpecies ?? boardVm.selectedSpecies).toUpperCase();
  const confirmDisabled = !boardVm.canConfirmSpecies;
  const ordinaryConfirmDisabled =
    confirmDisabled &&
    !boardVm.speciesConfirmationPending &&
    !boardVm.isSpeciesConfirmedForDisplay;
  const confirmDisabledReason =
    !boardVm.isSpectator && ordinaryConfirmDisabled
      ? boardVm.confirmDisabledReason ?? null
      : null;

  return (
    <div className="shrink-0 w-full flex flex-col items-center gap-[9px] px-[14px]">

      {boardVm.isSpectator ? (
        <div className="h-[44px] w-full" aria-hidden="true" />
      ) : (
        <button
          type="button"
          disabled={confirmDisabled}
          aria-busy={boardVm.speciesConfirmationPending}
          onClick={actions.onConfirmSpecies}
          className={`flex h-[44px] w-full items-center justify-center gap-[5px] rounded-[5px] px-[14px] text-black transition-transform ${
            confirmDisabled
              ? 'bg-[var(--shapeships-grey-50)] cursor-not-allowed'
              : 'bg-white cursor-pointer active:scale-[0.99]'
          }`}
        >
          {boardVm.speciesConfirmationPending && !boardVm.isSpeciesConfirmedForDisplay ? (
            <span
              className="min-w-0 truncate text-[16px] font-black leading-none"
            >
              <AnimatedEllipsisText text={`CONFIRMING ${confirmationSpeciesName}...`} />
            </span>
          ) : (
            <>
              <span
                className="min-w-0 truncate text-[16px] font-black leading-none"
              >
                {boardVm.isSpeciesConfirmedForDisplay
                  ? 'CONFIRMED'
                  : ordinaryConfirmDisabled
                    ? 'DISABLED'
                    : 'CONFIRM'}
              </span>
              <span
                className="min-w-0 truncate text-[15px] font-normal leading-none"
              >
                - {confirmationSpeciesName}
              </span>
            </>
          )}
        </button>
      )}

      {confirmDisabledReason ? (
        <p
          className="mt-[-4px] w-full truncate text-center text-[11px] text-[var(--shapeships-grey-50)]"
        >
          {confirmDisabledReason}
        </p>
      ) : null}
    </div>
  );
}

function MobileShareGameUrlRegion({
  gameUrl,
  onCopyGameUrl,
}: {
  gameUrl: string;
  onCopyGameUrl: () => void;
}) {
  const [showCopiedToast, setShowCopiedToast] = useState(false);
  const copiedTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current !== null) {
        window.clearTimeout(copiedTimeoutRef.current);
      }
    };
  }, []);

  function handleCopyUrl() {
    onCopyGameUrl();
    setShowCopiedToast(true);

    if (copiedTimeoutRef.current !== null) {
      window.clearTimeout(copiedTimeoutRef.current);
    }

    copiedTimeoutRef.current = window.setTimeout(() => {
      copiedTimeoutRef.current = null;
      setShowCopiedToast(false);
    }, 5000);
  }

  return (
    <div className="shrink-0 w-full overflow-visible flex items-center justify-center px-[14px] pb-[4px] pt-[8px]">
      <div className="relative flex w-full max-w-[332px] flex-col items-center justify-center gap-[6px] py-[8px]">
        <p
          className="w-full text-center text-[18px] font-black leading-[18px] text-white"
        >
          Share Game URL
        </p>
        <button
          type="button"
          onClick={handleCopyUrl}
          className="flex h-[40px] min-w-0 items-center justify-center gap-[8px] rounded-[7px] bg-white px-[12px] text-black active:scale-[0.99]"
        >
          <span
            className="min-w-0 flex-1 truncate text-center text-[13px] font-normal leading-none"
          >
            {gameUrl}
          </span>
          <CopyIcon className="h-[24px] w-[24px] shrink-0" color="black" />
        </button>
        {showCopiedToast ? (
          <CopiedToast className="absolute top-full mt-[8px]" />
        ) : null}
      </div>
    </div>
  );
}

function getMobileComputerSpeciesLabel(species: ComputerBotSpeciesId): string {
  return MOBILE_COMPUTER_SPECIES_OPTIONS.find((option) => option.species === species)?.label ?? 'HUMAN';
}

function MobileComputerSpeciesRegion({
  selectedSpecies,
  disabled,
  onSelectSpecies,
  selectedDifficulty,
  onSelectDifficulty,
}: {
  selectedSpecies: ComputerBotSpeciesId;
  disabled: boolean;
  onSelectSpecies: (species: ComputerBotSpeciesId) => void;
  selectedDifficulty?: ComputerDifficulty;
  onSelectDifficulty?: (difficulty: ComputerDifficulty) => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = getMobileComputerSpeciesLabel(selectedSpecies);

  function handleSelect(species: ComputerBotSpeciesId) {
    if (disabled) return;
    onSelectSpecies(species);
    setOpen(false);
  }

  return (
    <div className="shrink-0 w-full overflow-visible flex items-center justify-center px-[14px] pt-[4px]">
      <div className="relative flex w-full max-w-[332px] flex-col items-center justify-center gap-[6px] pt-[6px]">
        <p
          className="w-full text-center text-[18px] font-black leading-[18px] text-white"
        >
          Choose Computer Species
        </p>
        <div className="relative w-full">
          <button
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open && !disabled}
            onClick={() => {
              if (!disabled) {
                setOpen((value) => !value);
              }
            }}
            className={`flex h-[50px] w-full items-center justify-between rounded-[10px] border-[2px] border-[var(--shapeships-grey-70)] bg-black px-[16px] text-white ${
              disabled ? 'cursor-default' : 'cursor-pointer active:scale-[0.99] hover:bg-[var(--shapeships-grey-90)]'
            }`}
          >
            <span
              className="text-[18px] font-black leading-none"
            >
              {selectedLabel}
            </span>
            <ChevronDown className={`h-[36px] w-[36px] transition-transform ${open && !disabled ? 'rotate-180' : ''}`} color="white" />
          </button>

          {open && !disabled ? (
            <div
              role="listbox"
              className="absolute left-0 right-0 top-full z-30 mt-[6px] overflow-hidden rounded-[10px] border-[2px] border-[var(--shapeships-grey-70)] bg-black"
            >
              {MOBILE_COMPUTER_SPECIES_OPTIONS.map((option) => (
                <button
                  key={option.species}
                  type="button"
                  role="option"
                  aria-selected={option.species === selectedSpecies}
                  onClick={() => handleSelect(option.species)}
                  className="flex h-[50px] w-full items-center px-[16px] text-left text-white hover:bg-[var(--shapeships-grey-90)]"
                >
                  <span
                    className="text-[18px] font-black leading-none"
                  >
                    {option.label}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {selectedDifficulty && onSelectDifficulty ? (
          <ComputerDifficultyControl
            selectedDifficulty={selectedDifficulty}
            disabled={disabled}
            onSelectDifficulty={onSelectDifficulty}
            compact
          />
        ) : null}
      </div>
    </div>
  );
}

function MobileSpeciesStatusRail({
  hudVm,
  boardVm,
  leftRailVm,
}: {
  hudVm: HudViewModel;
  boardVm: MobileChooseSpeciesViewModel;
  leftRailVm: LeftRailViewModel;
}) {
  const selectedSpeciesLabel = getSpeciesLabel(
    boardVm.submittedSpecies ?? boardVm.selectedSpecies
  );
  const currentPlayerStatusText = boardVm.isSpectator
    ? hudVm.p1Species || hudVm.p1StatusText || ''
    : boardVm.isSpeciesConfirmedForDisplay
      ? `${selectedSpeciesLabel}`
      : 'Selecting';
  const currentPlayerStatusTone: HudStatusTone = boardVm.isSpectator
    ? hudVm.p1Species
      ? 'neutral'
      : hudVm.p1StatusTone
    : boardVm.isSpeciesConfirmedForDisplay
      ? 'ready'
      : 'neutral';

  const topRow: MobileStatusRailRowData = {
    name: hudVm.p2Name,
    statusText: hudVm.p2Species || hudVm.p2StatusText || '',
    statusTone: hudVm.p2Species ? 'neutral' : hudVm.p2StatusTone,
    isOnline: hudVm.p2IsOnline,
  };

  const bottomRow: MobileStatusRailRowData = {
    name: hudVm.p1Name,
    statusText: currentPlayerStatusText,
    statusTone: currentPlayerStatusTone,
    isOnline: hudVm.p1IsOnline,
  };

  return (
    <MobileStatusRailFrame
      topRow={topRow}
      bottomRow={bottomRow}
      topClock={hudVm.p2Clock}
      bottomClock={hudVm.p1Clock}
      diceValue={leftRailVm.diceValue}
      diceAnimateKey={leftRailVm.diceAnimateKey}
    />
  );
}

function MobileChooseSpeciesRegion({
  boardVm,
  onSelectSpecies,
}: {
  boardVm: MobileChooseSpeciesViewModel;
  onSelectSpecies: (species: SpeciesId) => void;
}) {
  if (boardVm.isSpectator) {
    return (
      <div className="flex-1 min-h-0 w-full overflow-hidden flex items-center justify-center px-[14px] py-[12px]">
        <div className="flex max-w-[300px] flex-col items-center gap-[8px] text-center">
          <p
            className="text-[20px] font-black leading-5 text-white"
          >
            You are spectating.
          </p>
          <p
            className="text-[14px] font-normal leading-[18px] text-[var(--shapeships-grey-50)]"
          >
            Waiting for players to choose species.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 w-full overflow-hidden flex items-start justify-center px-[16px]">
      <div className="flex h-full min-h-0 w-full flex-col items-center justify-center gap-[10px]">
        <p
          className="w-full text-center text-[18px] font-black leading-5 text-white"
        >
          Choose Your Species
        </p>
        <div className="grid w-full grid-cols-2 gap-[10px]">
          {MOBILE_SPECIES_OPTIONS.map((option) => (
            <MobileSpeciesCard
              key={option.speciesId}
              option={option}
              selected={boardVm.selectedSpecies === option.speciesId}
              disabled={boardVm.speciesControlsLocked}
              onClick={() => onSelectSpecies(option.speciesId)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function MobileSpeciesCard({
  option,
  selected,
  disabled,
  onClick,
}: {
  option: MobileSpeciesOption;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`relative h-[78px] w-full rounded-[11px] p-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black ${
        disabled ? 'cursor-default' : 'cursor-pointer transition-transform active:scale-[0.98]'
      }`}
    >
      {selected ? (
        <span
          aria-hidden="true"
          className="absolute inset-[-3px] rounded-[14px] border-[4px] border-white"
        />
      ) : null}
      <span
        className={`${option.backgroundClassName} relative flex h-full w-full items-center justify-between overflow-hidden rounded-[8px] px-[10px] py-[8px] text-black`}
      >
        <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px] text-left">
          <span
            className="w-full truncate text-[15px] font-black leading-[17px]"
          >
            {option.title}
          </span>
          <span
            className="line-clamp-2 text-[10px] font-medium leading-[12px]"
          >
            {option.blurb}
          </span>
        </span>
        <span className="ml-[6px] flex shrink-0 items-center justify-center">
          {option.icon}
        </span>
      </span>
    </button>
  );
}

function getSpeciesLabel(species: SpeciesId): string {
  switch (species) {
    case 'human':
      return 'Human';
    case 'xenite':
      return 'Xenite';
    case 'centaur':
      return 'Centaur';
    case 'ancient':
      return 'Ancient';
  }
}
