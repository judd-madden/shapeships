/**
 * SELECTORS
 * 
 * Pure getter functions for extracting data from raw game state.
 * These are dependency-light, rawState-safe helpers.
 */

import type { PublicTurnPhaseProgress } from './types';

function hasOwn(value: unknown, key: string): boolean {
  return value != null && Object.prototype.hasOwnProperty.call(Object(value), key);
}

export type AncientEnergyPool = {
  green: number;
  red: number;
  blue: number;
};

function normalizeAncientEnergyAmount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? value
    : 0;
}

export function getPublicAncientEnergyForPlayer(
  state: any,
  playerId: string | null | undefined
): AncientEnergyPool {
  const pool = playerId
    ? state?.publicState?.ancient?.energyByPlayerId?.[playerId]?.pool
    : null;

  return {
    green: normalizeAncientEnergyAmount(pool?.green),
    red: normalizeAncientEnergyAmount(pool?.red),
    blue: normalizeAncientEnergyAmount(pool?.blue),
  };
}

export function getPublicAncientEnergyCapacityForPlayer(
  state: any,
  playerId: string | null | undefined
): AncientEnergyPool {
  const remaining = getPublicAncientEnergyForPlayer(state, playerId);
  const sources = playerId
    ? state?.publicState?.ancient?.energyByPlayerId?.[playerId]?.sources
    : null;
  const sourceCapacity = Array.isArray(sources)
    ? sources.reduce<AncientEnergyPool>(
        (total, source) => ({
          green: total.green + normalizeAncientEnergyAmount(source?.amounts?.green),
          red: total.red + normalizeAncientEnergyAmount(source?.amounts?.red),
          blue: total.blue + normalizeAncientEnergyAmount(source?.amounts?.blue),
        }),
        { green: 0, red: 0, blue: 0 }
      )
    : { green: 0, red: 0, blue: 0 };

  return {
    green: Math.max(sourceCapacity.green, remaining.green),
    red: Math.max(sourceCapacity.red, remaining.red),
    blue: Math.max(sourceCapacity.blue, remaining.blue),
  };
}

export type ShipActivationCueSource = {
  playerId: string;
  sourceInstanceId: string;
};

/** Presentation DTO mirrored from the server; never inferred from fleet diffs. */
export type ResolvedActivationOutcome = {
  playerId: string;
  kind: 'destroy' | 'steal' | 'copy';
  source:
    | { type: 'ship'; instanceId: string; shipDefId: string; effectId: string }
    | { type: 'solar'; solarPowerId: 'SBLA'; ledgerEntryId: string; effectId: string }
    | { type: 'solar'; solarPowerId: 'SSIM'; ledgerEntryId: string; pendingCopyId: string;
        trigger?: { kind: 'cube_destruction'; sourceShipInstanceId: string; sourceEffectId: string } };
  targets: Array<{ playerId: string; shipInstanceId: string; destinationPlayerId?: string }>;
};

export function getResolvedOutcomeIdentity(outcome: ResolvedActivationOutcome): string {
  const source = outcome.source;
  return JSON.stringify([outcome.playerId, outcome.kind, source.type,
    source.type === 'solar' && source.solarPowerId === 'SSIM' ? source.pendingCopyId : source.effectId]);
}

function normalizeResolvedOutcomes(value: unknown): ResolvedActivationOutcome[] {
  if (!Array.isArray(value)) return [];
  const id = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
  const record = (v: unknown): v is Record<string, any> => v !== null && typeof v === 'object' && !Array.isArray(v);
  const seen = new Set<string>();
  const results: ResolvedActivationOutcome[] = [];
  for (const raw of value) {
    if (!record(raw) || !id(raw.playerId) || !record(raw.source)) continue;
    const s = raw.source;
    let source: ResolvedActivationOutcome['source'];
    if (s.type === 'ship' && ['destroy', 'steal'].includes(raw.kind) &&
        id(s.instanceId) && id(s.shipDefId) && id(s.effectId)) {
      source = { type: 'ship', instanceId: s.instanceId, shipDefId: s.shipDefId, effectId: s.effectId };
    } else if (s.type === 'solar' && s.solarPowerId === 'SBLA' && raw.kind === 'destroy' &&
        id(s.ledgerEntryId) && id(s.effectId)) {
      source = { type: 'solar', solarPowerId: 'SBLA', ledgerEntryId: s.ledgerEntryId, effectId: s.effectId };
    } else if (s.type === 'solar' && s.solarPowerId === 'SSIM' && raw.kind === 'copy' &&
        id(s.ledgerEntryId) && id(s.pendingCopyId)) {
      const t = s.trigger;
      if (t !== undefined && (!record(t) || t.kind !== 'cube_destruction' ||
          !id(t.sourceShipInstanceId) || !id(t.sourceEffectId))) continue;
      source = { type: 'solar', solarPowerId: 'SSIM', ledgerEntryId: s.ledgerEntryId, pendingCopyId: s.pendingCopyId,
        ...(t ? { trigger: { kind: 'cube_destruction', sourceShipInstanceId: t.sourceShipInstanceId, sourceEffectId: t.sourceEffectId } } : {}) };
    } else continue;
    if (!Array.isArray(raw.targets) || raw.targets.length === 0 || raw.targets.some((t: unknown) =>
      !record(t) || !id(t.playerId) || !id(t.shipInstanceId) || (raw.kind === 'steal' && !id(t.destinationPlayerId)))) continue;
    const outcome: ResolvedActivationOutcome = { playerId: raw.playerId, kind: raw.kind, source,
      targets: raw.targets.map((t: ResolvedActivationOutcome['targets'][number]) => ({ playerId: t.playerId,
        shipInstanceId: t.shipInstanceId, ...(raw.kind === 'steal' ? { destinationPlayerId: t.destinationPlayerId } : {}) })) };
    const identity = getResolvedOutcomeIdentity(outcome);
    if (!seen.has(identity)) { seen.add(identity); results.push(outcome); }
  }
  return results;
}

export type ShipActivationCueBatch = {
  key: string;
  turnNumber: number;
  phaseKey: string;
  seq: number;
  sources: ShipActivationCueSource[];
  resolvedOutcomes?: ResolvedActivationOutcome[];
};

function normalizeShipActivationCueBatches(
  rawBatches: unknown
): ShipActivationCueBatch[] {
  if (!Array.isArray(rawBatches)) return [];

  const batches: ShipActivationCueBatch[] = [];
  for (const rawBatch of rawBatches) {
    if (!rawBatch || typeof rawBatch !== 'object') continue;
    if (
      typeof rawBatch.key !== 'string' ||
      rawBatch.key.length === 0 ||
      typeof rawBatch.turnNumber !== 'number' ||
      !Number.isFinite(rawBatch.turnNumber) ||
      typeof rawBatch.phaseKey !== 'string' ||
      rawBatch.phaseKey.length === 0 ||
      typeof rawBatch.seq !== 'number' ||
      !Number.isFinite(rawBatch.seq) ||
      !Array.isArray(rawBatch.sources)
    ) {
      continue;
    }

    const sources: ShipActivationCueSource[] = [];
    const seenSources = new Set<string>();
    for (const rawSource of rawBatch.sources) {
      if (
        !rawSource ||
        typeof rawSource !== 'object' ||
        typeof rawSource.playerId !== 'string' ||
        rawSource.playerId.length === 0 ||
        typeof rawSource.sourceInstanceId !== 'string' ||
        rawSource.sourceInstanceId.length === 0
      ) {
        continue;
      }

      const sourceKey = `${rawSource.playerId}\u0000${rawSource.sourceInstanceId}`;
      if (seenSources.has(sourceKey)) continue;

      seenSources.add(sourceKey);
      sources.push({
        playerId: rawSource.playerId,
        sourceInstanceId: rawSource.sourceInstanceId,
      });
    }

    const resolvedOutcomes = normalizeResolvedOutcomes(rawBatch.resolvedOutcomes);
    if (sources.length === 0 && resolvedOutcomes.length === 0) continue;
    batches.push({
      key: rawBatch.key,
      turnNumber: rawBatch.turnNumber,
      phaseKey: rawBatch.phaseKey,
      seq: rawBatch.seq,
      sources,
      ...(resolvedOutcomes.length ? { resolvedOutcomes } : {}),
    });
  }

  return batches.slice(-8);
}

export function getShipActivationCueBatches(
  state: any
): ShipActivationCueBatch[] {
  const publicPresentationEvents = state?.publicState?.presentationEvents;
  const rawPublicBatches = hasOwn(
    publicPresentationEvents,
    'shipActivationCueBatches'
  )
    ? publicPresentationEvents.shipActivationCueBatches
    : state?.publicState?.shipActivationCueBatches;
  const rawRequesterBatches =
    state?.requester?.presentationEvents?.shipActivationCueBatches;

  return [
    ...normalizeShipActivationCueBatches(rawPublicBatches),
    // Requester feedback is source-only, even if a malformed/private DTO adds outcomes.
    ...normalizeShipActivationCueBatches(rawRequesterBatches).map(({ resolvedOutcomes: _outcomes, ...batch }) => batch),
  ];
}

/**
 * Extract phaseKey from state with fallback normalization
 */
export function getPhaseKey(state: any): string {
  if (state?.meta?.phaseKey) {
    return state.meta.phaseKey;
  }

  if (state?.phaseKey) {
    return state.phaseKey;
  }
  
  if (state?.gameData?.phaseKey) {
    return state.gameData.phaseKey;
  }
  
  // Fallback: construct from major/sub fields
  const major =
    state?.gameData?.currentPhase ??
    state?.currentPhase ??
    state?.turnData?.currentMajorPhase;
  
  const sub =
    state?.gameData?.currentSubPhase ??
    state?.currentSubPhase ??
    state?.turnData?.currentSubPhase;
  
  if (major && sub) {
    return `${major}.${sub}`;
  }
  
  return 'unknown';
}

/**
 * Extract turn number from state with fallback
 */
export function getTurnNumber(state: any): number {
  return (
    state?.meta?.turnNumber ??
    state?.gameData?.turnData?.turnNumber ??
    state?.gameData?.turnNumber ??
    state?.turnNumber ??
    1
  );
}

export function getPublicTurnPhaseProgress(
  state: any,
): PublicTurnPhaseProgress | null {
  const value = state?.publicState?.turnPhaseProgress;
  if (
    !value ||
    !Number.isInteger(value.turnNumber) ||
    value.turnNumber <= 0 ||
    typeof value.firstStrike?.expected !== 'boolean' ||
    typeof value.firstStrike?.occurred !== 'boolean' ||
    typeof value.charges?.expected !== 'boolean' ||
    typeof value.charges?.occurred !== 'boolean'
  ) {
    return null;
  }

  return {
    turnNumber: value.turnNumber,
    firstStrike: {
      expected: value.firstStrike.expected,
      occurred: value.firstStrike.occurred,
    },
    charges: {
      expected: value.charges.expected,
      occurred: value.charges.occurred,
    },
  };
}

export function getGameStatus(state: any): string {
  return (
    (typeof state?.status === 'string' ? state.status : undefined) ??
    (typeof state?.gameData?.status === 'string' ? state.gameData.status : undefined) ??
    'unknown'
  );
}

export function isGameFinished(state: any): boolean {
  return (
    state?.status === 'finished' ||
    state?.gameData?.status === 'finished'
  );
}

export function getWinnerPlayerId(state: any): any {
  if (hasOwn(state?.result, 'winnerPlayerId')) {
    return state.result.winnerPlayerId ?? null;
  }

  if (hasOwn(state, 'winnerPlayerId')) {
    return state.winnerPlayerId ?? null;
  }

  return null;
}

export function getResultReason(state: any): any {
  if (hasOwn(state?.result, 'resultReason')) {
    return state.result.resultReason ?? null;
  }

  if (hasOwn(state, 'resultReason')) {
    return state.resultReason ?? null;
  }

  return null;
}

export function getPlayers(state: any): any[] {
  if (Array.isArray(state?.publicState?.players)) {
    return state.publicState.players;
  }

  return Array.isArray(state?.players) ? state.players : [];
}

export type RequesterSelectedSpecies =
  | 'human'
  | 'xenite'
  | 'centaur'
  | 'ancient';

const REQUESTER_SELECTED_SPECIES = new Set<RequesterSelectedSpecies>([
  'human',
  'xenite',
  'centaur',
  'ancient',
]);

export function getRequesterSelectedSpecies(
  state: any,
  requesterId: string | null | undefined,
): RequesterSelectedSpecies | null {
  if (typeof requesterId !== 'string' || requesterId.length === 0) {
    return null;
  }

  const responseRequester = state?.requester;
  if (
    typeof responseRequester?.playerId !== 'string' ||
    responseRequester.playerId !== requesterId
  ) {
    return null;
  }

  const selectedSpecies = responseRequester?.speciesSelection?.selectedSpecies;
  return REQUESTER_SELECTED_SPECIES.has(selectedSpecies)
    ? selectedSpecies
    : null;
}

export function getPlayerUsers(state: any): any[] {
  return getPlayers(state).filter((player: any) => player?.role === 'player');
}

export function getPlayerIdentityKey(player: any): string | null {
  return player?.id ?? player?.playerId ?? player?.sessionId ?? null;
}

export function findPlayerByIdentity(state: any, playerId: string | null): any | null {
  if (!playerId) {
    return null;
  }

  return getPlayers(state).find((player: any) =>
    player?.id === playerId ||
    player?.playerId === playerId ||
    player?.sessionId === playerId
  ) ?? null;
}

export function getTurnCommitments(state: any): any {
  if (hasOwn(state?.requester?.turnData, 'commitments') && state.requester.turnData.commitments != null) {
    return state.requester.turnData.commitments;
  }

  if (hasOwn(state?.publicState?.turnData, 'commitments') && state.publicState.turnData.commitments != null) {
    return state.publicState.turnData.commitments;
  }

  if (hasOwn(state?.gameData?.turnData, 'commitments') && state.gameData.turnData.commitments != null) {
    return state.gameData.turnData.commitments;
  }

  if (hasOwn(state?.turnData, 'commitments') && state.turnData.commitments != null) {
    return state.turnData.commitments;
  }

  return {};
}

export function getCommitmentForPlayer(
  state: any,
  commitKey: string,
  playerId: string | null | undefined
): any | null {
  if (!commitKey || !playerId) {
    return null;
  }

  return getTurnCommitments(state)?.[commitKey]?.[playerId] ?? null;
}

export function isCommitmentCommitted(commitment: any): boolean {
  return (
    commitment?.hasCommitted === true ||
    (typeof commitment?.commitHash === 'string' && commitment.commitHash.trim().length > 0) ||
    commitment?.committedAt != null
  );
}

export function isCommitmentRevealed(commitment: any): boolean {
  return (
    commitment?.hasRevealed === true ||
    commitment?.revealPayload != null ||
    commitment?.revealedAt != null
  );
}

export function getPhaseReadiness(state: any): any[] {
  if (Array.isArray(state?.publicState?.phaseReadiness)) {
    return state.publicState.phaseReadiness;
  }

  if (Array.isArray(state?.phaseReadiness)) {
    return state.phaseReadiness;
  }

  if (Array.isArray(state?.gameData?.phaseReadiness)) {
    return state.gameData.phaseReadiness;
  }

  return [];
}

export function isPlayerReadyForPhase(state: any, playerId: string | null | undefined): boolean {
  if (!playerId) {
    return false;
  }

  return getPhaseReadiness(state).some((readiness: any) =>
    readiness?.playerId === playerId && readiness?.isReady === true
  );
}

export function getAvailableActions(state: any): any[] | null | undefined {
  if (hasOwn(state?.requester, 'availableActions')) {
    return state.requester.availableActions;
  }

  if (hasOwn(state, 'availableActions')) {
    return state.availableActions;
  }

  return undefined;
}

export function getBuildEconomyByPlayerId(state: any): Record<string, any> | undefined {
  if (hasOwn(state?.requester, 'buildEconomyByPlayerId')) {
    return state.requester.buildEconomyByPlayerId;
  }

  if (hasOwn(state, 'buildEconomyByPlayerId')) {
    return state.buildEconomyByPlayerId;
  }

  return undefined;
}

export function getBuildEconomyForPlayer(state: any, playerId: string | null | undefined): any | null {
  if (!playerId) {
    return null;
  }

  if (hasOwn(state?.requester, 'buildEconomy') && state?.requester?.playerId === playerId) {
    return state.requester.buildEconomy;
  }

  const buildEconomyByPlayerId = getBuildEconomyByPlayerId(state);
  return buildEconomyByPlayerId?.[playerId] ?? null;
}

export function getBonusLinesByPlayerId(state: any): Record<string, number> | undefined {
  if (hasOwn(state?.publicState, 'bonusLinesByPlayerId')) {
    return state.publicState.bonusLinesByPlayerId;
  }

  if (hasOwn(state, 'bonusLinesByPlayerId')) {
    return state.bonusLinesByPlayerId ?? undefined;
  }

  return undefined;
}

export function getBonusLinesOnEvenByPlayerId(state: any): Record<string, number> | undefined {
  if (hasOwn(state?.publicState, 'bonusLinesOnEvenByPlayerId')) {
    return state.publicState.bonusLinesOnEvenByPlayerId;
  }

  if (hasOwn(state, 'bonusLinesOnEvenByPlayerId')) {
    return state.bonusLinesOnEvenByPlayerId ?? undefined;
  }

  return undefined;
}

export function getSavedLinesByPlayerId(state: any): Record<string, number> | undefined {
  if (hasOwn(state?.publicState, 'savedLinesByPlayerId')) {
    return state.publicState.savedLinesByPlayerId;
  }

  if (hasOwn(state, 'savedLinesByPlayerId')) {
    return state.savedLinesByPlayerId ?? undefined;
  }

  return undefined;
}

export function getJoiningLinesByPlayerId(state: any): Record<string, number> | undefined {
  if (hasOwn(state?.publicState, 'joiningLinesByPlayerId')) {
    return state.publicState.joiningLinesByPlayerId;
  }

  if (hasOwn(state, 'joiningLinesByPlayerId')) {
    return state.joiningLinesByPlayerId ?? undefined;
  }

  return undefined;
}

export function getJoiningBonusLinesByPlayerId(state: any): Record<string, number> | undefined {
  if (hasOwn(state?.publicState, 'joiningBonusLinesByPlayerId')) {
    return state.publicState.joiningBonusLinesByPlayerId;
  }

  if (hasOwn(state, 'joiningBonusLinesByPlayerId')) {
    return state.joiningBonusLinesByPlayerId ?? undefined;
  }

  return undefined;
}

export function getBonusBreakdownByPlayerId(state: any): Record<string, unknown> | undefined {
  if (hasOwn(state?.publicState, 'bonusBreakdownByPlayerId')) {
    return state.publicState.bonusBreakdownByPlayerId;
  }

  if (hasOwn(state, 'bonusBreakdownByPlayerId')) {
    return state.bonusBreakdownByPlayerId ?? undefined;
  }

  return undefined;
}

/** Read the whole aggregate envelope from one projection, including missing fields.
 * An incomplete public envelope cannot borrow raw-state provenance or totals. */
export function getLastTurnResolvedHealthFacts(state: any) {
  if (hasOwn(state?.publicState, 'lastTurnStats')) {
    const stats = state.publicState.lastTurnStats;
    return { healthResolution: stats?.healthResolution as unknown,
      damage: stats?.damageByPlayerId as unknown, healing: stats?.healByPlayerId as unknown,
      net: stats?.netByPlayerId as unknown };
  }
  return { healthResolution: state?.gameData?.lastTurnHealthResolution as unknown,
    damage: getLastTurnDamageByPlayerId(state), healing: getLastTurnHealByPlayerId(state),
    net: getLastTurnNetByPlayerId(state) };
}

export function getLastTurnNetByPlayerId(state: any): Record<string, unknown> | undefined {
  if (hasOwn(state?.publicState?.lastTurnStats, 'netByPlayerId')) {
    return state.publicState.lastTurnStats.netByPlayerId;
  }

  if (hasOwn(state?.gameData, 'lastTurnNetByPlayerId')) {
    return state.gameData.lastTurnNetByPlayerId ?? undefined;
  }

  return state?.lastTurnNetByPlayerId;
}

export function getLastTurnHealByPlayerId(state: any): Record<string, unknown> | undefined {
  if (hasOwn(state?.publicState?.lastTurnStats, 'healByPlayerId')) {
    return state.publicState.lastTurnStats.healByPlayerId;
  }

  if (hasOwn(state?.gameData, 'lastTurnHealByPlayerId')) {
    return state.gameData.lastTurnHealByPlayerId ?? undefined;
  }

  return state?.lastTurnHealByPlayerId;
}

export function getLastTurnDamageByPlayerId(state: any): Record<string, unknown> | undefined {
  if (hasOwn(state?.publicState?.lastTurnStats, 'damageByPlayerId')) {
    return state.publicState.lastTurnStats.damageByPlayerId;
  }

  if (hasOwn(state?.gameData, 'lastTurnDamageByPlayerId')) {
    return state.gameData.lastTurnDamageByPlayerId ?? undefined;
  }

  return state?.lastTurnDamageByPlayerId;
}

export function getLastTurnDamageDealtBreakdownByPlayerId(state: any): Record<string, unknown> | undefined {
  if (hasOwn(state?.requester, 'lastTurnDamageDealtBreakdownByPlayerId')) {
    return state.requester.lastTurnDamageDealtBreakdownByPlayerId;
  }

  if (hasOwn(state, 'lastTurnDamageDealtBreakdownByPlayerId')) {
    return state.lastTurnDamageDealtBreakdownByPlayerId ?? undefined;
  }

  return state?.publicState?.lastTurnDamageDealtBreakdownByPlayerId;
}

export function getLastTurnHealingReceivedBreakdownByPlayerId(state: any): Record<string, unknown> | undefined {
  if (hasOwn(state?.requester, 'lastTurnHealingReceivedBreakdownByPlayerId')) {
    return state.requester.lastTurnHealingReceivedBreakdownByPlayerId;
  }

  if (hasOwn(state, 'lastTurnHealingReceivedBreakdownByPlayerId')) {
    return state.lastTurnHealingReceivedBreakdownByPlayerId ?? undefined;
  }

  return state?.publicState?.lastTurnHealingReceivedBreakdownByPlayerId;
}

export function getKnoRerollPassIndex(state: any): any {
  if (hasOwn(state?.gameData?.turnData, 'knoRerollPassIndex')) {
    return state.gameData.turnData.knoRerollPassIndex;
  }

  return state?.turnData?.knoRerollPassIndex;
}

export function getPhaseHold(state: any): any {
  if (hasOwn(state?.gameData?.turnData, 'phaseHold')) {
    return state.gameData.turnData.phaseHold;
  }

  return state?.turnData?.phaseHold;
}

export function getChronoswarmRolls(state: any): unknown[] | undefined {
  const rolls = hasOwn(state?.publicState?.visibleDice, 'chronoswarmRolls')
    ? state.publicState.visibleDice.chronoswarmRolls
    : hasOwn(state?.gameData?.turnData, 'chronoswarmRolls')
    ? state.gameData.turnData.chronoswarmRolls
    : state?.turnData?.chronoswarmRolls;
  return Array.isArray(rolls) ? rolls : undefined;
}

export function getEffectiveDiceValueForPlayer(
  state: any,
  playerId: string | null | undefined,
  fallbackDiceValue: unknown
): 1 | 2 | 3 | 4 | 5 | 6 {
  const candidates = [
    playerId
      ? state?.publicState?.visibleDice?.effectiveDiceRollByPlayerId?.[playerId]
      : undefined,
    playerId
      ? state?.gameData?.turnData?.effectiveDiceRollByPlayerId?.[playerId]
      : undefined,
    fallbackDiceValue,
    1,
  ];

  for (const candidate of candidates) {
    if (
      typeof candidate === 'number' &&
      Number.isInteger(candidate) &&
      candidate >= 1 &&
      candidate <= 6
    ) {
      return candidate as 1 | 2 | 3 | 4 | 5 | 6;
    }
  }

  return 1;
}

export function getCubeDiceValueByPlayerId(
  state: any
): Record<string, 1 | 2 | 3 | 4 | 5 | 6> {
  const rawValues = state?.publicState?.visibleDice?.cubeDiceValueByPlayerId;
  if (!rawValues || typeof rawValues !== 'object' || Array.isArray(rawValues)) {
    return {};
  }

  const normalized: Record<string, 1 | 2 | 3 | 4 | 5 | 6> = {};
  for (const [playerId, value] of Object.entries(rawValues)) {
    if (playerId.trim().length === 0) continue;
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > 6
    ) {
      continue;
    }

    normalized[playerId] = value as 1 | 2 | 3 | 4 | 5 | 6;
  }

  return normalized;
}

export function getCubeDiceUsedByPlayerId(state: any): Record<string, true> {
  const usedByPlayerId: Record<string, true> = {};
  const resolvedOverrides = state?.gameData?.turnData?.diceOverrideSourceByPlayerId;

  if (
    resolvedOverrides &&
    typeof resolvedOverrides === 'object' &&
    !Array.isArray(resolvedOverrides)
  ) {
    for (const [playerId, source] of Object.entries(resolvedOverrides)) {
      if (playerId.trim().length > 0 && source === 'CUB') {
        usedByPlayerId[playerId] = true;
      }
    }
  }

  const requesterPlayerId = state?.requester?.playerId;
  const pendingChoices = state?.gameData?.turnData?.pendingCubeDiceChoiceByPlayerId;
  if (
    typeof requesterPlayerId === 'string' &&
    requesterPlayerId.trim().length > 0 &&
    pendingChoices &&
    typeof pendingChoices === 'object' &&
    !Array.isArray(pendingChoices) &&
    typeof pendingChoices[requesterPlayerId] === 'string' &&
    pendingChoices[requesterPlayerId].startsWith('cube:')
  ) {
    usedByPlayerId[requesterPlayerId] = true;
  }

  return usedByPlayerId;
}

function normalizeStringListMap(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([playerId, rawIds]) => [
      playerId,
      Array.isArray(rawIds)
        ? Array.from(new Set(rawIds.filter(
            (instanceId): instanceId is string =>
              typeof instanceId === 'string' && instanceId.trim().length > 0
          )))
        : [],
    ])
  );
}

export function getMaterializedSimulacrumFleetInstanceIdsByPlayerId(
  state: any
): Record<string, string[]> {
  return normalizeStringListMap(
    state?.publicState?.ancient
      ?.materializedSimulacrumFleetInstanceIdsByPlayerId
  );
}

export function getMaterializedSimulacrumLedgerEntryIdsByPlayerId(
  state: any
): Record<string, string[]> {
  return normalizeStringListMap(
    state?.publicState?.ancient
      ?.materializedSimulacrumLedgerEntryIdsByPlayerId
  );
}

export function getShipsByPlayerId(state: any): Record<string, any[]> {
  let baseShipsByPlayerId: Record<string, any[]>;
  if (hasOwn(state?.publicState, 'ships') && state.publicState.ships != null) {
    baseShipsByPlayerId = state.publicState.ships;
  } else if (hasOwn(state?.publicState, 'fleets') && state.publicState.fleets != null) {
    baseShipsByPlayerId = state.publicState.fleets;
  } else if (hasOwn(state?.gameData, 'ships') && state.gameData.ships != null) {
    baseShipsByPlayerId = state.gameData.ships;
  } else if (hasOwn(state, 'ships') && state.ships != null) {
    baseShipsByPlayerId = state.ships;
  } else {
    baseShipsByPlayerId = {};
  }

  return baseShipsByPlayerId;
}

export function getShipsForPlayer(state: any, playerId: string | null | undefined): any[] {
  if (!playerId) {
    return [];
  }

  const shipsByPlayerId = getShipsByPlayerId(state);
  return Array.isArray(shipsByPlayerId[playerId]) ? shipsByPlayerId[playerId] : [];
}

export function getChargeScopedFleetForPlayer(
  state: any,
  playerId: string | null | undefined
): any[] {
  if (!playerId) {
    return [];
  }

  const phaseKey = getPhaseKey(state);
  if (phaseKey === 'battle.charge_declaration') {
    const snapshot =
      state?.gameData?.turnData?.chargeDeclarationFleetSnapshotByPlayerId?.[playerId];
    if (Array.isArray(snapshot)) {
      return snapshot;
    }
  }

  return getShipsForPlayer(state, playerId);
}

export function getVoidShipsByPlayerId(state: any): Record<string, any[]> {
  if (hasOwn(state?.publicState, 'voidShipsByPlayerId')) {
    return state.publicState.voidShipsByPlayerId ?? {};
  }

  if (hasOwn(state?.gameData, 'voidShipsByPlayerId')) {
    return state.gameData.voidShipsByPlayerId ?? {};
  }

  return state?.voidShipsByPlayerId ?? {};
}

export function getFrigateTriggerByInstanceId(state: any): Record<string, unknown> {
  if (hasOwn(state?.gameData?.powerMemory, 'frigateTriggerByInstanceId')) {
    return state.gameData.powerMemory.frigateTriggerByInstanceId ?? {};
  }

  return state?.powerMemory?.frigateTriggerByInstanceId ?? {};
}

/**
 * Format clock time as MM:SS
 */
export function formatClock(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format milliseconds as MM:SS for clock display
 */
export function formatClockMs(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  return formatClock(totalSeconds);
}

/**
 * Extract the configured clock increment from authoritative full-state data.
 * HEAD clock snapshots intentionally do not participate in this selector.
 */
export function getConfiguredClockIncrementSeconds(state: any): number | null {
  const incrementMs = state?.gameData?.clock?.timeControl?.incrementMs;

  if (typeof incrementMs !== 'number' || !Number.isFinite(incrementMs) || incrementMs <= 0) {
    return null;
  }

  const incrementSeconds = Math.floor(incrementMs / 1000);
  return incrementSeconds > 0 ? incrementSeconds : null;
}

/**
 * Extract clock data from server state
 */
export function getClockData(state: any): {
  chargeStartsAtMsByPlayerId?: Record<string, number>;
  remainingMsByPlayerId: Record<string, number>;
  clocksAreLive: boolean;
  serverNowMs: number;
} {
  const publicStateHasClock = hasOwn(state?.publicState, 'clock');
  const rootHasClock = hasOwn(state, 'clock');
  const usesLegacyClock = !publicStateHasClock && !rootHasClock;
  const clock = publicStateHasClock
    ? state.publicState.clock
    : rootHasClock
    ? state.clock
    : state?.gameData?.clock;
  
  if (!clock) {
    return {
      remainingMsByPlayerId: {},
      clocksAreLive: false,
      serverNowMs: Date.now(),
    };
  }
  
  const remainingMsByPlayerId = clock.remainingMsByPlayerId ?? {};
  
  // Normalized/public clock snapshots are authoritative and fail safe to paused.
  // Only legacy nested clocks may infer liveness when the field is absent.
  // Legacy inference treats clocks as live ONLY if:
  //   - Clock has at least one player time
  //   - Turn number >= 1 (not setup)
  //   - Phase is NOT setup.species_selection
  let clocksAreLive: boolean;
  
  if (!usesLegacyClock) {
    clocksAreLive = clock.clocksAreLive === true;
  } else if (typeof clock.clocksAreLive === 'boolean') {
    clocksAreLive = clock.clocksAreLive;
  } else {
    // Extract phaseKey and turnNumber using same legacy fallbacks as elsewhere
    const major = state?.gameData?.currentPhase ?? state?.currentPhase ?? 'setup';
    const sub = state?.gameData?.currentSubPhase ?? state?.currentSubPhase ?? 'species_selection';
    const phaseKey = `${major}.${sub}`;
    const turnNumber = state?.gameData?.turnNumber ?? state?.turnNumber ?? 0;
    
    clocksAreLive = 
      Object.keys(remainingMsByPlayerId).length > 0 &&
      turnNumber >= 1 &&
      phaseKey !== 'setup.species_selection';
  }
  
  // Public projections anchor at serverNowMs. Legacy clocks retain their
  // internal lastUpdateAtMs fallback for migration compatibility.
  const serverNowMs = usesLegacyClock
    ? clock.lastUpdateAtMs ?? clock.serverNowMs ?? Date.now()
    : clock.serverNowMs ?? Date.now();
  
  return {
    remainingMsByPlayerId,
    clocksAreLive,
    serverNowMs,
    ...(clock.chargeStartsAtMsByPlayerId ? { chargeStartsAtMsByPlayerId: clock.chargeStartsAtMsByPlayerId } : {}),
  };
}
