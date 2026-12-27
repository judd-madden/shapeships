/** Device-local levels; never include these in account-synced preferences. */
export type AudioChannel = 'music' | 'sound';

export const AUDIO_LEVEL_STORAGE_KEYS: Readonly<Record<AudioChannel, string>> = Object.freeze({
  music: 'shapeships.musicLevel.v1',
  sound: 'shapeships.soundLevel.v1',
});
export const VOLUME_CURVE_EXPONENT = 1.7;
export const MIN_UNMUTE_LEVEL = 20;

export function levelToGain(level: number): number {
  return (level / 100) ** VOLUME_CURVE_EXPONENT;
}

export function resolveUnmuteLevel(level: number): number {
  return Math.max(level, MIN_UNMUTE_LEVEL);
}

const channels: AudioChannel[] = ['music', 'sound'];
const defaults = Object.freeze({ music: 100, sound: 100 });

function validLevel(value: number): number {
  return Number.isInteger(value) && value >= 1 && value <= 100 ? value : 100;
}

export function createAudioLevelsStore({ storage, eventTarget }: {
  storage: Storage | null;
  eventTarget: EventTarget | null;
}) {
  const initial: Record<AudioChannel, number> = { ...defaults };
  for (const channel of channels) {
    try {
      initial[channel] = validLevel(Number(storage?.getItem(AUDIO_LEVEL_STORAGE_KEYS[channel]) ?? null));
    } catch { /* Storage failures retain the default and allow in-memory changes. */ }
  }
  let snapshot: Readonly<Record<AudioChannel, number>> = Object.freeze(initial);
  const listeners = new Map<AudioChannel, Set<() => void>>();

  function apply(channel: AudioChannel, level: number): void {
    if (snapshot[channel] === level) return;
    snapshot = Object.freeze({ ...snapshot, [channel]: level });
    listeners.get(channel)?.forEach((listener) => listener());
  }

  function onStorage(event: Event): void {
    const { key, newValue, storageArea } = event as Event & {
      key?: string | null;
      newValue?: string | null;
      storageArea?: Storage | null;
    };
    if (!storage || storageArea !== storage) return;
    if (key === null) {
      channels.forEach((channel) => apply(channel, 100));
      return;
    }
    const channel = channels.find((candidate) => AUDIO_LEVEL_STORAGE_KEYS[candidate] === key);
    if (channel && (newValue === null || typeof newValue === 'string')) {
      apply(channel, validLevel(Number(newValue)));
    }
  }
  eventTarget?.addEventListener('storage', onStorage);

  return {
    getSnapshot: (): Readonly<Record<AudioChannel, number>> => snapshot,
    subscribe(channel: AudioChannel, listener: () => void): () => void {
      let fieldListeners = listeners.get(channel);
      if (!fieldListeners) {
        fieldListeners = new Set();
        listeners.set(channel, fieldListeners);
      }
      fieldListeners.add(listener);
      return () => { fieldListeners.delete(listener); };
    },
    setLevel(channel: AudioChannel, value: number): void {
      const level = validLevel(value);
      if (snapshot[channel] === level) return;
      try { storage?.setItem(AUDIO_LEVEL_STORAGE_KEYS[channel], String(level)); }
      catch { /* The local action still succeeds without persistence. */ }
      apply(channel, level);
    },
    dispose(): void {
      eventTarget?.removeEventListener('storage', onStorage);
      listeners.clear();
    },
  };
}

let defaultStore: ReturnType<typeof createAudioLevelsStore> | undefined;

export function getAudioLevelsStore(): ReturnType<typeof createAudioLevelsStore> {
  if (!defaultStore) {
    const eventTarget = typeof window === 'undefined' ? null : window;
    let storage: Storage | null = null;
    try { storage = eventTarget?.localStorage ?? null; }
    catch { /* Some privacy modes throw on the accessor itself. */ }
    defaultStore = createAudioLevelsStore({ storage, eventTarget });
  }
  return defaultStore;
}
