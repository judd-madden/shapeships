import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from './components/ui/button';

// Force rebuild - fixed intents.ts species verification
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';
import { Input } from './components/ui/input';
import { projectId, publicAnonKey } from './utils/supabase/info';
import { gameFunctionBaseUrl } from './utils/supabase/runtimeConfig';
import { gameFunctionFetch } from './utils/supabase/gameFunctionFetch';
import { ensureSession, authenticatedFetch, authenticatedGet, authenticatedPostWithSessionRecovery, getSessionToken, getSessionDisplayName, getSessionGeneration, clearSession, subscribeSessionEntryRequired, SessionRequestError } from './utils/sessionManager';
import ScreenManager from './components/ScreenManager';
import type { CreatePrivateGameSettings } from './components/panels/CreatePrivateGamePanel';
import { GameScreenLoader, preloadGameScreen } from './game/display/GameScreenLoader';
import { usePlayer } from './game/hooks/usePlayer';
import { getAccountStore } from './game/client/account/accountStore';
import { useAccountState } from './game/client/account/useAccountState';
import { getMissionProgressRuntime } from './game/client/gameSession/mission/missionProgressRuntime';
import type { ClaimNameActions } from './game/client/account/claimNameForm';
import type { EntryNotice } from './game/client/account/entryForm';
import { getPlayerPreferencesStore } from './game/client/preferences/playerPreferences';
import { useMusicScene } from './game/client/audio/music/useMusic';
import { bootstrapRememberedAccount, createEntryAccountActions, entryNoticeForRefusal, observeAccountSession, type AccountStartupOutcome } from './game/client/gameSession/accountSessionWiring';
import { useWinStreakMenu } from './game/client/winStreak/useWinStreakProfile';
import { accountStreakRequestBody } from './game/client/winStreak/accountWorkflow';
import { WIN_STREAK_RECONCILIATION_TIMEOUT_MS } from './game/client/winStreak/workflow';

// Unused in production. The annotations let the build drop these screens completely.
const GraphicsTest = /* @__PURE__ */ React.lazy(() => import('./components/dev/GraphicsTest'));
const BuildKitShowcase = /* @__PURE__ */ React.lazy(() =>
  import('./components/dev/BuildKitShowcase').then(({ BuildKitShowcase }) => ({ default: BuildKitShowcase }))
);
const ActionPanelsGallery = /* @__PURE__ */ React.lazy(() =>
  import('./components/dev/ActionPanelsGallery').then(({ ActionPanelsGallery }) => ({ default: ActionPanelsGallery }))
);

const IS_LOCAL_VITE_DEV = import.meta.env.DEV && window.location.hostname === 'localhost';


// Dashboard view type
type DashboardViewId = 'deployment' | 'auth' | 'graphicsTest' | 'buildKit' | 'gameScreen' | 'actionPanelsGallery';

type AppMode = 'dev' | 'player' | 'game';
type PlayerShellId = 'login' | 'menu';

interface RouteState {
  mode: AppMode;
  dashboardView: DashboardViewId;
  pendingInviteGameId: string | null;
}

const DASHBOARD_VIEW_IDS: DashboardViewId[] = [
  'deployment',
  'auth',
  'graphicsTest',
  'buildKit',
  'gameScreen',
  'actionPanelsGallery',
];

// Dashboard entries configuration
const DASHBOARD_ENTRIES: Array<{ id: DashboardViewId; label: string; alphaDisabled?: boolean }> = [
  { id: 'gameScreen', label: 'Game Screen' },
  { id: 'graphicsTest', label: 'Graphics Test' },
  { id: 'buildKit', label: 'Build Kit' },
    { id: 'actionPanelsGallery', label: 'Action Panels Gallery' },
    { id: 'deployment', label: 'Deployment Test' },
  { id: 'auth', label: 'Authentication', alphaDisabled: true },
];

// URL helper functions
function readDashboardViewFromUrl(): DashboardViewId {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') as DashboardViewId | null;

  if (view && DASHBOARD_VIEW_IDS.includes(view)) {
    return view;
  }

  return 'deployment';
}

function readGameIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('game');
}

function readViewModeFromUrl(): 'dashboard' | 'playerMode' | 'gameFullscreen' {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  
  // If view=gameScreenFull, always fullscreen
  if (view === 'gameScreenFull') {
    return 'gameFullscreen';
  }
  
  // Backward compatibility: view=gameScreen with game param → fullscreen
  if (view === 'gameScreen') {
    const game = params.get('game');
    if (game && game.length > 0) {
      return 'gameFullscreen';
    }
  }
  
  // Default to dashboard
  return 'dashboard';
}

function hasStoredPlayerIdentity(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return Boolean(
      window.sessionStorage.getItem('shapeships-player-id') &&
      window.sessionStorage.getItem('shapeships-player-name')
    );
  } catch {
    return false;
  }
}

function hasDirectGameAccess(hasUsablePlayerIdentity: boolean): boolean {
  return Boolean(getSessionToken() && hasUsablePlayerIdentity);
}

function readRouteStateFromUrl(hasUsablePlayerIdentity: boolean = hasStoredPlayerIdentity()): RouteState {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  const requestedGameId = params.get('game');

  if (IS_LOCAL_VITE_DEV && view && DASHBOARD_VIEW_IDS.includes(view as DashboardViewId)) {
    return {
      mode: 'dev',
      dashboardView: view as DashboardViewId,
      pendingInviteGameId: null,
    };
  }

  if (requestedGameId && requestedGameId.length > 0) {
    return {
      mode: hasDirectGameAccess(hasUsablePlayerIdentity) ? 'game' : 'player',
      dashboardView: readDashboardViewFromUrl(),
      pendingInviteGameId: hasDirectGameAccess(hasUsablePlayerIdentity) ? null : requestedGameId,
    };
  }

  if (view === 'gameScreenFull') {
    return {
      mode: 'game',
      dashboardView: readDashboardViewFromUrl(),
      pendingInviteGameId: null,
    };
  }

  return {
    mode: 'player',
    dashboardView: readDashboardViewFromUrl(),
    pendingInviteGameId: null,
  };
}

function buildUrl(params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

function pushUrl(params: URLSearchParams) {
  window.history.pushState({}, document.title, buildUrl(params));
}

export default function App() {
  useEffect(() => { getMissionProgressRuntime(); }, []);
  useEffect(preloadGameScreen, []);
  const [accountStore] = useState(getAccountStore);
  const account = useAccountState();
  const hasRememberedAccountToken = accountStore.hasRememberedToken();
  const [rememberedAccountBootstrapFailed, setRememberedAccountBootstrapFailed] = useState(false);
  const [needsAccountBootstrap] = useState(() => accountStore.hasRememberedToken());
  const [checkingAccount, setCheckingAccount] = useState(needsAccountBootstrap);
  const bootstrapInProgress = useRef(needsAccountBootstrap);
  const bootstrapPromise = useRef<Promise<AccountStartupOutcome> | null>(null);
  const lifecycleGeneration = useRef(0);
  const renderGeneration = lifecycleGeneration.current;
  const [startupGameId] = useState(readGameIdFromUrl);
  const [entryRevision, setEntryRevision] = useState(0);
  const [entryNotice, setEntryNotice] = useState<EntryNotice | null>(null);
  const submittedEntryName = useRef<string | null>(null);
  const currentPlayerName = useRef('');
  const initialStoredPlayerIdentity = hasStoredPlayerIdentity();
  const initialRoute = readRouteStateFromUrl(initialStoredPlayerIdentity);
  const [mode, setMode] = useState<AppMode>(initialRoute.mode);
  const [currentView, setCurrentView] = useState<DashboardViewId>(initialRoute.dashboardView);
  const [pendingInviteGameId, setPendingInviteGameId] = useState<string | null>(initialRoute.pendingInviteGameId);
  const [playerShellStart, setPlayerShellStart] = useState<PlayerShellId>('login');
  const [hasUsablePlayerIdentity, setHasUsablePlayerIdentity] = useState(initialStoredPlayerIdentity);
  const [deploymentStatus, setDeploymentStatus] = useState<'unknown' | 'ready' | 'error'>('unknown');
  const [gameId, setGameId] = useState<string | null>(() => readGameIdFromUrl());
  useMusicScene(mode === 'dev' ? 'none' : mode === 'player' ? 'menu' : 'game', mode === 'game' ? gameId : null);
  const pendingInviteRef = useRef(pendingInviteGameId);
  pendingInviteRef.current = pendingInviteGameId;

  const {
    player,
    updatePlayerName,
    clearPlayer,
    isReady: playerReady,
    isInitialized: playerInitialized,
  } = usePlayer(account);
  currentPlayerName.current = player?.name ?? '';

  const [entryActions] = useState(() => createEntryAccountActions({
    store: accountStore, ensureSession, clearSession, getSessionToken,
    getGeneration: () => lifecycleGeneration.current,
    requestedGameId: () => pendingInviteRef.current,
    onSignedIn: () => {
      setRememberedAccountBootstrapFailed(false);
      setHasUsablePlayerIdentity(true);
    },
    onRememberedEntry: () => setRememberedAccountBootstrapFailed(accountStore.hasRememberedToken()),
  }));

  useEffect(() => {
    if (!hasRememberedAccountToken || account.status === 'signedIn') setRememberedAccountBootstrapFailed(false);
  }, [hasRememberedAccountToken, account.status]);

  useEffect(() => {
    if (mode === 'dev') {
      checkDeploymentStatus();
    }

    const onPopState = () => {
      const nextRoute = readRouteStateFromUrl(hasUsablePlayerIdentity);
      setMode(nextRoute.mode);
      setCurrentView(nextRoute.dashboardView);
      setPendingInviteGameId(nextRoute.pendingInviteGameId);
      setGameId(readGameIdFromUrl());
      setPlayerShellStart(accountStore.getSnapshot().status === 'signedIn' ? 'menu' : 'login');
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [hasUsablePlayerIdentity, mode]);

  const checkDeploymentStatus = async () => {
    const url = `${gameFunctionBaseUrl}/health`;

    console.log('[DeployCheck] start', { url, projectId });

    try {
      const response = await gameFunctionFetch(url, {
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });

      console.log('[DeployCheck] response', {
        ok: response.ok,
        status: response.status,
      });

      if (response.ok) {
        const body = await response.json().catch(() => null);
        console.log('[DeployCheck] body', body);
        setDeploymentStatus('ready');
      } else {
        const text = await response.text().catch(() => '');
        console.warn('[DeployCheck] non-OK body', text);
        setDeploymentStatus('error');
      }
    } catch (error) {
      console.error('[DeployCheck] failed', error);
      setDeploymentStatus('error');
    }
  };

  const setView = (viewId: DashboardViewId) => {
    const params = new URLSearchParams();
    params.set('view', viewId);
    pushUrl(params);
    setCurrentView(viewId);
    setMode('dev');
    setPendingInviteGameId(null);
  };

  const switchToDevMode = () => {
    if (!IS_LOCAL_VITE_DEV) {
      return;
    }

    const params = new URLSearchParams();
    params.set('view', 'gameScreen');
    pushUrl(params);
    setCurrentView('gameScreen');
    setMode('dev');
    setPendingInviteGameId(null);
  };

  const switchToPlayerMode = (initialShell: PlayerShellId = 'login') => {
    pushUrl(new URLSearchParams());
    setMode('player');
    setPendingInviteGameId(null);
    setPlayerShellStart(initialShell);
  };

  const launchGame = (nextGameId: string) => {
    if (renderGeneration !== lifecycleGeneration.current || !getSessionToken()) return;
    const params = new URLSearchParams();
    params.set('game', nextGameId);
    pushUrl(params);
    setGameId(nextGameId);
    setPendingInviteGameId(null);
    setPlayerShellStart('menu');
    setMode('game');
  };

  const winStreakMenu = useWinStreakMenu({
    createComputerGameRequest: async (settings, winStreakCount) => {
      if (renderGeneration !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
      if (!player?.name) {
        throw new Error('Player not initialized');
      }
      return authenticatedPostWithSessionRecovery('/create-computer-game', {
        playerName: player.name,
        timed: settings.timed,
        minutes: settings.minutes,
        incrementSeconds: settings.incrementSeconds,
        variantKey: settings.variantKey,
        winStreakCount,
      }, player.name);
    },
    createAccountComputerGameRequest: async (settings, expectedStreakRevision) => {
      if (renderGeneration !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
      if (!player?.name) throw new Error('Player not initialized');
      return authenticatedFetch('/create-computer-game', { method: 'POST', body: JSON.stringify({
        playerName: player.name, timed: settings.timed, minutes: settings.minutes,
        incrementSeconds: settings.incrementSeconds, variantKey: settings.variantKey, ...accountStreakRequestBody(expectedStreakRevision),
      }) }, WIN_STREAK_RECONCILIATION_TIMEOUT_MS);
    },
    getGameState: async (trackedGameId) => {
      if (renderGeneration !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
      return authenticatedGet(`/game-state/${trackedGameId}`, WIN_STREAK_RECONCILIATION_TIMEOUT_MS);
    },
    getCurrentSession: async () => {
      if (renderGeneration !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
      const session = await ensureSession(player?.name);
      return { sessionId: session.sessionId };
    },
    navigateToGame: launchGame,
  });

  const startPlayerSession = async (displayName: string) => {
    const name = displayName.trim();
    const generation = renderGeneration;
    if (generation !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
    // Explicit guest Entry may replace S; other session callers keep their existing identity.
    const replacingSession = getSessionDisplayName() !== name;
    if (replacingSession) {
      clearSession();
      clearPlayer();
      setHasUsablePlayerIdentity(false);
    }
    const sessionGeneration = getSessionGeneration();
    submittedEntryName.current = name;
    try {
      await ensureSession(name);
    } catch (error) {
      if (replacingSession && generation === lifecycleGeneration.current && sessionGeneration === getSessionGeneration()) {
        clearSession();
        clearPlayer();
        setHasUsablePlayerIdentity(false);
      }
      throw error;
    } finally {
      if (submittedEntryName.current === name) submittedEntryName.current = null;
    }
    if (generation !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
    updatePlayerName(name);
    setHasUsablePlayerIdentity(true);
  };

  const createPrivateGame = async (settings: CreatePrivateGameSettings): Promise<string> => {
    if (renderGeneration !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
    if (!player?.name) {
      throw new Error('Player not initialized');
    }

    const response = await authenticatedPostWithSessionRecovery('/create-game', {
      playerName: player.name,
      timed: settings.timed,
      minutes: settings.minutes,
      incrementSeconds: settings.incrementSeconds,
      variantKey: settings.variantKey,
    }, player.name);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to create game: ${errorText}`);
    }

    const result = await response.json();
    if (renderGeneration !== lifecycleGeneration.current) throw new SessionRequestError('Session changed.', 'SESSION_CHANGED');
    return result.gameId;
  };

  const createComputerGame = async (settings: CreatePrivateGameSettings): Promise<string> =>
    winStreakMenu.requestComputerGame(settings);

  const claimNameActions: ClaimNameActions = {
    checkName: (name) => accountStore.nameCheck(name),
    invalidateNameChecks: () => accountStore.invalidateNameChecks(),
    claim: async (input) => {
      const generation = renderGeneration;
      if (generation !== lifecycleGeneration.current) return { kind: 'cancelled' };
      const sessionToken = getSessionToken();
      await accountStore.claim({ ...input, preferences: getPlayerPreferencesStore().getSnapshot() }, sessionToken ?? '');
      // Capture before any other await: name checks also write lastError.
      const result = accountStore.getSnapshot();
      if (generation !== lifecycleGeneration.current || getSessionToken() !== sessionToken) return { kind: 'cancelled' };
      if (result.status === 'signedIn') return { kind: 'ok' };
      const error = result.lastError ?? { code: 'UNKNOWN' };
      if (error.code === 'GAME_SESSION_INVALID') {
        // Recovery is for menu entry only, and never replays the single-use proof.
        if (!player?.name || readGameIdFromUrl()) return { kind: 'cancelled' };
        clearSession();
        try {
          await ensureSession(player.name);
        } catch {
          if (generation !== lifecycleGeneration.current) return { kind: 'cancelled' };
          return { kind: 'error', error };
        }
        if (generation !== lifecycleGeneration.current) return { kind: 'cancelled' };
      }
      return { kind: 'error', error };
    },
  };

  const resetPlayerSession = useCallback((inviteGameId?: string, notice: EntryNotice | null = null) => {
    lifecycleGeneration.current++;
    setEntryNotice(notice);
    clearPlayer();
    clearSession();
    setHasUsablePlayerIdentity(false);
    const pending = inviteGameId ?? pendingInviteRef.current;
    pendingInviteRef.current = pending;
    const params = new URLSearchParams();
    if (pending) params.set('game', pending);
    pushUrl(params);
    setGameId(null);
    setPendingInviteGameId(pending);
    setPlayerShellStart('login');
    setMode('player');
    setEntryRevision((revision) => revision + 1);
  }, [clearPlayer]);

  const logoutAccount = useCallback(() => {
    const generation = lifecycleGeneration.current;
    void accountStore.logout(); // Local authority is removed synchronously; revocation stays in the store.
    if (generation === lifecycleGeneration.current) resetPlayerSession();
  }, [accountStore, resetPlayerSession]);

  const onMenuEntered = useCallback(() => {
    if (accountStore.getSnapshot().status === 'signedIn') accountStore.retryUnsavedPreferences();
  }, [accountStore]);

  useEffect(() => {
    const stopAccount = observeAccountSession(accountStore, () => {
      if (!bootstrapInProgress.current) resetPlayerSession();
    });
    const stopSession = subscribeSessionEntryRequired(({ code, inviteGameId }) => {
      const notice = entryNoticeForRefusal(submittedEntryName.current ?? currentPlayerName.current, code);
      resetPlayerSession(inviteGameId, notice);
    });
    return () => { stopAccount(); stopSession(); };
  }, [accountStore, resetPlayerSession]);

  useEffect(() => {
    if (!needsAccountBootstrap) return;
    let active = true;
    const generation = lifecycleGeneration.current;
    bootstrapPromise.current ??= bootstrapRememberedAccount({
      store: accountStore, ensureSession, clearSession, requestedGameId: startupGameId,
      isCurrent: () => generation === lifecycleGeneration.current,
    });
    void bootstrapPromise.current.then((outcome) => {
      if (!active) return;
      bootstrapInProgress.current = false;
      if (generation === lifecycleGeneration.current) {
        setRememberedAccountBootstrapFailed(outcome.destination === 'entry' && accountStore.hasRememberedToken());
        if (outcome.destination === 'game' || outcome.destination === 'menu') {
          setHasUsablePlayerIdentity(true);
          if (outcome.destination === 'game') launchGame(outcome.gameId);
          else switchToPlayerMode('menu');
        } else {
          resetPlayerSession(outcome.destination === 'entry' ? outcome.pendingInviteGameId ?? undefined : startupGameId ?? undefined);
        }
      }
      setCheckingAccount(false);
    });
    return () => { active = false; };
  }, [accountStore, needsAccountBootstrap, resetPlayerSession, startupGameId]);

  useEffect(() => {
    if (checkingAccount || !playerInitialized || account.status === 'resuming') return;
    if (mode === 'game' && !player?.name) resetPlayerSession(gameId ?? undefined);
  }, [checkingAccount, playerInitialized, account.status, mode, player?.name, gameId, resetPlayerSession]);

  const exitGame = () => {
    switchToPlayerMode('menu');
  };

  const returnAfterSessionExpired = () => {
    lifecycleGeneration.current++;
    pendingInviteRef.current = null;
    clearSession();
    clearPlayer();
    window.location.replace('/');
  };

  const openGameBoardFullscreen = () => {
    if (gameId) {
      launchGame(gameId);
    }
  };

  if (checkingAccount || (mode === 'game' && !playerReady)) {
    return <div className="fixed inset-0 overflow-hidden bg-black flex items-center justify-center">Loading player...</div>;
  }

  if (mode === 'game') {
    if (!gameId) {
      return (
        <div className="fixed inset-0 overflow-hidden bg-black flex items-center justify-center">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>No Game Loaded</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600">
                No gameId was provided. Please create a game or open an existing game from the dashboard.
              </p>
              <Button onClick={exitGame} className="w-full">
                Back to Menu
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }
    
    return (
      <div className="fixed inset-0 overflow-hidden bg-black">
        <GameScreenLoader
          key={gameId}
          gameId={gameId}
          playerName={player!.name}
          onBack={exitGame}
          onReturnAfterSessionExpired={returnAfterSessionExpired}
          onNavigateToGame={launchGame}
        />
      </div>
    );
  }

  if (mode === 'player') {
    return (
      <>
        <ScreenManager
          key={entryRevision}
          player={player}
          accountIdentity={account.status === 'signedIn' ? account.identity : null}
          onAccountLogout={logoutAccount}
          claimNameActions={claimNameActions}
          entryActions={entryActions}
          entryNotice={entryNotice}
          onEntryNoticeConsumed={() => setEntryNotice((current) => current === entryNotice ? null : current)}
          rememberedAccountUnavailable={hasRememberedAccountToken && (rememberedAccountBootstrapFailed || account.status === 'unavailable' || account.status === 'dormant')}
          onMenuEntered={onMenuEntered}
          initialShell={playerShellStart}
          pendingInviteGameId={pendingInviteGameId}
          onCreatePrivateGame={createPrivateGame}
          onCreateComputerGame={createComputerGame}
          onLaunchGame={launchGame}
          onResetPlayerSession={resetPlayerSession}
          onStartSession={startPlayerSession}
          onSwitchToDevMode={switchToDevMode}
          isDevModeAvailable={IS_LOCAL_VITE_DEV}
          winStreakViewModel={winStreakMenu.viewModel}
          winStreakActions={winStreakMenu.actions}
        />
      </>
    );
  }

  // The dashboard exists only on localhost. Stopping here lets the production build drop it.
  if (!IS_LOCAL_VITE_DEV) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-black">Shapeships Dev Dashboard</h1>
          <Button onClick={() => switchToPlayerMode('login')}>
            Switch to Player Mode
          </Button>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar Navigation */}
        <div className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)] p-4">
          <nav className="space-y-1">
            {DASHBOARD_ENTRIES.map((entry) => (
              <button
                key={entry.id}
                onClick={() => !entry.alphaDisabled && setView(entry.id)}
                disabled={entry.alphaDisabled}
                className={`w-full text-left px-4 py-2 rounded-md transition-colors ${
                  currentView === entry.id
                    ? 'bg-blue-100 text-blue-700 font-medium'
                    : entry.alphaDisabled
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {entry.label}
                {entry.alphaDisabled && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    Disabled
                  </Badge>
                )}
              </button>
            ))}
          </nav>

          {/* Deployment Status */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="text-sm font-medium text-gray-700 mb-2">Status</div>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  deploymentStatus === 'ready'
                    ? 'bg-green-500'
                    : deploymentStatus === 'error'
                    ? 'bg-red-500'
                    : 'bg-gray-400'
                }`}
              />
              <span className="text-sm text-gray-600">
                {deploymentStatus === 'ready'
                  ? 'Deployed'
                  : deploymentStatus === 'error'
                  ? 'Error'
                  : 'Checking...'}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-6">
          {currentView === 'deployment' && (
            <DeploymentTestView
              onBack={() => setView('deployment')}
              deploymentStatus={deploymentStatus}
              onTestConnection={checkDeploymentStatus}
            />
          )}
          
          {currentView === 'auth' && (
            <AuthenticationView onBack={() => setView('deployment')} />
          )}
          
          <React.Suspense fallback={<div>Loading development screen...</div>}>
            {currentView === 'graphicsTest' && (
              <div>
                <GraphicsTest />
              </div>
            )}

            {currentView === 'buildKit' && (
              <div>
                <BuildKitShowcase />
              </div>
            )}

            {currentView === 'actionPanelsGallery' && (
              <div className="container w-1200px">
                <ActionPanelsGallery />
              </div>
            )}
          </React.Suspense>
          
          {currentView === 'gameScreen' && (
            <div className="container mx-auto max-w-4xl">
              <div className="space-y-4">
                
                <CreateTestGameSection
                  player={player}
                  playerReady={playerInitialized}
                  onRequireEntry={() => resetPlayerSession()}
                  gameId={gameId}
                  onGameCreated={launchGame}
                />
                
                <SessionManagementSection
                  player={player}
                  playerReady={playerReady}
                />
                
                <Button onClick={openGameBoardFullscreen} size="lg" className="w-full" disabled={!gameId}>
                  Open GameBoard Full-Screen {gameId ? `(${gameId.substring(0, 8)}...)` : '(No Game)'}
                </Button>
                <Card>
                  <CardHeader>
                    <CardTitle>GameBoard Preview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      Click "Create Test Game" to create a new game on the server, or use "Open GameBoard Full-Screen" if you already have a gameId.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}

// Deployment Test View Component
function DeploymentTestView({ 
  onBack, 
  deploymentStatus, 
  onTestConnection 
}: { 
  onBack: () => void; 
  deploymentStatus: string;
  onTestConnection: () => void;
}) {
  const [echoTest, setEchoTest] = useState<{ success: boolean; data?: any; error?: string } | null>(null);
  const [echoInput, setEchoInput] = useState('{"test": "hello", "timestamp": "' + new Date().toISOString() + '"}');
  const [showEdgeFunctionCode, setShowEdgeFunctionCode] = useState(false);
  const [supabaseTest, setSupabaseTest] = useState<{ success: boolean; data?: any; error?: string } | null>(null);

  const testEcho = async () => {
    setEchoTest(null);
    try {
      const response = await gameFunctionFetch(`${gameFunctionBaseUrl}/echo`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: echoInput,
      });

      if (response.ok) {
        const result = await response.json();
        setEchoTest({ success: true, data: result });
      } else {
        const error = await response.text();
        setEchoTest({ success: false, error: `HTTP ${response.status}: ${error}` });
      }
    } catch (error: any) {
      setEchoTest({ success: false, error: error.message });
    }
  };

  const testEndpoints = async () => {
    const url = `${gameFunctionBaseUrl}/endpoints`;

    console.log('[Endpoints] start', { url });

    try {
      const response = await gameFunctionFetch(url, {
        headers: { Authorization: `Bearer ${publicAnonKey}` },
      });

      const text = await response.text().catch(() => '');
      console.log('[Endpoints] response', { status: response.status, ok: response.ok, text });

      if (response.ok) {
        try {
          console.log('[Endpoints] parsed', JSON.parse(text));
        } catch {
          // ignore
        }
      }
    } catch (error) {
      console.error('[Endpoints] failed', error);
    }
  };

  const handleSupabaseTest = async () => {
    setSupabaseTest(null);
    try {
      const { supabase } = await import('./utils/supabase/client');
      const { data, error } = await supabase.from('kv_store_825e19ab').select('*').limit(1);
      
      if (error) {
        setSupabaseTest({ success: false, error: error.message });
      } else {
        setSupabaseTest({ success: true, data });
      }
    } catch (error: any) {
      setSupabaseTest({ success: false, error: error.message });
    }
  };

  const edgeFunctionCode = `// Minimal Hono server example
import { Hono } from 'npm:hono@3';
import { cors } from 'npm:hono/cors';

const app = new Hono();

// CORS middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// Health check
app.get('/make-server-825e19ab/health', (c) => {
  return c.json({ 
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// Echo endpoint
app.post('/make-server-825e19ab/echo', async (c) => {
  const body = await c.req.json();
  return c.json({
    echo: body,
    receivedAt: new Date().toISOString()
  });
});

// List endpoints
app.get('/make-server-825e19ab/endpoints', (c) => {
  return c.json({
    endpoints: [
      { method: "GET", path: "/make-server-825e19ab/health", description: "Health check" },
      { method: "POST", path: "/make-server-825e19ab/echo", description: "Echo request data for testing" },
      { method: "GET", path: "/make-server-825e19ab/endpoints", description: "List all endpoints" }
    ],
    timestamp: new Date().toISOString()
  });
});

Deno.serve(app.fetch);`;

  return (
    <div className="container mx-auto max-w-6xl">
      <div className="mb-6">
        <Button variant="outline" onClick={onBack} className="mb-4">
          Back to Dashboard
        </Button>
        <h1>Deployment Testing</h1>
        <p className="text-gray-600">Test edge function deployment via Supabase dashboard</p>
      </div>

      <div className="grid gap-6">
        {/* Current Status Banner */}
        <Card className="border-blue-300 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">Multiplayer System Ready</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <p className="text-blue-800">
                ✅ The edge function code has been updated with all required multiplayer endpoints.
              </p>
              <div className="p-3 bg-blue-100 rounded-md">
                <p className="text-sm font-mono text-blue-900">
                  Deployment Status: <strong>{deploymentStatus}</strong>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Tests */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Connection Tests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Button onClick={onTestConnection} className="mr-2">
                Test Health Endpoint
              </Button>
              <Button onClick={testEndpoints} variant="outline">
                List All Endpoints
              </Button>
            </div>
            
            <Separator />
            
            <div>
              <h3 className="font-bold mb-2">Test Echo Endpoint</h3>
              <p className="text-sm text-gray-600 mb-2">Send JSON data to test round-trip:</p>
              <Input
                value={echoInput}
                onChange={(e) => setEchoInput(e.target.value)}
                placeholder='{"test": "data"}'
                className="mb-2 font-mono text-sm"
              />
              <Button onClick={testEcho}>Send Echo Request</Button>
              
              {echoTest && (
                <div className={`mt-2 p-3 rounded-md ${echoTest.success ? 'bg-green-50' : 'bg-red-50'}`}>
                  <pre className="text-xs overflow-auto">
                    {JSON.stringify(echoTest, null, 2)}
                  </pre>
                </div>
              )}
            </div>
            
            <Separator />
            
            <div>
              <h3 className="font-bold mb-2">Test Supabase Direct Client</h3>
              <p className="text-sm text-gray-600 mb-2">Query the database directly from the browser:</p>
              <Button onClick={handleSupabaseTest}>Test KV Store Access</Button>
              
              {supabaseTest && (
                <div className={`mt-2 p-3 rounded-md ${supabaseTest.success ? 'bg-green-50' : 'bg-red-50'}`}>
                  <pre className="text-xs overflow-auto">
                    {JSON.stringify(supabaseTest, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Edge Function Code Reference */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Edge Function Code Reference</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEdgeFunctionCode(!showEdgeFunctionCode)}
              >
                {showEdgeFunctionCode ? 'Hide' : 'Show'} Code
              </Button>
            </CardTitle>
          </CardHeader>
          {showEdgeFunctionCode && (
            <CardContent>
              <pre className="text-xs bg-gray-900 text-gray-100 p-4 rounded-md overflow-auto">
                {edgeFunctionCode}
              </pre>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}

// Authentication View (Placeholder)
function AuthenticationView({ onBack }: { onBack: () => void }) {
  return (
    <div className="container mx-auto p-6 max-w-md">
      <Button variant="outline" onClick={onBack} className="mb-4">
        Back to Dashboard
      </Button>
      <Card>
        <CardHeader>
          <CardTitle>Authentication</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">
            Authentication features are disabled in alpha. This will be enabled in a future release.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// Create Test Game Section
function CreateTestGameSection({
  player,
  playerReady,
  gameId,
  onGameCreated,
  onRequireEntry,
}: {
  player: any;
  playerReady: boolean;
  gameId: string | null;
  onGameCreated: (newGameId: string) => void;
  onRequireEntry: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const createTestGame = async () => {
    if (!playerReady) {
      setError('Player is not ready.');
      return;
    }
    if (!player?.name) {
      onRequireEntry();
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Only call ensureSession with player name if no token exists
      // This prevents session churn
      const existingToken = getSessionToken();
      if (!existingToken) {
        await ensureSession(player.name);
      } else {
        // Token exists, just ensure it's valid (no displayName = no clear)
        await ensureSession();
      }
      
      // Create game using authenticatedFetch
      const response = await authenticatedFetch('/create-game', {
        method: 'POST',
        body: JSON.stringify({
          playerName: player.name,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        onGameCreated(result.gameId);
      } else {
        const errorText = await response.text();
        setError(`HTTP ${response.status}: ${errorText}`);
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const copyGameUrl = () => {
    const currentUrl = window.location.href;
    navigator.clipboard.writeText(currentUrl);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create Test Game</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button
          onClick={createTestGame}
          size="lg"
          className="w-full"
          disabled={isLoading || !playerReady}
        >
          {isLoading ? 'Creating...' : 'Create Test Game → Open GameScreen'}
        </Button>
        
        {gameId && (
          <div className="space-y-2">
            <div className="p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm font-medium text-green-900">Current gameId:</p>
              <p className="font-mono text-xs text-green-700 break-all">{gameId}</p>
            </div>
            <Button
              onClick={copyGameUrl}
              variant="outline"
              size="sm"
              className="w-full"
            >
              {copySuccess ? '✓ Copied!' : 'Copy Game URL'}
            </Button>
          </div>
        )}
        
        {error && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200">
            <p className="text-sm font-medium text-red-900">Error:</p>
            <pre className="text-xs text-red-700 overflow-auto mt-1">{error}</pre>
          </div>
        )}
        
        {!playerReady && (
          <p className="text-sm text-gray-500">Waiting for player to be ready...</p>
        )}
      </CardContent>
    </Card>
  );
}

// Session Management Section (Dev-only)
function SessionManagementSection({
  player,
  playerReady,
}: {
  player: any;
  playerReady: boolean;
}) {
  const [displayName, setDisplayName] = useState(player?.name || '');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentToken, setCurrentToken] = useState(getSessionToken());

  // Update display name when player changes
  useEffect(() => {
    if (player?.name) {
      setDisplayName(player.name);
    }
  }, [player?.name]);

  // Update token display when it changes
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentToken(getSessionToken());
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const handleClearSession = () => {
    clearSession();
    setCurrentToken(null);
    setStatusMessage('Session cleared. Reload or create a session.');
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleResetSession = async () => {
    if (!displayName.trim()) {
      setStatusMessage('Please enter a display name.');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      // Clear existing session
      clearSession();
      
      // Create new session with display name
      await ensureSession(displayName.trim());
      
      // Update token display
      setCurrentToken(getSessionToken());
      
      setStatusMessage(`New session created as "${displayName.trim()}"`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (error: any) {
      setStatusMessage(`Error: ${error.message}`);
      setTimeout(() => setStatusMessage(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Session Management (Dev-only)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <label htmlFor="session-display-name" className="text-sm font-medium text-gray-700 block mb-1">
            Session display name
          </label>
          <Input
            id="session-display-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Enter display name"
            className="mb-2"
          />
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={handleClearSession}
            variant="outline"
            className="flex-1"
            disabled={isLoading}
          >
            Clear Session
          </Button>
          
          <Button
            onClick={handleResetSession}
            className="flex-1"
            disabled={isLoading || !displayName.trim()}
          >
            {isLoading ? 'Resetting...' : 'Reset Session (set name)'}
          </Button>
        </div>
        
        {statusMessage && (
          <div className="p-3 rounded-md bg-blue-50 border border-blue-200">
            <p className="text-sm text-blue-900">{statusMessage}</p>
          </div>
        )}
        
        {currentToken && (
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
            <p className="text-xs font-medium text-gray-700 mb-1">Current token (truncated):</p>
            <p className="font-mono text-xs text-gray-600 break-all">
              {currentToken.substring(0, 40)}...
            </p>
          </div>
        )}
        
        {!currentToken && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-xs text-yellow-800">No session token. Next authenticated request will create one.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
