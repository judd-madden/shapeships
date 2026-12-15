import { useSyncExternalStore } from 'react';

export const FAST_MODE_STORAGE_KEY = 'shapeships.fastMode.v1';
/** Intentionally separate from the five account-synced player preferences until 25.3. */
export function createFastModePreferenceStore({ storage, eventTarget }: {
  storage: Storage | null; eventTarget: EventTarget | null;
}) {
  let value = false;
  try { value = storage?.getItem(FAST_MODE_STORAGE_KEY) === 'true'; } catch { /* In-memory fallback. */ }
  const listeners = new Set<() => void>();
  const apply = (next: boolean) => {
    if (value === next) return;
    value = next; listeners.forEach((listener) => listener());
  };
  const onStorage = (event: Event) => {
    const change = event as StorageEvent;
    if (!storage || change.storageArea !== storage) return;
    if (change.key === null || change.key === FAST_MODE_STORAGE_KEY) apply(change.newValue === 'true');
  };
  eventTarget?.addEventListener('storage', onStorage);
  return {
    getSnapshot: () => value,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    set: (next: boolean) => {
      if (value === next) return;
      try { storage?.setItem(FAST_MODE_STORAGE_KEY, String(next)); } catch { /* Still apply in memory. */ }
      apply(next);
    },
    dispose: () => { eventTarget?.removeEventListener('storage', onStorage); listeners.clear(); },
  };
}
let store: ReturnType<typeof createFastModePreferenceStore> | undefined;
export function getFastModePreferenceStore() {
  if (!store) {
    const eventTarget = typeof window === 'undefined' ? null : window;
    let storage: Storage | null = null;
    try { storage = eventTarget?.localStorage ?? null; } catch { /* Privacy mode. */ }
    store = createFastModePreferenceStore({ storage, eventTarget });
  }
  return store;
}
export const getFastModeEnabled = () => getFastModePreferenceStore().getSnapshot();
export const setFastModeEnabled = (enabled: boolean) => getFastModePreferenceStore().set(enabled);
export function useFastModePreference(): boolean {
  const current = getFastModePreferenceStore();
  return useSyncExternalStore(current.subscribe, current.getSnapshot, () => false);
}
