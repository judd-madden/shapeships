import { describe, expect, it } from 'vitest';
import {
  captureSubmittedBattleTargets, matchSubmittedBattleTargets, projectSubmittedBattleTargeting,
  reduceSubmittedBattleTargets, type SubmittedBattleTargetIdentity,
} from '../../gameSession/submittedBattleTargets';
import { projectExactTargetFleetPresentation } from '../../gameSession/fleetPresentation';
import type { BoardFleetSummary } from '../../gameSession/types';

const identity: SubmittedBattleTargetIdentity = {
  gameId: 'g', participantId: 'p1', sessionId: 'p1', phaseInstanceKey: '3::battle.charge_declaration', isPlayer: true,
};
const stack = (ids: string[], key = 'DEF'): BoardFleetSummary => ({ shipDefId: 'DEF', stackKey: key,
  renderKey: 'render_' + key, count: ids.length, memberInstanceIds: ids, currentCharges: null, caption: null });
const selected = { isSelected: true, isTargetable: true, isHovered: true, selectedTone: 'red' as const };
function capture() {
  return captureSubmittedBattleTargets({ id: 1, identity, isCurrent: () => true,
    allocatedTargetIdsBySourceInstanceId: { equ: ['own', 'victim'] },
    exactTargets: [{ instanceId: 'own', side: 'my', selectedTone: 'red', previewShipDefId: 'EQU' },
      { instanceId: 'victim', side: 'opponent', selectedTone: 'red', previewShipDefId: 'EQU' }],
    fleet: { my: [stack(['own'])], opponent: [stack(['victim', 'safe'])] },
    targeting: { activeSourceInstanceId: 'equ', targetStatesBySide: { my: { DEF: selected }, opponent: { DEF: selected } },
      previewShipDefIdBySide: { my: { DEF: 'EQU' }, opponent: { DEF: 'EQU' } } },
  })!;
}
function state(actions: any[] = [], staged?: Record<string, any>, ready = false) {
  return { gameId: 'g', stateRevision: 2, requester: { playerId: 'p1', availableActions: actions },
    publicState: { phaseReadiness: [{ playerId: 'p1', isReady: ready }] },
    gameData: { turnData: { pendingFirstStrikeSelectionsByPlayerId: { p1: staged } } } };
}
const offered = [{ kind: 'paired_destroy_target', actionId: 'EQU#0', shipDefId: 'EQU', sourceInstanceId: 'equ',
  choices: [{ choiceId: 'destroy' }], validOwnTargets: [{ instanceId: 'own' }], validOpponentTargets: [{ instanceId: 'victim' }] }];

describe('submitted battle target lifetime', () => {
  it('copies the click snapshot and sanitizes selected states', () => {
    const original = capture();
    expect(original.sourceInstanceIds).toEqual(['equ']);
    expect(original.identity).not.toBe(identity);
    expect(original.selectedStatesByInstanceId.my.own).toEqual({
      isSelected: true, isHovered: false, isTargetable: false, selectedTone: 'red',
    });
  });
  it.each(['phase', 'game', 'participant', 'session', 'spectator', 'scope'])('releases on %s change during render', kind => {
    const current = capture(), next = { ...identity };
    if (kind === 'phase') next.phaseInstanceKey = '3::battle.end_of_turn_resolution';
    if (kind === 'game') next.gameId = 'other';
    if (kind === 'participant') next.participantId = 'p2';
    if (kind === 'session') next.sessionId = 'other';
    if (kind === 'spectator') next.isPlayer = false;
    if (kind === 'scope') current.isCurrent = () => false;
    expect(matchSubmittedBattleTargets(current, next, state(), null)).toBeNull();
  });
  it('does not capture a spectator', () => {
    const current = capture();
    expect(captureSubmittedBattleTargets({ ...current, identity: { ...identity, isPlayer: false },
      allocatedTargetIdsBySourceInstanceId: { equ: ['victim'] }, fleet: { my: [], opponent: [] },
      targeting: { activeSourceInstanceId: null, targetStatesBySide: { my: {}, opponent: {} },
        previewShipDefIdBySide: { my: {}, opponent: {} } } })).toBeNull();
  });
  it('keeps empty actions throughout the multiplayer wait', () => {
    const current = reduceSubmittedBattleTargets(capture(), { type: 'status', id: 1, status: 'accepted', requestSeq: 2 })!;
    const view = state();
    expect(matchSubmittedBattleTargets(current, identity, view, { requestSeq: 4, state: view })).toBe(current);
  });
  it.each(['rejected', 'not_attempted'] as const)('releases a fresh %s batch', status => {
    expect(reduceSubmittedBattleTargets(capture(), { type: 'status', id: 1, status, requestSeq: 2 })).toBeNull();
  });
  it('releases a pre-send abort on settlement', () => {
    expect(reduceSubmittedBattleTargets(capture(), { type: 'settled', id: 1 })).toBeNull();
  });
  it('preserves accepted targets through READY failure, retry and late rejection', () => {
    let current = reduceSubmittedBattleTargets(capture(), { type: 'status', id: 1, status: 'accepted', requestSeq: 2 })!;
    for (const status of ['uncertain', 'not_attempted', 'rejected'] as const) {
      expect(reduceSubmittedBattleTargets(current, { type: 'status', id: 1, status, requestSeq: 3 })).toBe(current);
    }
    current = reduceSubmittedBattleTargets(current, { type: 'settled', id: 1 })!;
    const next = reduceSubmittedBattleTargets(current, { type: 'begin', id: 1 })!;
    expect(next.exactTargets).toBe(current.exactTargets);
    expect(next.status).toBe('accepted');
  });
  it('requires a later accepted recovery read and flow settlement before editing', () => {
    const uncertain = reduceSubmittedBattleTargets(capture(), { type: 'status', id: 1, status: 'uncertain', requestSeq: 5 })!;
    const view = state(offered), read = { requestSeq: 6, state: view };
    expect(matchSubmittedBattleTargets(uncertain, identity, view, read)).toBe(uncertain);
    const settled = reduceSubmittedBattleTargets(uncertain, { type: 'settled', id: 1 })!;
    expect(matchSubmittedBattleTargets(settled, identity, view, null)).toBe(settled);
    expect(matchSubmittedBattleTargets(settled, identity, view, { ...read, requestSeq: 5 })).toBe(settled);
    expect(matchSubmittedBattleTargets(settled, identity, state(offered), read)).toBe(settled);
    expect(matchSubmittedBattleTargets(settled, identity, view, read)).toBeNull();
  });
  it.each(['empty actions', 'ready', 'staged first strike', 'different source'])('keeps uncertain targets with %s', kind => {
    let current = reduceSubmittedBattleTargets(capture(), { type: 'status', id: 1, status: 'uncertain', requestSeq: 5 })!;
    current = reduceSubmittedBattleTargets(current, { type: 'settled', id: 1 })!;
    const nextIdentity = { ...identity };
    let view = state();
    if (kind === 'ready') view = state(offered, undefined, true);
    if (kind === 'staged first strike') {
      nextIdentity.phaseInstanceKey = '3::battle.first_strike'; current.identity = nextIdentity;
      view = state([{ ...offered[0], kind: 'destroy_target', shipDefId: 'GUA' }], { equ: { targetInstanceId: 'victim' } });
    }
    if (kind === 'different source') view = state([{ ...offered[0], sourceInstanceId: 'other' }]);
    expect(matchSubmittedBattleTargets(current, nextIdentity, view, { requestSeq: 6, state: view })).toBe(current);
  });
});

describe('capture equality and frozen projection', () => {
  it('returns the same object for repeated lifecycle events and equivalent captures', () => {
    const original = capture();
    expect(reduceSubmittedBattleTargets(original, { type: 'capture', capture: { ...original,
      exactTargets: original.exactTargets.map(entry => ({ ...entry })) } })).toBe(original);
    let current = reduceSubmittedBattleTargets(original, { type: 'status', id: 1, status: 'started', requestSeq: 1 })!;
    expect(reduceSubmittedBattleTargets(current, { type: 'status', id: 1, status: 'started', requestSeq: 1 })).toBe(current);
    current = reduceSubmittedBattleTargets(current, { type: 'status', id: 1, status: 'uncertain', requestSeq: 2 })!;
    expect(reduceSubmittedBattleTargets(current, { type: 'status', id: 1, status: 'uncertain', requestSeq: 9 })).toBe(current);
    expect(current.uncertainAfterRequestSeq).toBe(2);
    current = reduceSubmittedBattleTargets(current, { type: 'settled', id: 1 })!;
    expect(reduceSubmittedBattleTargets(current, { type: 'settled', id: 1 })).toBe(current);
    expect(reduceSubmittedBattleTargets(current, { type: 'release', id: 99 })).toBe(current);
    expect(reduceSubmittedBattleTargets(null, { type: 'release', id: 1 })).toBeNull();
  });
  it.each(['EQU', 'DOM'] as const)('%s keeps exact cells, tone and preview without live actions', power => {
    const current = capture();
    if (power === 'DOM') {
      current.exactTargets = [{ instanceId: 'victim', side: 'opponent', selectedTone: 'purple', previewShipDefId: 'DOM' }];
      current.selectedStatesByInstanceId.opponent.victim.selectedTone = 'purple';
    }
    const fleet = { my: [stack(['own'], 'new-own-key')], opponent: [stack(['victim', 'safe'])] };
    const targeting = projectSubmittedBattleTargeting(current, fleet);
    expect(targeting.activeSourceInstanceId).toBeNull();
    for (const side of ['my', 'opponent'] as const) {
      const projection = projectExactTargetFleetPresentation({ side, fleet: fleet[side], renderOrder: fleet[side].map(s => s.renderKey),
        exactTargets: current.exactTargets, targetStatesByStackKey: targeting.targetStatesBySide[side],
        previewShipDefIdByStackKey: targeting.previewShipDefIdBySide[side] });
      for (const entry of current.exactTargets.filter(entry => entry.side === side)) {
        const cell = projection.fleet.find(ship => ship.memberInstanceIds.includes(entry.instanceId))!;
        expect(cell.count).toBe(1);
        expect(projection.targetStatesByStackKey[cell.stackKey]).toEqual({
          isSelected: true, isTargetable: false, isHovered: false, selectedTone: power === 'DOM' ? 'purple' : 'red',
        });
        expect(projection.previewShipDefIdByStackKey[cell.stackKey]).toBe(power);
        if (side === 'opponent') expect(cell.renderKey).toBe('presentation__target__render_victim');
      }
    }
  });
});
