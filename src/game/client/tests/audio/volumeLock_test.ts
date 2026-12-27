import { afterEach, expect, it, vi } from 'vitest';
import { isVolumeLocked } from '../../audio/volumeLock';

afterEach(() => vi.unstubAllGlobals());

it('recognizes the WebKit selector even when volume accepts writes synchronously', () => {
  const audio = { volume: 1, matches: vi.fn(() => true) };
  expect(isVolumeLocked(audio)).toBe(true);
  expect(audio.matches).toHaveBeenCalledWith(':volume-locked'); expect(audio.volume).toBe(1);
});
it('falls back after an unsupported selector and restores the old volume', () => {
  const audio = { volume: 0.7, matches: () => { throw new Error('unsupported selector'); } };
  expect(isVolumeLocked(audio)).toBe(false); expect(audio.volume).toBe(0.7);
});
it('detects ignored writes and contains volume access failures', () => {
  expect(isVolumeLocked({ get volume() { return 1; }, set volume(_value) {} })).toBe(true);
  expect(isVolumeLocked({ get volume(): number { throw new Error('read'); }, set volume(_value) {} })).toBe(true);
  expect(isVolumeLocked({ get volume() { return 1; }, set volume(_value) { throw new Error('write'); } })).toBe(true);
});
it('caches one sourceless browser probe', async () => {
  vi.resetModules(); const Audio = vi.fn(function () { return { volume: 1, matches: () => true }; });
  vi.stubGlobal('Audio', Audio);
  const { areVolumeSlidersAvailable } = await import('../../audio/volumeLock');
  expect(areVolumeSlidersAvailable()).toBe(false); expect(areVolumeSlidersAvailable()).toBe(false);
  expect(Audio).toHaveBeenCalledExactlyOnceWith();
});
it('does not cache a missing Audio environment and tolerates construction failure', async () => {
  vi.resetModules(); vi.stubGlobal('Audio', undefined);
  const { areVolumeSlidersAvailable } = await import('../../audio/volumeLock');
  expect(areVolumeSlidersAvailable()).toBe(true);
  vi.stubGlobal('Audio', function () { throw new Error('unavailable'); });
  expect(areVolumeSlidersAvailable()).toBe(true);
  vi.stubGlobal('Audio', function () { return { volume: 1 }; });
  expect(areVolumeSlidersAvailable()).toBe(true);
});
