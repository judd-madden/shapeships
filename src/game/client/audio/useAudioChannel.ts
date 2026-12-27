import { useCallback, useRef, useSyncExternalStore } from 'react';
import { getAudioLevelsStore, resolveUnmuteLevel, type AudioChannel } from '../preferences/audioLevels';
import { getPlayerPreferencesStore } from '../preferences/playerPreferences';
import { usePlayerPreference } from '../preferences/usePlayerPreference';
import { areVolumeSlidersAvailable } from './volumeLock';
import { getSoundPreview } from './soundPreview';

interface GestureStart {
  level: number;
  enabled: boolean;
  source: 'pointer' | 'key';
  changed: boolean;
}

/** Store-injected actions keep write ordering testable without a React renderer. */
export function createAudioChannelActions(channel: AudioChannel, {
  preferences, levels, slidersAvailable, preview = getSoundPreview(),
}: {
  preferences: ReturnType<typeof getPlayerPreferencesStore>;
  levels: ReturnType<typeof getAudioLevelsStore>;
  slidersAvailable: boolean;
  preview?: ReturnType<typeof getSoundPreview>;
}, gestureStart: { current: GestureStart | null } = { current: null }) {
  const key = channel === 'music' ? 'musicEnabled' : 'soundEnabled';
  return {
    beginGesture(source: 'pointer' | 'key' = 'pointer'): void {
      gestureStart.current = {
        level: levels.getSnapshot()[channel], enabled: preferences.getSnapshot()[key], source, changed: false,
      };
      if (channel === 'sound' && slidersAvailable) {
        preview.stop();
        preview.prepare();
      }
    },
    endGesture(): void { gestureStart.current = null; },
    commitGesture(source: 'pointer' | 'key'): void {
      const start = gestureStart.current;
      gestureStart.current = null;
      if (channel !== 'sound' || !slidersAvailable || !start || start.source !== source ||
        !preferences.getSnapshot().soundEnabled || (source === 'key' && !start.changed)) return;
      preview.play(levels.getSnapshot().sound);
    },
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
      const shownValue = preferences.getSnapshot()[key] ? levels.getSnapshot()[channel] : 0;
      if (gestureStart.current && value !== shownValue) gestureStart.current.changed = true;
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
      if (channel === 'sound') {
        if (enabled) preview.stop();
        else preview.play(levels.getSnapshot().sound);
      }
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
