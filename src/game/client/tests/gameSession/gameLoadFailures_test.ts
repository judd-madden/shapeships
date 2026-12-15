import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  classifyGameLoadFailure, useAutoJoinEffect, usePollingEffect,
} from '../../gameSession/clienteffects/useNetworkingEffects';
import { deferred, json, memoryStorage } from '../account/fixtures';
import { useChatPolling } from '../../gameSession/clienteffects/useChatPolling';
import { useRoleCheckLoggingEffect } from '../../gameSession/clienteffects/useDevEffects';
import { isReducedComputerPollingEligible } from '../../gameSession/clienteffects/computerPolling';
import type { GameStateHeadResponse } from '../../gameSession/types';

// Run the production effects and their cleanup without mounting a UI.
const hooks = vi.hoisted(() => {
  const cells: { value?: any; deps?: readonly unknown[]; cleanup?: () => void }[] = [];
  const effects: (() => void)[] = [];
  let index = 0;
  const cell = () => cells[index++] ?? (cells[index - 1] = {});
  return {
    render: (read: () => void) => { index = 0; read(); effects.splice(0).forEach((run) => run()); },
    reset: () => { cells.splice(0).forEach((entry) => entry.cleanup?.()); effects.length = 0; },
    useRef: (initial: any) => { const entry = cell(); return entry.value ?? (entry.value = { current: initial }); },
    useEffect: (setup: () => void | (() => void), deps?: readonly unknown[]) => {
      const entry = cell();
      if (entry.deps && deps && entry.deps.length === deps.length && deps.every((v, i) => Object.is(v, entry.deps![i]))) return;
      entry.deps = deps;
      effects.push(() => { entry.cleanup?.(); entry.cleanup = setup() || undefined; });
    },
  };
});

vi.mock('react', async (original) => ({ ...await original<typeof import('react')>(),
  useEffect: hooks.useEffect, useRef: hooks.useRef }));

const { storage } = memoryStorage();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('sessionStorage', storage);
  vi.spyOn(Math, 'random').mockReturnValue(0);
  for (const method of ['log', 'warn', 'error'] as const) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => { hooks.reset(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('game load failure classification', () => {
  it.each([
    [404, { error: 'Game not found' }, 'notFound'],
    [401, { message: 'Invalid or expired session token' }, 'sessionExpired'],
    [401, { message: 'Missing X-Session-Token header. Session token required for this endpoint.' }, 'sessionExpired'],
    [401, { message: 'Other authentication error' }, 'loadFailed'],
    [403, { error: 'Forbidden' }, 'loadFailed'],
    [404, { error: 'Other resource not found' }, 'loadFailed'],
    [409, { error: 'Game changed while joining; retry the request' }, 'loadFailed'],
    [429, { error: 'Slow down' }, 'loadFailed'],
    [500, { error: 'Internal server error' }, 'loadFailed'],
    [503, {}, 'loadFailed'],
  ])('classifies HTTP %s %j as %s without consuming the response', async (status, body, expected) => {
    const response = json(body, status as number);
    expect(await classifyGameLoadFailure(response)).toBe(expected);
    expect(await response.json()).toEqual(body);
  });
  it.each(['ACCOUNT_TOKEN_REQUIRED', 'ACCOUNT_TOKEN_INVALID', 'ACCOUNT_TOKEN_EXPIRED', 'ACCOUNT_TOKEN_REVOKED',
    'ACCOUNT_TOKEN_FUTURE', 'ACCOUNT_BLOCKED', 'GAME_SESSION_INVALID', 'NAME_BANNED', 'CLAIMED_NAME_REQUIRES_ACCOUNT'])(
  'leaves %s to existing Entry/account handling', async (code) => {
    for (const status of [401, 403]) {
      expect(await classifyGameLoadFailure(json({ error: code, message: 'Invalid or expired session token' }, status))).toBeNull();
    }
  });
  it('classifies transport failure as loadFailed and unknown 401 bodies conservatively', async () => {
    expect(await classifyGameLoadFailure()).toBe('loadFailed');
    expect(await classifyGameLoadFailure(new Response('unreadable', { status: 401 }))).toBe('loadFailed');
  });
});

function joinArgs() {
  let allowed = true;
  return {
    effectiveGameId: 'source', effectivePlayerName: 'Guest', loadAttempt: 0,
    attemptedJoinForGameRef: { current: new Set<string>() },
    ensureSession: vi.fn(async () => ({ sessionId: 'same-session' })),
    authenticatedPost: vi.fn(async () => json({ error: 'Internal server error' }, 500)),
    authenticatedGet: vi.fn<Parameters<typeof useAutoJoinEffect>[0]['authenticatedGet']>(async () => json({ gameId: 'source' })),
    setMySessionId: vi.fn(), setHasJoinedCurrentGame: vi.fn(), canAttemptLoad: () => allowed,
    onLoadFailure: vi.fn(() => { allowed = false; }),
    allowRetry: () => { allowed = true; },
  };
}

describe('join attempt boundaries', () => {
  it.each(['server', 'network', 'timeout', 'forbidden', 'missing'] as const)(
  'stops a %s failure until one deliberate same-session retry', async (kind) => {
    const args = joinArgs();
    if (kind === 'network') args.authenticatedPost.mockRejectedValueOnce(new TypeError('offline'));
    if (kind === 'timeout') args.authenticatedPost.mockRejectedValueOnce(new DOMException('timeout', 'AbortError'));
    if (kind === 'forbidden') args.authenticatedPost.mockResolvedValueOnce(json({ error: 'Forbidden' }, 403));
    if (kind === 'missing') args.authenticatedPost.mockResolvedValueOnce(json({ error: 'Game not found' }, 404));
    const read = () => hooks.render(() => useAutoJoinEffect(args));
    read(); await vi.advanceTimersByTimeAsync(0);
    expect(args.onLoadFailure).toHaveBeenCalledExactlyOnceWith(kind === 'missing' ? 'notFound' : 'loadFailed');
    await vi.advanceTimersByTimeAsync(60000); read();
    expect(args.authenticatedPost).toHaveBeenCalledTimes(1);
    args.allowRetry(); args.loadAttempt++; args.attemptedJoinForGameRef.current.delete('source');
    args.authenticatedPost.mockResolvedValueOnce(json({}));
    read(); await vi.advanceTimersByTimeAsync(0);
    expect(args.authenticatedPost).toHaveBeenCalledTimes(2);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
    expect(args.setMySessionId.mock.calls).toEqual([['same-session'], ['same-session']]);
    expect(args.setHasJoinedCurrentGame).toHaveBeenLastCalledWith(true);
  });
  it('exhausts three confirmation reads without replaying join', async () => {
    const args = joinArgs(); args.authenticatedPost.mockResolvedValue(json({}));
    args.authenticatedGet.mockResolvedValue(json({}, 503));
    hooks.render(() => useAutoJoinEffect(args)); await vi.advanceTimersByTimeAsync(1100);
    expect(args.authenticatedPost).toHaveBeenCalledTimes(1);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(3);
    expect(args.onLoadFailure).toHaveBeenCalledExactlyOnceWith('loadFailed');
    await vi.advanceTimersByTimeAsync(60000);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(3);
  });
  it.each([401, 403, 404])('stops terminal confirmation HTTP %s immediately', async (status) => {
    const args = joinArgs(); args.authenticatedPost.mockResolvedValue(json({}));
    args.authenticatedGet.mockResolvedValue(json(status === 401
      ? { message: 'Invalid or expired session token' } : { error: 'Game not found' }, status));
    hooks.render(() => useAutoJoinEffect(args)); await vi.advanceTimersByTimeAsync(2000);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
    expect(args.onLoadFailure).toHaveBeenCalledExactlyOnceWith(status === 401 ? 'sessionExpired' : status === 404 ? 'notFound' : 'loadFailed');
  });
  it('joins a spectator assigned by the server through the same confirmation path', async () => {
    const args = joinArgs(); args.authenticatedPost.mockResolvedValue(json({ role: 'spectator' }));
    hooks.render(() => useAutoJoinEffect(args)); await vi.advanceTimersByTimeAsync(0);
    expect(args.authenticatedPost).toHaveBeenCalledTimes(1);
    expect(args.setHasJoinedCurrentGame).toHaveBeenLastCalledWith(true);
  });
  it('does not reinterpret an unrelated 409 as an already-joined response', async () => {
    const args = joinArgs(); args.authenticatedPost.mockResolvedValue(json({ error: 'Game changed' }, 409));
    hooks.render(() => useAutoJoinEffect(args)); await vi.advanceTimersByTimeAsync(0);
    expect(args.onLoadFailure).toHaveBeenCalledWith('loadFailed');
    expect(args.authenticatedGet).not.toHaveBeenCalled();
  });
  it('preserves explicit already-joined confirmation', async () => {
    const args = joinArgs(); args.authenticatedPost.mockResolvedValue(json({ error: 'Already joined' }, 409));
    hooks.render(() => useAutoJoinEffect(args)); await vi.advanceTimersByTimeAsync(0);
    expect(args.setHasJoinedCurrentGame).toHaveBeenLastCalledWith(true);
    expect(args.onLoadFailure).not.toHaveBeenCalled();
  });
});

function pollArgs(accepted = false): Parameters<typeof usePollingEffect>[0] {
  let allowed = true; let seq = 0;
  return {
    effectiveGameId: 'source', hasJoinedCurrentGame: true,
    authenticatedGet: vi.fn(async () => json({}, 500)), canPoll: () => allowed,
    onLoadFailure: vi.fn(() => { allowed = false; }), onInitialLoadSuccess: vi.fn(),
    beginGameStateRequest: () => ({ requestSeq: ++seq, unlockEligible: false, resumeLockActivationRequestSeq: null }),
    finishGameStateRequest: vi.fn(), maybeUnlockResumeSyncFromGameStateSuccess: vi.fn(),
    applyAuthoritativeRawState: vi.fn(() => true), shouldRetryGameStateRequestImmediately: () => true,
    isResumeSyncLocked: () => false, maybeUnlockResumeSyncFromValidatedUnchangedHead: vi.fn(),
    hasAcceptedFullGameState: () => accepted, getLastAcceptedFullFingerprint: () => null,
    getLastAcceptedFullSyncAtMs: () => 0, isGameStateRequestInFlight: () => false,
    setLoading: vi.fn(), setError: vi.fn(), isFinished: false, isUntimedAuthoritative: false,
    untimedPollingMode: 'active', foregroundResumeToken: 0,
  };
}

describe('initial load and live polling', () => {
  it.each(['http', 'network', 'timeout', 'json', 'payload'] as const)(
  'stops initial %s failure, including foreground recovery', async (kind) => {
    const args = pollArgs();
    if (kind === 'network') vi.mocked(args.authenticatedGet).mockRejectedValue(new TypeError('offline'));
    if (kind === 'timeout') vi.mocked(args.authenticatedGet).mockRejectedValue(new DOMException('timeout', 'AbortError'));
    if (kind === 'json') vi.mocked(args.authenticatedGet).mockResolvedValue(new Response('invalid JSON'));
    if (kind === 'payload') { vi.mocked(args.authenticatedGet).mockResolvedValue(json({})); args.isValidInitialState = () => false; }
    const read = () => hooks.render(() => usePollingEffect(args));
    read(); await vi.advanceTimersByTimeAsync(0);
    expect(args.onLoadFailure).toHaveBeenCalledExactlyOnceWith('loadFailed');
    args.foregroundResumeToken++; read(); await vi.advanceTimersByTimeAsync(60000);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
  });
  it('completes a valid initial full-state load', async () => {
    const args = pollArgs(); vi.mocked(args.authenticatedGet).mockResolvedValue(json({ gameId: 'source' }));
    hooks.render(() => usePollingEffect(args)); await vi.advanceTimersByTimeAsync(0);
    expect(args.onInitialLoadSuccess).toHaveBeenCalledOnce();
    expect(args.applyAuthoritativeRawState).toHaveBeenCalledOnce();
  });
  it.each([false, true])('stops an expired full/head request once (already loaded=%s)', async (accepted) => {
    const args = pollArgs(accepted);
    vi.mocked(args.authenticatedGet).mockImplementation(async () => json({ message: 'Invalid or expired session token' }, 401));
    const read = () => hooks.render(() => usePollingEffect(args));
    read(); await vi.advanceTimersByTimeAsync(0);
    expect(args.onLoadFailure).toHaveBeenCalledExactlyOnceWith('sessionExpired');
    args.foregroundResumeToken++; read(); await vi.advanceTimersByTimeAsync(60000);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
    expect(args.authenticatedGet).toHaveBeenCalledWith(accepted ? '/game-state-head/source' : '/game-state/source', 8000);
  });
  it('retains backoff for other failures after the board has loaded', async () => {
    const args = pollArgs(true);
    hooks.render(() => usePollingEffect(args)); await vi.advanceTimersByTimeAsync(2500);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(2);
    expect(args.onLoadFailure).not.toHaveBeenCalled();
  });
});

function computerPollArgs() {
  vi.setSystemTime(1000);
  const args = pollArgs(true);
  const head: GameStateHeadResponse = { gameId: 'source', stateRevision: 1, status: 'active',
    turnNumber: 1, phaseKey: 'build.drawing', clock: null };
  args.isUntimedAuthoritative = true;
  args.reducedComputerPolling = true;
  args.postGamePollMs = 0;
  args.getLastAcceptedFullFingerprint = () => ({ ...head, stateRevision: 1 });
  args.getLastAcceptedFullSyncAtMs = () => 1000;
  args.shouldRetryGameStateRequestImmediately = () => false;
  args.requestRecoveryPollRef = { current: null };
  const calls: { path: string; at: number }[] = [];
  vi.mocked(args.authenticatedGet).mockImplementation(async path => {
    calls.push({ path, at: Date.now() });
    return json({ ...head });
  });
  const read = () => hooks.render(() => usePollingEffect(args));
  return { args, head, calls, read, nudge: () => args.requestRecoveryPollRef!.current?.('source') };
}

describe('computer-player polling and recovery', () => {
  it('spaces unchanged heads by 15 seconds without safety full reads', async () => {
    const ctx = computerPollArgs(); ctx.read();
    await vi.advanceTimersByTimeAsync(44999);
    expect(ctx.calls).toEqual([1000, 16000, 31000].map(at => ({ path: '/game-state-head/source', at })));
    expect(ctx.args.applyAuthoritativeRawState).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(ctx.calls.at(-1)?.at).toBe(46000);
  });
  it('an action-updated fingerprint prevents an unchanged head from reading the board', async () => {
    const ctx = computerPollArgs();
    let acceptedRevision = 1;
    ctx.args.getLastAcceptedFullFingerprint = () => ({ ...ctx.head, stateRevision: acceptedRevision });
    ctx.args.getLastAcceptedFullSyncAtMs = () => Date.now();
    ctx.read(); await vi.advanceTimersByTimeAsync(0);
    ctx.head.stateRevision = acceptedRevision = 2;
    await vi.advanceTimersByTimeAsync(15000);
    expect(ctx.calls.map(call => call.path)).toEqual(['/game-state-head/source', '/game-state-head/source']);
    expect(ctx.args.applyAuthoritativeRawState).not.toHaveBeenCalled();
  });
  it('reads one full state after a changed head', async () => {
    const ctx = computerPollArgs(); ctx.read(); await vi.advanceTimersByTimeAsync(0);
    ctx.head.stateRevision = 2;
    await vi.advanceTimersByTimeAsync(15000);
    expect(ctx.calls.map(call => call.path)).toEqual(['/game-state-head/source', '/game-state-head/source', '/game-state/source']);
    expect(ctx.args.applyAuthoritativeRawState).toHaveBeenCalledOnce();
  });
  it('confirms a finished head and stops', async () => {
    const ctx = computerPollArgs(); ctx.head.status = 'finished';
    ctx.read(); await vi.advanceTimersByTimeAsync(60000);
    expect(ctx.calls.map(call => call.path)).toEqual(['/game-state-head/source', '/game-state/source']);
  });
  it.each(['json', 'payload', 'gameId'])('retains the malformed %s head fallback', async kind => {
    const ctx = computerPollArgs();
    vi.mocked(ctx.args.authenticatedGet).mockResolvedValueOnce(kind === 'json' ? new Response('bad JSON')
      : json(kind === 'payload' ? {} : { ...ctx.head, gameId: 'other' }));
    ctx.read(); await vi.advanceTimersByTimeAsync(0);
    expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(2);
    expect(ctx.args.authenticatedGet).toHaveBeenLastCalledWith('/game-state/source', 8000);
  });
  it('nudges once within 2.25 seconds, then returns to 15 seconds', async () => {
    const ctx = computerPollArgs(); ctx.read(); await vi.advanceTimersByTimeAsync(0);
    vi.mocked(Math.random).mockReturnValue(0.999);
    ctx.nudge();
    await vi.advanceTimersByTimeAsync(1000); ctx.nudge();
    await vi.advanceTimersByTimeAsync(1249); expect(ctx.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1); expect(ctx.calls).toHaveLength(2);
    expect(ctx.calls[1].at).toBe(3250);
    await vi.advanceTimersByTimeAsync(15249); expect(ctx.calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1); expect(ctx.calls).toHaveLength(3);
  });
  it('does not postpone a head already due within 2.25 seconds', async () => {
    const ctx = computerPollArgs(); ctx.read(); await vi.advanceTimersByTimeAsync(12800);
    ctx.nudge(); await vi.advanceTimersByTimeAsync(2200);
    expect(ctx.calls.at(-1)?.at).toBe(16000);
  });
  it('backs off a failed nudged head at 2.5 seconds', async () => {
    const ctx = computerPollArgs(); ctx.read(); await vi.advanceTimersByTimeAsync(0);
    vi.mocked(ctx.args.authenticatedGet).mockResolvedValueOnce(json({}, 503));
    ctx.nudge(); await vi.advanceTimersByTimeAsync(2000);
    ctx.nudge(); await vi.advanceTimersByTimeAsync(2499);
    expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(3);
  });
  it('keeps Retry-After and subsequent failure backoff intact', async () => {
    const ctx = computerPollArgs();
    vi.mocked(ctx.args.authenticatedGet).mockResolvedValueOnce(json({}, 429, { 'Retry-After': '10' }))
      .mockResolvedValueOnce(json({}, 503));
    ctx.read(); await vi.advanceTimersByTimeAsync(0); ctx.nudge();
    await vi.advanceTimersByTimeAsync(9999); expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1); ctx.nudge();
    await vi.advanceTimersByTimeAsync(4999); expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1); expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(3);
  });
  it('never overlaps an in-flight background poll', async () => {
    const ctx = computerPollArgs(), pending = deferred<Response>();
    vi.mocked(ctx.args.authenticatedGet).mockReturnValueOnce(pending.promise);
    ctx.read(); ctx.nudge(); await vi.advanceTimersByTimeAsync(10000);
    expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(1);
    pending.resolve(json(ctx.head)); await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(14999); expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1); expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(2);
  });
  it('fences wrong games, forbidden polling and cleaned-up callbacks', async () => {
    const ctx = computerPollArgs(); ctx.read(); await vi.advanceTimersByTimeAsync(0);
    const callback = ctx.args.requestRecoveryPollRef!.current!;
    callback('other'); ctx.args.canPoll = () => false; callback('source');
    hooks.reset(); callback('source');
    expect(ctx.args.requestRecoveryPollRef!.current).toBeNull();
    await vi.advanceTimersByTimeAsync(60000);
    expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(1);
  });
  it('does not let a retained old-game callback accelerate the new game', async () => {
    const ctx = computerPollArgs(); ctx.read(); await vi.advanceTimersByTimeAsync(0);
    const oldCallback = ctx.args.requestRecoveryPollRef!.current!;
    ctx.args.effectiveGameId = 'other'; ctx.head.gameId = 'other';
    ctx.read(); await vi.advanceTimersByTimeAsync(0);
    oldCallback('source'); ctx.args.requestRecoveryPollRef!.current?.('source');
    await vi.advanceTimersByTimeAsync(14999); expect(ctx.calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(ctx.calls.at(-1)?.path).toBe('/game-state-head/other');
    expect(ctx.calls).toHaveLength(3);
  });
  it.each([false, true])('retains unchanged-head safety reads outside reduced untimed posture (timed=%s)', async timed => {
    const ctx = computerPollArgs(); ctx.args.reducedComputerPolling = timed;
    ctx.args.isUntimedAuthoritative = !timed;
    if (timed) ctx.head.clock = { remainingMsByPlayerId: { human: 60000 }, clocksAreLive: true, serverNowMs: 1000 };
    ctx.read(); await vi.advanceTimersByTimeAsync(16000);
    expect(ctx.calls.filter(call => call.path === '/game-state/source')).toHaveLength(1);
  });
  it.each(['hidden', 'finished', 'notJoined'] as const)('does not install a nudge for %s games', async posture => {
    const ctx = computerPollArgs();
    if (posture === 'hidden') ctx.args.untimedPollingMode = 'hidden';
    if (posture === 'finished') ctx.args.isFinished = true;
    if (posture === 'notJoined') ctx.args.hasJoinedCurrentGame = false;
    ctx.read(); ctx.nudge(); await vi.advanceTimersByTimeAsync(60000);
    expect(ctx.args.requestRecoveryPollRef!.current).toBeNull();
    expect(ctx.args.authenticatedGet).not.toHaveBeenCalled();
  });
  it.each([false, true])('does not accelerate non-eligible untimed idle polling (%s)', timed => {
    const ctx = computerPollArgs();
    ctx.args.reducedComputerPolling = false;
    ctx.args.isUntimedAuthoritative = !timed;
    ctx.args.untimedPollingMode = 'idle';
    ctx.read(); ctx.nudge();
    expect(ctx.args.authenticatedGet).toHaveBeenCalledTimes(timed ? 1 : 0);
  });
  it('retains immediate foreground-resume validation', async () => {
    const ctx = computerPollArgs(); ctx.args.untimedPollingMode = 'idle';
    ctx.read(); await vi.advanceTimersByTimeAsync(1000);
    expect(ctx.calls).toHaveLength(0);
    ctx.args.foregroundResumeToken++; ctx.read(); await vi.advanceTimersByTimeAsync(0);
    expect(ctx.calls).toHaveLength(1);
    expect(ctx.args.maybeUnlockResumeSyncFromValidatedUnchangedHead).toHaveBeenCalledOnce();
  });
});

function chatArgs(): Parameters<typeof useChatPolling>[0] {
  return { effectiveGameId: 'source', hasJoinedCurrentGame: true,
    authenticatedGet: vi.fn(async () => json({ ok: true, entries: [] })), setChatEntries: vi.fn(),
    currentChatGameIdRef: { current: 'source' }, isChatAliveRef: { current: true },
    lastChatEntrySignatureRef: { current: null }, hasLoadedChatEntriesRef: { current: false },
    chatBurstUntilRef: { current: 0 }, chatPollTimerRef: { current: null }, scheduleNextChatPollRef: { current: null },
    isUntimedAuthoritative: true, untimedPollingMode: 'active', reducedComputerPolling: true };
}

describe('computer-player chat scheduling', () => {
  it.each([false, true])('keeps the 15-second baseline and post-send burst (timed=%s)', async timed => {
    const args = chatArgs(); args.isUntimedAuthoritative = !timed;
    let api!: ReturnType<typeof useChatPolling>;
    hooks.render(() => { api = useChatPolling(args); }); await vi.advanceTimersByTimeAsync(14999);
    expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1); expect(args.authenticatedGet).toHaveBeenCalledTimes(2);
    await api.fetchChatOnce({ triggerBurstOnNewTail: false });
    api.extendChatBurstWindow(); args.scheduleNextChatPollRef.current?.(api.getNextChatPollDelayMs());
    await vi.advanceTimersByTimeAsync(799); expect(args.authenticatedGet).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1); expect(args.authenticatedGet).toHaveBeenCalledTimes(4);
    await vi.advanceTimersByTimeAsync(14400); expect(api.getNextChatPollDelayMs()).toBe(15000);
  });
  it('bursts when a new tail is discovered', async () => {
    const args = chatArgs(); let api!: ReturnType<typeof useChatPolling>;
    hooks.render(() => { api = useChatPolling(args); }); await vi.advanceTimersByTimeAsync(0);
    vi.mocked(args.authenticatedGet).mockImplementation(async () => json({ ok: true, entries: [
      { id: 'message-1', type: 'message', playerId: 'p', playerName: 'Guest', content: 'hello', timestamp: 1000 },
    ] }));
    await vi.advanceTimersByTimeAsync(15000); expect(api.getNextChatPollDelayMs()).toBe(800);
    await vi.advanceTimersByTimeAsync(800); expect(args.authenticatedGet).toHaveBeenCalledTimes(3);
  });
  it('keeps idle above bursts and suspends hidden untimed polling', async () => {
    const args = chatArgs(); args.untimedPollingMode = 'idle'; let api!: ReturnType<typeof useChatPolling>;
    const read = () => hooks.render(() => { api = useChatPolling(args); });
    read(); api.extendChatBurstWindow();
    expect(api.getNextChatPollDelayMs()).toBe(15000);
    await vi.advanceTimersByTimeAsync(15000); expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
    args.untimedPollingMode = 'hidden'; read();
    expect(args.scheduleNextChatPollRef.current).toBeNull();
    await vi.advanceTimersByTimeAsync(60000); expect(args.authenticatedGet).toHaveBeenCalledTimes(1);
  });
});

describe('startup requests through accepted state and role settlement', () => {
  const cases = [
    { timed: false, role: 'player', bot: true, before: [1, 2], after: [2, 3] },
    { timed: true, role: 'player', bot: true, before: [0, 1], after: [0, 2] },
    ...(['spectator', 'unknown'] as const).flatMap(role => [false, true].map(timed => ({
      timed, role, bot: true, before: timed ? [0, 1] : [1, 2], after: timed ? [0, 1] : [1, 2],
    }))),
    ...[false, true].map(timed => ({ timed, role: 'player', bot: false,
      before: timed ? [0, 1] : [1, 2], after: timed ? [0, 1] : [1, 2] })),
  ] as const;
  it.each(cases.flatMap(row => [false, true].map(enabled => ({ ...row, enabled }))))(
    'timed=$timed role=$role bot=$bot reduction=$enabled', async ({ timed, role, bot, enabled, before, after }) => {
      let rawState: any = null, myRole: 'player' | 'spectator' | 'unknown' = 'unknown';
      let sessionId: string | null = null, joined = false, dirty = true;
      const clock = timed ? { remainingMsByPlayerId: { 'same-session': 60000 }, clocksAreLive: true, serverNowMs: Date.now() } : null;
      const full = { gameId: 'source', status: 'active', stateRevision: 1, turnNumber: 1,
        phaseKey: 'build.drawing', gameData: { clock }, players: [{ id: 'same-session', role }],
        controllersByPlayerId: bot ? { computer: { kind: 'bot' } } : {} };
      const head = { ...full, clock };
      const get = vi.fn(async (path: string) => json(path.startsWith('/chat-state/') ? { ok: true, entries: [] }
        : path.startsWith('/game-state-head/') ? head : full));
      const join = joinArgs(); join.authenticatedPost.mockResolvedValue(json({})); join.authenticatedGet = get;
      join.setMySessionId = vi.fn(id => { sessionId = id; dirty = true; });
      join.setHasJoinedCurrentGame = vi.fn(next => { if (joined !== next) { joined = next; dirty = true; } });
      const args = pollArgs(), chat = chatArgs(); args.authenticatedGet = get; chat.authenticatedGet = get;
      args.hasAcceptedFullGameState = () => rawState != null;
      args.getLastAcceptedFullFingerprint = () => rawState == null ? null : head;
      args.getLastAcceptedFullSyncAtMs = () => Date.now();
      args.applyAuthoritativeRawState = vi.fn(next => { rawState = next; dirty = true; return true; });
      args.postGamePollMs = 0;
      const render = () => {
        dirty = false;
        const untimed = rawState?.gameData != null && rawState.gameData.clock == null;
        const eligible = enabled && isReducedComputerPollingEligible(rawState, myRole);
        Object.assign(args, { hasJoinedCurrentGame: joined, isUntimedAuthoritative: untimed, reducedComputerPolling: eligible });
        Object.assign(chat, { hasJoinedCurrentGame: joined, isUntimedAuthoritative: untimed, reducedComputerPolling: eligible });
        hooks.render(() => {
          useAutoJoinEffect(join); usePollingEffect(args); useChatPolling(chat);
          useRoleCheckLoggingEffect({ rawState, mySessionId: sessionId, effectivePlayerName: 'Guest',
            setMyRole: next => { if (myRole !== next) { myRole = next; dirty = true; } } });
        });
      };
      for (let step = 0; step < 10; step++) { if (dirty) render(); await vi.advanceTimersByTimeAsync(0); }
      const count = (prefix: string) => get.mock.calls.filter(([path]) => path.startsWith(prefix)).length;
      expect([count('/game-state-head/'), count('/chat-state/')]).toEqual(enabled ? after : before);
      expect(count('/game-state/')).toBe(2);
    },
  );
});
