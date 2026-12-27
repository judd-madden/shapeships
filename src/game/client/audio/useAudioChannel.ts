import { useCallback, useRef, useSyncExternalStore } from 'react';
import { getAudioLevelsStore, resolveUnmuteLevel, type AudioChannel } from '../preferences/audioLevels';
import { getPlayerPreferencesStore } from '../preferences/playerPreferences';
import { usePlayerPreference } from '../preferences/usePlayerPreference';
import { areVolumeSlidersAvailable } from './volumeLock';

interface GestureStart {
  level: number;
  enabled: boolean;
}

/** Store-injected actions keep write ordering testable without a React renderer. */
export function createAudioChannelActions(channel: AudioChannel, {
  preferences, levels, slidersAvailable,
}: {
  preferences: ReturnType<typeof getPlayerPreferencesStore>;
  levels: ReturnType<typeof getAudioLevelsStore>;
  slidersAvailable: boolean;
}, gestureStart: { current: GestureStart | null } = { current: null }) {
  const key = channel === 'music' ? 'musicEnabled' : 'soundEnabled';
  return {
    beginGesture(): void {
      gestureStart.current = { level: levels.getSnapshot()[channel], enabled: preferences.getSnapshot()[key] };
    },
    endGesture(): void { gestureStart.current = null; },
    cancelGesture(): void {
      const start = gestureStart.current;
      if (start && slidersAvailable) {
        if (start.enabled) {
          levels.setLevel(channel, start.level);
          preferences.setPreference(key, true);
        } else {
          preferences.setPreference(key, false);
          levels.setLevel(channel, start.level);
        }
      }
      gestureStart.current = null;
    },
    setValue(value: number): void {
      if (!slidersAvailable || !Number.isInteger(value) || value < 0 || value > 100) return;
      if (value > 0) {
        levels.setLevel(channel, value);
        preferences.setPreference(key, true);
      } else {
        preferences.setPreference(key, false);
        levels.setLevel(channel, gestureStart.current?.level ?? levels.getSnapshot()[channel]);
      }
    },
    toggle(): void {
      const enabled = preferences.getSnapshot()[key];
      if (!enabled && slidersAvailable) {
        levels.setLevel(channel, resolveUnmuteLevel(levels.getSnapshot()[channel]));
      }
      preferences.setPreference(key, !enabled);
    },
  };
}

export function useAudioChannel(channel: AudioChannel) {
  const preferences = getPlayerPreferencesStore();
  const levels = getAudioLevelsStore();
  const enabled = usePlayerPreference(channel === 'music' ? 'musicEnabled' : 'soundEnabled');
  const subscribe = useCallback((listener: () => void) => levels.subscribe(channel, listener), [levels, channel]);
  const getSnapshot = useCallback(() => levels.getSnapshot()[channel], [levels, channel]);
  const level = useSyncExternalStore(subscribe, getSnapshot, () => 100);
  const slidersAvailable = areVolumeSlidersAvailable();
  const gestureStart = useRef<GestureStart | null>(null);
  return {
    enabled, value: enabled ? level : 0, slidersAvailable,
    ...createAudioChannelActions(channel, { preferences, levels, slidersAvailable }, gestureStart),
  };
}
