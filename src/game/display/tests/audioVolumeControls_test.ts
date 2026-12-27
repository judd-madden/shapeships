import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { MenuProfileRail } from '../../../components/shells/menu/MenuProfileRail';
import { VolumeSlider } from '../../../components/ui/primitives/controls/VolumeSlider';
import { AudioVolumeControl } from '../../../components/ui/primitives/controls/AudioVolumeControl';
import { createAudioChannelActions } from '../../client/audio/useAudioChannel';
import { createAudioLevelsStore } from '../../client/preferences/audioLevels';
import { createPlayerPreferencesStore } from '../../client/preferences/playerPreferences';
import { deriveWinStreakGameViewModel } from '../../client/winStreak/authoritative';
import { createEmptyWinStreakProfile } from '../../client/winStreak/profile';
import { MenuActionPanel } from '../actionPanel/panels/MenuActionPanel';
import { MobileMenuTakeover } from '../mobile/takeovers/MobileMenuTakeover';
import type { GameSessionActions } from '../../client/gameSession/types';

const capabilities = vi.hoisted(() => ({ available: true, enabled: true }));
vi.mock('../../client/audio/volumeLock', () => ({ areVolumeSlidersAvailable: () => capabilities.available }));
vi.mock('../../client/preferences/usePlayerPreference', () => ({ usePlayerPreference: () => capabilities.enabled }));
const noop = () => {};
const desktop: ComponentProps<typeof MenuActionPanel> = {
  title: 'Game', subtitle: 'In Progress', isSpectator: false,
  showShipPowers: true, canOpenShipPowers: true, onOpenShipPowers: noop,
  canOfferDraw: true, canResign: true, canAbortGame: false,
  onOfferDraw: noop, onResignGame: noop, onAbortGame: noop, onReturnToMainMenu: noop,
  showChallengeAction: false, fastModeEnabled: false, onFastModeEnabledChange: noop,
};
const mobile: ComponentProps<typeof MobileMenuTakeover> = {
  vm: { title: 'Game', subtitle: 'In Progress', turnNumber: 1, phaseKey: 'build.drawing',
    isSpectator: false, hasActionsForMe: false, canOfferDraw: true, canResign: true,
    shipPowersSpecies: { left: 'human', right: 'xenite' } },
  turnPhasesVm: { turnNumber: 1, currentMilestone: null, context: 'turn', milestones: [] },
  turnPhasePresentation: {
    presentedMilestone: null, presentedTurnNumber: 1, slabPositionIndex: null,
    wrapStage: 'idle', headingContext: 'turn', movementDurationMs: 0, movementEasing: 'linear', reducedMotion: true,
  },
  actions: { onOfferDraw: noop, onResignGame: noop } as unknown as GameSessionActions,
  winStreak: deriveWinStreakGameViewModel({ profile: createEmptyWinStreakProfile(), game: null,
    resetBusy: false, resetError: null, resetRetryAvailable: false }),
  showChallengeAction: false, onOpenChallenge: noop, onOpenShipPowers: noop, onClose: noop,
  onReturnToMainMenu: noop, fastModeEnabled: false, onFastModeEnabledChange: noop, onToggleFastMode: noop,
};
const renderers = {
  rail: () => renderToStaticMarkup(createElement(MenuProfileRail, {
    identity: { status: 'guest', displayName: 'Pilot' }, onChangeName: noop, onClaimName: noop, onLogout: noop,
  })),
  desktop: () => renderToStaticMarkup(createElement(MenuActionPanel, desktop)),
  mobile: () => renderToStaticMarkup(createElement(MobileMenuTakeover, mobile)),
};
beforeEach(() => { capabilities.available = true; capabilities.enabled = true; });

it.each(['rail', 'desktop', 'mobile'] as const)('%s renders two accessible sliders or the existing locked controls', (name) => {
  const markup = renderers[name]();
  expect(markup.match(/type="range"/g)).toHaveLength(2);
  expect(markup).toContain('aria-label="Music volume"'); expect(markup).toContain('aria-label="Sound volume"');
  capabilities.available = false; const locked = renderers[name]();
  expect(locked).not.toContain('type="range"'); expect(locked).toContain('aria-pressed="true"');
  if (name === 'desktop') { expect(locked).toContain('mt-[32px]'); expect(locked).not.toContain('2xl:mt-[20px]'); }
  if (name === 'mobile') expect(locked).toContain('gap-x-[26px]');
  if (name === 'rail') expect(locked).toContain('min-[400px]:max-xl:h-[42px]');
});
it.each(['rail', 'desktop', 'mobile'] as const)('%s shows Off and grey toggles when muted', (name) => {
  capabilities.enabled = false; const markup = renderers[name]();
  expect(markup.match(/aria-valuetext="Off"/g)).toHaveLength(2);
  expect(markup.match(/aria-pressed="false"/g)).toHaveLength(2);
  expect(markup).toContain('text-shapeships-grey-50');
});
it('keeps sliders for desktop and mobile spectators and preserves reference content', () => {
  for (const markup of [renderToStaticMarkup(createElement(MenuActionPanel, { ...desktop, isSpectator: true })),
    renderToStaticMarkup(createElement(MobileMenuTakeover, { ...mobile, vm: { ...mobile.vm, isSpectator: true } }))]) {
    expect(markup.match(/type="range"/g)).toHaveLength(2); expect(markup).toContain('All Ship Powers');
  }
  expect(renderers.mobile()).toContain('Turn Phases');
});
it('exposes percentage text and retains keyboard and gesture behavior', () => {
  const onValueChange = vi.fn(), onGestureStart = vi.fn(), onGestureEnd = vi.fn();
  const slider = VolumeSlider({ value: 65, label: 'Music volume', onValueChange, onGestureStart,
    onGestureEnd, onGestureCancel: noop });
  expect(renderToStaticMarkup(slider)).toContain('aria-valuetext="65%"');
  for (const [key, value, expected] of [['ArrowRight', '65', 70], ['ArrowUp', '99', 100],
    ['ArrowLeft', '65', 60], ['ArrowDown', '2', 0]] as const) {
    const preventDefault = vi.fn();
    slider.props.onKeyDown({ key, currentTarget: { value }, repeat: false, preventDefault });
    expect(onValueChange).toHaveBeenLastCalledWith(expected); expect(preventDefault).toHaveBeenCalledOnce();
  }
  onGestureStart.mockClear();
  slider.props.onKeyDown({ key: 'ArrowRight', currentTarget: { value: '65' }, repeat: true, preventDefault: noop });
  expect(onGestureStart).not.toHaveBeenCalled();
  for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) {
    onValueChange.mockClear(); const preventDefault = vi.fn();
    slider.props.onKeyDown({ key: 'ArrowRight', [modifier]: true, repeat: false, preventDefault });
    expect(onValueChange).not.toHaveBeenCalled(); expect(preventDefault).not.toHaveBeenCalled();
  }
  for (const key of ['Home', 'End', 'PageUp', 'PageDown']) {
    const preventDefault = vi.fn(); slider.props.onKeyDown({ key, repeat: false, preventDefault });
    expect(preventDefault).not.toHaveBeenCalled();
  }
  slider.props.onKeyUp(); slider.props.onBlur(); expect(onGestureEnd).toHaveBeenCalledTimes(2);
});
it.each([true, false])('restores a cancelled touch gesture through trailing lost capture and change (began on=%s)', (enabled) => {
  const levels = createAudioLevelsStore({ storage: null, eventTarget: null }); levels.setLevel('music', 60);
  const preferences = createPlayerPreferencesStore({ storage: null, eventTarget: null });
  preferences.setPreference('musicEnabled', enabled);
  const actions = createAudioChannelActions('music', { preferences, levels, slidersAvailable: true });
  const slider = VolumeSlider({ value: enabled ? 60 : 0, label: 'Music volume',
    onValueChange: actions.setValue, onGestureStart: actions.beginGesture,
    onGestureEnd: actions.endGesture, onGestureCancel: actions.cancelGesture });
  slider.props.onPointerDown(); slider.props.onInput({ currentTarget: { value: '35' } });
  slider.props.onPointerCancel(); slider.props.onLostPointerCapture();
  slider.props.onChange?.({ currentTarget: { value: '35' } });
  expect(levels.getSnapshot().music).toBe(60); expect(preferences.getSnapshot().musicEnabled).toBe(enabled);
  levels.dispose(); preferences.dispose();
});
it('keeps the icon and label inside one toggle above the range', () => {
  const markup = renderToStaticMarkup(createElement(AudioVolumeControl, {
    label: 'Sound', value: 65, enabled: true, onToggle: noop, onValueChange: noop,
    onGestureStart: noop, onGestureEnd: noop, onGestureCancel: noop,
    iconClassName: 'size-[24px]', gapClassName: 'gap-[6px]', labelClassName: 'text-[18px]', sliderClassName: 'h-[28px] w-[150px]',
  }));
  expect(markup.indexOf('</button>')).toBeLessThan(markup.indexOf('type="range"'));
  expect(markup).toContain('aria-pressed="true"'); expect(markup).toContain('Sound volume');
});

it('commits pointer and key releases before ending, while blur and lost capture only end', () => {
  const events: string[] = [];
  const slider = VolumeSlider({ value: 60, label: 'Sound volume', onValueChange: noop,
    onGestureStart: (source) => events.push(`start:${source}`),
    onGestureEnd: () => events.push('end'), onGestureCancel: () => events.push('cancel'),
    onCommit: (source) => events.push(`commit:${source}`) });
  slider.props.onPointerDown(); slider.props.onPointerUp(); slider.props.onLostPointerCapture();
  expect(events).toEqual(['start:pointer', 'commit:pointer', 'end', 'end']);
  events.length = 0;
  slider.props.onKeyDown({ key: 'ArrowRight', currentTarget: { value: '60' }, repeat: false, preventDefault: noop });
  slider.props.onKeyDown({ key: 'ArrowRight', currentTarget: { value: '65' }, repeat: true, preventDefault: noop });
  slider.props.onKeyUp();
  expect(events).toEqual(['start:key', 'commit:key', 'end']);
  events.length = 0; slider.props.onBlur(); slider.props.onPointerCancel(); slider.props.onLostPointerCapture();
  expect(events).toEqual(['end', 'cancel', 'end']);
});

it('forwards the commit callback through AudioVolumeControl', () => {
  const onCommit = vi.fn();
  const control = AudioVolumeControl({ label: 'Sound', value: 60, enabled: true,
    onToggle: noop, onValueChange: noop, onGestureStart: noop, onGestureEnd: noop, onGestureCancel: noop, onCommit,
    iconClassName: 'size-[24px]', labelClassName: 'text-[18px]', gapClassName: 'gap-[6px]', sliderClassName: 'h-[28px] w-[150px]' });
  const range = control.props.children[1];
  range.props.onCommit('pointer'); expect(onCommit).toHaveBeenCalledExactlyOnceWith('pointer');
});

it.each([35, 60, 0])('previews Sound on pointer release through the primitive at %i, once after lost capture', (value) => {
  const levels = createAudioLevelsStore({ storage: null, eventTarget: null }); levels.setLevel('sound', 60);
  const preferences = createPlayerPreferencesStore({ storage: null, eventTarget: null });
  const preview = { prepare: vi.fn(), stop: vi.fn(), play: vi.fn() };
  const actions = createAudioChannelActions('sound', { levels, preferences, slidersAvailable: true, preview });
  const slider = VolumeSlider({ value: 60, label: 'Sound volume', onValueChange: actions.setValue,
    onGestureStart: actions.beginGesture, onGestureEnd: actions.endGesture,
    onGestureCancel: actions.cancelGesture, onCommit: actions.commitGesture });
  slider.props.onPointerUp(); expect(preview.play).not.toHaveBeenCalled();
  slider.props.onPointerDown(); slider.props.onInput({ currentTarget: { value: String(value) } });
  expect(preview.play).not.toHaveBeenCalled();
  slider.props.onPointerUp(); slider.props.onLostPointerCapture();
  if (value === 0) expect(preview.play).not.toHaveBeenCalled();
  else expect(preview.play).toHaveBeenCalledExactlyOnceWith(value);
  levels.dispose(); preferences.dispose();
});
