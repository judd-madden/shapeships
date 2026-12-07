declare const Deno: { test(name: string, fn: () => void | Promise<void>): void };

import { expect } from 'vitest';
import {
  captureDrawingUndoFleetSnapshot,
  retainDrawingUndoFleetSnapshot,
} from '../../gameSession/drawingUndo';
import { deriveStableRenderOrder } from '../../gameSession/clienteffects/useFleetOrder';
import { orderFleetSummariesByRenderKey, reconcileFleetRenderKeys } from '../../gameSession/fleets';
import { evaluateProvisionalBuild } from '../../gameSession/provisionalBuild';
import type { BoardFleetSummary } from '../../gameSession/types';

const identityKey = 'game-a::player-a::4';
const ship = (shipDefId: string, index: number, chargesCurrent?: number) => ({
  instanceId: `${shipDefId}-${index}`, shipDefId,
  ...(chargesCurrent !== undefined ? { chargesCurrent } : {}),
});

function projection(myShips: ReturnType<typeof ship>[], draftCounts: Record<string, number>) {
  return evaluateProvisionalBuild({
    turnNumber: 4, myShips, nativeSpecies: 'human', draftCounts,
    buildEconomy: { ordinaryLinesAvailable: 10, joiningLinesAvailable: 10 },
    frigateSelectedTriggers: [5], quantumMysticSelectedNumbers: [], evolverChoicesByRowId: {},
  });
}

function originalFleet(semantic: BoardFleetSummary[]) {
  // Non-seed keys prove that restoring semantic stack names alone is insufficient.
  const fleet = semantic.map((row, index) => ({ ...row, renderKey: `original-slot-${index}` }));
  const order = fleet.map((row) => row.renderKey).reverse();
  return { fleet: orderFleetSummariesByRenderKey(fleet, order), order };
}

for (const defenderCount of [1, 2]) {
  Deno.test(`Drawing Undo restores original slots and keys for ${defenderCount === 1 ? 'fully' : 'partly'} consumed stacks`, () => {
    const ships = [
      ...Array.from({ length: defenderCount }, (_, index) => ship('DEF', index)),
      ship('FIG', 1), ship('ORB', 1),
    ];
    const empty = projection(ships, {});
    const original = originalFleet(empty.myFleetPreview);
    const snapshot = captureDrawingUndoFleetSnapshot(identityKey, original.fleet, original.order, true);
    const built = projection(ships, { FRI: 1 });
    expect(built.isValid).toBe(true);
    const draftFleet = reconcileFleetRenderKeys(built.myFleetPreview, original.fleet);
    const draftOrder = deriveStableRenderOrder(original.order, draftFleet.map((row) => row.renderKey));
    expect(draftFleet.some((row) => row.shipDefId === 'FRI')).toBe(true);

    const restoredFleet = reconcileFleetRenderKeys(empty.myFleetPreview, snapshot.renderedFleet);
    const restoredOrder = deriveStableRenderOrder(snapshot.renderOrder, restoredFleet.map((row) => row.renderKey));
    expect(restoredOrder).toEqual(original.order);
    expect(orderFleetSummariesByRenderKey(restoredFleet, restoredOrder)).toEqual(original.fleet);
    const fallbackFleet = reconcileFleetRenderKeys(empty.myFleetPreview, draftFleet);
    expect(deriveStableRenderOrder(draftOrder, fallbackFleet.map((row) => row.renderKey))).not.toEqual(original.order);

    // A second build/Undo cycle uses the refreshed empty snapshot without key drift.
    const refreshed = captureDrawingUndoFleetSnapshot(identityKey, restoredFleet, restoredOrder);
    const second = reconcileFleetRenderKeys(empty.myFleetPreview, refreshed.renderedFleet);
    expect(deriveStableRenderOrder(refreshed.renderOrder, second.map((row) => row.renderKey))).toEqual(original.order);
  });
}

Deno.test('Drawing Undo snapshot owns copies of fleet members, summaries, and order', () => {
  const original = originalFleet(projection([ship('DEF', 1), ship('FIG', 1)], {}).myFleetPreview);
  const snapshot = captureDrawingUndoFleetSnapshot(identityKey, original.fleet, original.order);
  const expected = structuredClone(snapshot);
  original.order.reverse();
  original.fleet[0].memberInstanceIds.push('later-member');
  original.fleet[0].count += 1;
  expect(snapshot).toEqual(expected);
});

Deno.test('Drawing Undo snapshot survives transient state but expires on identity or acceptance', () => {
  const original = originalFleet(projection([ship('DEF', 1)], {}).myFleetPreview);
  const snapshot = captureDrawingUndoFleetSnapshot(identityKey, original.fleet, original.order, true);
  expect(retainDrawingUndoFleetSnapshot(snapshot, identityKey, false)).toBe(snapshot);
  for (const nextKey of ['game-b::player-a::4', 'game-a::player-b::4', 'game-a::player-a::5']) {
    expect(retainDrawingUndoFleetSnapshot(snapshot, nextKey, false)).toBeNull();
  }
  // Both new acceptance and recovered acceptance supply this same accepted signal.
  expect(retainDrawingUndoFleetSnapshot(snapshot, identityKey, true)).toBeNull();
  expect(retainDrawingUndoFleetSnapshot(null, identityKey, false)).toBeNull();
});

Deno.test('Drawing Undo restores depleted Carrier metadata while preserving the prelude Fighter', () => {
  const ships = [ship('DEF', 1), ship('DEF', 2), ship('ORB', 1), ship('CAR', 1, 0), ship('FIG', 1)];
  const empty = projection(ships, {});
  const original = originalFleet(empty.myFleetPreview);
  const snapshot = captureDrawingUndoFleetSnapshot(identityKey, original.fleet, original.order, true);
  const built = projection(ships, { EAR: 1 });
  expect(built.isValid).toBe(true);
  expect(built.provisionalShipCountsById).toEqual({ FIG: 1, EAR: 1 });
  const restored = reconcileFleetRenderKeys(empty.myFleetPreview, snapshot.renderedFleet);
  const order = deriveStableRenderOrder(snapshot.renderOrder, restored.map((row) => row.renderKey));
  expect(orderFleetSummariesByRenderKey(restored, order)).toEqual(original.fleet);
  expect(restored.find((row) => row.shipDefId === 'CAR')).toMatchObject({ condition: 'charges_0', count: 1 });
  expect(restored.find((row) => row.shipDefId === 'FIG')?.memberInstanceIds).toEqual(['FIG-1']);
});

Deno.test('Drawing Undo leaves opponent state intact and preserves the later authoritative handoff', () => {
  const ships = [ship('DEF', 1), ship('FIG', 1), ship('ORB', 1)];
  const empty = projection(ships, {});
  const original = originalFleet(empty.myFleetPreview);
  const snapshot = captureDrawingUndoFleetSnapshot(identityKey, original.fleet, original.order, true);
  const opponent = originalFleet(projection([ship('DEF', 9)], {}).myFleetPreview);
  const beforeOpponent = structuredClone(opponent);
  const restored = reconcileFleetRenderKeys(empty.myFleetPreview, snapshot.renderedFleet);
  const restoredOrder = deriveStableRenderOrder(snapshot.renderOrder, restored.map((row) => row.renderKey));
  const rebuilt = reconcileFleetRenderKeys(projection(ships, { FRI: 1 }).myFleetPreview, restored);
  const rebuiltOrder = deriveStableRenderOrder(restoredOrder, rebuilt.map((row) => row.renderKey));
  const committedPreview = orderFleetSummariesByRenderKey(rebuilt, rebuiltOrder);
  const authoritative = projection([ship('FRI', 88), ship('ORB', 1)], {}).myFleetPreview;
  const handoff = reconcileFleetRenderKeys(authoritative, rebuilt, {
    previewToAuthoritativeHandoffFleet: committedPreview,
  });
  const handoffOrder = deriveStableRenderOrder(rebuiltOrder, handoff.map((row) => row.renderKey));
  expect(handoffOrder).toEqual(rebuiltOrder);
  expect(handoff.find((row) => row.shipDefId === 'FRI')?.renderKey)
    .toBe(rebuilt.find((row) => row.shipDefId === 'FRI')?.renderKey);
  expect(opponent).toEqual(beforeOpponent);
});
