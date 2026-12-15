import assert from 'node:assert/strict';
import { buildGameStateView } from '../../routes/game_routes.ts';
import { extractionFixtures } from './game_state_view_parity_fixtures.ts';
import { EMPTY_BUILD, fullViewAncientChargeCase, fullViewBuildState, fullViewFixture, VIEW_NOW_MS } from './intent_full_view_fixture.ts';

function summary(values: number[]) {
  const ordered = [...values].sort((a, b) => a - b);
  return { medianMs: ordered[Math.ceil(ordered.length * .5) - 1], p95Ms: ordered[Math.ceil(ordered.length * .95) - 1] };
}

Deno.test('25.1b offline intent view timing and serialized response sizes', async () => {
  const originalNow = Date.now, originalFetch = globalThis.fetch;
  Date.now = () => VIEW_NOW_MS + 100;
  globalThis.fetch = () => { throw new Error('Unexpected benchmark network access'); };
  try {
    const prepare = fullViewFixture(fullViewBuildState(true));
    const built = await prepare.post(EMPTY_BUILD);
    assert.equal(built.status, 200);
    const reveal = structuredClone(prepare.persistence.store.get('game_full-view-game'));
    Date.now = () => VIEW_NOW_MS + 200;
    const cases = [
      { name: 'bot BUILD empty', state: fullViewBuildState(true), body: EMPTY_BUILD, viewer: 'p1' },
      { name: 'bot BUILD Carrier', state: fullViewBuildState(true, true), body: EMPTY_BUILD, viewer: 'p1' },
      { name: 'finalising CONTINUE', state: reveal, body: { intentType: 'CONTINUE_PHASE_HOLD' }, viewer: 'p1' },
      { name: 'accepted Ancient charge', ...fullViewAncientChargeCase(), viewer: 'p2' },
      { name: '27-ship Reveal', state: extractionFixtures.find(f => f.name === '27-ship-reveal-p2')!.state,
        body: { intentType: 'CONTINUE_PHASE_HOLD' }, viewer: 'p2' },
    ];
    const results = [];
    for (const sample of cases) {
      const viewMs: number[] = [], fullMs: number[] = [], thinMs: number[] = [];
      let fullBytes = 0, pairBytes = 0;
      for (const optedIn of [false, true]) {
        const fixture = fullViewFixture(sample.state, { buildView: args => {
          const started = performance.now();
          const view = buildGameStateView(args);
          viewMs.push(performance.now() - started);
          return view;
        } });
        for (let index = -25; index < 200; index++) {
          fixture.persistence.store.clear();
          fixture.persistence.store.set(`game_${sample.state.gameId}`, structuredClone(sample.state));
          const start = performance.now();
          const response = await fixture.post({ ...sample.body, responseView: optedIn ? 'full-v1' : undefined }, sample.viewer);
          assert.equal(response.status, 200, sample.name);
          const body = await response.arrayBuffer();
          const elapsed = performance.now() - start;
          if (index >= 0) (optedIn ? fullMs : thinMs).push(elapsed);
          else if (optedIn) viewMs.length = 0;
          if (index === 199) {
            if (optedIn) fullBytes = body.byteLength;
            else pairBytes = body.byteLength + (await (await fixture.get(sample.viewer)).arrayBuffer()).byteLength;
          }
        }
      }
      assert.equal(viewMs.length, 200);
      const view = summary(viewMs);
      results.push({ fixture: sample.name, samples: 200, builder: view,
        fullIntent: summary(fullMs), thinIntent: summary(thinMs), oldPairBytes: pairBytes, fullReplyBytes: fullBytes,
        over30Ms: view.p95Ms > 30 });
    }
    console.log('PHASE25_VIEW_MEASUREMENTS', JSON.stringify({ runtime: Deno.version, results }));
  } finally { Date.now = originalNow; globalThis.fetch = originalFetch; }
});
