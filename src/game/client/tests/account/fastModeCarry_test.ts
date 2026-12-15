import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { accountClock, ACCOUNT_TOKEN_STORAGE_KEY, FAST_MODE_CARRY_STORAGE_KEY as carryKey } from '../../account/accountStore';
import { createPreferenceSync } from '../../account/preferenceSync';
import { PLAYER_PREFERENCE_STORAGE_KEYS as keys } from '../../preferences/playerPreferences';
import { cleanup, deferred, entry, envelope, error, harness, json, memoryStorage, putBodies, resumed, SESSION_TOKEN, TOKEN } from './fixtures';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(cleanup);

describe('one-time browser Fast Mode carry-over', () => {
  it.each([
    [true, false, true, 1], [true, true, true, 0],
    [false, true, true, 0], [false, false, false, 0],
  ] as [boolean, boolean, boolean, number][])('local %s / account %s ends %s with %s carry PUTs', async (local, account, expected, saves) => {
    const { storage } = memoryStorage({ [keys.fastModeEnabled]: String(local) });
    const h = harness({ storage });
    h.fetchMock.mockResolvedValueOnce(json(entry(TOKEN, undefined, undefined, envelope('8', { fastModeEnabled: account }))));
    await h.signIn();
    expect(storage.getItem(carryKey)).toBe('true');
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(expected);
    await vi.advanceTimersByTimeAsync(300);
    expect(putBodies(h.fetchMock)).toHaveLength(saves);
    if (saves) expect(putBodies(h.fetchMock)).toEqual([{ patch: { fastModeEnabled: true }, expectedRevision: '8' }]);
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(expected);
  });

  it.each(['resume', 'password'] as const)('carries on first successful %s hydration', async (operation) => {
    const { storage } = memoryStorage({ [keys.fastModeEnabled]: 'true', [ACCOUNT_TOKEN_STORAGE_KEY]: TOKEN });
    const h = harness({ storage });
    if (operation === 'resume') await h.store.resume();
    else await h.store.changePassword({ name: 'Pilot1', currentPassword: 'old-password', newPassword: 'new-password' }, SESSION_TOKEN);
    await vi.advanceTimersByTimeAsync(300);
    expect(putBodies(h.fetchMock)).toEqual([{ patch: { fastModeEnabled: true }, expectedRevision: '1' }]);
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(true);
    expect(storage.getItem(carryKey)).toBe('true');
  });

  it('later hydration and another store using the browser marker let the account win', async () => {
    const h = harness(); await h.signIn();
    h.preferences.setPreference('fastModeEnabled', true);
    await vi.advanceTimersByTimeAsync(300);
    h.fetchMock.mockResolvedValueOnce(json(resumed(false, envelope('3'))));
    await h.store.resume();
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(false);
    h.store.dispose(); h.preferences.dispose();
    h.storage!.setItem(keys.fastModeEnabled, 'true');
    const reloaded = harness({ storage: h.storage });
    await reloaded.store.resume();
    await vi.advanceTimersByTimeAsync(1000);
    expect(reloaded.preferences.getSnapshot().fastModeEnabled).toBe(false);
    expect(putBodies(reloaded.fetchMock)).toEqual([]);
  });

  it.each([false, true])('successful claim sends local %s and consumes the marker without a patch', async (fast) => {
    const h = harness(); h.preferences.setPreference('fastModeEnabled', fast);
    const values = h.preferences.getSnapshot();
    h.fetchMock.mockResolvedValueOnce(json(entry(TOKEN, undefined, undefined, envelope('1', values)), 201));
    await h.store.claim({ name: 'Pilot1', password: 'synthetic-password', turnstileToken: 'proof', preferences: values }, SESSION_TOKEN);
    expect(JSON.parse(String(h.fetchMock.mock.calls[0][1]!.body)).preferences.fastModeEnabled).toBe(fast);
    expect(h.storage!.getItem(carryKey)).toBe('true');
    await vi.advanceTimersByTimeAsync(1000);
    expect(putBodies(h.fetchMock)).toEqual([]);
  });

  it('failed claim does not consume the browser opportunity', async () => {
    const h = harness(); h.preferences.setPreference('fastModeEnabled', true);
    h.fetchMock.mockResolvedValueOnce(error('NAME_TAKEN', 409));
    await h.store.claim({ name: 'Pilot1', password: 'synthetic-password', turnstileToken: 'proof', preferences: h.preferences.getSnapshot() }, SESSION_TOKEN);
    expect(h.storage!.getItem(carryKey)).toBeNull();
    await h.signIn(); await vi.advanceTimersByTimeAsync(300);
    expect(putBodies(h.fetchMock)).toHaveLength(1);
  });

  it('uses the existing single conflict retry with the latest revision', async () => {
    const h = harness(); h.preferences.setPreference('fastModeEnabled', true);
    await h.signIn();
    h.fetchMock.mockResolvedValueOnce(error('PREFERENCE_CONFLICT', 409, {}, envelope('6', { musicEnabled: false })))
      .mockResolvedValueOnce(json({ ok: true, preferences: envelope('7', { fastModeEnabled: true, musicEnabled: false }) }));
    await vi.advanceTimersByTimeAsync(300);
    expect(putBodies(h.fetchMock)).toEqual([
      { patch: { fastModeEnabled: true }, expectedRevision: '1' },
      { patch: { fastModeEnabled: true }, expectedRevision: '6' },
    ]);
    expect(h.preferences.getSnapshot()).toMatchObject({ fastModeEnabled: true, musicEnabled: false });
    expect(h.store.getSnapshot().preferenceSync.unsaved).toBe(false);
  });

  it('failed carry remains pending and marked done without automatic request loops', async () => {
    const h = harness(); h.preferences.setPreference('fastModeEnabled', true); await h.signIn();
    h.fetchMock.mockResolvedValueOnce(error('ACCOUNT_SERVICE_UNAVAILABLE', 503));
    await vi.advanceTimersByTimeAsync(30000);
    expect(putBodies(h.fetchMock)).toHaveLength(1);
    expect(h.store.getSnapshot().preferenceSync.unsaved).toBe(true);
    expect(h.storage!.getItem(carryKey)).toBe('true');
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(true);
    h.store.retryUnsavedPreferences(); await vi.advanceTimersByTimeAsync(0);
    expect(putBodies(h.fetchMock)).toHaveLength(2);
    expect(h.store.getSnapshot().preferenceSync.unsaved).toBe(false);
  });

  it('resume preserves pending Fast Mode and unrelated deliberate changes', async () => {
    const h = harness(); await h.signIn();
    h.preferences.setPreference('fastModeEnabled', true);
    h.preferences.setPreference('musicEnabled', false);
    h.fetchMock.mockResolvedValueOnce(json(resumed(false, envelope('9', { chatMinimized: true }))));
    await h.store.resume();
    expect(h.preferences.getSnapshot()).toMatchObject({ fastModeEnabled: true, musicEnabled: false, chatMinimized: true });
    await vi.advanceTimersByTimeAsync(300);
    expect(putBodies(h.fetchMock)).toEqual([{ patch: { fastModeEnabled: true, musicEnabled: false }, expectedRevision: '9' }]);
  });

  it('a pending deliberate Off beats a synthetic carry, even after an external On', async () => {
    const h = harness();
    const sync = createPreferenceSync({ api: h.api, preferences: h.preferences, clock: accountClock,
      isCurrent: () => true, onPreferences: () => {}, onStatus: () => {}, onError: () => {}, onAuthorityError: () => {} });
    try {
      sync.start({ token: TOKEN, generation: 1 }, envelope('1', { fastModeEnabled: true }));
      h.preferences.setPreference('fastModeEnabled', false);
      h.external(keys.fastModeEnabled, 'true');
      sync.start({ token: TOKEN, generation: 1 }, envelope('2'), true, true);
      expect(h.preferences.getSnapshot().fastModeEnabled).toBe(false);
      await vi.advanceTimersByTimeAsync(300);
      expect(putBodies(h.fetchMock)).toEqual([{ patch: { fastModeEnabled: false }, expectedRevision: '2' }]);
    } finally { sync.dispose(); }
  });

  it('hydration subscriber logout prevents the carry from sending or restoring On', async () => {
    const h = harness(); h.preferences.setPreference('fastModeEnabled', true);
    h.store.subscribe(() => { if (h.store.getSnapshot().status === 'signedIn') void h.store.logout(); });
    await h.signIn(); await vi.advanceTimersByTimeAsync(1000);
    expect(h.store.getSnapshot().status).toBe('signedOut');
    expect(putBodies(h.fetchMock)).toEqual([]);
  });

  it('obsolete resume success after logout does not hydrate or consume the marker', async () => {
    const h = harness({ savedToken: TOKEN }); h.preferences.setPreference('fastModeEnabled', true);
    const pending = deferred<Response>(); h.fetchMock.mockReturnValueOnce(pending.promise);
    const work = h.store.resume(); await h.store.logout();
    pending.resolve(json(resumed())); await work; await vi.advanceTimersByTimeAsync(1000);
    expect(h.storage!.getItem(carryKey)).toBeNull();
    expect(putBodies(h.fetchMock)).toEqual([]);
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(true);
  });

  it('marker storage failures fall back to completion in memory', async () => {
    const { storage } = memoryStorage();
    const get = vi.mocked(storage.getItem).getMockImplementation()!, set = vi.mocked(storage.setItem).getMockImplementation()!;
    vi.mocked(storage.getItem).mockImplementation(key => { if (key === carryKey) throw new Error('blocked'); return get(key); });
    vi.mocked(storage.setItem).mockImplementation((key, value) => { if (key === carryKey) throw new Error('blocked'); set(key, value); });
    const h = harness({ storage }); h.preferences.setPreference('fastModeEnabled', true);
    await h.signIn(); await vi.advanceTimersByTimeAsync(300);
    h.fetchMock.mockResolvedValueOnce(json(resumed(false, envelope('3')))); await h.store.resume();
    await vi.advanceTimersByTimeAsync(1000);
    expect(putBodies(h.fetchMock)).toHaveLength(1);
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(false);
  });

  it('guests retain local Fast Mode without marker writes or account calls', async () => {
    const h = harness(); h.preferences.setPreference('fastModeEnabled', true);
    h.store.retryUnsavedPreferences(); await vi.advanceTimersByTimeAsync(1000);
    expect(h.preferences.getSnapshot().fastModeEnabled).toBe(true);
    expect(h.storage!.getItem(keys.fastModeEnabled)).toBe('true');
    expect(h.storage!.getItem(carryKey)).toBeNull();
    expect(h.fetchMock).not.toHaveBeenCalled();
  });
});
