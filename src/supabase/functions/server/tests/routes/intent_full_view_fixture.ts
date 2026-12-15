import { Hono } from 'npm:hono';
import { registerGameRoutes } from '../../routes/game_routes.ts';
import { registerIntentRoutes, type IntentViewOptions } from '../../routes/intent_routes.ts';
import { normalizeAncientGameState } from '../../engine/state/ancientState.ts';
import type { ConditionalWriteResult, IntentPersistence } from '../../routes/intent_persistence.ts';
import { extractionFixtures } from './game_state_view_parity_fixtures.ts';

export const VIEW_NOW_MS = 1800000000000;

export function fullViewAncientChargeCase() {
  const state = structuredClone(extractionFixtures.find(f => f.name === 'accepted-ancient-charge')!.state);
  state.gameData.ancient.acceptedDeclarationByPlayerId = {};
  return { state, body: { intentType: 'CHARGE_DECLARATION_SUBMIT', payload: {
    contractVersion: 1, declarationId: 'full-view-charge', ordinaryChargeActions: [],
    solarCasts: [{ solarPowerId: 'SLIF' }], autocastEnabled: true,
  } } };
}

export function fullViewBuildState(bot = false, carrier = false): any {
  const prelude = () => ({ turnNumber: 1, requiredPassCount: 1, activePassIndex: 1,
    status: 'complete', eligibleSourcePowers: [], resolvedSourcePowerKeysByPass: {} });
  const state: any = normalizeAncientGameState({
    gameId: 'full-view-game', status: 'active', stateRevision: 5, turnNumber: 1,
    players: ['p1', 'p2'].map(id => ({ id, name: id, role: 'player', faction: 'human', health: 25, lines: 12, joiningLines: 0 })),
    controllersByPlayerId: { p1: { kind: 'human' }, p2: bot
      ? { kind: 'bot', speciesId: 'HUM', chosenPlanId: 'hum_orbital_carrier_tactical' } : { kind: 'human' } },
    gameData: { turnNumber: 1, currentPhase: 'build', currentSubPhase: 'drawing', phaseReadiness: [],
      ships: { p1: [], p2: [] }, powerMemory: { onceOnlyFired: {}, frigateTriggerByInstanceId: {} },
      turnData: { turnNumber: 1, currentMajorPhase: 'build', currentSubPhase: 'drawing', commitments: {},
        effectiveDiceRollByPlayerId: { p1: 4, p2: 4 },
        drawingPreludeByPlayerId: { p1: prelude(), p2: prelude() }, buildDrawingPublicFleetByPlayerId: { p1: [], p2: [] } } },
    battleLogScratch: { currentTurnCapture: null, lastFinalizedTurnNumber: null, archiveCheckpoint: null },
  }).state;
  if (carrier) {
    state.gameData.ships.p2 = [{ instanceId: 'bot-car', shipDefId: 'CAR', chargesCurrent: 4, createdTurn: 0 }];
    state.gameData.turnData.buildDrawingPublicFleetByPlayerId.p2 = structuredClone(state.gameData.ships.p2);
    state.gameData.turnData.drawingPreludeByPlayerId.p2 = { ...prelude(), status: 'awaiting_actions', eligibleSourcePowers: [
      { key: 'bot-car:CAR#0', sourceInstanceId: 'bot-car', shipDefId: 'CAR', rawPowerIndex: 0, mode: 'interactive' },
    ] };
  }
  return state;
}

export class FullViewPersistence implements IntentPersistence {
  store = new Map<string, any>();
  gameWrites: any[] = [];
  loads: string[] = [];
  beforeGameWrite?: (value: any) => ConditionalWriteResult | undefined;
  async load(key: string) {
    this.loads.push(key);
    return this.store.has(key) ? { status: 'found' as const, value: structuredClone(this.store.get(key)) } : { status: 'missing' as const };
  }
  async conditionalUpdate(args: Parameters<IntentPersistence['conditionalUpdate']>[0]): Promise<ConditionalWriteResult> {
    if (args.revisionField === 'stateRevision') {
      const scripted = this.beforeGameWrite?.(args.value);
      if (scripted) return scripted;
    }
    const current = this.store.get(args.key);
    if (!current || (args.expected.kind === 'valid'
      ? current[args.revisionField] !== args.expected.revision
      : Object.hasOwn(current, args.revisionField))) return { status: 'conflict' };
    this.store.set(args.key, structuredClone(args.value));
    if (args.revisionField === 'stateRevision') this.gameWrites.push(structuredClone(args.value));
    return { status: 'updated' };
  }
  async insertIfMissing(key: string, value: any): Promise<ConditionalWriteResult> {
    if (this.store.has(key)) return { status: 'conflict' };
    this.store.set(key, structuredClone(value));
    return { status: 'updated' };
  }
}

export function fullViewFixture(state = fullViewBuildState(), options: IntentViewOptions = {}) {
  const persistence = new FullViewPersistence();
  persistence.store.set(`game_${state.gameId}`, structuredClone(state));
  const side = new Map<string, any>();
  const app = new Hono();
  const get = async (key: string) => structuredClone(side.get(key));
  const set = async (key: string, value: any) => { side.set(key, structuredClone(value)); };
  const session = async (c: any) => ({ sessionId: c.req.header('x-player-id') ?? 'p1' });
  registerGameRoutes(app, get, set, session, () => 'unused', persistence as any, undefined, { mode: 'off' });
  registerIntentRoutes(app, get, set, session, persistence, { mode: 'off' }, undefined, {}, options);
  return {
    app, persistence,
    post: (body: any, viewer = 'p1') => app.request('/make-server-825e19ab/intent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-player-id': viewer },
      body: JSON.stringify({ gameId: state.gameId, turnNumber: state.gameData.turnNumber,
        responseView: 'full-v1', ...body }),
    }),
    get: (viewer = 'p1') => app.request(`/make-server-825e19ab/game-state/${state.gameId}`, { headers: { 'x-player-id': viewer } }),
  };
}

export const EMPTY_BUILD = { intentType: 'BUILD_SUBMIT', payload: { builds: [] }, nonce: 'human-build' };
