import { NORMAL, type TurnPresentationCapture } from '../../client/gameSession/clienteffects/turnPhasePresentationTiming';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type {
  ResolvedHealthCompletionIdentity, ResolvedHealthPresentation, ResolvedHealthSessionPresentation,
} from '../../client/gameSession/types';
import { getResolvedHealthIdentityKey } from '../../client/gameSession/resolvedHealth';
import {
  createHealthBarAnimationController, type HealthBarAnimationController,
  browserHealthBarScheduler, type HealthBarAnimationScheduler, type HealthBarPlaybackState,
} from './healthBarAnimationController';
import { prepareHealthBarScale, type HealthBarOrientation, type PreparedHealthBarScale } from './healthBarScale';
import { settledHealthBarState } from './healthBarSequence';
import type { HealthBarPresentationState } from './healthBarPresentation';
import {
  prepareHealthBarLegendTransition, sampleHealthBarLegendTransition,
  type HealthBarScales,
} from './healthBarScaleTransition';
import { useHealthBarAnimation } from './useHealthBarAnimation';
import {
  recordReactUpdateDiagnostic, type ReactUpdateDiagnostic,
} from '../../client/gameSession/clienteffects/useEndOfTurnPresentation';

export interface SessionHealthBarPresentation {
  readonly scale: Readonly<PreparedHealthBarScale>;
  readonly left: HealthBarPresentationState;
  readonly right: HealthBarPresentationState;
  readonly sequence: HealthBarPlaybackState['sequence'];
  readonly scaleProgress: number;
  readonly numbers: Readonly<{ left: number; right: number }>;
  readonly presentationComplete: boolean;
  readonly delta: { readonly left: number; readonly right: number; readonly visible: boolean; readonly key: string } | null;
  /** Raw fallback deltas are safe only with selected settled numbers and no incoming capture. */
  readonly deltaSettled: boolean;
}

/** Owned by the mounted live session, independently of playback identity/recovery. */
export interface SessionHealthBarScaleRetention {
  gameId: string | null;
  negativeFloor: number;
}

function matchesSession(
  context: { identity: ResolvedHealthSessionPresentation['identity']; continuityKey: string },
  session: ResolvedHealthSessionPresentation,
) {
  return context.continuityKey === session.continuityKey &&
    getResolvedHealthIdentityKey(context.identity) === getResolvedHealthIdentityKey(session.identity);
}

export function prepareSessionHealthBarScales(
  presentation: ResolvedHealthPresentation | null | undefined,
  session: ResolvedHealthSessionPresentation | null | undefined,
  retainedNegativeFloor = 0,
): HealthBarScales | null {
  if (!session || !presentation) return null;
  const desktop = prepareHealthBarScale(presentation, session, { orientation: 'desktop', retainedNegativeFloor });
  const mobile = prepareHealthBarScale(presentation, session, { orientation: 'mobile', retainedNegativeFloor });
  return desktop && mobile ? { desktop, mobile } : null;
}

// Per accepted sequence, independent of controller completion/deduplication.
// Once newer health has been shown, returning to the old finals cannot revive its deltas.
const supersededHealthDeltas = new WeakSet<NonNullable<HealthBarPlaybackState['sequence']>>();

function settledHealthMatchesPlayback(state: HealthBarPlaybackState, session: ResolvedHealthSessionPresentation) {
  const snapshot = state.sequence?.snapshot;
  return !!snapshot && !!session.settled && (['left', 'right'] as const).every((side) =>
    snapshot[side].finalHealth === session.settled![side].health);
}

function settledMatchesPlayback(state: HealthBarPlaybackState, session: ResolvedHealthSessionPresentation) {
  return settledHealthMatchesPlayback(state, session) && (['left', 'right'] as const).every((side) =>
    state.sequence!.snapshot[side].maxHealth === session.settled![side].maxHealth);
}

/** Pure frame selection keeps animated numbers out of authoritative board/stat inputs. */
export function selectSessionHealthBarPresentation(
  playback: HealthBarPlaybackState,
  presentation: ResolvedHealthPresentation | null | undefined,
  session: ResolvedHealthSessionPresentation | null | undefined,
  orientation: HealthBarOrientation = 'desktop',
  retainedNegativeFloor = 0,
): SessionHealthBarPresentation | null {
  if (!session) return null;
  const snapshot = playback.sequence?.snapshot;
  const incoming = presentation?.mode === 'live' ? presentation.snapshot : null;
  const current = snapshot && matchesSession(snapshot, session) &&
    (session.observedResolvedTurnNumber ?? 0) <= snapshot.resolvedTurnNumber &&
    (!incoming || incoming.resolvedTurnNumber <= snapshot.resolvedTurnNumber);
  const retainsCompleted = session.settledIncludesLiveResolution === false;
  const delta = current && playback.deltas ? { ...playback.deltas,
    visible: playback.deltasVisible && !supersededHealthDeltas.has(playback.sequence!) &&
      (!!retainsCompleted || !session.settled || settledHealthMatchesPlayback(playback, session)),
    key: JSON.stringify([snapshot.continuityKey, snapshot.presentationKey, snapshot.resolvedTurnNumber, 'complete']),
  } : null;
  if (current && playback.frame && (!playback.presentationCompletion ||
      (playback.frame.scales[orientation].domainMin <= retainedNegativeFloor &&
        (retainsCompleted || settledMatchesPlayback(playback, session))))) {
    return {
      scale: playback.frame.scales[orientation], left: playback.frame.left, right: playback.frame.right,
      sequence: playback.sequence, scaleProgress: playback.frame.scaleProgress,
      delta, deltaSettled: false, numbers: playback.numbers!, presentationComplete: playback.presentationCompletion !== null,
    };
  }
  const settled = session.settled;
  const scale = settled && prepareHealthBarScale(settled, session, { orientation, retainedNegativeFloor });
  return settled && scale ? {
    scale, left: settledHealthBarState(settled.left.health, settled.left.previousHealth),
    right: settledHealthBarState(settled.right.health, settled.right.previousHealth),
    sequence: null, scaleProgress: 1, delta,
    deltaSettled: !(incoming && matchesSession(incoming, session) &&
      incoming.resolvedTurnNumber >= (session.observedResolvedTurnNumber ?? 0) &&
      (!snapshot || !matchesSession(snapshot, session) || incoming.resolvedTurnNumber > snapshot.resolvedTurnNumber)),
    numbers: { left: settled.left.health, right: settled.right.health }, presentationComplete: true,
  } : null;
}

/** React development reattachment cancels disposal; a real unmount cancels RAF before the next frame. */
export function attachSessionHealthBarController(controller: HealthBarAnimationController, lease: { current: number }) {
  const token = ++lease.current;
  return () => { queueMicrotask(() => { if (lease.current === token) controller.dispose(); }); };
}

export function syncSessionHealthBarController(
  controller: HealthBarAnimationController,
  presentation: ResolvedHealthPresentation | null | undefined,
  session: ResolvedHealthSessionPresentation | null | undefined,
  canAccept = true,
  retention?: SessionHealthBarScaleRetention,
  turnPresentation?: TurnPresentationCapture | null,
) {
  if (session && retention && retention.gameId !== session.identity.gameId) {
    retention.gameId = session.identity.gameId;
    retention.negativeFloor = 0;
  }
  const retainedNegativeFloor = retention?.negativeFloor ?? 0;
  controller.updateContext(session ?? null);
  const rememberSettled = (onlyIfMissing = false) => {
    const settled = session?.settled;
    const settledScales = settled && prepareSessionHealthBarScales(settled, session, retainedNegativeFloor);
    if (settled && settledScales) controller.rememberSettledMarkers({
      left: settled.left.previousHealth, right: settled.right.previousHealth,
    }, settledScales, onlyIfMissing);
  };
  // Initial live acceptance may share a commit with the first available settled facts.
  // Existing displayed sources always win over the newly arriving DTO.
  rememberSettled(true);
  const candidate = canAccept && presentation?.mode === 'live' && session &&
    matchesSession(presentation.snapshot, session) &&
    presentation.snapshot.resolvedTurnNumber >= (session.observedResolvedTurnNumber ?? 0)
    ? presentation.snapshot : null;
  const owned = controller.getSnapshot().sequence?.snapshot;
  const scales = candidate && (!owned || candidate.resolvedTurnNumber > owned.resolvedTurnNumber)
    ? prepareSessionHealthBarScales({ mode: 'live', snapshot: candidate }, session, retainedNegativeFloor) : null;
  const durationScale = candidate && turnPresentation?.gameId === candidate.identity.gameId &&
    turnPresentation.resolvedTurnNumber === candidate.resolvedTurnNumber
    ? turnPresentation.profile.healthBarDurationScale : NORMAL.healthBarDurationScale;
  if (candidate && scales && controller.accept(candidate, scales, retainedNegativeFloor, durationScale) && retention) {
    retention.negativeFloor = Math.min(retention.negativeFloor, scales.desktop.domainMin, scales.mobile.domainMin);
  }
  const state = controller.getSnapshot();
  if (session && state.sequence) {
    if ((session.observedResolvedTurnNumber ?? 0) > state.sequence.snapshot.resolvedTurnNumber) controller.invalidate();
    else if (state.presentationCompletion && session.settled &&
      session.settledIncludesLiveResolution !== false &&
      !settledHealthMatchesPlayback(state, session)) {
      supersededHealthDeltas.add(state.sequence);
    }
  }
  // Commit only a valid selected settled fallback, never a hidden DTO or animated frame.
  if (retention) {
    const selected = selectSessionHealthBarPresentation(controller.getSnapshot(), presentation, session,
      'desktop', retention.negativeFloor);
    if (selected && !selected.sequence) retention.negativeFloor = Math.min(retention.negativeFloor, selected.scale.domainMin);
  }
  const selected = selectSessionHealthBarPresentation(controller.getSnapshot(), presentation, session,
    'desktop', retention?.negativeFloor ?? 0);
  if (selected && !selected.sequence) rememberSettled();
}

export function useSessionHealthBarPresentation(input: {
  onReactDiagnostic?: ReactUpdateDiagnostic;
  turnPresentation?: TurnPresentationCapture | null;
  presentation: ResolvedHealthPresentation | null | undefined;
  session: ResolvedHealthSessionPresentation | null | undefined;
  canAccept: boolean;
  onComplete: (completion: ResolvedHealthCompletionIdentity) => void;
  scheduler?: HealthBarAnimationScheduler;
  orientation?: HealthBarOrientation;
}) {
  const [scheduler] = useState(() => input.scheduler ?? browserHealthBarScheduler);
  const [controller] = useState(() => createHealthBarAnimationController({
    scheduler, animateSettledNumbers: true,
  }));
  const lease = useRef(0);
  const retention = useRef<SessionHealthBarScaleRetention>({ gameId: null, negativeFloor: 0 });
  const playback = useHealthBarAnimation(controller);
  const [, commitCapture] = useState(0);
  const motionEnabled = useRef(true);
  const onComplete = useRef(input.onComplete);
  onComplete.current = input.onComplete;

  recordReactUpdateDiagnostic(input.onReactDiagnostic, 'health.playback.render', () => ({
    resolvedTurn: playback.sequence?.snapshot.resolvedTurnNumber ?? null,
    observedTurn: input.session?.observedResolvedTurnNumber ?? null,
    complete: playback.presentationCompletion !== null,
    canAccept: input.canAccept,
  }), { playback, presentation: input.presentation, session: input.session });

  useLayoutEffect(() => {
    const release = attachSessionHealthBarController(controller, lease);
    const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const update = () => {
      const enabled = !media?.matches;
      if (motionEnabled.current !== enabled) {
        motionEnabled.current = enabled;
        recordReactUpdateDiagnostic(input.onReactDiagnostic, 'health.capture.dispatch', () => ({
          reason: 'motion_change', enabled,
        }));
        commitCapture((revision) => revision + 1);
      }
      controller.setMotionEnabled(enabled);
    };
    update();
    media?.addEventListener?.('change', update);
    return () => { media?.removeEventListener?.('change', update); release(); };
  }, [controller]);

  useLayoutEffect(() => {
    const before = controller.getSnapshot();
    recordReactUpdateDiagnostic(input.onReactDiagnostic, 'health.controller.sync.attempt', () => ({
      canAccept: input.canAccept,
      playbackMatches: before === playback,
    }), { presentation: input.presentation, session: input.session, completion: playback.presentationCompletion });
    syncSessionHealthBarController(controller, input.presentation, input.session, input.canAccept, retention.current, input.turnPresentation);
    recordReactUpdateDiagnostic(input.onReactDiagnostic, 'health.controller.sync.observe', () => ({
      snapshotChanged: controller.getSnapshot() !== before,
    }));
    // Acceptance can precede the external-store subscription on its first commit.
    // Publish the captured starting frame before paint, including its hidden deltas.
    if (controller.getSnapshot() !== playback) {
      recordReactUpdateDiagnostic(input.onReactDiagnostic, 'health.capture.dispatch', () => ({
        reason: 'snapshot_mismatch',
      }));
      commitCapture((revision) => revision + 1);
    }
  }, [controller, input.presentation, input.session, input.canAccept, playback.presentationCompletion, input.turnPresentation]);

  useEffect(() => {
    const completion = playback.presentationCompletion;
    if (completion && input.session && matchesSession(completion, input.session) &&
      controller.getSnapshot().presentationCompletion === completion &&
      completion.resolvedTurnNumber >= (input.session.observedResolvedTurnNumber ?? 0)) {
      recordReactUpdateDiagnostic(input.onReactDiagnostic, 'health.completion.callback', () => ({
        resolvedTurn: completion.resolvedTurnNumber,
        presentationKey: completion.presentationKey,
      }), { completion });
      onComplete.current(completion);
    }
  }, [controller, playback.presentationCompletion, input.session]);

  const floor = retention.current.gameId === input.session?.identity.gameId ? retention.current.negativeFloor : 0;
  const selected = selectSessionHealthBarPresentation(playback, input.presentation, input.session, input.orientation, floor);
  return selected;
}

function useHealthBarAxisLength(regionRef: RefObject<HTMLDivElement | null>, orientation: HealthBarOrientation) {
  const [length, setLength] = useState(0);
  useLayoutEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    const measure = () => setLength(Math.max(0, region.getBoundingClientRect()[orientation === 'desktop' ? 'height' : 'width'] - 4));
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(region);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [regionRef, orientation]);
  return length;
}

export function useDesktopHealthBarAxisLength(regionRef: RefObject<HTMLDivElement | null>) {
  return useHealthBarAxisLength(regionRef, 'desktop');
}

export function useMobileHealthBarAxisLength(regionRef: RefObject<HTMLDivElement | null>) {
  return useHealthBarAxisLength(regionRef, 'mobile');
}

export function useHealthBarLegend(
  presentation: SessionHealthBarPresentation | null, length: number, orientation: HealthBarOrientation = 'desktop',
) {
  const sequence = presentation?.sequence;
  const transition = useMemo(() => sequence ? prepareHealthBarLegendTransition(
    sequence.previousScales[orientation], sequence.scales[orientation], orientation, length,
  ) : null, [sequence, length, orientation]);
  return transition && presentation
    ? sampleHealthBarLegendTransition(transition, presentation.scale, presentation.scaleProgress) : undefined;
}

export function useDesktopHealthBarLegend(presentation: SessionHealthBarPresentation | null, length: number) {
  return useHealthBarLegend(presentation, length, 'desktop');
}
