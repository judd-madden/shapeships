import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudioChannelActions } from '../../audio/useAudioChannel';
import { createAudioLevelsStore, type AudioChannel } from '../../preferences/audioLevels';
import { createPlayerPreferencesStore } from '../../preferences/playerPreferences';

function setup(channel: AudioChannel = 'music', enabled = true, level = 60, slidersAvailable = true) {
  const preferences = createPlayerPreferencesStore({ storage: null, eventTarget: null });
  const levels = createAudioLevelsStore({ storage: null, eventTarget: null });
  const key = channel === 'music' ? 'musicEnabled' : 'soundEnabled';
  levels.setLevel(channel, level); preferences.setPreference(key, enabled);
  const writes: Array<[string, number | boolean]> = [];
  const setLevel = levels.setLevel, setPreference = preferences.setPreference;
  vi.spyOn(levels, 'setLevel').mockImplementation((field, value) => { writes.push(['level', value]); setLevel(field, value); });
  vi.spyOn(preferences, 'setPreference').mockImplementation((field, value) => { writes.push(['enabled', value]); setPreference(field, value); });
  return {
    actions: createAudioChannelActions(channel, { preferences, levels, slidersAvailable }), writes,
    state: () => ({ level: levels.getSnapshot()[channel], enabled: preferences.getSnapshot()[key] }),
  };
}
afterEach(() => vi.restoreAllMocks());

describe.each(['music', 'sound'] as const)('%s channel actions', (channel) => {
  it('restores the start level after dragging through 1 to zero, then unmutes to it', () => {
    const h = setup(channel); h.actions.beginGesture(); h.actions.setValue(1); h.writes.length = 0;
    h.actions.setValue(0);
    expect(h.writes).toEqual([['enabled', false], ['level', 60]]);
    expect(h.state()).toEqual({ level: 60, enabled: false });
    h.actions.endGesture(); h.actions.toggle(); expect(h.state()).toEqual({ level: 60, enabled: true });
  });
  it('can cross zero and rise again in the same gesture', () => {
    const h = setup(channel); h.actions.beginGesture(); h.actions.setValue(0); h.actions.setValue(35);
    expect(h.state()).toEqual({ level: 35, enabled: true });
  });
  it('saves a positive level before enabling, and toggling off retains it', () => {
    const h = setup(channel, false); h.actions.beginGesture(); h.actions.setValue(5);
    expect(h.writes).toEqual([['level', 5], ['enabled', true]]);
    h.actions.toggle(); expect(h.state()).toEqual({ level: 5, enabled: false });
    h.writes.length = 0; h.actions.toggle();
    expect(h.writes).toEqual([['level', 20], ['enabled', true]]);
  });
  it.each([35, 0])('cancels an on gesture after moving to %i', (value) => {
    const h = setup(channel); h.actions.beginGesture(); h.actions.setValue(value); h.writes.length = 0;
    h.actions.cancelGesture();
    expect(h.writes).toEqual([['level', 60], ['enabled', true]]);
    expect(h.state()).toEqual({ level: 60, enabled: true });
    h.actions.endGesture(); h.writes.length = 0; h.actions.cancelGesture(); expect(h.writes).toEqual([]);
  });
  it('cancels a gesture begun muted by disabling before restoring its stored level', () => {
    const h = setup(channel, false); h.actions.beginGesture(); h.actions.setValue(35); h.writes.length = 0;
    h.actions.cancelGesture();
    expect(h.writes).toEqual([['enabled', false], ['level', 60]]);
    expect(h.state()).toEqual({ level: 60, enabled: false });
  });
  it('clears completed gestures and preserves current level without a start', () => {
    const h = setup(channel); h.actions.beginGesture(); h.actions.setValue(35); h.actions.endGesture();
    h.actions.setValue(0); expect(h.state()).toEqual({ level: 35, enabled: false });
    h.writes.length = 0; h.actions.cancelGesture(); expect(h.writes).toEqual([]);
  });
  it('never writes levels on locked devices, including unmuting below the floor', () => {
    const h = setup(channel, false, 5, false); h.actions.beginGesture(); h.actions.setValue(50);
    h.actions.cancelGesture(); h.actions.toggle(); h.actions.toggle();
    expect(h.writes).toEqual([['enabled', true], ['enabled', false]]);
    expect(h.state()).toEqual({ level: 5, enabled: false });
  });
});
