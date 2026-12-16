import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { accrueClocks, applyIncrementForTurn } from '../../../engine/clock/clock.ts';
import { latchClockAllowance } from '../../../engine/clock/clockAllowance.ts';

function fixture(): any {
  return { status: 'active', turnNumber: 1,
    players: ['p1', 'p2'].map(id => ({ id, role: 'player', faction: 'human' })),
    gameData: { turnNumber: 1, phaseReadiness: [], pendingDrawOffer: { playerId: 'p1' },
      clock: { timeControl: { baseMs: 60_000, incrementMs: 3_000 },
        remainingMsByPlayerId: { p1: 10_000, p2: 20_000 }, lastUpdateAtMs: 1_000,
        incrementAppliedTurnByPlayerId: {} } }, actions: [] };
}
function legacyCase(index: number, metadata: number): any {
  const state = fixture();
  if (index === 1) state.gameData.phaseReadiness = [{ playerId: 'p1', isReady: true }];
  if (index === 2) state.gameData.clock.remainingMsByPlayerId = { p1: 500, p2: 800 };
  if (index === 3) state.gameData.clock.remainingMsByPlayerId = { p1: 500, p2: 500 };
  if (index === 4) state.turnNumber = state.gameData.turnNumber = 0;
  if (index === 5) state.status = 'finished';
  if (index === 7) delete state.gameData.clock.lastUpdateAtMs;
  if (metadata > 0) state.gameData.clock.presentationModeByPlayerId = { p1: 'fast' };
  if (metadata === 2) state.gameData.clock.allowance = { turnNumber: 99, releasedAtMs: 1_000,
    modeByPlayerId: { p1: 'fast' }, chargeStartsAtMsByPlayerId: { p1: 999_999, p2: 999_999 } };
  if (index === 8) delete state.gameData.clock;
  return state;
}

// Serialized outputs captured from the untouched pre-25.4 clock implementation.
const legacyHashes = [
  [
    "77d0cec94d376d39313eef25569f87e229d7b4b7f9272228ec8e7add641b3bee",
    "3829f96a26cc505cc841e261511e1aa3fd3f64d3a819b9bbc69fec6cb841116c",
    "a00007505fb7e8f1a2ecc341ec4af732634713b81a6997b151e0ab6360ccf258"
  ],
  [
    "c74d69b6654ffcaf1b2dfef9109b3eb24fdd856b544c406cb9ec70eda29628b7",
    "9f4b33dee4bd1da287a2c124262ecdb897d3e4d78b019eda14b1da893d4e938e",
    "9810da89e183f1e4c8dd7c40e22b650b197bec8f2f75dd513796c57cd5bdcecc"
  ],
  [
    "5ba4c2d25ce55121c7ea64371354c01a17f8d645cf657b35ce3296ce1b3a4830",
    "67c5079d4545540d8de1a84095060b3633b9efce176a630df1cffc09bdd726f4",
    "4ae13e8f905b6d5e828043f86a46c4bc8db2aa3596b410f8db53f63b5680542b"
  ],
  [
    "9ed9eaf7d288a449f5ae835b6de7863104fb49880ae29abe5c35d4f2d8dab3f1",
    "7f00de408e4f2e80653820a738f411dca686cc4bc2d65ae76c7bde7124478cd9",
    "7a5b934cc773f48ac0adcabe722eab733b0d1cf87c0194a76f313c166b6c6c08"
  ],
  [
    "094eccff689ac3c12043104de6f87dbf2abde73b6e63ae972df809e7d54fb5d4",
    "5de8f0559f937d59c56a5e30b9bcf7ea34d7b017e407f7cc9f2d347046a0a323",
    "a7cec89ca08cffc82f94001a403a760c46eb8d035872d4310ac07be0b224fc62"
  ],
  [
    "55262632fb96cef0087e2f2f13a707ef74b7262de33e17f459ef83b2b3bcca4f",
    "8fe92ce5dd8bee46c16b288474f769a702fe6df660a2e2d52a39f0084c83ecaf",
    "c8a5e4e103d218490858579e3b532ac2f971a01146597f22170687ac186efd2e"
  ],
  [
    "4aa912c5877d8244320d65c179295502a19255df5ad71c33842a8e0606707a15",
    "ee75e362f92f26e15f99060977053e0fd96fcfcc2e8986b2e61a770b0a8a5511",
    "1f719740c2b3675f81ad7729d3c4f617034b258f8e00d66de279b5fa354913d3"
  ],
  [
    "78a9a2427d5a28a23cef6e79496c08cf21f56bcf3b213e500bc9ec974fff377d",
    "bd2ffc58eb6410e0fb1c65398d8546fd31e7829769bd3a32d692047a57763cd4",
    "7624fb331f13f76861ad0e39f5be7166d1b3f41b96e3ae5b37ec3f780ba823e5"
  ],
  [
    "4e1be5fb185a78c062ef94fda8fbaf1eb81273409ca5371157a3fb554ebc57df",
    "4e1be5fb185a78c062ef94fda8fbaf1eb81273409ca5371157a3fb554ebc57df",
    "4e1be5fb185a78c062ef94fda8fbaf1eb81273409ca5371157a3fb554ebc57df"
  ]
];
for (let index = 0; index < legacyHashes.length; index++) {
  Deno.test('legacy serialized clock parity, scenario ' + index, () => {
    for (let metadata = 0; metadata < 3; metadata++) {
      const input = legacyCase(index, metadata), before = structuredClone(input);
      const result = accrueClocks(input, index === 6 ? 900 : 2_500);
      assert.equal(createHash('sha256').update(JSON.stringify(result)).digest('hex'), legacyHashes[index][metadata]);
      assert.deepEqual(input, before);
    }
  });
}

Deno.test('grace holds until each boundary and repeated accrual charges only overlap', () => {
  const state = fixture(); state.gameData.clock.presentationModeByPlayerId = { p2: 'fast' };
  const released = latchClockAllowance(state, 1_000), original = structuredClone(released);
  const before = accrueClocks(released, 3_000);
  assert.deepEqual(before.gameData.clock.remainingMsByPlayerId, { p1: 10_000, p2: 20_000 });
  assert.equal(before.gameData.clock.lastUpdateAtMs, 3_000);
  const during = accrueClocks(before, 4_000);
  assert.deepEqual(during.gameData.clock.remainingMsByPlayerId, { p1: 10_000, p2: 19_400 });
  const after = accrueClocks(during, 7_000);
  assert.deepEqual(after.gameData.clock.remainingMsByPlayerId, { p1: 9_000, p2: 16_400 });
  assert.deepEqual(accrueClocks(after, 7_000), after);
  assert.deepEqual(released, original);
});

Deno.test('ready players stay flat and their time is not charged when they resume', () => {
  const state = latchClockAllowance(fixture(), 1_000);
  state.gameData.phaseReadiness = [{ playerId: 'p1', isReady: true }];
  const ready = accrueClocks(state, 8_000);
  assert.deepEqual(ready.gameData.clock.remainingMsByPlayerId, { p1: 10_000, p2: 18_000 });
  ready.gameData.phaseReadiness = [];
  assert.deepEqual(accrueClocks(ready, 9_000).gameData.clock.remainingMsByPlayerId, { p1: 9_000, p2: 17_000 });
});

for (const remaining of [0, 1, 100]) {
  Deno.test('no timeout inside grace with remaining ' + remaining, () => {
    const state = fixture(); state.gameData.clock.remainingMsByPlayerId.p1 = remaining;
    const released = latchClockAllowance(state, 1_000);
    assert.equal(accrueClocks(released, 5_999).status, 'active');
    const terminal = accrueClocks(released, 6_000 + remaining);
    assert.equal(terminal.status, 'finished'); assert.equal(terminal.timeoutLoserId, 'p1');
    assert.equal(terminal.gameData.clock.lastUpdateAtMs, 6_000 + remaining);
  });
}

Deno.test('absolute deadlines beat minimum remaining and accrue everyone to the terminal instant', () => {
  const state = fixture(); state.gameData.clock.presentationModeByPlayerId = { p2: 'fast' };
  state.gameData.clock.remainingMsByPlayerId = { p1: 1_000, p2: 3_100 };
  const terminal = accrueClocks(latchClockAllowance(state, 1_000), 20_000);
  assert.equal(terminal.timeoutLoserId, 'p2'); assert.equal(terminal.winnerPlayerId, 'p1');
  assert.equal(terminal.gameData.clock.lastUpdateAtMs, 6_500);
  assert.deepEqual(terminal.gameData.clock.remainingMsByPlayerId, { p1: 500, p2: 0 });
  assert.equal(terminal.actions.at(-1).timestamp, new Date(6_500).toISOString());
  assert.equal(terminal.gameData.pendingDrawOffer, null);
  assert.equal(accrueClocks(terminal, 99_000), terminal);
});

Deno.test('equal absolute deadlines draw despite different balances and grace', () => {
  const state = fixture(); state.gameData.clock.presentationModeByPlayerId = { p2: 'fast' };
  state.gameData.clock.remainingMsByPlayerId = { p1: 1_000, p2: 3_600 };
  const terminal = accrueClocks(latchClockAllowance(state, 1_000), 8_000);
  assert.equal(terminal.resultReason, 'timeout_draw'); assert.equal(terminal.winnerPlayerId, null);
  assert.equal(terminal.gameData.clock.lastUpdateAtMs, 7_000);
  assert.deepEqual(terminal.gameData.clock.remainingMsByPlayerId, { p1: 0, p2: 0 });
});

Deno.test('a missing player boundary charges normally and once-only increments preserve the latch', () => {
  const state = latchClockAllowance(fixture(), 1_000);
  delete state.gameData.clock.allowance.chargeStartsAtMsByPlayerId.p2;
  assert.equal(accrueClocks(state, 2_000).gameData.clock.remainingMsByPlayerId.p2, 19_000);
  const incremented = applyIncrementForTurn(state, 2);
  assert.deepEqual(applyIncrementForTurn(incremented, 2), incremented);
  assert.deepEqual(incremented.gameData.clock.allowance, state.gameData.clock.allowance);
  assert.deepEqual(incremented.gameData.clock.remainingMsByPlayerId, { p1: 13_000, p2: 23_000 });
});

Deno.test('not-live intro gating updates the anchor without replacing allowance', () => {
  const state = latchClockAllowance(fixture(), 1_000);
  state.missionChallengeAssignment = { introPending: true };
  const paused = accrueClocks(state, 10_000);
  assert.deepEqual(paused.gameData.clock.remainingMsByPlayerId, state.gameData.clock.remainingMsByPlayerId);
  assert.equal(paused.gameData.clock.lastUpdateAtMs, 10_000);
  assert.deepEqual(paused.gameData.clock.allowance, state.gameData.clock.allowance);
});
