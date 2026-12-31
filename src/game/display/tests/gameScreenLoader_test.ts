import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { GAME_LOAD_FAILED_MESSAGE, GameLoadFailureView } from '../GameLoadViews';
import { createScreenLoader, GameScreenLoader } from '../GameScreenLoader';

describe('game screen loader', () => {
  it('imports the file once, however many callers ask, then has it ready', async () => {
    const importScreen = vi.fn(async () => ({ default: 'screen' }));
    const loader = createScreenLoader(importScreen);
    expect(loader.peek()).toBeNull();
    expect(await Promise.all([loader.load(), loader.load()])).toEqual(['screen', 'screen']);
    expect(await loader.load()).toBe('screen');
    expect(importScreen).toHaveBeenCalledOnce();
    expect(loader.peek()).toBe('screen');
  });

  it('forgets a failed load, so opening a game after a failed preload tries again', async () => {
    const importScreen = vi.fn(async () => ({ default: 'screen' })).mockRejectedValueOnce(new Error('offline'));
    const loader = createScreenLoader(importScreen);
    await expect(loader.load()).rejects.toThrow('offline');
    expect(loader.peek()).toBeNull();
    expect(await loader.load()).toBe('screen');
    expect(importScreen).toHaveBeenCalledTimes(2);
  });

  it('shows LOADING GAME until the file is ready', () => {
    const markup = renderToStaticMarkup(createElement(GameScreenLoader, {
      gameId: 'g', playerName: 'Player', onBack: () => {},
    }));
    expect(markup).toContain('LOADING GAME');
    expect(markup).not.toContain('<button');
  });

  it('offers Try Again only when there is something to retry', () => {
    const render = (onTryAgain?: () => void) => renderToStaticMarkup(createElement(GameLoadFailureView, {
      message: GAME_LOAD_FAILED_MESSAGE, onTryAgain, onReturn: () => {},
    }));
    expect(render(() => {})).toContain('Try Again');
    expect(render()).not.toContain('Try Again');
    expect(render()).toContain('Return to Main Menu');
  });
});
