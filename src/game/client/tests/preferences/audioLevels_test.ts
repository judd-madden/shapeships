import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AUDIO_LEVEL_STORAGE_KEYS as keys, createAudioLevelsStore, levelToGain, resolveUnmuteLevel,
} from '../../preferences/audioLevels';

const stores: ReturnType<typeof createAudioLevelsStore>[] = [];
function setup(values: Record<string, string> = {}) {
  const data = new Map(Object.entries(values));
  const storage: Storage = {
    get length() { return data.size; }, key: (i) => [...data.keys()][i] ?? null,
    getItem: vi.fn((key) => data.get(key) ?? null),
    setItem: vi.fn((key, value) => { data.set(key, value); }),
    removeItem: (key) => { data.delete(key); }, clear: () => data.clear(),
  };
  const eventTarget = new EventTarget();
  const store = createAudioLevelsStore({ storage, eventTarget });
  stores.push(store);
  const external = (key: string | null, newValue: string | null, storageArea: Storage | null = storage) =>
    eventTarget.dispatchEvent(Object.assign(new Event('storage'), { key, newValue, storageArea }));
  return { store, storage, external, eventTarget };
}
afterEach(() => {
  stores.splice(0).forEach((store) => store.dispose());
  vi.restoreAllMocks(); vi.unstubAllGlobals();
});

describe('device-local audio levels', () => {
  it('defaults to 100 without writes and keeps snapshots stable', () => {
    const { store, storage } = setup();
    const snapshot = store.getSnapshot();
    const unsubscribe = store.subscribe('music', vi.fn()); unsubscribe();
    expect(snapshot).toEqual({ music: 100, sound: 100 });
    expect(store.getSnapshot()).toBe(snapshot);
    expect(storage.setItem).not.toHaveBeenCalled();
  });
  it.each(['0', '-1', '101', '50.5', 'NaN', 'Infinity', 'invalid', '', '20px'])('rejects saved %j', (value) => {
    expect(setup({ [keys.music]: value }).store.getSnapshot().music).toBe(100);
  });
  it('loads and persists independent positive integer levels', () => {
    const { store, storage } = setup({ [keys.music]: '30', [keys.sound]: '60' });
    expect(store.getSnapshot()).toEqual({ music: 30, sound: 60 });
    const music = vi.fn(), sound = vi.fn();
    store.subscribe('music', music); store.subscribe('sound', sound);
    store.setLevel('music', 40); store.setLevel('music', 40);
    expect(storage.setItem).toHaveBeenCalledExactlyOnceWith(keys.music, '40');
    expect(music).toHaveBeenCalledOnce(); expect(sound).not.toHaveBeenCalled();
    const reloaded = createAudioLevelsStore({ storage, eventTarget: null }); stores.push(reloaded);
    expect(reloaded.getSnapshot()).toEqual({ music: 40, sound: 60 });
    store.setLevel('music', 0);
    expect(storage.getItem(keys.music)).toBe('100');
  });
  it('tolerates failed reads and writes while retaining local changes', () => {
    const storage = {
      getItem: () => { throw new Error('read blocked'); },
      setItem: () => { throw new Error('write blocked'); },
    } as unknown as Storage;
    const store = createAudioLevelsStore({ storage, eventTarget: null }); stores.push(store);
    expect(store.getSnapshot().sound).toBe(100);
    expect(() => store.setLevel('sound', 45)).not.toThrow();
    expect(store.getSnapshot().sound).toBe(45);
  });
  it('handles storage updates, invalid values, removal and clearing without echo writes', () => {
    const { store, storage, external } = setup();
    external(keys.music, '60'); external(keys.sound, '25');
    expect(store.getSnapshot()).toEqual({ music: 60, sound: 25 });
    external(keys.music, '0'); expect(store.getSnapshot().music).toBe(100);
    external(keys.sound, null); expect(store.getSnapshot().sound).toBe(100);
    external(keys.music, '40'); external(keys.sound, '50'); external(null, null);
    expect(store.getSnapshot()).toEqual({ music: 100, sound: 100 });
    expect(storage.setItem).not.toHaveBeenCalled();
  });
  it('ignores unrelated storage, malformed events and disposed listeners', () => {
    const { store, storage, external, eventTarget } = setup();
    const listener = vi.fn(); const unsubscribe = store.subscribe('music', listener);
    external(keys.music, '30', null); external(keys.music, '30', { ...storage });
    external('unrelated', '20'); eventTarget.dispatchEvent(new Event('storage'));
    expect(store.getSnapshot().music).toBe(100); expect(listener).not.toHaveBeenCalled();
    unsubscribe(); external(keys.music, '30'); expect(listener).not.toHaveBeenCalled();
    store.subscribe('music', listener); store.dispose(); external(keys.music, '50');
    expect(store.getSnapshot().music).toBe(30); expect(listener).not.toHaveBeenCalled();
  });
  it('creates a working default store without window or with a blocked storage accessor', async () => {
    vi.resetModules(); vi.stubGlobal('window', undefined);
    const first = (await import('../../preferences/audioLevels')).getAudioLevelsStore(); stores.push(first);
    first.setLevel('music', 70); expect(first.getSnapshot().music).toBe(70);
    vi.resetModules();
    const browser = new EventTarget();
    Object.defineProperty(browser, 'localStorage', { get() { throw new Error('blocked'); } });
    vi.stubGlobal('window', browser);
    const second = (await import('../../preferences/audioLevels')).getAudioLevelsStore(); stores.push(second);
    second.setLevel('sound', 35); expect(second.getSnapshot().sound).toBe(35);
  });
  it('maps levels monotonically to gain and applies the unmute floor', () => {
    expect(levelToGain(100)).toBe(1); expect(levelToGain(50)).toBeCloseTo(0.3078, 3);
    for (let level = 1; level <= 100; level++) expect(levelToGain(level)).toBeGreaterThan(levelToGain(level - 1));
    expect(resolveUnmuteLevel(5)).toBe(20); expect(resolveUnmuteLevel(60)).toBe(60);
  });
});
