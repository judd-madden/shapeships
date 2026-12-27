import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudioChannelActions } from '../../audio/useAudioChannel';
import { createAudioLevelsStore, type AudioChannel } from '../../preferences/audioLevels';
import { createPlayerPreferencesStore, PLAYER_PREFERENCE_DEFAULTS } from '../../preferences/playerPreferences';

function setup(channel: AudioChannel = 'music', enabled = true, level = 60, slidersAvailable = true) {
  const preferences = createPlayerPreferencesStore({ storage: null, eventTarget: null });
  const levels = createAudioLevelsStore({ storage: null, eventTarget: null });
  const key = channel === 'music' ? 'musicEnabled' : 'soundEnabled';
  const preview = { prepare: vi.fn(), stop: vi.fn(), play: vi.fn() };
  levels.setLevel(channel, level); preferences.setPreference(key, enabled);
  const writes: Array<[string, number | boolean]> = [];
  const setLevel = levels.setLevel, setPreference = preferences.setPreference;
  vi.spyOn(levels, 'setLevel').mockImplementation((field, value) => { writes.push(['level', value]); setLevel(field, value); });
  vi.spyOn(preferences, 'setPreference').mockImplementation((field, value) => { writes.push(['enabled', value]); setPreference(field, value); });
  return {
    actions: createAudioChannelActions(channel, { preferences, levels, slidersAvailable, preview }), writes,
    preview, preferences, levels,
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

describe('deliberate Sound previews', () => {
  it.each([35, 60])('previews a pointer commit at %i even without a change, once through lost capture', (level) => {
    const h = setup('sound'); h.actions.beginGesture('pointer');
    expect(h.preview.stop).toHaveBeenCalledOnce(); expect(h.preview.prepare).toHaveBeenCalledOnce();
    h.actions.setValue(level); expect(h.preview.play).not.toHaveBeenCalled();
    h.actions.commitGesture('pointer'); h.actions.endGesture(); h.actions.commitGesture('pointer');
    expect(h.preview.play).toHaveBeenCalledExactlyOnceWith(level);
  });
  it('previews a track click from muted only on release at the newly set level', () => {
    const h = setup('sound', false); h.actions.beginGesture('pointer'); h.actions.setValue(35);
    expect(h.state()).toEqual({ level: 35, enabled: true }); expect(h.preview.play).not.toHaveBeenCalled();
    h.actions.commitGesture('pointer'); expect(h.preview.play).toHaveBeenCalledExactlyOnceWith(35);
  });
  it.each(['zero', 'cancel', 'end', 'missing'] as const)('does not preview a %s gesture ending', (ending) => {
    const h = setup('sound');
    if (ending !== 'missing') { h.actions.beginGesture('pointer'); h.actions.setValue(35); }
    if (ending === 'zero') h.actions.setValue(0);
    if (ending === 'cancel') h.actions.cancelGesture();
    if (ending === 'end') h.actions.endGesture();
    h.actions.commitGesture('pointer'); expect(h.preview.play).not.toHaveBeenCalled();
  });
  it('previews a held key once on release only after a value change', () => {
    const h = setup('sound'); h.actions.beginGesture('key'); h.actions.setValue(60); h.actions.commitGesture('key');
    expect(h.preview.play).not.toHaveBeenCalled();
    h.actions.beginGesture('key'); h.actions.setValue(65); h.actions.setValue(70); h.actions.setValue(75);
    expect(h.preview.play).not.toHaveBeenCalled(); h.actions.commitGesture('key'); h.actions.commitGesture('key');
    expect(h.preview.play).toHaveBeenCalledExactlyOnceWith(75);
  });
  it('does not commit a release of a different input source', () => {
    const h = setup('sound'); h.actions.beginGesture('pointer'); h.actions.setValue(35);
    h.actions.commitGesture('key'); expect(h.preview.play).not.toHaveBeenCalled();
    h.actions.beginGesture('key'); h.actions.setValue(40); h.actions.commitGesture('pointer');
    expect(h.preview.play).not.toHaveBeenCalled();
  });
  it.each([[60, 60], [5, 20]])('unmutes stored %i at %i after completing both writes', (stored, restored) => {
    const h = setup('sound', false, stored);
    h.preview.play.mockImplementation((level: number) => {
      expect(h.state()).toEqual({ level: restored, enabled: true });
      expect(h.writes).toEqual([['level', restored], ['enabled', true]]); expect(level).toBe(restored);
    });
    h.actions.toggle(); expect(h.preview.play).toHaveBeenCalledExactlyOnceWith(restored);
  });
  it('previews locked-device unmute without changing the saved level', () => {
    const h = setup('sound', false, 5, false); h.actions.toggle();
    expect(h.preview.play).toHaveBeenCalledExactlyOnceWith(5);
    expect(h.writes).toEqual([['enabled', true]]);
  });
  it('stops on mute and on a new gesture, without playing during that gesture', () => {
    const h = setup('sound', false); h.actions.toggle(); h.actions.toggle();
    expect(h.preview.play).toHaveBeenCalledOnce(); expect(h.preview.stop).toHaveBeenCalledOnce();
    h.actions.beginGesture('pointer'); h.actions.setValue(35);
    expect(h.preview.stop).toHaveBeenCalledTimes(2); expect(h.preview.play).toHaveBeenCalledOnce();
  });
  it('never previews or prepares Music, including unmute and slider commits', () => {
    const h = setup('music', false); h.actions.toggle(); h.actions.toggle();
    h.actions.beginGesture('pointer'); h.actions.setValue(35); h.actions.commitGesture('pointer');
    h.actions.beginGesture('key'); h.actions.setValue(40); h.actions.commitGesture('key');
    expect(h.preview.prepare).not.toHaveBeenCalled(); expect(h.preview.play).not.toHaveBeenCalled();
    expect(h.preview.stop).not.toHaveBeenCalled();
  });
  it('does not preview external preference hydration or independent level updates', () => {
    const h = setup('sound', false); h.preferences.applyExternalSnapshot(PLAYER_PREFERENCE_DEFAULTS);
    h.levels.setLevel('sound', 35); h.preferences.applyExternalSnapshot({ ...PLAYER_PREFERENCE_DEFAULTS, soundEnabled: false });
    h.preferences.applyExternalSnapshot(PLAYER_PREFERENCE_DEFAULTS);
    expect(h.preview.prepare).not.toHaveBeenCalled(); expect(h.preview.play).not.toHaveBeenCalled();
  });
});
