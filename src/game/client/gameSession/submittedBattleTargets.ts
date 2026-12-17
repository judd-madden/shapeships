import type { ExactTargetPresentationEntry } from './fleetPresentation';
import { getRenderableServerChoiceActions, isRenderableTargetedAction } from './availableActions';
import { isPlayerReadyForPhase } from './selectors';
import type { BoardDestroyTargetingViewModel, BoardDestroyTargetState, BoardFleetSummary } from './types';

export type BattleTargetSubmissionStatus = 'started' | 'accepted' | 'rejected' | 'uncertain' | 'not_attempted';
export interface SubmittedBattleTargetIdentity {
  gameId: string | null;
  participantId: string | null;
  sessionId: string | null;
  phaseInstanceKey: string;
  isPlayer: boolean;
}
type TargetStates = Record<'my' | 'opponent', Record<string, BoardDestroyTargetState>>;
type Fleets = Record<'my' | 'opponent', readonly BoardFleetSummary[]>;
export interface SubmittedBattleTargets {
  id: number;
  identity: SubmittedBattleTargetIdentity;
  isCurrent: () => boolean;
  sourceInstanceIds: string[];
  exactTargets: ExactTargetPresentationEntry[];
  selectedStatesByInstanceId: TargetStates;
  status: 'captured' | 'sending' | 'accepted' | 'uncertain';
  inFlight: boolean;
  uncertainAfterRequestSeq: number | null;
}
export type SubmittedBattleTargetAction =
  | { type: 'capture'; capture: SubmittedBattleTargets }
  | { type: 'status'; id: number; status: BattleTargetSubmissionStatus; requestSeq: number }
  | { type: 'begin'; id: number }
  | { type: 'settled'; id: number }
  | { type: 'release'; id: number };
export interface AcceptedBattleTargetRecoveryRead {
  requestSeq: number;
  state: any;
}

export function captureSubmittedBattleTargets(args: {
  id: number;
  identity: SubmittedBattleTargetIdentity;
  isCurrent: () => boolean;
  allocatedTargetIdsBySourceInstanceId: Record<string, string[]>;
  exactTargets: readonly ExactTargetPresentationEntry[];
  targeting: BoardDestroyTargetingViewModel;
  fleet: Fleets;
}): SubmittedBattleTargets | null {
  if (!args.identity.isPlayer || !args.identity.gameId || !args.identity.participantId ||
      !args.identity.sessionId || !args.exactTargets.length) return null;
  const selectedStatesByInstanceId: TargetStates = { my: {}, opponent: {} };
  const exactTargets = args.exactTargets.map(entry => ({ ...entry }));
  for (const entry of exactTargets) {
    const summary = args.fleet[entry.side].find(ship => ship.memberInstanceIds.includes(entry.instanceId));
    const selected = summary && args.targeting.targetStatesBySide[entry.side][summary.stackKey];
    selectedStatesByInstanceId[entry.side][entry.instanceId] = {
      isTargetable: false, isHovered: false, isSelected: selected?.isSelected ?? true,
      ...(entry.selectedTone ?? selected?.selectedTone
        ? { selectedTone: entry.selectedTone ?? selected?.selectedTone } : {}),
    };
  }
  return {
    id: args.id, identity: { ...args.identity }, isCurrent: args.isCurrent,
    sourceInstanceIds: Object.keys(args.allocatedTargetIdsBySourceInstanceId)
      .filter(id => args.allocatedTargetIdsBySourceInstanceId[id].length > 0),
    exactTargets, selectedStatesByInstanceId, status: 'captured', inFlight: true,
    uncertainAfterRequestSeq: null,
  };
}

export function reduceSubmittedBattleTargets(current: SubmittedBattleTargets | null,
  action: SubmittedBattleTargetAction): SubmittedBattleTargets | null {
  if (action.type === 'capture') {
    // Captures are immutable click snapshots. Equivalent delivery must not schedule React work.
    const next = action.capture;
    return current && current.isCurrent === next.isCurrent &&
      JSON.stringify({ ...current, isCurrent: undefined }) === JSON.stringify({ ...next, isCurrent: undefined })
      ? current : next;
  }
  if (!current || current.id !== action.id) return current;
  if (action.type === 'release') return null;
  if (action.type === 'begin') return current.inFlight ? current : { ...current, inFlight: true };
  if (action.type === 'settled') {
    if (current.status === 'captured') return null; // No targeted batch was attempted.
    return current.inFlight ? { ...current, inFlight: false } : current;
  }
  if (action.status === 'not_attempted') return current.status === 'captured' ? null : current;
  // A later READY retry cannot undo evidence that these actions were accepted.
  if (current.status === 'accepted') return current;
  if (action.status === 'rejected') return null;
  if (action.status === 'accepted') return { ...current, status: 'accepted', uncertainAfterRequestSeq: null };
  if (action.status === 'uncertain') return current.status === 'uncertain' ? current
    : { ...current, status: 'uncertain', uncertainAfterRequestSeq: action.requestSeq };
  return current.status === 'captured' ? { ...current, status: 'sending' } : current;
}

export function matchSubmittedBattleTargets(capture: SubmittedBattleTargets | null,
  identity: SubmittedBattleTargetIdentity, state: any,
  recoveryRead: AcceptedBattleTargetRecoveryRead | null): SubmittedBattleTargets | null {
  if (!capture || !identity.isPlayer || !capture.isCurrent() ||
      capture.identity.gameId !== identity.gameId || capture.identity.participantId !== identity.participantId ||
      capture.identity.sessionId !== identity.sessionId ||
      capture.identity.phaseInstanceKey !== identity.phaseInstanceKey) return null;
  if (capture.status !== 'uncertain' || capture.inFlight || capture.uncertainAfterRequestSeq == null ||
      !recoveryRead || recoveryRead.requestSeq <= capture.uncertainAfterRequestSeq || recoveryRead.state !== state ||
      state?.gameId !== identity.gameId || state?.requester?.playerId !== identity.sessionId ||
      isPlayerReadyForPhase(state, identity.participantId)) return capture;
  const phaseKey = identity.phaseInstanceKey.split('::').slice(1).join('::');
  const staged = state?.gameData?.turnData?.pendingFirstStrikeSelectionsByPlayerId?.[identity.participantId!];
  if (phaseKey === 'battle.first_strike' && capture.sourceInstanceIds.some(id => staged?.[id])) return capture;
  const offeredAgain = getRenderableServerChoiceActions(phaseKey, state?.requester?.availableActions)
    .some(action => isRenderableTargetedAction(action) && capture.sourceInstanceIds.includes(action.sourceInstanceId));
  return offeredAgain ? null : capture;
}

/** Existing exact projection splits stacks; singletons need their current real stack key. */
export function projectSubmittedBattleTargeting(capture: SubmittedBattleTargets, fleet: Fleets): BoardDestroyTargetingViewModel {
  const targeting: BoardDestroyTargetingViewModel = {
    activeSourceInstanceId: null, targetStatesBySide: { my: {}, opponent: {} },
    previewShipDefIdBySide: { my: {}, opponent: {} },
  };
  for (const entry of capture.exactTargets) {
    const singleton = fleet[entry.side].find(ship => ship.count === 1 && ship.memberInstanceIds.includes(entry.instanceId));
    if (!singleton) continue;
    targeting.targetStatesBySide[entry.side][singleton.stackKey] = capture.selectedStatesByInstanceId[entry.side][entry.instanceId];
    if (entry.previewShipDefId) targeting.previewShipDefIdBySide[entry.side][singleton.stackKey] = entry.previewShipDefId;
  }
  return targeting;
}
