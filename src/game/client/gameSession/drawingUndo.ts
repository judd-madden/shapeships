import type { DrawingStage } from './drawingPrelude';
import type { BuildGroupOrderEntry } from './intents';
import type { BoardFleetSummary, EvolverChoiceId } from './types';

export type DrawingSubmissionKind =
  | 'idle'
  | 'submission_pending'
  | 'uncertain'
  | 'accepted'
  | 'accepted_stored';

/** Update the synchronous mirror before scheduling the corresponding React state. */
export function updateDrawingSubmissionMirror<T>(
  mirror: { current: T },
  next: T | ((previous: T) => T),
): T {
  const value = typeof next === 'function'
    ? (next as (previous: T) => T)(mirror.current)
    : next;
  mirror.current = value;
  return value;
}

export function canEditDrawingDraftNow(
  submissionMirror: { readonly current: { kind: DrawingSubmissionKind } },
  readySendingNow: boolean,
): boolean {
  return submissionMirror.current.kind === 'idle' && !readySendingNow;
}

export function hasDrawingDraftChanges(
  draftCounts: Readonly<Record<string, number>>,
  evolverChoicesByRowId: Readonly<Record<string, EvolverChoiceId>>,
): boolean {
  return Object.values(draftCounts).some((count) => count > 0) ||
    Object.values(evolverChoicesByRowId).some((choice) => choice !== 'hold');
}

export interface DrawingUndoAvailabilityInput {
  isParticipantPlayer: boolean;
  isFinished: boolean;
  phaseKey: string;
  drawingStageKind: DrawingStage['kind'];
  canEditCurrentDrawingBuild: boolean;
  readySendingNow: boolean;
  buildSubmissionKind: DrawingSubmissionKind;
  normalDrawingInteractionHeld: boolean;
  resumeSyncLocked: boolean;
  healthResolutionPresentationActive: boolean;
  draftCounts: Readonly<Record<string, number>>;
  evolverChoicesByRowId: Readonly<Record<string, EvolverChoiceId>>;
}

export interface DrawingSubmitInFlightInput {
  isParticipantPlayer: boolean;
  isFinished: boolean;
  phaseKey: string;
  drawingStageKind: DrawingStage['kind'];
  readySendingNow: boolean;
  buildSubmissionKind: DrawingSubmissionKind;
  buildSubmittedForTurn: boolean;
}

export function isDrawingSubmitInFlight(input: DrawingSubmitInFlightInput): boolean {
  return input.isParticipantPlayer &&
    !input.isFinished &&
    input.phaseKey === 'build.drawing' &&
    input.drawingStageKind === 'normal' &&
    (input.readySendingNow ||
      input.buildSubmissionKind !== 'idle' ||
      input.buildSubmittedForTurn);
}

export function canUndoDrawingActions(input: DrawingUndoAvailabilityInput): boolean {
  return input.isParticipantPlayer &&
    !input.isFinished &&
    input.phaseKey === 'build.drawing' &&
    input.drawingStageKind === 'normal' &&
    input.canEditCurrentDrawingBuild &&
    canEditDrawingDraftNow({ current: { kind: input.buildSubmissionKind } }, input.readySendingNow) &&
    !input.normalDrawingInteractionHeld &&
    !input.resumeSyncLocked &&
    !input.healthResolutionPresentationActive &&
    hasDrawingDraftChanges(input.draftCounts, input.evolverChoicesByRowId);
}

export interface DrawingDraftReset {
  buildPreviewCounts: Record<string, number>;
  buildPreviewTurnNumber: number | null;
  buildGroupOrder: BuildGroupOrderEntry[];
  frigateSelectedTriggers: number[];
  frigatePreviewTriggerByRowId: Record<string, number>;
  quantumMysticSelectedNumbers: number[];
  quantumMysticPreviewNumberByRowId: Record<string, number>;
  evolverChoicesByRowId: Record<string, EvolverChoiceId>;
}

export function createEmptyDrawingDraft(): DrawingDraftReset {
  return {
    buildPreviewCounts: {},
    buildPreviewTurnNumber: null,
    buildGroupOrder: [],
    frigateSelectedTriggers: [],
    frigatePreviewTriggerByRowId: {},
    quantumMysticSelectedNumbers: [],
    quantumMysticPreviewNumberByRowId: {},
    evolverChoicesByRowId: {},
  };
}

export function getDrawingUndoReset(input: DrawingUndoAvailabilityInput): DrawingDraftReset | null {
  return canUndoDrawingActions(input) ? createEmptyDrawingDraft() : null;
}

export interface DrawingUndoFleetSnapshot {
  identityKey: string;
  renderedFleet: BoardFleetSummary[];
  renderOrder: string[];
  frozen: boolean;
}

export function captureDrawingUndoFleetSnapshot(
  identityKey: string,
  renderedFleet: BoardFleetSummary[],
  renderOrder: readonly string[],
  frozen = false,
): DrawingUndoFleetSnapshot {
  return {
    identityKey,
    renderedFleet: renderedFleet.map((summary) => ({
      ...summary,
      memberInstanceIds: [...summary.memberInstanceIds],
    })),
    renderOrder: [...renderOrder],
    frozen,
  };
}

/** Transient stage and presentation changes do not invalidate this snapshot. */
export function retainDrawingUndoFleetSnapshot(
  snapshot: DrawingUndoFleetSnapshot | null,
  identityKey: string,
  readyAccepted: boolean,
): DrawingUndoFleetSnapshot | null {
  return !readyAccepted && snapshot?.identityKey === identityKey ? snapshot : null;
}
