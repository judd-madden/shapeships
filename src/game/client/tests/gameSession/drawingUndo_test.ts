declare const Deno: { test(name: string, fn: () => void | Promise<void>): void };

import { expect } from 'vitest';
import {
  canEditDrawingDraftNow,
  canUndoDrawingActions,
  createEmptyDrawingDraft,
  getDrawingUndoReset,
  isDrawingSubmitInFlight,
  updateDrawingSubmissionMirror,
  type DrawingDraftReset,
  type DrawingSubmissionKind,
  type DrawingSubmitInFlightInput,
  type DrawingUndoAvailabilityInput,
} from '../../gameSession/drawingUndo';
import { getCanonicalDraftFingerprint } from '../../gameSession/currentTurnPreview';
import { makeCanonicalBuildPayload } from '../../gameSession/intents';
import {
  addShipToBuildDraft,
  evaluateProvisionalBuild,
  getDraftPreviewFrigateRowIds,
  getDraftPreviewQuantumMysticRowIds,
} from '../../gameSession/provisionalBuild';

function availability(overrides: Partial<DrawingUndoAvailabilityInput> = {}): DrawingUndoAvailabilityInput {
  return {
    isParticipantPlayer: true,
    isFinished: false,
    phaseKey: 'build.drawing',
    drawingStageKind: 'normal',
    canEditCurrentDrawingBuild: true,
    readySendingNow: false,
    buildSubmissionKind: 'idle',
    normalDrawingInteractionHeld: false,
    resumeSyncLocked: false,
    healthResolutionPresentationActive: false,
    draftCounts: { DEF: 1 },
    evolverChoicesByRowId: {},
    ...overrides,
  };
}

function submitInFlight(overrides: Partial<DrawingSubmitInFlightInput> = {}): DrawingSubmitInFlightInput {
  return {
    ...availability(),
    buildSubmittedForTurn: false,
    ...overrides,
  };
}

Deno.test('Drawing submit is not in flight while idle and not sending', () => {
  expect(isDrawingSubmitInFlight(submitInFlight())).toBe(false);
});

Deno.test('Drawing submit is in flight while READY is sending', () => {
  expect(isDrawingSubmitInFlight(submitInFlight({ readySendingNow: true }))).toBe(true);
});

for (const buildSubmissionKind of ['submission_pending', 'uncertain', 'accepted', 'accepted_stored'] as const) {
  Deno.test('Drawing submit is in flight with submission ' + buildSubmissionKind, () => {
    expect(isDrawingSubmitInFlight(submitInFlight({ buildSubmissionKind }))).toBe(true);
  });
}

Deno.test('Drawing submit stays in flight with an idle runtime and the local submitted lock', () => {
  expect(isDrawingSubmitInFlight(submitInFlight({ buildSubmittedForTurn: true }))).toBe(true);
});

for (const drawingStageKind of ['submitted', 'prelude', 'blocked', 'passive'] as const) {
  Deno.test('Drawing submit is not in flight at stage ' + drawingStageKind, () => {
    for (const signal of [
      { readySendingNow: true },
      { buildSubmissionKind: 'uncertain' as const },
      { buildSubmittedForTurn: true },
    ]) {
      expect(isDrawingSubmitInFlight(submitInFlight({ drawingStageKind, ...signal }))).toBe(false);
    }
  });
}

const excludedSubmitCases: Array<[string, Partial<DrawingSubmitInFlightInput>]> = [
  ['other phases', { phaseKey: 'battle.reveal' }],
  ['spectators', { isParticipantPlayer: false }],
  ['finished games', { isFinished: true }],
];
for (const [name, overrides] of excludedSubmitCases) {
  Deno.test('Drawing submit is not in flight for ' + name, () => {
    for (const signal of [
      { readySendingNow: true },
      { buildSubmissionKind: 'submission_pending' as const },
      { buildSubmittedForTurn: true },
    ]) {
      expect(isDrawingSubmitInFlight(submitInFlight({ ...overrides, ...signal }))).toBe(false);
    }
  });
}

Deno.test('Drawing submit is no longer in flight after rejection', () => {
  const input = submitInFlight({
    readySendingNow: true,
    buildSubmissionKind: 'submission_pending',
    buildSubmittedForTurn: true,
  });
  expect(isDrawingSubmitInFlight(input)).toBe(true);
  input.readySendingNow = false;
  input.buildSubmissionKind = 'idle';
  input.buildSubmittedForTurn = false;
  expect(isDrawingSubmitInFlight(input)).toBe(false);
});

for (const drawingStageKind of ['prelude', 'normal', 'submitted', 'blocked', 'passive'] as const) {
  Deno.test(`Drawing Undo availability at stage ${drawingStageKind}`, () => {
    expect(canUndoDrawingActions(availability({ drawingStageKind }))).toBe(drawingStageKind === 'normal');
  });
}

for (const buildSubmissionKind of ['idle', 'submission_pending', 'uncertain', 'accepted', 'accepted_stored'] as const) {
  Deno.test(`Drawing Undo availability with submission ${buildSubmissionKind}`, () => {
    expect(canUndoDrawingActions(availability({ buildSubmissionKind }))).toBe(buildSubmissionKind === 'idle');
  });
}

const blockedCases: Array<[string, Partial<DrawingUndoAvailabilityInput>]> = [
  ['sending', { readySendingNow: true }],
  ['held dice', { normalDrawingInteractionHeld: true }],
  ['resume sync', { resumeSyncLocked: true }],
  ['health resolution', { healthResolutionPresentationActive: true }],
  ['finished', { isFinished: true }],
  ['spectator or unresolved viewer', { isParticipantPlayer: false }],
  ['another phase', { phaseKey: 'battle.reveal' }],
  ['not editable', { canEditCurrentDrawingBuild: false }],
  ['empty', { draftCounts: {} }],
  ['zero counts and Hold only', { draftCounts: { DEF: 0 }, evolverChoicesByRowId: { evo: 'hold' } }],
];
for (const [name, overrides] of blockedCases) {
  Deno.test(`Drawing Undo refuses ${name} without producing a reset`, () => {
    expect(canUndoDrawingActions(availability(overrides))).toBe(false);
    expect(getDrawingUndoReset(availability(overrides))).toBeNull();
  });
}

Deno.test('Drawing Undo accepts an Evolver-only draft without line spend', () => {
  for (const choice of ['oxite', 'asterite'] as const) {
    expect(canUndoDrawingActions(availability({
      draftCounts: {}, evolverChoicesByRowId: { evo: choice },
    }))).toBe(true);
  }
});

Deno.test('Drawing submission guard reads the synchronous mirror before a rerender', () => {
  type Runtime = { kind: DrawingSubmissionKind; turnNumber?: number };
  const mirror = { current: { kind: 'idle' } as Runtime };
  const renderedRuntime = mirror.current;
  // All four editing handlers and Undo use this same live mirror read.
  const clickTimeGuard = () => canEditDrawingDraftNow(mirror, false);
  expect(clickTimeGuard()).toBe(true);
  const pending = { kind: 'submission_pending', turnNumber: 4 } as const;
  expect(updateDrawingSubmissionMirror(mirror, pending)).toBe(pending);
  expect(renderedRuntime.kind).toBe('idle');
  expect(clickTimeGuard()).toBe(false);
  expect(getDrawingUndoReset(availability({ buildSubmissionKind: mirror.current.kind }))).toBeNull();
  for (const kind of ['uncertain', 'accepted', 'accepted_stored'] as const) {
    updateDrawingSubmissionMirror(mirror, { kind, turnNumber: 4 });
    expect(clickTimeGuard()).toBe(false);
  }
  const seen: Runtime[] = [];
  updateDrawingSubmissionMirror(mirror, (previous) => {
    seen.push(previous);
    return { kind: 'idle' } as const;
  });
  expect(seen[0].kind).toBe('accepted_stored');
  expect(clickTimeGuard()).toBe(true);
  expect(canEditDrawingDraftNow(mirror, true)).toBe(false);
  expect(canUndoDrawingActions(availability({ buildSubmissionKind: mirror.current.kind }))).toBe(true);
});

Deno.test('all four draft-edit guards refuse late edits and reopen after rejection', () => {
  const mirror = { current: { kind: 'idle' as DrawingSubmissionKind } };
  let sending = false;
  const acceptedEdits: string[] = [];
  const handlers = ['build', 'evolver', 'frigate', 'quantum_mystic'].map((name) => () => {
    if (canEditDrawingDraftNow(mirror, sending)) acceptedEdits.push(name);
  });
  updateDrawingSubmissionMirror(mirror, { kind: 'submission_pending' });
  handlers.forEach((click) => click());
  expect(acceptedEdits).toEqual([]);
  updateDrawingSubmissionMirror(mirror, { kind: 'idle' });
  sending = true;
  handlers.forEach((click) => click());
  expect(acceptedEdits).toEqual([]);
  sending = false;
  handlers.forEach((click) => click());
  expect(acceptedEdits).toEqual(['build', 'evolver', 'frigate', 'quantum_mystic']);
});

const turnNumber = 4;
type Baseline = Pick<Parameters<typeof evaluateProvisionalBuild>[0], 'myShips' | 'nativeSpecies' | 'buildEconomy'>;
type Scenario = {
  name: string;
  baseline: Baseline;
  draft: Partial<DrawingDraftReset>;
  builtShips: Record<string, number>;
  restoredLines: [number, number];
};
const ship = (shipDefId: string, index: number | string, chargesCurrent?: number) => ({
  instanceId: `${shipDefId.toLowerCase()}-${index}`, shipDefId,
  ...(chargesCurrent !== undefined ? { chargesCurrent } : {}),
});
const economy = (ordinaryLinesAvailable: number, joiningLinesAvailable: number) => ({
  ordinaryLinesAvailable, joiningLinesAvailable,
});

function changedDraft(values: Partial<DrawingDraftReset>): DrawingDraftReset {
  const draft = { ...createEmptyDrawingDraft(), ...values, buildPreviewTurnNumber: turnNumber };
  draft.buildGroupOrder = Object.keys(draft.buildPreviewCounts).map((shipDefId) => ({
    shipDefId, afterCaptureSequence: 2,
  }));
  if (draft.evolverChoicesByRowId['evo-1'] === 'oxite') {
    draft.buildGroupOrder.push({ shipDefId: 'OXI', sourceShipDefId: 'EVO', afterCaptureSequence: 1 });
  }
  draft.frigatePreviewTriggerByRowId = Object.fromEntries(
    getDraftPreviewFrigateRowIds(turnNumber, draft.frigateSelectedTriggers.length)
      .map((rowId, index) => [rowId, draft.frigateSelectedTriggers[index]]),
  );
  draft.quantumMysticPreviewNumberByRowId = Object.fromEntries(
    getDraftPreviewQuantumMysticRowIds(turnNumber, draft.quantumMysticSelectedNumbers.length)
      .map((rowId, index) => [rowId, draft.quantumMysticSelectedNumbers[index]]),
  );
  return draft;
}

function evaluate(baseline: Baseline, draft: DrawingDraftReset) {
  return evaluateProvisionalBuild({
    ...baseline, turnNumber, draftCounts: draft.buildPreviewCounts,
    frigateSelectedTriggers: draft.frigateSelectedTriggers,
    frigatePreviewTriggerByRowId: draft.frigatePreviewTriggerByRowId,
    quantumMysticSelectedNumbers: draft.quantumMysticSelectedNumbers,
    quantumMysticPreviewNumberByRowId: draft.quantumMysticPreviewNumberByRowId,
    evolverChoicesByRowId: draft.evolverChoicesByRowId,
  });
}

const scenarios: Scenario[] = [
  {
    name: 'Frigate consumes existing DEF and FIG and refunds joining lines',
    baseline: { nativeSpecies: 'human', myShips: [ship('DEF', 1), ship('FIG', 1)], buildEconomy: economy(10, 3) },
    draft: { buildPreviewCounts: { FRI: 1 }, frigateSelectedTriggers: [5] },
    builtShips: { FRI: 1 }, restoredLines: [10, 3],
  },
  {
    name: 'newly drawn components disappear with their Frigate',
    baseline: { nativeSpecies: 'human', myShips: [], buildEconomy: economy(10, 3) },
    draft: { buildPreviewCounts: { DEF: 1, FIG: 1, FRI: 1 }, frigateSelectedTriggers: [2] },
    builtShips: { FRI: 1 }, restoredLines: [10, 3],
  },
  {
    name: 'Legacy joining lines spent on Ark of Fury disappear exactly',
    baseline: { nativeSpecies: 'centaur', myShips: [ship('ANG', 1), ship('ANG', 2)], buildEconomy: economy(8, 0) },
    draft: { buildPreviewCounts: { LEG: 1, FUR: 1 } },
    builtShips: { LEG: 1, FUR: 1 }, restoredLines: [8, 0],
  },
  {
    name: 'Zenith and its free Antlion both disappear',
    baseline: { nativeSpecies: 'xenite', myShips: [], buildEconomy: economy(9, 0) },
    draft: { buildPreviewCounts: addShipToBuildDraft({}, 'ZEN') },
    builtShips: { ZEN: 1, ANT: 1 }, restoredLines: [9, 0],
  },
  {
    name: 'Earth Ship returns the post-prelude depleted Carrier and keeps its Fighter',
    baseline: {
      nativeSpecies: 'human', buildEconomy: economy(0, 7),
      myShips: [ship('DEF', 1), ship('DEF', 2), ship('ORB', 1), ship('CAR', 1, 0), ship('FIG', 'carrier-made')],
    },
    draft: { buildPreviewCounts: { EAR: 1 } },
    builtShips: { FIG: 1, EAR: 1 }, restoredLines: [0, 7],
  },
  {
    name: 'Oxite Face returns EVO, converted XEN, and the existing OXI',
    baseline: {
      nativeSpecies: 'xenite', buildEconomy: economy(0, 4),
      myShips: [ship('EVO', 1), ship('XEN', 1), ship('OXI', 1)],
    },
    draft: { buildPreviewCounts: { OXF: 1 }, evolverChoicesByRowId: { 'evo-1': 'oxite' } },
    builtShips: { OXF: 1 }, restoredLines: [0, 4],
  },
  {
    name: 'Quantum Mystic clears its selected number and row map',
    baseline: { nativeSpecies: 'ancient', myShips: [], buildEconomy: economy(9, 0) },
    draft: { buildPreviewCounts: { QUA: 1 }, quantumMysticSelectedNumbers: [6] },
    builtShips: { QUA: 1 }, restoredLines: [9, 0],
  },
  {
    name: 'saved cap restores ordinary priority and joining remainder at twelve',
    baseline: { nativeSpecies: 'human', myShips: [], buildEconomy: economy(10, 5) },
    draft: { buildPreviewCounts: { DEF: 1 } },
    builtShips: { DEF: 1 }, restoredLines: [10, 5],
  },
];

for (const scenario of scenarios) {
  Deno.test(`Drawing Undo reset and payload invariant: ${scenario.name}`, () => {
    const originalBaseline = structuredClone(scenario.baseline);
    const dirty = changedDraft(scenario.draft);
    const built = evaluate(scenario.baseline, dirty);
    expect(built.isValid).toBe(true);
    expect(built.provisionalShipCountsById).toEqual(scenario.builtShips);
    const reset = getDrawingUndoReset(availability({
      draftCounts: dirty.buildPreviewCounts, evolverChoicesByRowId: dirty.evolverChoicesByRowId,
    }));
    expect(reset).not.toBeNull();
    const restored = evaluate(scenario.baseline, reset!);
    // This baseline is deliberately independent of the production reset factory.
    const empty = evaluateProvisionalBuild({
      ...scenario.baseline, turnNumber, draftCounts: {},
      frigateSelectedTriggers: [], quantumMysticSelectedNumbers: [], evolverChoicesByRowId: {},
    });
    expect(restored).toEqual(empty);
    expect([restored.remainingOrdinaryLines, restored.remainingJoiningLines]).toEqual(scenario.restoredLines);
    expect(scenario.baseline).toEqual(originalBaseline);
    expect(reset!.buildPreviewTurnNumber).toBeNull();
    expect(reset!.buildGroupOrder).toEqual([]);
    expect(reset!.frigatePreviewTriggerByRowId).toEqual({});
    expect(reset!.quantumMysticPreviewNumberByRowId).toEqual({});
    const payload = makeCanonicalBuildPayload(
      reset!.buildPreviewCounts, reset!.buildGroupOrder, reset!.frigateSelectedTriggers,
      reset!.quantumMysticSelectedNumbers, restored.evolverChoiceSourceRowIds, reset!.evolverChoicesByRowId,
    );
    const baselinePayload = makeCanonicalBuildPayload({}, [], [], [], empty.evolverChoiceSourceRowIds, {});
    expect(payload).toEqual(baselinePayload);
    expect(payload.builds).toEqual([]);
    expect(payload.frigateTriggers).toBeUndefined();
    expect(payload.quantumMysticSelections).toBeUndefined();
    expect(payload.evolverChoices?.every((choice) => choice.choiceId === 'hold') ?? true).toBe(true);
    expect(getCanonicalDraftFingerprint(payload)).toBe(getCanonicalDraftFingerprint(baselinePayload));
    expect(getDrawingUndoReset(availability({
      draftCounts: reset!.buildPreviewCounts, evolverChoicesByRowId: reset!.evolverChoicesByRowId,
    }))).toBeNull();
    if (scenario.name.startsWith('saved cap')) {
      expect([restored.projectedSavedOrdinaryLines, restored.projectedSavedJoiningLines,
        restored.projectedSavedCombinedLines, restored.projectedSavedWasCapped]).toEqual([10, 2, 12, true]);
    }
    if (scenario.name.startsWith('Earth')) {
      expect(restored.myFleetPreview.find((row) => row.shipDefId === 'CAR')?.condition).toBe('charges_0');
    }
  });
}
