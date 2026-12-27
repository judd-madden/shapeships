import { afterEach, expect, it, vi } from 'vitest';
import { createSoundPreview } from '../../audio/soundPreview';
import { getSoundManifestEntry } from '../../audio/soundManifest';
import { levelToGain } from '../../preferences/audioLevels';

function setup() {
  const audio = {
    preload: '' as HTMLAudioElement['preload'], volume: 1, currentTime: 0,
    play: vi.fn(() => Promise.resolve()), pause: vi.fn(), load: vi.fn(),
  };
  const createAudio = vi.fn(() => audio);
  return { audio, createAudio, preview: createSoundPreview({ createAudio }) };
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('creates nothing before first use, including stop, then prepares one dice element once', () => {
  const h = setup(); h.preview.stop(); expect(h.createAudio).not.toHaveBeenCalled();
  h.preview.prepare(); h.preview.prepare();
  expect(h.createAudio).toHaveBeenCalledExactlyOnceWith(getSoundManifestEntry('dice').src);
  expect(h.audio.preload).toBe('auto'); expect(h.audio.load).toHaveBeenCalledOnce();
  expect(h.audio.play).not.toHaveBeenCalled();
});
it('plays synchronously at current gain and restarts the same element from the beginning', () => {
  const h = setup(); let inHandler = false;
  h.audio.play.mockImplementation(() => {
    expect(inHandler).toBe(true); expect(h.audio.currentTime).toBe(0); return Promise.resolve();
  });
  inHandler = true; h.preview.play(60); inHandler = false;
  expect(h.audio.volume).toBe(levelToGain(60));
  h.audio.currentTime = 0.4;
  inHandler = true; h.preview.play(30); inHandler = false;
  expect(h.audio.volume).toBe(levelToGain(30)); expect(h.audio.play).toHaveBeenCalledTimes(2);
  expect(h.audio.pause).toHaveBeenCalledTimes(2); expect(h.createAudio).toHaveBeenCalledOnce();
  expect(h.audio.load).toHaveBeenCalledOnce();
  h.audio.currentTime = 0.2; h.preview.stop();
  expect(h.audio.currentTime).toBe(0); expect(h.audio.pause).toHaveBeenCalledTimes(3);
});
it('quietly handles rejected and synchronously thrown plays', async () => {
  const h = setup(); h.audio.play.mockRejectedValueOnce(new Error('autoplay refused'));
  expect(() => h.preview.play(60)).not.toThrow(); await Promise.resolve();
  h.audio.play.mockImplementationOnce(() => { throw new Error('play failed'); });
  expect(() => h.preview.play(60)).not.toThrow();
});
it('still plays on a locked device whose volume setter throws', () => {
  const h = setup();
  Object.defineProperty(h.audio, 'volume', { get: () => 1, set: () => { throw new Error('locked'); } });
  expect(() => h.preview.play(5)).not.toThrow(); expect(h.audio.play).toHaveBeenCalledOnce();
});
it('contains optional media construction, loading and stopping failures', () => {
  const unavailable = createSoundPreview({ createAudio: () => { throw new Error('no Audio'); } });
  expect(() => unavailable.prepare()).not.toThrow(); expect(() => unavailable.play(60)).not.toThrow();
  const h = setup(); h.audio.load.mockImplementationOnce(() => { throw new Error('load failed'); });
  expect(() => h.preview.prepare()).not.toThrow();
  h.audio.pause.mockImplementation(() => { throw new Error('pause failed'); });
  expect(() => h.preview.stop()).not.toThrow(); expect(() => h.preview.play(60)).not.toThrow();
});
it('shares one lazy default preview across callers', async () => {
  vi.resetModules(); const h = setup(); const Audio = vi.fn(function () { return h.audio; });
  vi.stubGlobal('Audio', Audio);
  const { getSoundPreview } = await import('../../audio/soundPreview');
  const first = getSoundPreview(), second = getSoundPreview();
  expect(first).toBe(second); expect(Audio).not.toHaveBeenCalled();
  first.prepare(); second.play(60); expect(Audio).toHaveBeenCalledOnce();
});
