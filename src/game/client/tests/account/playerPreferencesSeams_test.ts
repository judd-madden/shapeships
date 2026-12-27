import { readFileSync } from 'node:fs';
import { PLAYER_PREFERENCE_DEFAULTS } from '../../preferences/playerPreferences';
import { createAudioLevelsStore } from '../../preferences/audioLevels';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlayerPreferencesStore, PLAYER_PREFERENCE_STORAGE_KEYS as keys } from '../../preferences/playerPreferences';
import { cleanup, envelope, harness, memoryStorage, entry, json, SESSION_TOKEN, TOKEN, putBodies } from './fixtures';

afterEach(cleanup);

describe('player preference account seams', () => {
  it('keeps device levels out of account patches and preserves them during hydration', async () => {
    vi.useFakeTimers(); const h = harness();
    const levels = createAudioLevelsStore({ storage: h.storage, eventTarget: null });
    try {
      await h.signIn(); levels.setLevel('music', 30); levels.setLevel('sound', 60);
      await vi.advanceTimersByTimeAsync(301); expect(putBodies(h.fetchMock)).toEqual([]);
      h.preferences.applyExternalSnapshot({ ...PLAYER_PREFERENCE_DEFAULTS, musicEnabled: false });
      expect(levels.getSnapshot()).toEqual({ music: 30, sound: 60 });
      expect(Object.keys(PLAYER_PREFERENCE_DEFAULTS)).toEqual([
        'soundEnabled', 'fastModeEnabled', 'chatMinimized', 'battleLogPreferred', 'musicEnabled',
      ]);
    } finally { levels.dispose(); }
  });
  it('Fast joins five-key account hydration, deliberate patches and the claim request', async () => {
    vi.useFakeTimers(); const h = harness();
    expect(Object.keys(PLAYER_PREFERENCE_DEFAULTS)).toHaveLength(5);
    h.fetchMock.mockResolvedValueOnce(json(entry(TOKEN, undefined, undefined, envelope('4', { fastModeEnabled: true }))));
    await h.signIn();
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(true);
    expect(h.storage!.getItem(keys.fastModeEnabled)).toBe('true');
    await vi.advanceTimersByTimeAsync(301); expect(putBodies(h.fetchMock)).toEqual([]);
    h.preferences.setPreference('fastModeEnabled', false); await vi.advanceTimersByTimeAsync(301);
    expect(putBodies(h.fetchMock)).toEqual([{ patch: { fastModeEnabled: false }, expectedRevision: '4' }]);
    const result = await h.api.claim({ name: 'Pilot1', password: 'synthetic-password', turnstileToken: 'synthetic-captcha', preferences: h.preferences.getSnapshot() }, SESSION_TOKEN);
    expect(result.kind).toBe('ok');
    const claim = h.fetchMock.mock.calls.find(([url]) => String(url).endsWith('/claim'))!;
    expect(JSON.parse(String(claim[1]!.body)).preferences).toEqual(h.preferences.getSnapshot());
  });
  it('account parsing accepts exactly five values and rejects the legacy flash key as a sixth', async () => {
    const h = harness();
    expect((await h.api.getPreferences(TOKEN)).kind).toBe('ok');
    h.fetchMock.mockResolvedValueOnce(json(entry(undefined, undefined, undefined, envelope('1', { healthFlashEnabled: true }))));
    expect((await h.api.signIn({ name: 'Pilot1', password: 'synthetic-password' }, SESSION_TOKEN)).kind).toBe('unavailable');
  });
  it('GameScreen feeds the unified Fast Mode value and callbacks into runtime and both menus', () => {
    const source = readFileSync(new URL('../../../display/GameScreen.tsx', import.meta.url), 'utf8');
    expect(source).toContain("usePlayerPreference('fastModeEnabled')");
    expect(source).toContain("setPreference('fastModeEnabled', enabled)");
    expect(source).toContain("getPlayerPreference('fastModeEnabled')");
    expect(source).not.toContain('fastModePreference');
    expect(source).toMatch(/useGameSession\([\s\S]*?fastModeEnabled,/);
    expect(source.match(/fastModeEnabled=\{fastModeEnabled\}/g)).toHaveLength(2);
    expect(source.match(/onFastModeEnabledChange=\{setFastModeEnabled\}/g)).toHaveLength(2);
  });
  it('isolates a throwing deliberate listener and still completes a guest toggle', () => {
    const h = harness();
    const notified = vi.fn(), nextListener = vi.fn();
    h.preferences.subscribe('soundEnabled', notified);
    h.preferences.subscribeDeliberateChanges(() => { throw new Error('listener failed'); });
    h.preferences.subscribeDeliberateChanges(nextListener);
    expect(() => h.preferences.setPreference('soundEnabled', false)).not.toThrow();
    expect(h.preferences.getSnapshot().soundEnabled).toBe(false);
    expect(h.storage!.getItem(keys.soundEnabled)).toBe('false');
    expect(notified).toHaveBeenCalledOnce();
    expect(nextListener).toHaveBeenCalledExactlyOnceWith({ soundEnabled: false });
    expect(h.fetchMock).not.toHaveBeenCalled();
  });

  it('persists all five external values, notifies only changed fields and emits no deliberate change', () => {
    const h = harness();
    const sound = vi.fn(), music = vi.fn(), deliberate = vi.fn();
    h.preferences.subscribe('soundEnabled', sound);
    h.preferences.subscribe('musicEnabled', music);
    h.preferences.subscribeDeliberateChanges(deliberate);
    const values = envelope('1', { soundEnabled: false, chatMinimized: true }).values;
    h.preferences.applyExternalSnapshot(values);
    expect(h.preferences.getSnapshot()).toEqual(values);
    expect(h.storage?.setItem).toHaveBeenCalledTimes(5);
    expect(sound).toHaveBeenCalledOnce();
    expect(music).not.toHaveBeenCalled();
    expect(deliberate).not.toHaveBeenCalled();
    const reloaded = createPlayerPreferencesStore({ storage: h.storage, eventTarget: null });
    expect(reloaded.getSnapshot()).toEqual(values);
    reloaded.dispose();
  });

  it('only changed local setters emit deliberate patches; storage removal and clearing do not', () => {
    const h = harness();
    const deliberate = vi.fn();
    const unsubscribe = h.preferences.subscribeDeliberateChanges(deliberate);
    h.preferences.setPreference('soundEnabled', true);
    h.preferences.setPreference('soundEnabled', false);
    h.preferences.setPreference('soundEnabled', false);
    h.external(keys.musicEnabled, 'false');
    h.external(keys.musicEnabled, null);
    h.external(null, null);
    expect(deliberate).toHaveBeenCalledExactlyOnceWith({ soundEnabled: false });
    unsubscribe();
    h.preferences.setPreference('soundEnabled', false);
    expect(deliberate).toHaveBeenCalledOnce();
  });

  it('external hydration and deliberate changes survive unavailable persistence', () => {
    const { storage } = memoryStorage();
    vi.mocked(storage.setItem).mockImplementation(() => { throw new Error('blocked'); });
    const h = harness({ storage });
    const deliberate = vi.fn();
    h.preferences.subscribeDeliberateChanges(deliberate);
    h.preferences.applyExternalSnapshot(envelope('1', { soundEnabled: false }).values);
    expect(h.preferences.getSnapshot().soundEnabled).toBe(false);
    expect(deliberate).not.toHaveBeenCalled();
    h.preferences.setPreference('musicEnabled', false);
    expect(deliberate).toHaveBeenCalledExactlyOnceWith({ musicEnabled: false });
  });

  it('dispose clears deliberate subscriptions', () => {
    const h = harness();
    const listener = vi.fn();
    h.preferences.subscribeDeliberateChanges(listener);
    h.preferences.dispose();
    h.preferences.setPreference('soundEnabled', false);
    expect(listener).not.toHaveBeenCalled();
  });
});
