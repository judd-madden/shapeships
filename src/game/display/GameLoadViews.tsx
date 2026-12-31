import { GameMenuButton } from '../../components/ui/primitives/buttons/GameMenuButton';

export const GAME_LOAD_FAILED_MESSAGE = "Couldn't load the game. Please try again.";

export function GameLoadingView() {
  return (
    <div className="w-full h-full min-h-0 overflow-hidden flex items-center justify-center bg-black">
      <div className="text-sm font-bold tracking-wide text-white">
        LOADING GAME
      </div>
    </div>
  );
}

export function GameLoadFailureView({ message, onTryAgain, onReturn }: {
  message: string;
  onTryAgain?: () => void | Promise<void>;
  onReturn?: () => void;
}) {
  const buttonClassName = 'max-[768px]:h-[54px] max-[768px]:w-[260px] max-[768px]:max-w-full';
  return (
    <div className="w-full h-full min-h-0 overflow-hidden flex flex-col items-center justify-center bg-black px-6 text-center">
      <p className="text-[18px] leading-7 text-white">{message}</p>
      <div className="mt-[24px] flex max-w-full flex-col items-center gap-[16px] min-[768px]:flex-row">
        {onTryAgain ? (
          <GameMenuButton className={buttonClassName} onClick={onTryAgain} pendingLabel="LOADING...">
            Try Again
          </GameMenuButton>
        ) : null}
        <GameMenuButton className={buttonClassName} onClick={onReturn}>
          Return to Main Menu
        </GameMenuButton>
      </div>
    </div>
  );
}
