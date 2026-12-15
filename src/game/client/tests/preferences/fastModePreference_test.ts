import { afterEach, expect, it, vi } from 'vitest';
import { createFastModePreferenceStore, FAST_MODE_STORAGE_KEY } from '../../preferences/fastModePreference';
import { memoryStorage } from '../account/fixtures';
const stores: ReturnType<typeof createFastModePreferenceStore>[] = [];
const setup = (storage: Storage | null = memoryStorage().storage) => {
  const events = new EventTarget(), store = createFastModePreferenceStore({ storage, eventTarget: events });
  stores.push(store); return { store, storage, external: (key: string | null, newValue: string | null, storageArea = storage) =>
    events.dispatchEvent(Object.assign(new Event('storage'), { key, newValue, storageArea })) };
};
afterEach(() => { stores.splice(0).forEach((store) => store.dispose()); vi.restoreAllMocks(); });
it('defaults Off at the exact local key without writing on reads or subscribe', () => {
  const { store, storage } = setup(); store.subscribe(vi.fn());
  expect(FAST_MODE_STORAGE_KEY).toBe('shapeships.fastMode.v1'); expect(store.getSnapshot()).toBe(false);
  expect(storage!.setItem).not.toHaveBeenCalled(); expect(storage!.getItem).toHaveBeenCalledExactlyOnceWith(FAST_MODE_STORAGE_KEY);
});
it('persists changed toggles and notifies subscribers once', () => {
  const { store, storage } = setup(); const listener = vi.fn(); store.subscribe(listener);
  store.set(true); store.set(true); expect(listener).toHaveBeenCalledOnce();
  expect(storage!.setItem).toHaveBeenCalledExactlyOnceWith(FAST_MODE_STORAGE_KEY, 'true');
  expect(setup(storage).store.getSnapshot()).toBe(true);
});
it('handles cross-tab changes, removal and clearing without account or persistence writes', () => {
  const { store, storage, external } = setup();
  external('unrelated', 'true'); expect(store.getSnapshot()).toBe(false);
  external(FAST_MODE_STORAGE_KEY, 'true'); expect(store.getSnapshot()).toBe(true);
  external(FAST_MODE_STORAGE_KEY, null); expect(store.getSnapshot()).toBe(false);
  external(FAST_MODE_STORAGE_KEY, 'true', null); expect(store.getSnapshot()).toBe(false);
  store.set(true); vi.mocked(storage!.setItem).mockClear(); external(null, null);
  expect(store.getSnapshot()).toBe(false); expect(storage!.setItem).not.toHaveBeenCalled();
});
it('invalid saved values default Off, storage failures still allow an in-memory toggle', () => {
  expect(setup(memoryStorage({ [FAST_MODE_STORAGE_KEY]: 'TRUE' }).storage).store.getSnapshot()).toBe(false);
  const { storage } = memoryStorage(); vi.mocked(storage.getItem).mockImplementation(() => { throw new Error('blocked'); });
  vi.mocked(storage.setItem).mockImplementation(() => { throw new Error('blocked'); });
  const { store } = setup(storage); expect(store.getSnapshot()).toBe(false); expect(() => store.set(true)).not.toThrow();
  expect(store.getSnapshot()).toBe(true); expect(setup(null).store.getSnapshot()).toBe(false);
});
it('dispose removes notifications and storage listeners', () => {
  const { store, external } = setup(); const listener = vi.fn(); store.subscribe(listener); store.dispose();
  external(FAST_MODE_STORAGE_KEY, 'true'); expect(store.getSnapshot()).toBe(false); store.set(true);
  expect(listener).not.toHaveBeenCalled();
});
