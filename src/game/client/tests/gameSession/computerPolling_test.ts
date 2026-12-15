import { describe, expect, it } from 'vitest';
import { hasBotController, isReducedComputerPollingEligible } from '../../gameSession/clienteffects/computerPolling';
import { selectRecurringPollDelayMs, shouldRunSafetyFullRefresh } from '../../gameSession/clienteffects/useNetworkingEffects';
import { selectChatPollDelayMs } from '../../gameSession/clienteffects/useChatPolling';
import type { UntimedPollingMode } from '../../gameSession/clienteffects/useUntimedPollingThrottle';

const modes: UntimedPollingMode[] = ['active', 'idle', 'hidden'];
const roles = ['player', 'spectator', 'unknown'] as const;
const botMap = { computer: { kind: 'bot' } };

describe('computer-player polling eligibility', () => {
  const states: [string, unknown, boolean][] = [
    ['root bot', { controllersByPlayerId: botMap }, true],
    ['nested bot', { gameData: { controllersByPlayerId: botMap } }, true],
    ['null root falls back', { controllersByPlayerId: null, gameData: { controllersByPlayerId: botMap } }, true],
    ['root map wins', { controllersByPlayerId: {}, gameData: { controllersByPlayerId: botMap } }, false],
    ['human controller', { controllersByPlayerId: { human: { kind: 'human' } } }, false],
    ['null controller', { controllersByPlayerId: { missing: null } }, false],
    ['no controllers', {}, false], ['null state', null, false], ['undefined state', undefined, false],
  ];
  it.each(states)('detects %s', (_label, state, expected) => expect(hasBotController(state)).toBe(expected));
  it.each(states.flatMap(([label, state, bot]) => roles.map(role => ({ label, state, role, expected: bot && role === 'player' }))))(
    '$label / $role', ({ state, role, expected }) => expect(isReducedComputerPollingEligible(state, role)).toBe(expected),
  );
});

describe('head delay selection', () => {
  const cases = [false, true].flatMap(isFinished => [false, true].flatMap(isUntimedAuthoritative =>
    modes.flatMap(untimedPollingMode => [false, true].map(reducedComputerPolling => ({
      isFinished, isUntimedAuthoritative, untimedPollingMode, reducedComputerPolling,
    })))));
  it.each(cases)('finished=$isFinished untimed=$isUntimedAuthoritative mode=$untimedPollingMode eligible=$reducedComputerPolling', args => {
    const expectedByMode = args.reducedComputerPolling
      ? { active: 15000, idle: 15000, hidden: null }
      : { active: 2000, idle: 12000, hidden: null };
    const expected = args.isFinished ? 5000 : args.isUntimedAuthoritative ? expectedByMode[args.untimedPollingMode] : 2000;
    expect(selectRecurringPollDelayMs(args)).toBe(expected);
    if (!args.reducedComputerPolling) {
      const { reducedComputerPolling: _omitted, ...legacy } = args;
      expect(selectRecurringPollDelayMs(legacy)).toBe(expected);
    }
  });
  it.each([0, -1, 7000])('preserves post-game delay %s for every posture', postGamePollMs => {
    for (const args of cases) {
      expect(selectRecurringPollDelayMs({ ...args, isFinished: true, postGamePollMs }))
        .toBe(postGamePollMs > 0 ? postGamePollMs : null);
    }
  });
});

describe('unchanged-head safety refresh', () => {
  const cases = [false, true].flatMap(isUntimedAuthoritative => modes.flatMap(untimedPollingMode =>
    [false, true].map(reducedComputerPolling => ({ isUntimedAuthoritative, untimedPollingMode, reducedComputerPolling }))));
  it.each(cases)('untimed=$isUntimedAuthoritative mode=$untimedPollingMode eligible=$reducedComputerPolling', args => {
    const enabled = !args.isUntimedAuthoritative || (args.untimedPollingMode === 'active' && !args.reducedComputerPolling);
    for (const [lastAcceptedFullSyncAtMs, nowMs, due] of [[1000, 15999, false], [1000, 16000, true],
      [1000, 31000, true], [0, 30000, false], [40000, 30000, false]] as const) {
      expect(shouldRunSafetyFullRefresh({ ...args, lastAcceptedFullSyncAtMs, nowMs })).toBe(enabled && due);
    }
  });
});

describe('chat delay selection', () => {
  const cases = [false, true].flatMap(isUntimedAuthoritative => modes.flatMap(untimedPollingMode =>
    [false, true].flatMap(isBurstActive => [false, true].map(reducedComputerPolling => ({
      isUntimedAuthoritative, untimedPollingMode, isBurstActive, reducedComputerPolling,
    })))));
  it.each(cases)('untimed=$isUntimedAuthoritative mode=$untimedPollingMode burst=$isBurstActive eligible=$reducedComputerPolling', args => {
    const expected = args.isUntimedAuthoritative && args.untimedPollingMode === 'idle'
      ? args.reducedComputerPolling ? 15000 : 12000
      : args.isBurstActive ? 800 : args.reducedComputerPolling ? 15000 : 5000;
    expect(selectChatPollDelayMs(args)).toBe(expected);
    if (!args.reducedComputerPolling) {
      const { reducedComputerPolling: _omitted, ...legacy } = args;
      expect(selectChatPollDelayMs(legacy)).toBe(expected);
    }
  });
});
