import { createFastModePreferenceStore } from '../../preferences/fastModePreference';
import { PLAYER_PREFERENCE_DEFAULTS } from '../../preferences/playerPreferences';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPlayerPreferencesStore, PLAYER_PREFERENCE_STORAGE_KEYS as keys } from '../../preferences/playerPreferences';
import { cleanup, envelope, harness, memoryStorage, entry, json, SESSION_TOKEN, TOKEN, putBodies } from './fixtures';

afterEach(cleanup);

describe('player preference account seams', () => {
  it('Fast stays outside five-key account hydration, patches and the claim request', async () => {
    vi.useFakeTimers(); const h = harness();
    const fast = createFastModePreferenceStore({ storage: h.storage, eventTarget: h.events });
    try {
      const deliberate = vi.fn(); h.preferences.subscribeDeliberateChanges(deliberate);
      fast.set(true); expect(deliberate).not.toHaveBeenCalled(); expect(h.fetchMock).not.toHaveBeenCalled();
      expect(Object.keys(PLAYER_PREFERENCE_DEFAULTS)).toHaveLength(5);
      expect(Object.keys(h.preferences.getSnapshot())).toHaveLength(5);
      h.preferences.applyExternalSnapshot(envelope('1', { healthFlashEnabled: false }).values);
      expect(fast.getSnapshot()).toBe(true); expect(h.storage!.getItem(keys.healthFlashEnabled)).toBe('false');
      await h.signIn(); expect(h.store.getSnapshot().status).toBe('signedIn'); expect(fast.getSnapshot()).toBe(true);
      fast.set(false); await vi.advanceTimersByTimeAsync(301); expect(putBodies(h.fetchMock)).toEqual([]);
      h.preferences.setPreference('healthFlashEnabled', false); await vi.advanceTimersByTimeAsync(301);
      expect(putBodies(h.fetchMock)[0].patch).toEqual({ healthFlashEnabled: false });
      const result = await h.api.claim({ name: 'Pilot1', password: 'synthetic-password', turnstileToken: 'synthetic-captcha', preferences: h.preferences.getSnapshot() }, SESSION_TOKEN);
      expect(result.kind).toBe('ok');
      const claim = h.fetchMock.mock.calls.find(([url]) => String(url).endsWith('/claim'))!;
      expect(Object.keys(JSON.parse(String(claim[1]!.body)).preferences).sort()).toEqual(Object.keys(PLAYER_PREFERENCE_DEFAULTS).sort());
    } finally { fast.dispose(); }
  });
  it('account parsing still accepts exactly five values and rejects Fast as a sixth key', async () => {
    const h = harness();
    expect((await h.api.getPreferences(TOKEN)).kind).toBe('ok');
    h.fetchMock.mockResolvedValueOnce(json(entry(undefined, undefined, undefined, envelope('1', { fastModeEnabled: true }))));
    expect((await h.api.signIn({ name: 'Pilot1', password: 'synthetic-password' }, SESSION_TOKEN)).kind).toBe('unavailable');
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
