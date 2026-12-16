import assert from 'node:assert/strict';
import { Hono } from 'npm:hono';
import { initializeClocks, accrueClocks } from '../../engine/clock/clock.ts';
import { latchClockAllowance } from '../../engine/clock/clockAllowance.ts';
import { buildGameStateView, registerGameRoutes } from '../../routes/game_routes.ts';
import { registerIntentRoutes } from '../../routes/intent_routes.ts';
import { projectGameStateHead, projectStoredGameStateHeadResponse } from '../../routes/game_state_head.ts';
import { FullViewPersistence, fullViewBuildState, EMPTY_BUILD, VIEW_NOW_MS } from './intent_full_view_fixture.ts';

class ClockPersistence extends FullViewPersistence {
  heads = new Map<string, any>();
  async loadGameHead(key: string) {
    return this.store.has(key) ? { status: 'found' as const, value: structuredClone(this.heads.get(key) ?? null) }
      : { status: 'missing' as const };
  }
  override async conditionalUpdate(args: Parameters<FullViewPersistence['conditionalUpdate']>[0]) {
    const result = await super.conditionalUpdate(args);
    if (result.status === 'updated' && args.revisionField === 'stateRevision') {
      const head = projectGameStateHead(args.value);
      if (!head.ok) throw new Error(head.error);
      this.heads.set(args.key, head.head);
    }
    return result;
  }
  async conditionalUpdateGameHead(args: { key: string; gameHead: any; expectedStateRevision: number }) {
    if (this.store.get(args.key)?.stateRevision !== args.expectedStateRevision) return { status: 'conflict' as const };
    this.heads.set(args.key, structuredClone(args.gameHead));
    return { status: 'updated' as const };
  }
}

function fixture(state = initializeClocks(fullViewBuildState(), { baseMs: 60_000, incrementMs: 3_000 })) {
  const persistence = new ClockPersistence(), app = new Hono();
  const key = `game_${state.gameId}`;
  persistence.store.set(key, structuredClone(state));
  const side = new Map<string, any>();
  const get = async (key: string) => structuredClone(side.get(key));
  const set = async (key: string, value: any) => { side.set(key, structuredClone(value)); };
  const session = async (c: any) => ({ sessionId: c.req.header('x-player-id') ?? 'p1' });
  registerGameRoutes(app, get, set, session, () => 'unused', persistence, undefined, { mode: 'off' });
  registerIntentRoutes(app, get, set, session, persistence, { mode: 'off' });
  return { app, persistence, key, stored: () => persistence.store.get(key),
    post: async (body: any, player = 'p1') => {
      const response = await app.request('/make-server-825e19ab/intent', { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-player-id': player },
        body: JSON.stringify({ gameId: state.gameId, turnNumber: persistence.store.get(key).gameData.turnNumber,
          responseView: 'full-v1', ...body }) });
      return { response, body: await response.json() };
    },
    read: async (head = false, player = 'p1') => {
      const response = await app.request(`/make-server-825e19ab/game-state${head ? '-head' : ''}/${state.gameId}`,
        { headers: { 'x-player-id': player } });
      assert.equal(response.status, 200); return await response.json();
    },
  };
}

function test(name: string, run: (setNow: (value: number) => void) => Promise<void>) {
  Deno.test(name, async () => {
    const originalNow = Date.now; let now = VIEW_NOW_MS; Date.now = () => now;
    try { await run(value => { now = value; }); } finally { Date.now = originalNow; }
  });
}
const continueBody = { intentType: 'CONTINUE_PHASE_HOLD' };

test('accepted player declarations update latest mode and bad/missing values never reject', async () => {
  const f = fixture();
  for (const [value, expected] of [['fast', 'fast'], [undefined, 'fast'], [null, 'fast'],
    ['invalid', 'fast'], [4_000, 'fast'], [{}, 'fast'], ['normal', 'normal']] as const) {
    const { response, body } = await f.post({ ...continueBody, presentationMode: value });
    assert.equal(response.status, 200); assert.equal(body.ok, true);
    assert.equal(f.stored().gameData.clock.presentationModeByPlayerId.p1, expected);
    assert.equal(Object.hasOwn(body.state.gameData.clock, 'presentationModeByPlayerId'), false);
    assert.equal(body.state.clock.chargeStartsAtMsByPlayerId, undefined);
  }
});

test('untimed and finished accepted intents ignore declarations', async () => {
  const untimed = fixture(fullViewBuildState());
  assert.equal((await untimed.post({ ...continueBody, presentationMode: 'fast' })).body.ok, true);
  assert.equal(untimed.stored().gameData.clock, undefined);
  const state = initializeClocks(fullViewBuildState()); state.status = 'finished';
  const finished = fixture(state);
  assert.equal((await finished.post({ intentType: 'ACTION', presentationMode: 'fast',
    payload: { actionType: 'message', content: 'finished chat' } })).body.ok, true);
  assert.equal(finished.stored().gameData.clock.presentationModeByPlayerId, undefined);
});

test('rejected player and spectator intents write no declaration or revision', async () => {
  const f = fixture(); f.stored().players.push({ id: 'spec', name: 'Viewer', role: 'spectator' });
  const before = structuredClone(f.stored());
  for (const [player, body] of [['p1', { intentType: 'BUILD_SUBMIT', payload: {} }],
    ['spec', continueBody]] as const) {
    const result = await f.post({ ...body, presentationMode: 'fast' }, player);
    assert.equal(result.body.ok, false);
    assert.deepEqual(f.stored(), before);
    assert.equal(f.persistence.gameWrites.length, 0);
  }
});

test('duplicate declarations cannot change no-op or compatibility-repair writes', async () => {
  for (const declared of [false, true]) {
    const f = fixture();
    assert.equal((await f.post({ ...EMPTY_BUILD, ...(declared ? { presentationMode: 'normal' } : {}) })).body.ok, true);
    const before = structuredClone(f.stored()), writes = f.persistence.gameWrites.length;
    const duplicate = await f.post({ ...EMPTY_BUILD, presentationMode: 'fast' });
    assert.equal(duplicate.body.ok, true); assert.deepEqual(f.stored(), before);
    assert.equal(f.persistence.gameWrites.length, writes);
    delete f.stored().gameData.ancient;
    const repaired = await f.post({ ...EMPTY_BUILD, presentationMode: 'fast' });
    assert.equal(repaired.body.ok, true); assert.equal(f.persistence.gameWrites.length, writes + 1);
    assert.deepEqual(f.stored().gameData.clock, before.gameData.clock);
    assert.equal(f.stored().stateRevision, before.stateRevision + 1);
    const revision = f.stored().stateRevision;
    await f.post({ ...EMPTY_BUILD, presentationMode: 'fast' });
    assert.equal(f.stored().stateRevision, revision);
  }
});

test('computer CONTINUE latches its current declaration before the bot releases the next turn', async setNow => {
  const f = fixture(initializeClocks(fullViewBuildState(true), { baseMs: 60_000, incrementMs: 3_000 }));
  assert.equal((await f.post({ ...EMPTY_BUILD, presentationMode: 'normal' })).body.ok, true);
  setNow(VIEW_NOW_MS + 100);
  const reply = await f.post({ ...continueBody, presentationMode: 'fast' });
  assert.equal(reply.body.ok, true); assert.equal(f.stored().turnNumber, 2);
  const allowance = f.stored().gameData.clock.allowance;
  assert.equal(allowance.releasedAtMs, VIEW_NOW_MS + 100);
  assert.deepEqual(allowance.modeByPlayerId, { p1: 'fast' });
  assert.deepEqual(allowance.chargeStartsAtMsByPlayerId,
    { p1: VIEW_NOW_MS + 2_500, p2: VIEW_NOW_MS + 100 });
  assert.deepEqual(reply.body.state.clock.chargeStartsAtMsByPlayerId, allowance.chargeStartsAtMsByPlayerId);
  assert.equal(reply.body.state.gameData.clock.allowance, undefined);
});

test('multiplayer release latches both latest declarations and later toggles cannot extend it', async setNow => {
  const f = fixture();
  await f.post({ ...EMPTY_BUILD, presentationMode: 'fast' });
  await f.post({ ...EMPTY_BUILD, nonce: 'p2-build', presentationMode: 'normal' }, 'p2');
  setNow(VIEW_NOW_MS + 100);
  assert.equal((await f.post(continueBody, 'p2')).body.ok, true);
  assert.equal(f.stored().turnNumber, 2);
  const allowance = structuredClone(f.stored().gameData.clock.allowance);
  assert.deepEqual(allowance.modeByPlayerId, { p1: 'fast', p2: 'normal' });
  await f.post({ ...continueBody, presentationMode: 'normal' });
  await f.read(); await f.read(true);
  assert.deepEqual(f.stored().gameData.clock.allowance, allowance);
});

test('computer READY releases using the declaration on that request', async () => {
  const state = initializeClocks(fullViewBuildState(true));
  state.gameData.currentPhase = 'battle'; state.gameData.currentSubPhase = 'charge_declaration';
  Object.assign(state.gameData.turnData, { currentMajorPhase: 'battle', currentSubPhase: 'charge_declaration' });
  const f = fixture(state);
  const result = await f.post({ intentType: 'DECLARE_READY', presentationMode: 'fast' });
  assert.equal(result.body.ok, true); assert.equal(f.stored().turnNumber, 2);
  assert.equal(f.stored().gameData.clock.allowance.modeByPlayerId.p1, 'fast');
});

test('Turn 1 allowance starts after matchup or Mission intro, using the releasing request time', async setNow => {
  for (const computer of [false, true]) {
    setNow(VIEW_NOW_MS);
    const state = initializeClocks(fullViewBuildState(computer), { baseMs: 60_000, incrementMs: 3_000 });
    state.turnNumber = state.gameData.turnNumber = state.gameData.turnData.turnNumber = 0;
    state.gameData.currentPhase = state.gameData.turnData.currentMajorPhase = 'setup';
    state.gameData.currentSubPhase = state.gameData.turnData.currentSubPhase = 'species_selection';
    state.players.forEach((player: any) => { player.faction = null; });
    const f = fixture(state);
    const selected = await f.post({ intentType: 'SPECIES_SUBMIT', payload: { species: 'human', ...(computer ? { botSpecies: 'human' } : {}) },
      nonce: 'setup-p1', presentationMode: 'normal' });
    assert.equal(selected.body.ok, true, JSON.stringify(selected.body.rejected));
    if (computer) {
      assert.equal(f.stored().missionChallengeAssignment.introPending, true);
    } else {
      assert.equal((await f.post({ intentType: 'SPECIES_SUBMIT', payload: { species: 'human' },
        nonce: 'setup-p2', presentationMode: 'normal' }, 'p2')).body.ok, true);
      assert.equal(f.stored().gameData.turnData.phaseHold.holdReason, 'matchup_intro');
    }
    assert.equal(f.stored().gameData.clock.allowance, undefined);
    setNow(VIEW_NOW_MS + 2_000);
    await f.read(); await f.read(true);
    assert.equal(f.stored().gameData.clock.allowance, undefined);
    assert.deepEqual(f.stored().gameData.clock.remainingMsByPlayerId, { p1: 60_000, p2: 60_000 });
    setNow(VIEW_NOW_MS + 4_000);
    const result = await f.post({ intentType: computer ? 'MISSION_INTRO_ACK' : 'CONTINUE_PHASE_HOLD', presentationMode: 'fast' });
    assert.equal(result.body.ok, true); assert.equal(f.stored().turnNumber, 1);
    assert.equal(f.stored().gameData.clock.allowance.releasedAtMs, VIEW_NOW_MS + 4_000);
    assert.equal(f.stored().gameData.clock.allowance.modeByPlayerId.p1, 'fast');
    assert.equal(f.stored().gameData.clock.allowance.chargeStartsAtMsByPlayerId.p1, VIEW_NOW_MS + 6_400);
  }
});

test('CAS retry replays declaration on fresh state and preserves a concurrent opponent declaration', async () => {
  const f = fixture(); let conflict = true;
  f.persistence.beforeGameWrite = () => {
    if (!conflict) return; conflict = false;
    const replacement = structuredClone(f.stored()); replacement.stateRevision++;
    replacement.gameData.clock.presentationModeByPlayerId = { p2: 'normal' };
    f.persistence.store.set(f.key, replacement); return { status: 'conflict' };
  };
  assert.equal((await f.post({ ...continueBody, presentationMode: 'fast' })).body.ok, true);
  assert.equal(f.persistence.gameWrites.length, 1);
  assert.deepEqual(f.stored().gameData.clock.presentationModeByPlayerId, { p2: 'normal', p1: 'fast' });
});

test('full view, reply, stored and fallback heads agree before, across and after grace', async setNow => {
  for (const offset of [0, 2_399, 2_400, 2_700, 5_000, 5_001]) {
    const state = initializeClocks(fullViewBuildState(), { baseMs: 60_000, incrementMs: 3_000 });
    state.gameData.clock.presentationModeByPlayerId = { p1: 'fast' };
    const f = fixture(latchClockAllowance(state, VIEW_NOW_MS));
    setNow(VIEW_NOW_MS + offset);
    const accepted = (await f.post(continueBody)).body.state;
    const full = await f.read();
    const stored = await f.read(true);
    f.persistence.heads.delete(f.key);
    const fallback = await f.read(true);
    const expected = { ...full.clock }; delete expected.timeControl;
    assert.deepEqual(accepted.clock, full.clock);
    assert.deepEqual(stored.clock, expected); assert.deepEqual(fallback.clock, expected);
    assert.deepEqual(full.publicState.clock, full.clock);
    assert.equal(full.gameData.clock.presentationModeByPlayerId, undefined);
    assert.equal(full.gameData.clock.allowance, undefined);
  }
});

test('head timeout prediction honors grace and finalizes once at the exact deadline', async setNow => {
  const state = initializeClocks(fullViewBuildState(), { baseMs: 60_000, incrementMs: 3_000 });
  state.gameData.clock.remainingMsByPlayerId.p1 = 100;
  const f = fixture(latchClockAllowance(state, VIEW_NOW_MS));
  const projected = projectGameStateHead(f.stored()); assert.equal(projected.ok, true);
  f.persistence.heads.set(f.key, projected.head);
  for (const offset of [4_999, 5_000, 5_099, 5_100]) {
    const now = VIEW_NOW_MS + offset; setNow(now);
    const compact = projectStoredGameStateHeadResponse(projected.head, now);
    const accrued = accrueClocks(f.stored(), now);
    const view = buildGameStateView({ state: accrued, requestingPlayerId: 'p1', participant: accrued.players[0], nowMs: now });
    assert.equal(compact.possibleTimeout, offset >= 5_100);
    assert.deepEqual(compact.response.clock!.remainingMsByPlayerId, view.clock!.remainingMsByPlayerId);
    const head = await f.read(true);
    assert.equal(head.status, offset >= 5_100 ? 'finished' : 'active');
  }
  assert.equal(f.persistence.gameWrites.length, 1);
  assert.equal(f.stored().gameData.clock.lastUpdateAtMs, VIEW_NOW_MS + 5_100);
  assert.equal(f.stored().resultReason, 'timeout');
  await f.read(true); await f.read(); assert.equal(f.persistence.gameWrites.length, 1);
});
