import assert from 'node:assert/strict';
import { accrueClocks } from '../../../engine/clock/clock.ts';
import {
  CLOCK_NETWORK_MARGIN_MS, CLOCK_PRESENTATION_MS_BY_MODE, getCurrentClockAllowance,
  latchClockAllowance, parsePresentationMode, projectClockChargeStarts, stripClockAllowanceMetadata,
} from '../../../engine/clock/clockAllowance.ts';
import { advancePhaseCore } from '../../../engine/phase/advancePhase.ts';

function fixture(): any {
  return { status: 'active', turnNumber: 1,
    players: ['p1', 'p2'].map(id => ({ id, role: 'player', faction: 'human' })),
    gameData: { turnNumber: 1, currentPhase: 'build', currentSubPhase: 'drawing', phaseReadiness: [],
      clock: { timeControl: { baseMs: 60_000, incrementMs: 3_000 },
        remainingMsByPlayerId: { p1: 60_000, p2: 60_000 }, lastUpdateAtMs: 1_000,
        incrementAppliedTurnByPlayerId: {}, presentationModeByPlayerId: { p2: 'fast' } } } };
}

Deno.test('allowance pins server values, caps presentation and ignores invalid declarations', () => {
  assert.deepEqual(CLOCK_PRESENTATION_MS_BY_MODE, { normal: 4_000, fast: 1_400 });
  assert.equal(CLOCK_NETWORK_MARGIN_MS, 1_000);
  for (const invalid of [undefined, null, 10_000, 'FAST', {}, ['normal']]) {
    assert.equal(parsePresentationMode(invalid), undefined);
    const state = fixture(); state.gameData.clock.presentationModeByPlayerId.p1 = invalid;
    assert.equal(latchClockAllowance(state, 1_000).gameData.clock.allowance.chargeStartsAtMsByPlayerId.p1, 6_000);
  }
  const state = latchClockAllowance(fixture(), 1_000);
  assert.deepEqual(state.gameData.clock.allowance, { turnNumber: 1, releasedAtMs: 1_000,
    modeByPlayerId: { p1: 'normal', p2: 'fast' }, chargeStartsAtMsByPlayerId: { p1: 6_000, p2: 3_400 } });
  for (const boundary of Object.values(state.gameData.clock.allowance.chargeStartsAtMsByPlayerId) as number[]) {
    assert.ok(boundary <= 1_000 + CLOCK_PRESENTATION_MS_BY_MODE.normal + CLOCK_NETWORK_MARGIN_MS);
  }
});

Deno.test('bots start charging at release and spectators have no allowance', () => {
  const state = fixture(); state.controllersByPlayerId = { p2: { kind: 'bot' } };
  state.players.push({ id: 'spec', role: 'spectator' });
  state.gameData.clock.presentationModeByPlayerId.spec = 'normal';
  const allowance = latchClockAllowance(state, 2_000).gameData.clock.allowance;
  assert.deepEqual(allowance.chargeStartsAtMsByPlayerId, { p1: 7_000, p2: 2_000 });
  assert.deepEqual(allowance.modeByPlayerId, { p1: 'normal' });
});

Deno.test('setup release and turn bump latch the supplied request instant and apply increment once', () => {
  const state = fixture(); state.turnNumber = state.gameData.turnNumber = 0;
  state.gameData.currentPhase = 'setup'; state.gameData.currentSubPhase = 'species_selection';
  const first = advancePhaseCore(state, 12_345);
  assert.equal(first.ok, true);
  assert.equal(first.state.gameData!.clock.allowance.releasedAtMs, 12_345);
  assert.equal(first.state.gameData!.clock.allowance.turnNumber, 1);
  assert.deepEqual(first.state.gameData!.clock.remainingMsByPlayerId, { p1: 60_000, p2: 60_000 });
  const terminal = { ...first.state, gameData: { ...first.state.gameData,
    currentPhase: 'battle', currentSubPhase: 'end_of_turn_resolution' } };
  const second = advancePhaseCore(terminal, 20_000);
  assert.equal(second.ok, true);
  assert.equal(second.state.gameData!.clock.allowance.turnNumber, 2);
  assert.equal(second.state.gameData!.clock.allowance.releasedAtMs, 20_000);
  assert.deepEqual(second.state.gameData!.clock.remainingMsByPlayerId, { p1: 63_000, p2: 63_000 });
  assert.deepEqual(second.state.gameData!.phaseReadiness, []);
});

Deno.test('latches remain independent of later declarations, repeated reads and accrual', () => {
  const original = fixture(); const before = structuredClone(original);
  const released = latchClockAllowance(original, 1_000);
  assert.deepEqual(original, before);
  const allowance = structuredClone(released.gameData.clock.allowance);
  released.gameData.clock.presentationModeByPlayerId.p1 = 'fast';
  assert.equal(latchClockAllowance(released, 5_000), released);
  const accrued = accrueClocks(accrueClocks(released, 2_000), 4_000);
  projectClockChargeStarts(accrued); stripClockAllowanceMetadata(accrued);
  assert.deepEqual(accrued.gameData.clock.allowance, allowance);
  const next = latchClockAllowance({ ...accrued, turnNumber: 2,
    gameData: { ...accrued.gameData, turnNumber: 2 } }, 8_000);
  assert.equal(next.gameData.clock.allowance.chargeStartsAtMsByPlayerId.p1, 10_400);
});

Deno.test('untimed games never acquire grace and stale latches are not projected', () => {
  const untimed = fixture(); delete untimed.gameData.clock;
  assert.equal(latchClockAllowance(untimed, 1_000), untimed);
  const stale = latchClockAllowance(fixture(), 1_000); stale.turnNumber = 2;
  assert.equal(getCurrentClockAllowance(stale), undefined);
  assert.deepEqual(projectClockChargeStarts(stale), {});
});

Deno.test('responses strip internal modes and latch while preserving a copied public boundary', () => {
  const state = latchClockAllowance(fixture(), 1_000); const before = structuredClone(state);
  const projected = stripClockAllowanceMetadata(state);
  assert.equal(Object.hasOwn(projected.gameData.clock, 'presentationModeByPlayerId'), false);
  assert.equal(Object.hasOwn(projected.gameData.clock, 'allowance'), false);
  assert.deepEqual(projected.gameData.clock.chargeStartsAtMsByPlayerId, { p1: 6_000, p2: 3_400 });
  projected.gameData.clock.chargeStartsAtMsByPlayerId.p1 = 0;
  assert.deepEqual(state, before);
});
