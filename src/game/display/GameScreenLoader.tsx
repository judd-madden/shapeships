import { useEffect, useState, type ComponentProps } from 'react';
import { GAME_LOAD_FAILED_MESSAGE, GameLoadFailureView, GameLoadingView } from './GameLoadViews';

type GameScreenComponent = typeof import('./GameScreen').default;

/** Loads a screen's file once. A failed load is forgotten, so the next call tries again. */
export function createScreenLoader<T>(importScreen: () => Promise<{ default: T }>) {
  let loaded: T | null = null;
  let pending: Promise<T> | null = null;
  return {
    peek: (): T | null => loaded,
    load(): Promise<T> {
      pending ??= importScreen().then(
        (module) => (loaded = module.default),
        (error) => {
          pending = null;
          throw error;
        },
      );
      return pending;
    },
  };
}

const gameScreenLoader = createScreenLoader<GameScreenComponent>(() => import('./GameScreen'));

/** Fetches the game in the background, after the page's own files. Returns a cleanup. */
export function preloadGameScreen(): () => void {
  const start = () => { gameScreenLoader.load().catch(() => {}); }; // Opening a game tries again.
  if (document.readyState === 'complete') {
    start();
    return () => {};
  }
  window.addEventListener('load', start, { once: true });
  return () => window.removeEventListener('load', start);
}

/** Shows the game at once if its file is ready, and the loading or failure screen if not. */
export function GameScreenLoader(props: ComponentProps<GameScreenComponent>) {
  const [GameScreen, setGameScreen] = useState<GameScreenComponent | null>(() => gameScreenLoader.peek());
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (GameScreen) return;
    let active = true;
    gameScreenLoader.load().then(
      (component) => { if (active) setGameScreen(() => component); },
      (error) => {
        console.error('[GameScreenLoader] The game file could not be loaded:', error);
        if (active) setFailed(true);
      },
    );
    return () => { active = false; };
  }, [GameScreen]);

  if (GameScreen) return <GameScreen {...props} />;
  if (!failed) return <GameLoadingView />;
  return (
    <GameLoadFailureView
      message={GAME_LOAD_FAILED_MESSAGE}
      // A reload also fetches the current file names, in case the site was updated. It returns to this game.
      onTryAgain={() => window.location.reload()}
      onReturn={props.onBack}
    />
  );
}
