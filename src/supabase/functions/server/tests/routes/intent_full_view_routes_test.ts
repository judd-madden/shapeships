import assert from 'node:assert/strict';
import { buildGameStateView } from '../../routes/game_routes.ts';
import { initializeClocks } from '../../engine/clock/clock.ts';
import { extractionFixtures } from './game_state_view_parity_fixtures.ts';
import { EMPTY_BUILD, fullViewAncientChargeCase, fullViewBuildState, fullViewFixture, VIEW_NOW_MS } from './intent_full_view_fixture.ts';

async function sameInstant(fixture: ReturnType<typeof fullViewFixture>, response: Response, viewer = 'p1') {
  assert.equal(response.status, 200);
  const reply = await response.json();
  assert.equal(reply.ok, true);
  assert.equal(reply.stateViewVersion, 1);
  const stored = fixture.persistence.store.get(`game_${reply.state.gameId}`);
  assert.equal(reply.state.stateRevision, stored.stateRevision);
  const get = await fixture.get(viewer);
  assert.equal(get.status, 200);
  assert.equal(JSON.stringify(reply.state), await get.text());
  assert.equal('battleLogScratch' in reply.state, false);
  assert.equal('shipActivationCueBatches' in reply.state.gameData.turnData, false);
  assert.equal('turnPhaseProgress' in reply.state.gameData.turnData, false);
  return reply;
}

Deno.test('full replies equal persisted same-instant GETs: bot Reveal, checkpoint CONTINUE and clock', async () => {
  const now = Date.now;
  let instant = VIEW_NOW_MS;
  Date.now = () => instant;
  try {
    for (const timed of [false, true]) {
      const state = timed ? initializeClocks(fullViewBuildState(true), { baseMs: 900000, incrementMs: 30000 }) : fullViewBuildState(true);
      const fixture = fullViewFixture(state);
      const build = await sameInstant(fixture, await fixture.post(EMPTY_BUILD));
      assert.equal(build.state.meta.phaseKey, 'battle.reveal');
      assert.equal(build.events.some((event: any) => event.type === 'BUILD_SUBMITTED' && event.playerId === 'p2'), true);
      if (timed) assert.equal(build.state.clock.serverNowMs, instant);
      instant += 100;
      const continued = await sameInstant(fixture, await fixture.post({ intentType: 'CONTINUE_PHASE_HOLD' }));
      const stored = fixture.persistence.store.get(`game_${state.gameId}`);
      assert.ok(stored.battleLogScratch.archiveCheckpoint);
      assert.equal(stored.battleLogScratch.archiveCheckpoint.acceptedStateRevision, continued.state.stateRevision);
    }
  } finally { Date.now = now; }
});

Deno.test('duplicate successes use full persisted views, with and without compatibility repair', async () => {
  const now = Date.now; Date.now = () => VIEW_NOW_MS;
  try {
    const fixture = fullViewFixture();
    await sameInstant(fixture, await fixture.post(EMPTY_BUILD));
    const writes = fixture.persistence.gameWrites.length;
    await sameInstant(fixture, await fixture.post(EMPTY_BUILD));
    assert.equal(fixture.persistence.gameWrites.length, writes);
    const stored = fixture.persistence.store.get('game_full-view-game');
    delete stored.gameData.ancient;
    await sameInstant(fixture, await fixture.post(EMPTY_BUILD));
    assert.equal(fixture.persistence.gameWrites.length, writes + 1);
  } finally { Date.now = now; }
});

Deno.test('accepted Ancient charge returns its exact persisted requester-private GET view', async () => {
  const now = Date.now; Date.now = () => VIEW_NOW_MS;
  try {
    const charge = fullViewAncientChargeCase();
    const fixture = fullViewFixture(charge.state);
    const body = await sameInstant(fixture, await fixture.post(charge.body, 'p2'), 'p2');
    const persisted = fixture.persistence.store.get(`game_${charge.state.gameId}`);
    assert.equal(persisted.gameData.ancient.acceptedDeclarationByPlayerId.p2.declarationId, 'full-view-charge');
    assert.ok(body.state.requester.thisTurn.currentProjection.withChargeDeclaration);
  } finally { Date.now = now; }
});

Deno.test('unopted, unknown-version, rejected, and chat replies stay thin and unmarked', async () => {
  for (const responseView of [undefined, 'future-version']) {
    const fixture = fullViewFixture();
    const response = await fixture.post({ ...EMPTY_BUILD, responseView });
    assert.equal(response.status, 200);
    const reply = await response.json();
    assert.equal(reply.stateViewVersion, undefined);
    assert.equal(reply.state.publicState, undefined);
  }
  for (const body of [
    { intentType: 'BUILD_SUBMIT', payload: { builds: [] } },
    { intentType: 'ACTION', payload: { actionType: 'message', content: 'hello' } },
  ]) {
    const fixture = fullViewFixture();
    const response = await fixture.post(body);
    const reply = await response.json();
    assert.equal(reply.stateViewVersion, undefined);
    assert.equal(reply.state.publicState, undefined);
    assert.equal(reply.ok, body.intentType === 'ACTION');
  }
});

Deno.test('builder failure retains a committed thin HTTP 200 and cannot mutate the CAS candidate', async () => {
  const fixture = fullViewFixture(undefined, { buildView: () => { throw new Error('forced view failure'); } });
  const response = await fixture.post(EMPTY_BUILD);
  assert.equal(response.status, 200);
  const reply = await response.json();
  assert.equal(reply.ok, true);
  assert.equal(reply.stateViewVersion, undefined);
  assert.equal(fixture.persistence.gameWrites.length, 1);
  assert.equal(reply.state.stateRevision, fixture.persistence.gameWrites[0].stateRevision);
  assert.equal(fixture.persistence.gameWrites[0].players.some((p: any) => Object.hasOwn(p, 'isReady')), false);
});

Deno.test('CAS retry discards prebuilt views and projects the replacement candidate', async () => {
  const now = Date.now; Date.now = () => VIEW_NOW_MS;
  try {
    const revisions: number[] = [];
    const fixture = fullViewFixture(undefined, { buildView: args => {
      revisions.push(args.state.stateRevision);
      return buildGameStateView(args);
    } });
    let conflict = true;
    fixture.persistence.beforeGameWrite = () => {
      if (!conflict) return;
      conflict = false;
      const replacement = fullViewBuildState();
      replacement.stateRevision = 8;
      replacement.players[1].name = 'Concurrent update';
      fixture.persistence.store.set('game_full-view-game', replacement);
      return { status: 'conflict' };
    };
    const reply = await sameInstant(fixture, await fixture.post(EMPTY_BUILD));
    assert.deepEqual(revisions, [6, 9]);
    assert.equal(reply.state.players[1].name, 'Concurrent update');
    assert.equal(fixture.persistence.loads.filter(key => key.startsWith('game_history_')).length, 0);
  } finally { Date.now = now; }
});

Deno.test('all projection fixtures retain GET privacy in opted-in accepted replies', async () => {
  const now = Date.now; Date.now = () => VIEW_NOW_MS;
  try {
    for (const input of extractionFixtures.filter(input => input.viewer !== 'spec')) {
      const fixture = fullViewFixture(structuredClone(input.state));
      await sameInstant(fixture, await fixture.post({ intentType: 'CONTINUE_PHASE_HOLD' }, input.viewer), input.viewer);
    }
  } finally { Date.now = now; }
});
