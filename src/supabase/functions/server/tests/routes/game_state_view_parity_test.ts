import assert from 'node:assert/strict';
import { Hono } from 'npm:hono';
import { buildGameStateView, registerGameRoutes } from '../../routes/game_routes.ts';
import { extractionFixtures } from './game_state_view_parity_fixtures.ts';
import { syncPhaseFields } from '../../engine/phase/syncPhaseFields.ts';
import { accrueClocks } from '../../engine/clock/clock.ts';
import { normalizeAncientGameState } from '../../engine/state/ancientState.ts';
import { ensureStateRevision } from '../../routes/state_revision.ts';

Deno.test('25.1b extraction fixtures preserve serialized GET views and immutable inputs', async () => {
  const originalNow = Date.now;
  const refreshed = [];
  const printFixtures = Deno.env.get('PHASE25_PRINT_VIEW_FIXTURES') === '1';
  try {
    for (const fixture of extractionFixtures) {
      Date.now = () => fixture.nowMs;
      const original = structuredClone(fixture.state);
      const app = new Hono();
      let maintained: any;
      const persistence: any = {
        load: async () => ({ status: 'found', value: structuredClone(fixture.state) }),
        conditionalUpdate: () => { throw new Error('Unexpected fixture write'); },
        insertIfMissing: () => { throw new Error('Unexpected fixture write'); },
      };
      registerGameRoutes(app, async () => undefined, async () => {}, async () => ({ sessionId: fixture.viewer }), () => 'unused', persistence);
      const response = await app.request(`/make-server-825e19ab/game-state/${fixture.state.gameId}`);
      assert.equal(response.status, 200, fixture.name);
      const json = await response.text();
      refreshed.push({ ...fixture, json });
      if (!printFixtures) assert.equal(json, fixture.json, fixture.name);
      maintained = normalizeAncientGameState(accrueClocks(syncPhaseFields(
        ensureStateRevision(structuredClone(fixture.state))), fixture.nowMs)).state;
      const beforeProjection = structuredClone(maintained);
      const freeze = (value: any): any => {
        if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
        return value;
      };
      freeze(maintained);
      const view = buildGameStateView({ state: maintained, requestingPlayerId: fixture.viewer,
        participant: maintained.players.find((p: any) => p.id === fixture.viewer), nowMs: fixture.nowMs });
      assert.equal(JSON.stringify(view), json, fixture.name);
      assert.deepEqual(maintained, beforeProjection);
      assert.deepEqual(fixture.state, original);
    }
    if (printFixtures) console.log('EXTRACTED_FIXTURES', JSON.stringify(refreshed, null, 2));
  } finally { Date.now = originalNow; }
});
