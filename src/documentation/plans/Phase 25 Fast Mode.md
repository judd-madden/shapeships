# Phase 25 — Fast Mode and Turn Speed

## Planning baseline

- **Owner:** Judd Madden
- **Prepared:** 11 December 2026. Updated 13 December 2026 with the 25.0 investigation and the owner decisions that followed it.
- **Status:** Complete — 16 December 2026. All passes live; see the Phase 25 closing record.
- **Audience:** Codex working in the live Shapeships repository.
- **Repository location:** `src/documentation/plans/Phase 25 Fast Mode.md`
- **Pass types:**
  - 25.0: docs only (done).
  - 25.1a: Mixed, small.
  - 25.1c: Client, small.
  - 25.1b: Mixed, medium (decided after measurement).
  - 25.2: Client.
  - 25.3: Mixed (SQL set 07 + account server + client).
  - 25.4: Mixed (clock).
  - 25.5: as needed.
  - Mixed passes need explicit approval.

> This is the phase roadmap. Each pass is briefed separately; the approved brief may refine it. Game rules, intents' meaning, bots and the authority model don't change. Fast Mode only changes how long a viewer's client takes to present results it already has. The network work only changes how fast those results arrive. The clock allowance (25.4) uses a declared presentation mode for timing only. Implementation records are appended after the last section in the repository copy.

## 1. Goals and scope

**Goals.**
- **A — Faster turns for everyone:** cut the server and network wait in both modes, for players worldwide (mostly US and Europe).
- **B — Fast Mode:** a player preference that shortens presentation.
- **C — Fair clocks:** nobody is charged for their own presentation time, whichever mode they use. This is a simple allowance, not region-specific (D25).

**In:**
- pinning the function's region;
- trimming computer-game background polling;
- possibly returning the full game view with each accepted action (25.1b, decided after measurement);
- a Fast Mode preference (default Off) replacing the Health Flash toggle in both in-game menus;
- one presentation timing profile (Normal / Fast);
- quicker dice (visual, settle gate, sound alignment); a shorter health resolution card; faster health bars;
- the turn 1 pre-roll;
- the Health Flash setting replaced in the account by Fast Mode (full rename);
- a clock allowance per presentation mode.

**Out:**
- ship animations (entry, activation, stack add, destroy and other ship effects, Solar entries);
- stars;
- interface animations (phase indicator moves and wrap, hover panels, buttons, catalogue scrolling, battle log);
- the multiplayer matchup intro and the mission intro;
- realtime/push transport, moving the database, new SQL for game or history storage;
- session caching and faster multiplayer waiting polls (deferred, D23);
- rules, help text, bots;
- `prefers-reduced-motion` behaviour (except the flash, D4).

## 2. Findings

### 2.1 Where a turn's time goes

READY → Turn Resolution in an ordinary computer turn, from the 25.0 regional model (§2.2). Turn Resolution → READY is the presentation.

| Player region | Network today | Pinned (25.1a) | Pinned + full replies (25.1b) | Presentation Normal / Fast |
|---|---|---|---|---|
| US East | 0.58 s | 0.58 s | 0.48 s | 4.0 s / ≈ 1.4 s |
| US West | 1.16 s | 0.78 s | 0.58 s | 4.0 s / ≈ 1.4 s |
| Europe | 1.55 s | 0.86 s | 0.62 s | 4.0 s / ≈ 1.4 s |
| Asia (example) | 2.72 s | 1.22 s | 0.80 s | 4.0 s / ≈ 1.4 s |
| Australia | 2.85 s | 1.38 s | 0.88 s | 4.0 s / ≈ 1.4 s |

Turn 1, board → READY: 3.6 s Normal, ≈ 1.4 s Fast.

### 2.2 Network and server

**Live data.**
- **Owner, 11–12 Dec:**
  - Database: East US (Ohio) `us-east-2`, Nano.
  - Function `make-server-825e19ab`: average execution 401 ms against average CPU 126 ms (max 772 ms).
  - Frequent worker `shutdown` / `booted`.
- **From Australia:**
  - `x-sb-edge-region: ap-southeast-2`.
  - Client totals: action ≈ 1.24 s, game-state ≈ 0.50 s, head ≈ 0.51 s, history ≈ 0.73 s.
- **Query Performance:** reads ~0 ms, writes 7–27 ms. The database isn't slow; the distance is.

**25.0 findings (addendum TS1–TS13).**
- **Region (TS1).**
  - Supabase runs the function in the region nearest the caller, so each request reaches the Ohio database 2–5 times in sequence from wherever it runs.
  - Pinning to **`us-east-1`** (nearest pinnable region; Ohio isn't offered) makes each request cross the distance once.
  - Pinning model: requests × client round trip + serial DB calls × function–database round trip + 0.3 s. Steady computer turn: 4 requests and 13 DB calls; with full replies, 2 and 9.
  - No region is worse off under representative round trips; US East is unchanged.
  - Pinned requests don't fail over during an outage.
- **Database calls (TS3):**
  - game-state, head, chat and preview: 2;
  - history: 3;
  - `BUILD_SUBMIT`: 3, or 4 when the previous turn's archive checkpoint is reconciled (usual);
  - a turn-finalising `CONTINUE_PHASE_HOLD`: 5;
  - other intents: ordinarily 3;
  - hourly session renewal adds up to 4.
  - Parallelising reads changes failure order for little gain once pinned (~10–15 ms per call). Deferred.
- **Requests per turn (TS6–TS8).**
  - `BUILD_SUBMIT` → GET → `CONTINUE_PHASE_HOLD` → GET.
  - Action replies are thin by Phase 18 design. A shared full-view builder reused by accepted actions would remove both GETs safely, but needs a cross-source ingestion seam in the client and the existing privacy tests extended to replies.
  - The Reveal hold stays: it is a real visibility barrier.
- **Supabase corrections (TS2, TS12):** preflight OPTIONS requests aren't billed. The 2 s CPU limit applies **per worker**, not per request, which probably drives the frequent worker restarts.
- **Polling (TS9, TS10).**
  - Computer games poll head every ~2 s and chat every 5 s. Neither is needed to discover the player's own results, because the client already refreshes after each of its own actions.
  - Cutting untimed computer polling to 15 s saves ~240–270 requests per 7–8 minute game.
  - Faster multiplayer waiting polls cost ~100 extra requests per game; deferred.
- **Overhead:** live GETs from Australia take ~0.1 s longer than the model, suggesting per-request overhead (gateway, TLS, cold workers). If that holds elsewhere, fewer requests are worth more than modelled. Measure after 25.1a.

**Emulated (local stack, READY → Turn Resolution):**

| Case | Today | Pinned |
|---|---|---|
| Australia (client 25 ms + DB 190 ms per call → 220 / 15) | 2.85–2.87 s | 1.38–1.50 s |
| Europe (20 / 90 → 90 / 15) | 1.49–1.60 s | 0.82–0.99 s |

### 2.3 Presentation (Normal today)

Two parallel client chains, linked only by shared constants:

1. **Turn release** (next turn's state arrives): the health resolution card starts. It is a 4,000 ms timer in `useEndOfTurnPresentation` plus its own motion in `HealthResolutionPanel`, which has a duplicate `totalMs: 4000`. READY stays disabled while it shows.
2. **Phase indicator** (`useTurnPhasePresentation`): move to Turn Resolution (300–420 ms), hold 2,000, wrap 300 + 300, then a Dice Roll dwell of 1,000.
3. **Dice:** published after `TURN_START_DICE_PRESENTATION_DELAY_MS` = 2,600 (hold + wrap), roll 1,000. The settle releases new lines, held new-turn ships and Drawing (`normalDrawingInteractionHeld`).
4. **READY** comes after both the card (4.0 s) and the settle (3.6 s).

**Measured** (T0 = Turn Resolution appears): roll at T0 + 2.61 s, settle at + 3.60, READY at + 3.99, indicator on Drawing at + 4.06. On turn 1 the die sits for 2.6 s before rolling; the first-turn helper stays visible after the roll anyway.

**Server holds:** only `battle_reveal` (25 ms, released by the client's continuation) and the multiplayer `matchup_intro` (3.3 s, clocks paused, once per game). Nothing on the server holds the end of a turn.

**Inventory (what Fast Mode touches):**

| Item | Where | Normal | Fast Mode |
|---|---|---|---|
| Turn Resolution hold | `turnPhasePresentationTiming.ts` `minimumVisibleMs.turnResolution` | 2,000 | shorten |
| Turn wrap | `turnWrapMs` | 300 / 300 | keep (interface) |
| Dice start delay | `TURN_START_DICE_PRESENTATION_DELAY_MS` | 2,600 | derived |
| Dice roll and settle | `DICE_VISUAL_ROLL_DURATION_MS` (Dice, settle timer, indicator dwell) | 1,000 | shorten |
| Dice face step | `Dice.tsx` `STEP_MS` | 180 (6 of 10 faces show) | derived |
| Health resolution card | timer + `HEALTH_RESOLUTION_MOTION` | 4,000 | shorten |
| Health bars | `healthBarAnimationConfig.ts` | 350 / 700–1,400 / 200 / 300 | ×0.65 |
| Fleet health flash | `FleetAreaHealthDeltaFlash.tsx` | 2,000 + 400 | unchanged for now (D4) |
| Dice sound | `dice.mp3` (silent to ~0.28 s, rattle 0.30–0.95 s) | cue at roll start | cue earlier |
| Ship effects, entries, Solar, stars, slab moves, hover, battle log, catalogue, clock increment display | various | — | unchanged |

**Prototype (scratch copy).** Hold 300, roll 500, card ending at the settle: READY at T0 + 1.40 s, and turn 1 at 1.40 s. Nothing else is hard-wired. Three issues show only when fast:
- **G1 — the indicator lags:** it reaches Drawing 0.47 s after READY.
- **G2 — the card and settle timers race:** a ~40 ms flicker of "lines saved" with READY off.
- **G3 — readability:** a uniformly halved card leaves the outcome readable for only ~0.3 s.

### 2.4 Clock

The server clock runs whenever a player isn't ready, from a shared `lastUpdateAtMs`. There's no presentation allowance and no durable turn-start field. Timeouts are finalised by reads or intents; there's no server timer. Compact heads accrue separately (`game_state_head.ts`). Measured in a 5 + 3 game, about 4 s comes off the player's clock between Turn Resolution and READY every turn.

### 2.5 Reduced motion

It removes motion, not waits: the card still holds 4 s, the die still cycles 1 s and the dice delay is still 2.6 s. Only the indicator skips its wrap (a small pre-existing mismatch). The fleet flash still shows under reduced motion (it snaps on and off).

### 2.6 Preferences

Five booleans in `playerPreferences.ts`.
- **Guests:** localStorage (this browser; survives closing the tab).
- **Signed in:** `account_preferences`, synced with 300 ms coalescing and a revision check, applied over local values on sign-in.
- **Health Flash:** `healthFlashEnabled`, key `shapeships.boardFlashEnabled.v1`, default On.
  - Its column `health_flash_enabled` is used by seven SQL functions: `account_claim` (parameter `p_health_flash_enabled`), `account_finish_signin`, `account_resume`, `account_change_password`, `account_get_preferences`, `account_update_preferences`, `account_owner_streak_lookup`.
  - The account server accepts only the five current keys.

## 3. Decisions

| # | Decision | Code |
|---|---|---|
| D1 | Phase order: 25.0 investigation → network and server → Fast Mode presentation → account rename → clock allowance → tuning (refined by D19–D22). | A |
| D2 | Fast Mode is a viewer-side presentation preference, default Off. Gameplay, rules and outcomes are identical for everyone. The only server-visible effect is the declared mode used for the clock allowance (25.4). | A |
| D3 | Same choreography, shorter: only artificial holds and presentation durations shrink; ship, star and interface animations keep their timing. | A |
| D4 | **Health Flash** stays and is always on, **except under `prefers-reduced-motion`** (then no flash, in both modes). Its toggle is replaced by Fast Mode. **Its timing is not shortened in Fast for now** (Judd, 12 Dec; revisit in 25.2/25.5). Closed 16 Dec: unchanged in Fast. | A |
| D5 | **Full rename** in the account: `fast_mode_enabled` / `fastModeEnabled`, every stored value reset to Off, no orphaned column. The old browser key `shapeships.boardFlashEnabled.v1` is deleted once by the client. | A |
| D6 | Fast Mode is allowed everywhere, timed games included, with **a clock allowance per mode** so neither mode gains (§7). | A |
| D7 | Fast target ≈ 1.4 s from Turn Resolution to READY. | A |
| D8 | Dice sound file unchanged; in Fast the cue is scheduled so the rattle lines up with the shorter roll. | A |
| D9 | Shorter card in Fast, with shorter entry and exit motion (not just a shorter hold). | A |
| D10 | Toggle in the in-game menus only (desktop menu panel, mobile menu takeover), in Health Flash's place: Music, Sound, Fast Mode. | A |
| D11 | Health bars: 0.65× Normal / 0.45× Fast (Judd, 16 Dec; 26.1 refinement). | A (amended 16 Dec) |
| D12 | Game end: Fast shortens the card and the health bars; outcome letters and ship effects keep their timing (Judd, 16 Dec). | A (amended 16 Dec) |
| D13 | Multiplayer polling changes only if light touch. | A |
| D14 | One timing profile (Normal / Fast) feeds every timer in the chain; **Normal equals today's values exactly** (tested). | P |
| D15 | The profile is captured at each turn release; a toggle mid-presentation applies from the next turn. A die already rolling finishes at its captured duration. | P |
| D16 | In Fast, releasing Drawing is one event: the card's end and the indicator's move to Drawing follow the dice settle (fixes G1, G2). | P |
| D17 | Applies to players and spectators (their own view), desktop and mobile, computer and multiplayer. | P |
| D18 | Fast Mode and reduced motion are independent; both can be on. | P |
| D19 | **Region pin (25.1a):** every hosted function request carries `x-region: us-east-1`; CORS allows the header. Players are worldwide, mostly US and Europe; pinning is chosen for the database's location. | A (13 Dec) |
| D20 | **Outages:** no automatic fallback. Disable by building with the region turned off and redeploying the client. | A (13 Dec, O3) |
| D21 | **Ship 25.1a on its own** once reviewed. Function first (CORS), then client. If Phases 22–24 aren't live yet, it goes with them. | A (13 Dec, O4) |
| D22 | **Untimed computer games:** background head and chat polling every 15 s; up to ~15 s delay for passive changes (spectator joins, chat) is accepted. Timed computer games keep 2 s heads. | A (13 Dec) |
| D23 | **Deferred:** session cache (O2), parallel database reads, faster multiplayer waiting polls, SQL to combine game and history writes. | A (13 Dec) |
| D24 | **25.1b (full action views)** is decided after the live measurement of 25.1a. If it goes ahead, it lands before 25.2. | A (13 Dec) |
| D25 | **Clock allowance is simple:** per-mode presentation length plus **one fixed network margin for everyone**, not region-specific. Most players use longer time controls or untimed games. | A (13 Dec) |
| D26 | Region setting: pinned to `us-east-1` by default for the hosted function; `VITE_GAME_FUNCTION_REGION` overrides it with another region code or `none` (unpinned). Local and loopback targets are never pinned. | P |

Codes (Phase 20): **E** existing, **P** proposed, **A** approved, **O** open.

## 4. Workstream A — Network and server

### 4.1 25.1a — Region pin (Mixed, small)

- **Client:** one shared function-fetch adapter beside `runtimeConfig.ts`.
  - It adds `x-region` only to requests for the configured hosted function base URL (`*.supabase.co`).
  - It preserves the caller's headers, options, timeouts and retry policy, and calls the global `fetch` at call time.
  - It covers every function caller: `sessionManager.ts` (`fetchWithTimeout`, used by session start/me and every authenticated game, chat, history and preview call), the account and mission APIs (injected `fetch` in `accountStore.ts` and `missionProgressRuntime.ts`), and the `App.tsx` diagnostics.
  - It never touches Turnstile, Siteverify or other hosts. The dormant `useGameState.tsx` is recorded, not changed.
- **Server:** add `x-region` to `accountCorsOptions.allowHeaders` (global CORS).
- **Config (D26):** hosted default `us-east-1`; `VITE_GAME_FUNCTION_REGION` accepts a region code or `none`. Invalid values mean unpinned plus a DEV warning. Local targets are unpinned.
- **Deploy:** function first, then the client build. Already-open tabs keep the old bundle until reload.
- **Owner checks:**
  - `x-sb-edge-region: us-east-1` on game, account and session requests;
  - account sign-in and claim work (proves the configured client-IP header still arrives);
  - per-request totals before and after;
  - `booted` events vs invocations.
- **Expected saving per turn:** US East 0, US West ≈ 0.39 s, Europe ≈ 0.70 s, Asia/Australia ≈ 1.5 s.

### 4.2 25.1c — Computer-game polling (Client, small)

- **Untimed computer games:** game-state head every 15 s, with no unchanged-state safety full refresh; chat baseline 15 s.
- **Unchanged:**
  - changed-head full reads, initial and foreground/resume reads, recovery reads and failure backoff;
  - immediate post-send chat fetch and burst;
  - hidden untimed suspension and the idle throttle.
- **Timed computer games:** head stays at 2 s (timeouts are found by reads); chat goes to 15 s.
- **Multiplayer and spectators:** unchanged.
- **Saving:** ~240–270 requests per 7–8 minute untimed computer game; fewer worker restarts likely.

### 4.3 Measurement, then 25.1b (D24)

After 25.1a is live:
- Judd's timings, ideally plus a US or European player's;
- function logs (execution vs CPU, boots vs invocations).

25.1b (addendum §5) then means:
- extract the GET's full-view builder as a pure function and reuse it for accepted state-bearing intents, marked `stateViewVersion`;
- prebuild before the CAS, with a thin committed fallback;
- the client accepts GET and marked action views through one revision-ordered seam;
- continue the Reveal hold from the ingested BUILD view;
- extend the existing privacy tests to replies.

It saves ≈ 0.10 / 0.20 / 0.24 s per turn for US East / US West / Europe (more if per-request overhead is real) and 30 requests per 15-turn game.

### 4.4 Interaction with Workstream B

- Faster networking starts the presentation sooner but doesn't change its timers.
- The Reveal moment shortens with the network (pinned ≈ 0.4–0.8 s). Whether to add a minimum reveal time to the profile is decided in 25.2 after measurement (O1).
- With 25.1b, state can arrive from an action reply and then a poll in quick succession. Presentation capture must use stable game and turn identity.

## 5. Workstream B — Fast Mode presentation (25.2)

### 5.1 Timing profile

| Timing | Normal (E) | Fast |
|---|---|---|
| Turn Resolution hold | 2,000 | 300 (A) |
| Turn wrap exit / enter | 300 / 300 | 300 / 300 (A, unchanged) |
| Dice start delay (hold + wrap) | 2,600 | 900 |
| Dice roll and settle gate | 1,000 | 500 (A) |
| Dice face step | 180 | ≈ roll ÷ 6 |
| Health resolution card | 4,000 | ends at the dice settle ≈ 1,400 (A) |
| Card motion | in 0–1,200; out mirrored ×0.8, ending 3,940 | in ≈ 0–350; outcome lines readable ≥ 700; out ≈ 250 ending at the settle (P) |
| Health bars (scale / movement min–max / handover / number tween) | 350 / 700–1,400 / 200 / 300 | ×0.65 = 228 / 455–910 / 130 / 195 (A), including the terminal turn (D12 amended 16 Dec) |
| Fleet flash hold / fade | 2,000 / 400 | unchanged (D4); none under reduced motion in either mode |
| Dice sound cue | at roll start | ≈ 280 ms before the roll, so the rattle starts with the die and trails ~0.15 s past the settle (P) |
| Turn 1 pre-roll | 2,600 | 900 |
| Minimum reveal time | none (network-bound) | O1 (both profiles) |

**Fast timeline:**
- **T0:** card, health bars, board damage/heal pops and ship effects start.
- **≈ T0 + 0.3–0.7 s:** the hold ends, then the normal wrap.
- **T0 + 0.9 s:** the die rolls.
- **T0 + 1.4 s:** settle; the card is gone, the indicator is on Drawing, READY.

Health bars finish by ≈ T0 + 2.4 s at worst. Ship effects keep their 2 s and may run into Drawing.

### 5.2 Requirements

- One profile source; Normal values asserted equal to today's constants.
- The JS card timer and the panel's own total come from one value.
- G1: the indicator reaches Drawing no later than the settle. G2: the card never clears before the settle. G3: the card gets its own choreography.
- **Dice:** `Dice` gets an optional roll duration (default 1,000, so static uses don't change).
  - Animated sites: `DesktopDicePresentation` (main and helper dice), `MobileStatusRail`, `MobileDiceModifierSlots` (Chronoswarm, Cube, KNO, LEV helpers).
  - Static sites: Cube choice panel, battle log card, Login shell, BuildKitShowcase.
  - The dice sound is scheduled from the known roll start, not by seeking within the file.
- **Toggle:**
  - `fastModeEnabled` in `PlayerPreferences`, default `false`, key `shapeships.fastMode.v1`.
  - The Health Flash controls are removed; `healthFlashEnabled` stays hidden in the store and sync until 25.3.
  - **Fast Mode stays local only** (excluded from account sync and the claim payload) until 25.3, because the server accepts only the five current keys.
- **Flash:** not shown under reduced motion (D4).

## 6. Workstream C — Account rename (25.3)

**SQL set 07** (forward / verify / rollback). Judd applies it after a backup, **waiting for the export to finish** (22F.1 lesson).
- Rename `health_flash_enabled` → `fast_mode_enabled` and set every row to `false`.
- Recreate the six preference functions with the new column and JSON key `fastModeEnabled`; `account_owner_streak_lookup` does not read preferences and stays identical. `account_claim` needs drop/create for its renamed parameter, with grants restored.
- Add 07-verify, re-pinning the changed bodies. After set 07, 06-verify fails by design.
- Rollback renames back and restores the old bodies. Current values, revisions and timestamps are retained, so Health Flash's original values are not restored. That no longer matters, since the flash has no setting.

**Server:** `accountRequests.ts` (claim preferences), `accountService.ts` (patch keys), `accountRepository.ts` (parser, claim arguments), fixtures and tests.

**Client:** account types, `preferenceSync.ts` and the claim payload; `fastModeEnabled` joins sync; `healthFlashEnabled` leaves the store; the old browser key is removed once.

Existing accounts start Off. Guests are unaffected except for the toggle swap.

## 7. Workstream D — Clock allowance (25.4, simple)

- **Principle:** at each turn release, each player's own presentation time isn't charged. Normal gets the Normal length (≈ 4.0 s) and Fast the Fast length (≈ 1.4 s), plus **one fixed network margin for everyone** (D25; 1,000 ms, O7 resolved 16 Dec). Neither mode gains thinking time. Distant or waiting players may lose time to network delay beyond the margin; that is accepted at this stage of competition.
- **Server-latched:** at the new-turn release the server records each player's charge start = turn release time + presentation(mode) + margin, in the same game write. It is frozen for that turn: reconnects and repeated requests don't renew it. No timeout can happen inside the allowance. The once-only increment and the terminal result rules are unchanged.
- **Mode declaration:** the client sends its mode with its ordinary intents (e.g. `presentationMode` on the intent envelope); the server keeps each human player's latest declaration.
  - Missing declaration means Normal.
  - Spectators don't declare a player's mode; bots get no allowance.
  - The presentation part is capped at the Normal length, so a modified client claiming Normal while showing Fast gains at most what an honest Normal player gets. Accepted.
  - D15 remains local: the server latches the latest accepted declaration. A multiplayer toggle after the last request can produce one Normal allowance after switching to Fast, or start charging 2,600 ms earlier after switching to Normal. Accepted; no declaration-only request.
- **Display and heads:** full views, action replies and compact heads project each player's charge start. The client clock holds still until it, then counts down. Head timeout prediction uses the same accrual.
- **Untimed games:** unaffected.

## 8. Integration points (verify in the live repo; line numbers approximate)

- **25.1a:**
  - `src/utils/supabase/runtimeConfig.ts` (+ new adapter), `src/utils/sessionManager.ts` (`fetchWithTimeout` ~67);
  - `src/game/client/account/accountStore.ts` ~350, `src/game/client/gameSession/mission/missionProgressRuntime.ts` ~257 (injected `fetch`);
  - `src/App.tsx` diagnostics (~247, 752, 774);
  - server `routes/account_routes.ts` `accountCorsOptions` (global CORS, `index.tsx` ~222).
- **25.1c:** `useNetworkingEffects.ts` (poll constants and safety refresh), `useChatPolling.ts`, `useGameSession.ts` (computer-game and timed flags passed to both hooks).
- **25.1b:** `game_routes.ts` (GET builder ~2574–2990, `prepareGameStateRead` ~1154), `intent_routes.ts` (`sanitizeStateForResponse` ~158, response ~382), `useGameSession.ts` (`applyAuthoritativeRawState` ~1236, `refreshGameStateOnce` ~1835, phase-hold handler), `intents.ts` refresh call sites, `useEndOfTurnPresentation.ts`.
- **Presentation:** `turnPhasePresentationTiming.ts`, `useEndOfTurnPresentation.ts` (card timer ~593), `useTurnPhasePresentation.ts`, `turnStartPresentationGates.ts`, `Dice.tsx` and the sites in §5.2, `HealthResolutionPanel.tsx`, `healthBars/healthBarAnimationConfig.ts`, `FleetAreaHealthDeltaFlash.tsx`, `audio/useGameSound.ts`.
- **Toggle:** `preferences/playerPreferences.ts`, `GameScreen.tsx` (~191–270), `MenuActionPanel.tsx`, `MobileMenuTakeover.tsx`, `ActionPanelFrame.tsx`, `MainStage.tsx`, `MobileGameLayout.tsx`.
- **Account:** `supabase/manual/account/07-*`, plus the server and client files in §6.
- **Clock:** `engine/clock/clock.ts`, `engine/phase/advancePhase.ts` (turn release ~330), `routes/game_state_head.ts`, `useClockPresentation.ts`, the TopHud clock.
- **Docs:** this plan + the 25.0 addendum; `infrastructure/polling-and-scaling.md` (region and polling); Phase 20 §4.1 Preferences row; Phase 22 account design preference list.

## 9. Tests (pure logic; no UI or layout tests)

- **25.1a:**
  - the adapter adds `x-region` only for the hosted base, never for local/loopback or other hosts;
  - it preserves existing headers (Headers, array and record forms), method, body and signal;
  - region resolution (default, override, `none`, invalid);
  - CORS allows `x-region` in preflight.
- **25.1c:**
  - poll delay selection: untimed computer 15 s with no unchanged safety refresh;
  - timed computer head 2 s;
  - multiplayer and spectator unchanged;
  - chat 15 s in computer games, with burst and post-send fetch kept.
- **25.1b:**
  - the reply view equals the GET view for the same viewer and revision (player, opponent, spectator);
  - private-data absence on replies;
  - cross-source ordering (old GET → new action, old action → new GET, equal revisions);
  - no follow-up GET after a marked reply;
  - health capture de-duplication;
  - the thin fallback after a projection failure.
- **B:**
  - the Normal profile equals today's constants; Fast derived values are consistent;
  - the chain with fake timers in both profiles (G1/G2 ordering; turn 1);
  - capture on toggle mid-presentation;
  - the Dice face schedule;
  - sound cue timing;
  - no flash under reduced motion;
  - preference default, key and local-only exclusion.
- **C:**
  - the server accepts `fastModeEnabled` and refuses `healthFlashEnabled`;
  - repository mapping;
  - claim / sign-in round trip;
  - SQL forward / verify / rollback on PG17, LF and CRLF.
- **D:**
  - per-mode allowance with cap and margin; frozen per turn;
  - no timeout inside the allowance;
  - absolute-deadline timeout ordering across players;
  - head/full parity;
  - bots unchanged;
  - clock display flat then counting.

## 10. Passes

- **25.0 — Investigation (done; approved 12 Dec).** Addendum TS1–TS13; regional model; baseline: server 989 + 16 steps, vitest 1,673 + 7 skipped, lint 0 / 28.
- **25.1a — Region pin (Codex, Mixed, small).** Live 15 Dec. §4.1; shipped independently (D21).
- **25.1c — Computer-game polling (Codex, Client, small).** Live 15 Dec. §4.2.
- **Measurement (Judd + Claude).** Done 15 Dec: live timings after 25.1a; 25.1b approved and live (D24).
- **25.1b — Full action views (Codex, Mixed, medium).** Approved and live 15 Dec. §4.3.
- **25.2 — Fast Mode presentation (Codex, Client).** Live 15 Dec. §5.
- **25.3 — Account rename (Codex, Mixed).** Live 16 Dec: SQL set 07 → function → client. §6.
- **25.4 — Clock allowance (Codex, Mixed).** Live 16 Dec, including Fast final-turn bars. §7.
- **25.5 — Tuning and fixes.** Closed 16 Dec without a code pass: final-turn bars in 25.4, bar speeds in 26.1, documentation in this close-out.

## 11. 25.0 outcome (summary)

The addendum `Phase 25 Addendum - Turn Speed Investigation.md` holds the request map, database paths, field-by-field reply vs GET contract, offline CPU timings and clock analysis. Key results:
- region pinning helps every region except US East, which is unchanged;
- full replies are feasible from one shared builder (local p95 extra view cost ~8–10 ms for bot builds, ~28 ms for an Ancient charge);
- keep the Reveal hold and the archive ordering;
- defer session caching and parallel reads;
- trim computer polling;
- the clock needs a server-latched charge start, which is simplified here (D25).

## 12. Owner checks (by pass)

- **25.1a:**
  - `x-sb-edge-region: us-east-1` on game, account and session requests;
  - turns feel faster;
  - account sign-in and claim work;
  - no new errors in the logs;
  - chat, history and account screens work;
  - the opponent and spectators see the same game.
- **25.1c:**
  - computer games play exactly as before;
  - DevTools shows heads and chat roughly every 15 s while idle in an untimed computer game;
  - a spectator joining shows within ~15 s;
  - timed computer games still end on time.
- **25.2:**
  - Normal is exactly as before;
  - Fast gives READY ≈ 1.4 s after Turn Resolution with a readable outcome;
  - the die rolls with its sound in step;
  - turn 1 is quick and still shows the helper;
  - the indicator is on Drawing when READY lights up, with no "lines saved" flicker;
  - ship effects, entries, Solar entries and stars are unchanged;
  - Chronoswarm, Cube, KNO and LEV dice stay in step;
  - toggling mid-turn applies next turn;
  - the guest setting persists in the browser;
  - reduced motion means no flash in either mode.
- **25.3:**
  - existing accounts start Off;
  - the setting follows the account to another device;
  - claim and sign-in keep it;
  - the old toggle is gone.
- **25.4:**
  - in a timed game the clock holds still during presentation in either mode, then counts;
  - no timeout during the allowance.
- **Game end:** the finished menu appears after the final presentation, sooner in Fast (D12 amended 16 Dec).

## 13. Open items

- **O1 — Resolved (15 Dec):** no minimum Reveal time in either profile.
- **O5 — Closed (16 Dec):** Fast card choreography kept as shipped in 25.2.
- **O6 — Resolved:** 25.1b approved after the live 25.1a measurement and live 15 Dec (D24).
- **O7 — Resolved (16 Dec):** clock allowance network margin is **1,000 ms**, one server constant for every human player and both modes; tunable in 25.5.
- **Resolved 13 Dec:** O2 session cache deferred (D23); O3 no automatic fallback (D20); O4 ship 25.1a independently (D21).

## Appendix — Measurement and tools

- **Local stack (Claude):**
  - `claude/tools/kvmem.js` (in-memory PostgREST for the KV table; `KV_LATENCY_MS` adds per-call latency, `KV_LOG=1` logs each call);
  - the function under Deno with `ACCOUNTS_MODE=off`;
  - Vite;
  - samplers `claude/tools/fast-mode-timeline.js` (per-frame presentation timeline) and `claude/tools/turn-rtt.js` (per-request durations and READY → Reveal → Turn Resolution).
- **Live (Judd):**
  - Supabase → Edge Functions → `make-server-825e19ab` → Logs (execution time per request, `booted` events) and Overview (average execution vs CPU);
  - browser DevTools → Network, filter `intent|game-state`: response header `x-sb-edge-region` and per-request totals over two computer turns.
- **Supabase references (checked 11–12 Dec):**
  - Regional Invocations — https://supabase.com/docs/guides/functions/regional-invocation (header or `forceFunctionRegion`; `us-east-2` not offered; no automatic failover);
  - Edge Function limits — https://supabase.com/docs/guides/functions/limits (2 s CPU per worker; Free wall clock 150 s);
  - Invocation quotas — https://supabase.com/docs/guides/platform/manage-your-usage/edge-function-invocations (Free 500,000; preflight OPTIONS not billed).

- **25.0 Status:** Investigation complete, 12 December 2026; see [Turn Speed Investigation](<Phase 25 Addendum - Turn Speed Investigation.md>) for findings, corrections, validation and the recommended 25.1 split.

## 25.0 record — 12 December 2026

- Completed the documentation-only [Turn Speed Investigation](<Phase 25 Addendum - Turn Speed Investigation.md>), with request maps, conditional database costs, offline view timings, clock proposal and recommended 25.1 scopes.
- Recommended region pinning first, shared full action views second, then selective polling; deferred session caching and transactional history SQL. The report records corrections to the modern build count, preflight billing and CPU-budget assumptions without changing this roadmap body.
- Validation: server check passed; 989 offline server tests passed (16 steps); client typecheck passed; 1,673 client tests passed / 7 skipped; lint 0 errors / 28 warnings. Final documentation checks are recorded in the report.
- No gameplay, client, test, SQL, configuration or environment file changes; no live/browser run, service startup, deployment, commit or ZIP. Judd and the planning assistant review the report before briefing 25.1.

## 25.1a implementation record — 14 December 2026

**Pass:** small Mixed Pass, approved by Judd 13 December; file plan and D26 approved before implementation. This implements region placement only. Server authority, rules, request URLs, account/session semantics, timeouts, retries and presentation timing are unchanged.

### Files and behavior

- New `src/utils/supabase/functionRegion.ts`: pure `resolveGameFunctionRegion({ baseUrl, configured }): string | null` and one named hosted-default constant. `src/utils/supabase/runtimeConfig.ts` retains base-URL resolution, exports the resolved region, and warns once at module initialization for invalid hosted configuration in DEV only.
- New `src/utils/supabase/gameFunctionFetch.ts`: adapter assignable to `typeof fetch`. It adds `x-region` only for the configured hosted function's normalized origin and exact base pathname or slash-delimited descendants. Query and fragment are ignored for matching; original inputs and URLs are forwarded unchanged. Other targets and disabled configurations pass through with their original arguments.
- The adapter copies explicit `init.headers` (record, tuple array or `Headers`), otherwise inherits a `Request`'s headers, then sets the region on the copy. It preserves method, body, signal, credentials and other options, and resolves `globalThis.fetch` at call time so retained injections still observe replaced test stubs. It adds no retry or request.
- `src/utils/sessionManager.ts`: both fetches in `fetchWithTimeout` use the adapter, covering session start/me and all authenticated game, action, state/head, chat, history, preview and streak requests. Existing retry-once, Authorization guard and token handling are unchanged.
- `src/game/client/account/accountStore.ts` and `src/game/client/gameSession/mission/missionProgressRuntime.ts`: production fetch injections use the adapter, with only corresponding import additions. Account API internals, deadlines and no-replay semantics are unchanged.
- `src/App.tsx`: only the adapter import and the three health/echo/endpoints diagnostic calls change. Both intentional UI entry paths and the data-API diagnostic remain intact.
- `src/supabase/functions/server/routes/account_routes.ts`: the only server production change adds `x-region` to global `accountCorsOptions.allowHeaders`. Origin, methods, exposed headers and maxAge are unchanged.
- New tests: `src/game/client/tests/account/functionRegion_test.ts`, `src/game/client/tests/account/gameFunctionFetch_test.ts`, and `src/supabase/functions/server/tests/routes/functionRegionCors_test.ts`. Existing client and server tests are unchanged. Both new client files match `vite.config.mts`'s existing `src/game/client/tests/**/*_test.ts` include; no config change.
- This roadmap now uses the attached 13 December baseline. Repo-only text retained: the original `25.0 Status` bullet, moved immediately before the appended records, and the complete original 25.0 record, preserved verbatim. `src/documentation/infrastructure/polling-and-scaling.md` gains the Function region section. The investigation addendum is unchanged.

### Resolution table and supported overrides

| Target / configured value | Resolved region |
|---|---|
| Any non-`*.supabase.co` hostname, including localhost, loopback, local stack and LAN; or malformed URL | `null`, regardless of setting |
| Hosted; unset, empty or whitespace | `us-east-1` |
| Hosted; trimmed value matching `/^[a-z]{2}-[a-z]+-\d+$/` after lowercasing | That normalized code |
| Hosted; case-insensitive `none` | `null` |
| Hosted; any other syntax | `null`; one DEV-only warning |

**D26 is adopted:** hosted requests pin by default rather than relying on an environment line. This supersedes the investigation's earlier empty/unset=unpinned proposal. The default is the pinnable region nearest the Ohio database, not a player-location preference.

**R1:** Use only codes from [Supabase's regional-invocation list](https://supabase.com/docs/guides/functions/regional-invocation). **`us-east-2` (Ohio) is not pinnable.** Validation checks code syntax, not support; Supabase does not document what an unsupported code does. Use `none` to disable pinning, never an arbitrary code. No region allow-list or unsupported-code fallback was added.

### Deploy, disable and owner checks

1. Deploy when nobody is playing: function first (`deno task deploy`), then build and upload the client. New clients require the CORS allowance before they can send `x-region`; old clients remain compatible. If Phases 22–24 are not live yet, ship with them (D21).
2. To disable, set `VITE_GAME_FUNCTION_REGION=none` in `.env.production.local`, rebuild and upload. Build-time configuration is not an instant runtime switch; already-open tabs need reload. There is no automatic regional failover or new retry policy (D20).
3. Owner/planning-assistant local checks: local requests carry no added region header; a hosted-looking target routed to a local fake receives the default header across session, game and account requests; the local function permits the preflight.
4. Judd's live checks: `x-sb-edge-region: us-east-1` on pinned session/game/account requests; account sign-in/claim and Turnstile still work, including configured client-IP forwarding; request totals over two computer turns; function errors, execution versus CPU time, and boot events versus invocations. Seek US/European numbers as well as the Australian reference before claiming worldwide measured improvement. No IP/token logging is added.

**R2 contingency (documentation only):** If the live check does not show `x-sb-edge-region: us-east-1` on pinned requests, the follow-up is to switch the single shared adapter to Supabase's documented `forceFunctionRegion` query parameter. That would also pin browser preflights because they use the same URL. No query-parameter code is included in this pass.

Supabase documents header pinning, response-region verification and no automatic failover. Its docs do not specify regional routing for browser-generated preflights, which list `x-region` in `Access-Control-Request-Headers` without its value. Nearest/default placement of those OPTIONS requests remains an inference, not a guarantee. [Preflight OPTIONS requests are not billed](https://supabase.com/docs/guides/platform/manage-your-usage/edge-function-invocations); CORS maxAge remains 600 seconds, and no response-header exposure change is needed for DevTools inspection.

### Validation

- Focused new client tests: **71 passed** across two files. Cover resolution/defaults/local targets, URL boundaries and all input/header forms, unchanged caller objects/options, Request inheritance, call-time fetch replacement, failure propagation without retry, and DEV warning behavior.
- Full `npm run test:client`: **1,744 passed / 7 skipped**, 85 files passed / 1 skipped. Increase over the 25.0 baseline is exactly the 71 new tests. Existing session/account tests passed unchanged with the added header; `EQU_BROWSER_REPLAY` was unset.
- Focused server CORS tests: **5 passed**, using the real exported CORS options on session, game and account/mission paths. OPTIONS terminates before route handling, allows both requested headers and preserves existing CORS settings.
- `npm run typecheck`: passed.
- `npm run lint`: passed, **0 errors / 28 existing warnings**.
- `npm run build`: passed; existing large-chunk advisory remains.
- `deno task check --frozen`: passed; existing ignored `allowImportingTsExtensions` / `allowJs` warnings remain.
- Full offline server suite: **994 passed (16 steps), 0 failed**, 98 test files, excluding `intent_persistence_live_integration_test.ts`; `PHASE14E0_RUN_LIVE_SUPABASE_INTEGRATION` unset; `--cached-only --frozen --no-prompt --allow-env --allow-read`, no `--allow-net` or `--allow-run`. Increase over the 25.0 baseline is exactly the five new CORS tests.
- `git diff --check` and whitespace checks including all five new files: passed. Scoped caller/server edits match the approved replacements exactly; all **182 pre-existing test files are byte-identical**. The roadmap body matches the supplied attachment after LF normalization, the original 25.0 record is preserved verbatim, and the status bullet is retained once in the appended records.
- Line endings: every changed existing file except `src/App.tsx` is LF before and after; all five new files use LF. All 13 files remain BOM-free. App's **1,133 CRLF / 100 LF** becomes **1,133 CRLF / 101 LF**, with one added LF import line; reversing only the approved import/call edits reproduces the original bytes exactly. Git's existing `core.autocrlf=true` normalization advisories remain; no configuration was changed.
- Browser/live: **Not run — browser/Vite testing handled by user**.

### Guest impact, boundaries and deviations

Guests keep the existing entry/session flow, with no added application requests, account requirement, storage or retries. Pinning and regional-outage exposure are shared by guest and signed-in traffic; owner account/IP-forwarding checks remain necessary. Turnstile loading and server-side Siteverify are not pinned by this adapter.

`src/game/hooks/useGameState.tsx` still contains two dormant hard-coded hosted fetches (`game-state` and `send-action`), with no runtime importer. It is intentionally unchanged; any reactivation must wire it through the adapter in a separately approved pass.

No scope deviations: the adapter lives beside the pure resolver as approved; required imports accompany the injection-only and diagnostic-only edits. No account API internals, other production server code, SQL, environment/build config, polling or presentation code changed. No deployment, commit, ZIP, dev server or live request was made. Line endings were checked against byte snapshots, including App's pre-existing mixed terminators; final counts are recorded with validation.

## 25.1a live check (15 Dec) — 15 December 2026

Owner-reported Melbourne measurements after deployment on 14–15 December; these were supplied for this record, not remeasured by Codex. Hosted requests carried `x-region: us-east-1`, and responses showed `x-sb-edge-region: us-east-1`.

| Request | Before | After |
|---|---|---|
| intent | ≈1.24 s | ≈0.52 s |
| game-state | ≈0.50 s | ≈0.37 s |
| game-history | ≈0.73 s | ≈0.39 s |
| head | ≈0.51 s | 0.33–0.48 s |
| chat | ≈0.50 s | 0.36–0.46 s |
| build-preview | Not recorded | ≈0.35 s |

## 25.1c implementation record — 15 December 2026

Client pass, small. Eligibility is a bot controller plus confirmed role `player`. Spectators and unknown roles are never eligible. Bots run inside accepted player intents; own actions already issue foreground full reads, so their successful progression does not need background discovery.

### Files and behavior

- `gameSession/clienteffects/computerPolling.ts` shares pure bot detection and eligibility with the later `isComputerGame` memo in `useGameSession.ts`; the existing root-map-before-nested-map precedence is retained.
- `useNetworkingEffects.ts` exports pure recurring-delay and safety-refresh selectors and owns the recovery timer callback. `useChatPolling.ts` exports the chat-delay selector, also used by post-send scheduling. Both optional eligibility inputs default to false.
- `useGameSession.ts` derives eligibility before the polling calls and wires foreground-failure recovery. **R1:** both hooks receive the real `isUntimedAuthoritative`; there is no identity/session-ID-based startup coalescing. Only the combined `isUntimedAuthoritative && reducedComputerPolling` restarts the head effect for eligibility changes, leaving timed heads alone.
- Approved expansion in `gameSession/intents.ts`: eligible computer players get one foreground reconciliation read on uncertain species/READY/choice outcomes and, under **R2**, confirmed `ok: false` or HTTP 4xx rejections other than 429 when no existing read would follow. Pre-request guards add no read, 429 keeps existing behavior, existing uncertain BUILD reads remain caller-owned, and mutation retry rules are unchanged.
- Pure tests live in `tests/gameSession/computerPolling_test.ts` and `intentRecovery_test.ts`; `gameLoadFailures_test.ts` extends the existing node hook harness, and `gameFailureActions_test.ts` exercises the production foreground-refresh callback. Infrastructure documentation records the same posture.

### Cadence

| Background read | Untimed computer player | Timed computer player | Multiplayer / spectator / unknown role |
|---|---|---|---|
| Head active / idle | 15 s / 15 s | 2 s / 2 s | Existing 2 s active, untimed idle 12 s |
| Unchanged-head safety full refresh | None | Unchanged | Unchanged |
| Chat baseline active / idle | 15 s / 15 s | 15 s / 15 s | Existing 5 s, untimed idle 12 s |
| Chat burst | 800 ms active; idle remains 15 s | 800 ms | Existing behavior |

Head jitter remains 0–250 ms. Initial, changed/finished/malformed-head, foreground/resume and recovery reads, hidden untimed suspension, failure backoff, `Retry-After`, post-game head stopping, immediate post-send chat and the 15-second chat burst window are retained. The idle throttle takes precedence over chat bursts, as clarified during planning.

### Recovery and startup requests

After a terminal foreground full-read failure, including failure of its one existing immediate retry, the polling-owned ref brings a pending healthy 15-second head timer forward to 2 seconds plus jitter, at most 2.25 seconds. It checks game identity, loaded/unfinished posture, permission, no background poll in flight, no backoff and a timer beyond the near deadline. Repeated nudges cannot postpone the timer; successful retries and ignored stale responses do not nudge. The next successful head returns to 15 seconds; a failed head retains existing backoff. Request completion still depends on transport time and later failures.

Successful active-tab startup counts include the accepted initial state and the renders that settle its authoritative clock posture and role. The normal two bootstrap full reads (join confirmation and initial accepted load) are unchanged.

| Viewer | Head reads before → after | Chat reads before → after |
|---|---|---|
| Untimed computer player | 1 → 2 | 2 → 3 |
| Timed computer player | 0 → 0 | 1 → 2 |
| Untimed multiplayer / spectator / unknown role | 1 → 1 | 2 → 2 |
| Timed multiplayer / spectator / unknown role | 0 → 0 | 1 → 1 |

TS9 estimates approximately **240–270 fewer requests per 7–8 minute untimed computer game**. This is a nominal estimate, not a new live measurement; RTT, idle periods, chat bursts, recovery and the accepted startup restarts affect real totals. Timed computer games primarily save chat baseline requests. Passive participant/chat changes retain the accepted approximately 15-second discovery delay.

### Validation and boundaries

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run test:client` | 2,008 passed, 7 skipped; 87 test files passed, 1 skipped. This adds 264 passing cases over the supplied 1,744 baseline. Browser replay was explicitly disabled for this node-only run. |
| `npm run lint` | Passed: 0 errors, 28 warnings, matching the supplied baseline |
| `npm run build` | Passed: 2,079 modules transformed; dynamic/static import and large-chunk warnings remain |
| `git diff --check` | Passed |
| File scope | Exactly the 11 approved runtime/test/documentation files; no server/config/SQL changes |

Coverage includes every head-delay combination, post-game delays, safety boundaries, controller-map precedence and all roles, chat delay/burst/idle scheduling, changed/finished/malformed heads, the nudge and its jitter bound, backoff/`Retry-After`, in-flight and old-game callback fencing, foreground immediate retry/stale response handling, revised startup counts, and eligible-player uncertainty/rejection recovery with 429 and existing BUILD recovery preserved.

Byte snapshots were taken before editing. Every unchanged line in the eight edited existing files retains its original terminator; no whole-file normalization was performed. The six other existing edited files remain LF-only, and the three new files are LF-only.

| Mixed-ending file | Before CRLF / LF | After CRLF / LF |
|---|---|---|
| `useGameSession.ts` | 7,475 / 1,481 | 7,482 / 1,478 |
| `gameSession/intents.ts` | 329 / 919 | 331 / 953 |

No server, SQL, environment/config, history, presentation, Fast Mode or untimed-throttle threshold changes. The server suite is not required because server files are unchanged. Guest entry adds no steps or waits, and successful foreground action refreshes retain their existing path. No deployment, commit, ZIP, dev server or live request was made.

Not run — browser/Vite testing handled by user.

The approved deviation from the original file list is the narrow `intents.ts` recovery expansion and its session wiring/tests. R1 and R2 supersede the original startup-coalescing and rejection-exclusion proposals.


## 25.1b implementation record — 15 December 2026

**Pass:** Mixed, medium; owner approved, including R1–R3. Implemented from the 25.1c tree. Offline validation complete; deployment and owner browser/live checks remain pending. No commits or ZIPs.

### Files and shared viewer boundary

- Server: S/routes/game_routes.ts exports the synchronous buildGameStateView; routes/intent_routes.ts opts accepted replies into it. (S/ = src/supabase/functions/server/.) No engine, bot, clock-rule or persistence-protocol edits.
- Client: src/game/client/useGameSession.ts; gameSession/intents.ts; gameSession/types.ts; gameSession/clienteffects/useNetworkingEffects.ts. No display or presentation-hook production edits.
- Server tests under S/tests/routes/: new game_state_view_parity_fixtures.ts, game_state_view_parity_test.ts, intent_full_view_fixture.ts, intent_full_view_routes_test.ts and intent_full_view_performance_test.ts; extended ancient_state_routes_test.ts, current_turn_projection_routes_test.ts, species_selection_visibility_routes_test.ts, missionChallengeRoutes_test.ts and intent_persistence_concurrency_test.ts.
- Client tests: new tests/gameSession/intentFullView_test.ts; extended intentRecovery_test.ts and gameLoadFailures_test.ts.
- Docs: this appended record, infrastructure/polling-and-scaling.md, and the single supersession line in Phase 18 §8.2. The investigation addendum is unchanged.

The GET construction was mechanically extracted in its original order and now clones before any projection/readiness/filtering work. Its existing private helpers remain the single privacy surface. GET retains prepareGameStateRead and its existing timeout responsibilities; intents never call it. The builder uses the committed candidate, authenticated session viewer and original request nowMs, with no added persistence read or post-CAS maintenance.

Before extraction, 13 serialized original GET responses were frozen for eight-/27-ship Drawing and Reveal views (both players and spectator), including the Ancient private pair, plus accepted Ancient charge. Byte-for-byte GET parity passed before intent wiring, with separate immutable-input checks. These are labeled **25.1b extraction fixtures**: later intentional view changes regenerate their expected JSON through the same fixed-input GET harness. Offline regeneration: run the parity test with --cached-only --frozen --no-prompt --allow-env --allow-read with PHASE25_PRINT_VIEW_FIXTURES=1; copy its EXTRACTED_FIXTURES JSON into the fixture constant. Ordinary tests never update expectations.

An enduring test runs the real intent, persists through the test CAS adapter, then GETs that stored candidate as the same viewer at the same fixed time. Serialized reply.state equals the GET body for bot BUILD into Reveal, finalising CONTINUE with a persisted archive checkpoint, no-write/repair duplicates, a timed game and an actual Ancient charge submission. This is not merely a comparison between two direct builder calls.

### Reply contract and compatibility

The transport envelope opt-in is responseView: 'full-v1'; it never enters the reducer request. Accepted non-chat replies replace state with the shared GET view and add stateViewVersion: 1. Events retain existing viewer filtering. Rejections, absent/unknown opt-in and projection failure remain thin and unmarked. Chat's exact exception is ACTION with payload.actionType === 'message'; chat still refreshes through its separate route. Menu actions are not classified as chat by their emitted events.

Full views are prebuilt after revision/checkpoint preparation and before the ordinary or compatibility-repair CAS. Conflicts discard the prebuilt response and rebuild from the retry candidate. No-write duplicates use their existing revision. A builder failure retains the thin accepted response, and post-commit exceptions preserve success; the repair path now establishes that fallback before compatibility logging. No timeout transition is performed merely to construct a reply.

Either deployment order is compatible: old clients omit the opt-in; old servers ignore the extra envelope field, so new clients receive thin replies and read. Function first remains preferred. Neither component was deployed in this pass.

### Client ingestion, presentation and retained reads

R1: action metadata reuses isCurrentLoadScope(), the captured load attempt and existing session-generation fence, plus the session viewer ID. Check again after JSON decoding and require requester.playerId to match mySessionId. No account generation, account subscription or credential comparison was added. The shared projection exposes no account-dependent visibility for an unchanged session ID.

R2: validated marked replies with a higher revision apply. Equal revisions apply only for a newer timed clock.serverNowMs; other equal and lower revisions are already reconciled and add no GET, state application or streak observation. Existing GET latest-started request-sequence admission remains, with revision/clock checks preventing stale overwrite. An equal untimed sequenced GET still completes the existing safety full refresh and resets its sync time. Actions do not independently unlock resume; existing unlock eligibility and immediate retry remain.

Applied views update rawStateRef, React state, accepted fingerprint and last-full-sync time, and perform one complete win-streak observation. Marked replies omit the old incomplete streak observation. Health capture runs before application and retains resolved-turn deduplication, so reply-to-poll arrival cannot replay the overlay. Mission ACK confirmation reads normalized current state. BUILD supplies Reveal directly, allowing the existing hold-signature scheduler to continue at holdUntilMs + 50 without an intervening GET. Server holds and presentation timings are unchanged.

Post-success reads are conditional for species, Ancient declaration, Carrier completion, batch/READY, BUILD (including ok:true duplicates), generic READY, Mission ACK, hold continuation and menu actions. Each accepted intermediate batch view is reconciled before READY; the next submit independently marks reconciliation pending. Both applied and already-current replies clear 25.1c needsReconciliation. Unmarked successes retain their reads and failure/429 behavior stays intact.

Reads kept: missing-action recovery; Ancient uncertainty; pre-submit Carrier freshness; stored/ambiguous build reconciliation; legacy ok:false duplicates; rejected/failed actions; caller-owned uncertain BUILD; initial/resume/recovery; preview stale-context recovery; chat and history. The 25.1c cadence and recovery nudge are unchanged. Updated fingerprints prevent unchanged heads from triggering redundant full reads.

### Offline measurements

Windows, Deno 2.7.14, V8 14.7.173.20-rusty, TypeScript 5.9.2. In-process Hono, synthetic session/persistence adapters, accounts off, fixed request time, unexpected-network guard, no network permission. Each case resets canonical state for 25 warm-ups and 200 serial measured samples per thin/full variant. A wrapper measures the actual builder, including cloning; serialized response bodies are consumed.

| Intent/view fixture | Builder median / p95 ms | Old thin reply + GET bytes | New full reply bytes |
|---|---:|---:|---:|
| bot BUILD empty | 0.421 / 0.578 | 8066 | 6453 |
| bot BUILD Carrier | 0.494 / 0.636 | 9197 | 7132 |
| finalising CONTINUE | 0.582 / 0.691 | 12591 | 9555 |
| accepted Ancient charge | 2.234 / 2.881 | 10138 | 8480 |
| 27-ship Reveal | 1.498 / 2.008 | 13750 | 10873 |

| Fixture | Thin intent median / p95 ms | Full intent median / p95 ms |
|---|---:|---:|
| bot BUILD empty | 0.520 / 0.728 | 0.968 / 1.334 |
| bot BUILD Carrier | 0.726 / 0.980 | 1.246 / 1.667 |
| finalising CONTINUE | 1.500 / 2.012 | 2.050 / 2.474 |
| accepted Ancient charge | 1.033 / 1.485 | 3.407 / 4.206 |
| 27-ship Reveal | 0.306 / 0.493 | 1.918 / 2.526 |

No builder p95 exceeded the approximately 30 ms flag. The Ancient case submits an actual CHARGE_DECLARATION_SUBMIT; the 27-ship case uses an accepted no-op continuation over the Reveal fixture to isolate its full-view cost. Byte counts are serialized UTF-8 bodies, including the marker, without compression/protocol costs. These synthetic fixtures and direct timings are not a controlled comparison with the 25.0 proxy estimates, hosted CPU measurements or network latency forecasts. Added work per intent can still affect worker lifetime, particularly on conflicts.

### Validation, guest impact and deviations

- deno task check: passed (existing ignored-compiler-option notices only).
- Offline server suite: **1,008 passed + 16 steps, 0 failed**; live integration excluded, PHASE14E0_RUN_LIVE_SUPABASE_INTEGRATION unset, --cached-only --frozen --no-prompt --allow-env --allow-read, no --allow-net or --allow-run. Baseline: 994 + 16 steps; 14 added cases.
- npm run typecheck: passed.
- npm run test:client: **2,052 passed / 7 skipped**, 88 files passed / 1 skipped. Baseline: 2,008 / 7; 44 added cases.
- npm run lint: **0 errors / 28 warnings**, unchanged baseline.
- npm run build: passed; existing large-chunk warning remains.
- git diff --check and byte-level line-ending checks: passed; mixed files retained and unchanged lines preserved. New files use LF.
- **Not run — browser/Vite testing handled by user.** No dev server, browser runner or live project requests.

Line-ending evidence (counts are CRLF / bare LF): useGameSession.ts **7,482 / 1,478 to 7,544 / 1,478**; intents.ts **331 / 953 to 332 / 960**; types.ts **505 / 690 to 519 / 690**. game_routes.ts remains CRLF throughout. Every other changed existing file remains LF throughout; all six new files use LF. A normalized-content diff mapped unchanged lines back to their original bytes and verified **24,658 unchanged lines byte-identical**, including their terminators. Six whitespace-only blank lines inside the moved builder were trimmed for diff-check compliance; no surrounding code was normalized.

Guest play adds no entry steps, waits or account dependency. A steady successful computer turn now uses BUILD and CONTINUE foreground requests, with thin/malformed/uncertain replies retaining recovery reads. Multiplayer races with already-newer state add no reconciliation GET. Actual browser request counts, two-player/spectator visibility, Reveal/health presentation and hosted CPU remain owner acceptance checks.

Test organization deviation only: Mission, health, streak and Reveal integration cases execute production callbacks/scheduler through the new Node extraction harness, rather than modifying unrelated existing storage or pure-presentation test files. A small shared synthetic server fixture module avoids duplicating adapters between route and performance tests. No architectural/scope deviation.


## 25.2 implementation record — 15 December 2026

**Pass type:** Client/UI, one owner-approved pass. **Status:** implemented and locally validated; browser/device acceptance pending. The owner approved the additional health-bar hook and the indicator overlap, with R1 card safety expiry and R2 audio fallback refinements. No commit or deployment.

### Result and timing

- Fast Mode is a viewer-local preference, default Off, key `shapeships.fastMode.v1`. Both menus show Music, Sound, Fast Mode. Guests, signed-in players and spectators use the same local store; blocked storage still permits in-memory toggles.
- Immutable NORMAL/FAST profiles retain every prior exported constant. Normal remains hold 2000, wrap 300/300, roll publication 2600, settle 3600 and card 4000 ms. A pre-edit Node trace fixed the existing later-turn indicator milestone at 4052 ms with two 16 ms animation frames; that exact sequence remains tested.
- Fast uses hold 300, unchanged wrap 300/300, roll publication 900, roll/settle interval 500 and settle/card release 1400 ms. Both modes show six scheduled dice faces (steps 180/90 ms). Turn 1 uses the same captured pre-roll/roll deadlines.
- Capture is keyed by game and presentation turn, reused across action/poll deliveries, and passed to card, dice, phase indicator, sound and health controller. Mid-presentation toggles apply to the next presentation. Newer health candidates cannot inherit an older trigger's capture.
- In Fast the initial indicator movement overlaps the hold. Its unchanged 300 ms slab movement toward Drawing begins at 1100; Dice Roll remains the milestone until the settle commit. Normal's sequential choreography remains intact.
- The settle callback clears the matching Fast card together with the existing settled turn/economy publication. Drawing input, READY, materialisation, deferred Bug charge presentation, This Turn stats and new lines retain that one release source; no parallel timer was added to those gates. Ship effects retain their existing durations.
- **R1:** nonterminal Fast expiry is a matching-identity fallback at release + NORMAL card length (4000 ms). Settle normally removes the card at 1400 and cancels the fallback. Replacement, game reset and cleanup cancel obsolete deadlines. Expiry never invents a settle or bypasses an interaction gate.
- Card entry timings (start/duration): background 0/100, digits 100/90 with 20 stagger, label 140/60, names 220/80, outcomes 250/100. Outcomes are fully readable 350–1150 (800 ms); reverse scale 5/7 gives an overall 250 ms exit ending at 1400. Normal retains every original motion value, including exit end 3940 and reverse scale 0.8.
- Health-bar durations scale from their existing config by 0.65: movement 455–910, handover 130, scale transition 227.5 and number tween 195 ms. Outcome-letter fade stays 400. Terminal bars/letters/indicator/effects stay Normal; only the terminal Fast card uses a 1400 ms expiry timer.
- Fast schedules unchanged dice.mp3 from its beginning at 620 ms, 280 ms before the roll. **R2:** only a successfully started pre-roll cue suppresses publication audio. Missed/muted/late/throttled/rejected scheduling falls back at roll publication when Sound permits; callbacks cannot replay after settle. Normal keeps its publication cue.
- Health Flash no longer reads its legacy preference; reduced motion suppresses it. Otherwise its two-frame start, 2000 ms hold and 400 ms fade are unchanged, including after a Fast card disappears. Normal's intentional policy changes are the toggle replacement and D4; other Normal timings remain tested against the baseline.
- WelcomePanel is an animated entry-screen use, retains the default 1000 ms duration and its existing reduced-motion handling. Cube choice, log, LoginShell and BuildKitShowcase remain unchanged; KNO has no rolling die and LEV remains a static six.

### Changed files

| File | Purpose |
|---|---|
| `src/game/client/gameSession/clienteffects/turnPhasePresentationTiming.ts` | Normal/Fast profile, shared card motion, derived dice cadence and capture/audio types; existing constants retained. |
| `src/game/client/gameSession/clienteffects/useEndOfTurnPresentation.ts` | Identity-based capture, captured dice deadlines, shared settle release, R1 expiry and independent Fast flash lifetime. |
| `src/game/client/gameSession/clienteffects/useTurnPhasePresentation.ts` | Approved overlap and settle-driven Fast Drawing milestone; original Normal sequence preserved. |
| `src/game/client/useGameSession.ts` | Fast option and captured timing/VM wiring; existing materialisation, Bug charge, stats and interaction gates retained. |
| `src/game/client/gameSession/types.ts` | Optional local presentation metadata and dice/card timing fields. |
| `src/components/ui/primitives/dice/Dice.tsx` | Optional rollDurationMs, default 1000; cadence and duration captured per roll. |
| `src/game/display/layout/boardStage/DesktopDicePresentation.tsx` | Captured duration forwarded to main/CHR/CUB helper dice; static LEV/KNO posture retained. |
| `src/game/display/mobile/MobileStatusRail.tsx` | Captured duration forwarded through main rail die and helper slots. |
| `src/game/display/mobile/MobileDiceModifierSlots.tsx` | Captured helper duration; existing animation eligibility unchanged. |
| `src/game/display/actionPanel/panels/HealthResolutionPanel.tsx` | Captured shared motion replaces duplicate card timing; elements/styles/easing retained. |
| `src/game/display/healthBars/healthBarAnimationConfig.ts` | Scale derived from the existing editable base configuration. |
| `src/game/display/healthBars/healthBarSequence.ts` | Captured scaled stage durations; terminal scale forced to 1. |
| `src/game/display/healthBars/healthBarAnimationController.ts` | Captured stage and number-tail timing, retaining accepted sequence ownership. |
| `src/game/display/healthBars/useSessionHealthBarPresentation.ts` | Approved additional file: forward identity-matched capture to controller acceptance. |
| `src/game/display/layout/boardStage/FleetAreaHealthDeltaFlash.tsx` | Suppress under reduced motion; preserve hold/fade and effect reattachment behavior. |
| `src/game/client/audio/useGameSound.ts` | Fast pre-roll scheduling, successful-playback receipt, R2 publication fallback and stale-cue cancellation. |
| `src/game/client/preferences/fastModePreference.ts` | New local-only store/hook, default Off, shapeships.fastMode.v1; unavailable-storage fallback. |
| `src/game/display/GameScreen.tsx` | Local toggle and captured bar/audio/dice forwarding. |
| `src/game/display/layout/MainStage.tsx` | Fast Mode menu prop forwarding. |
| `src/game/display/mobile/MobileGameLayout.tsx` | Fast Mode menu prop/callback forwarding. |
| `src/game/display/actionPanel/ActionPanelFrame.tsx` | Fast Mode menu prop forwarding. |
| `src/game/display/actionPanel/panels/MenuActionPanel.tsx` | Music, Sound, Fast Mode desktop controls. |
| `src/game/display/mobile/takeovers/MobileMenuTakeover.tsx` | Equivalent mobile controls. |
| `src/game/client/tests/gameSession/turnPresentationTiming_test.ts` | New exact Normal baseline, Fast derivations/cadence/card/bar checks. |
| `src/game/client/tests/gameSession/fastModePresentation_test.ts` | New production-hook timelines, capture, both viewers, turn 1, terminal, R1, replacement, duplicate delivery, real session suppression extraction, Bug charges, lines/stats. |
| `src/game/client/tests/gameSession/dicePresentation_test.ts` | New production hook-body extraction: default/1000/500 schedules, captured duration, Welcome-style mount and cleanup. |
| `src/game/client/tests/gameSession/healthFlashPolicy_test.ts` | New production effect/predicate extraction: reduced motion, unchanged timing, cancellation and reattachment. |
| `src/game/client/tests/preferences/fastModePreference_test.ts` | New local persistence, events, blocked storage, subscriptions and disposal checks. |
| `src/game/client/tests/gameSession/endOfTurnPresentation_test.ts` | Audio success, mute, late/throttled/rejected pre-roll, R2 fallback, no post-settle replay and cleanup. |
| `src/game/client/tests/gameSession/sharedPresentationLifecycle_test.ts` | Actual React commit/settle tests in both motion settings; obsolete flash option fixture updated. |
| `src/game/client/tests/account/playerPreferencesSeams_test.ts` | Five-key parsing/hydration/patch/claim regressions and legacy flash persistence. |
| `src/game/display/tests/healthBarSequence_test.ts` | Fast duration scaling with unchanged geometry/endpoints and Normal terminal sequences. |
| `src/game/display/tests/healthBarAnimationController_test.ts` | Captured Fast number tween and Normal terminal duration. |
| `src/game/display/tests/sessionHealthBarPresentation_test.ts` | Identity-matched capture forwarding and accepted-sequence stability. |
| `src/documentation/plans/Phase 25 Fast Mode.md` | This appended implementation/validation/line-ending record. |
| `src/documentation/plans/Phase 20 Game UI and Health Bars.md` | One-line superseding Health Flash/Fast Mode preference policy. |

### Tests and validation

Added **58 cases** using pure logic, production hook-body/effect/session-expression extraction, fake timers and the existing Node React lifecycle host. No UI/layout/browser tests were added. Account parsing, hydration, sync and claim cases are grouped in the existing preference seam suite; no account implementation changed.

- `npm run typecheck`: passed.
- `npm run test:client`: **2110 passed / 7 skipped**, **93 files passed / 1 skipped** (baseline 2052 / 7; 88 / 1). Browser replay explicitly disabled for this run.
- `npm run lint`: **0 errors / 28 warnings**, unchanged baseline.
- `npm run build`: passed; existing large-chunk warning remains.
- `git diff --check` and byte-level line-ending preservation: passed. All 22,243 unchanged lines retain their original bytes and terminators; no file was normalized. All six new source/test files use LF.
- Server suite not required: no server files changed.
- **Not run — browser/Vite testing handled by user.** No dev server, browser runner or live-project requests were used. The build command was run as specified.

### Line-ending evidence

Counts below are CRLF / bare LF. The audit maps unchanged diff ranges to their original bytes, retaining mixed endings and each surrounding file's existing convention for added lines.

| File | Before | After |
|---|---:|---:|
| `src/game/client/gameSession/clienteffects/turnPhasePresentationTiming.ts` | 0 / 51 | 0 / 136 |
| `src/game/client/gameSession/clienteffects/useEndOfTurnPresentation.ts` | 1141 / 147 | 1193 / 151 |
| `src/game/client/gameSession/clienteffects/useTurnPhasePresentation.ts` | 0 / 586 | 0 / 662 |
| `src/game/client/useGameSession.ts` | 7544 / 1478 | 7551 / 1478 |
| `src/game/client/gameSession/types.ts` | 519 / 690 | 522 / 691 |
| `src/components/ui/primitives/dice/Dice.tsx` | 0 / 157 | 0 / 161 |
| `src/game/display/layout/boardStage/DesktopDicePresentation.tsx` | 275 / 0 | 278 / 0 |
| `src/game/display/mobile/MobileStatusRail.tsx` | 0 / 660 | 0 / 664 |
| `src/game/display/mobile/MobileDiceModifierSlots.tsx` | 0 / 125 | 0 / 131 |
| `src/game/display/actionPanel/panels/HealthResolutionPanel.tsx` | 0 / 350 | 0 / 326 |
| `src/game/display/healthBars/healthBarAnimationConfig.ts` | 0 / 36 | 0 / 45 |
| `src/game/display/healthBars/healthBarSequence.ts` | 0 / 200 | 0 / 203 |
| `src/game/display/healthBars/healthBarAnimationController.ts` | 180 / 0 | 180 / 0 |
| `src/game/display/healthBars/useSessionHealthBarPresentation.ts` | 0 / 405 | 0 / 411 |
| `src/game/display/layout/boardStage/FleetAreaHealthDeltaFlash.tsx` | 49 / 37 | 52 / 37 |
| `src/game/client/audio/useGameSound.ts` | 0 / 291 | 0 / 336 |
| `src/game/client/preferences/fastModePreference.ts` | new | 0 / 47 |
| `src/game/display/GameScreen.tsx` | 0 / 581 | 0 / 585 |
| `src/game/display/layout/MainStage.tsx` | 0 / 471 | 0 / 471 |
| `src/game/display/mobile/MobileGameLayout.tsx` | 0 / 1140 | 0 / 1140 |
| `src/game/display/actionPanel/ActionPanelFrame.tsx` | 0 / 624 | 0 / 624 |
| `src/game/display/actionPanel/panels/MenuActionPanel.tsx` | 0 / 142 | 0 / 142 |
| `src/game/display/mobile/takeovers/MobileMenuTakeover.tsx` | 0 / 196 | 0 / 196 |
| `src/game/client/tests/gameSession/turnPresentationTiming_test.ts` | new | 0 / 48 |
| `src/game/client/tests/gameSession/fastModePresentation_test.ts` | new | 0 / 302 |
| `src/game/client/tests/gameSession/dicePresentation_test.ts` | new | 0 / 67 |
| `src/game/client/tests/gameSession/healthFlashPolicy_test.ts` | new | 0 / 49 |
| `src/game/client/tests/preferences/fastModePreference_test.ts` | new | 0 / 42 |
| `src/game/client/tests/gameSession/endOfTurnPresentation_test.ts` | 0 / 348 | 0 / 405 |
| `src/game/client/tests/gameSession/sharedPresentationLifecycle_test.ts` | 0 / 632 | 0 / 678 |
| `src/game/client/tests/account/playerPreferencesSeams_test.ts` | 0 / 77 | 0 / 105 |
| `src/game/display/tests/healthBarSequence_test.ts` | 235 / 0 | 251 / 0 |
| `src/game/display/tests/healthBarAnimationController_test.ts` | 398 / 0 | 412 / 0 |
| `src/game/display/tests/sessionHealthBarPresentation_test.ts` | 0 / 562 | 0 / 577 |
| `src/documentation/plans/Phase 25 Fast Mode.md` | 0 / 674 | 0 / 798 |
| `src/documentation/plans/Phase 20 Game UI and Health Bars.md` | 1426 / 0 | 1427 / 0 |

### Guest impact, assumptions and remaining acceptance

Guest entry adds no steps, requests, account dependency or waits. The account preference shape remains exactly the original five keys; healthFlashEnabled remains stored/synced and hidden until 25.3. No changes to server authority, networking/recovery, account API/sync/claim, SQL, tooling, clocks or Reveal continuation; O1 is resolved with no minimum Reveal in either profile.

The existing fleet activation tokens wait indirectly on the presented Drawing milestone; Fast changes that milestone only at settle. First-turn helper delays/fades, two-second ship effects, terminal health completion and outcome-letter fades keep their own existing lengths. Existing player/spectator fleet visibility rules were preserved. R1 removes a stranded card without asserting that missing authoritative/presentation work completed.

Owner/planning-assistant acceptance remains: per-frame desktop/mobile timelines, turn 1 and later turns, terminal turns, both profiles and reduced motion; physical indicator arrival and audio alignment; all CHR/CUB helpers; readability; no READY-off/lines-saved flicker; guest persistence and mid-turn toggles; unchanged ship/Solar/star/interface animation durations. Browser stalls, rendering frames and device audio remain visual/device checks, not claims established by the Node tests. Client-only deployment remains owner work.

## 25.3 implementation record — 16 December 2026

**Pass type:** approved Mixed Pass (manual SQL, authoritative account service, client runtime and narrow display wiring). Fast Mode now occupies the five-key account preference slot previously used by hidden Health Flash. Menus keep their existing appearance; the flash remains always on except under reduced motion. No gameplay/timing/clock authority changed.

### SQL and server result

Set 07 is delivered unapplied in supabase/manual/account/, never supabase/migrations/. Forward and rollback are postgres-only transactions with a two-second lock timeout, exclusive preferences-table lock, exact preceding-contract checks and final checks. Forward renames health_flash_enabled to fast_mode_enabled, retains NOT NULL, and adds DEFAULT false explicitly because set 06 has no default. One UPDATE resets every row Off, bumps revision once even if its old value was false, and sets updated_at. Mission progress, other preferences and streaks are retained.

Exactly six functions change: account_claim (insert, p_fast_mode_enabled and result), account_finish_signin, account_resume, account_change_password and account_get_preferences (results), and account_update_preferences (unknown-key guard, assignment and success/conflict snapshots). Claim is dropped/recreated with RESTRICT and exact postgres ownership, SECURITY INVOKER/volatility/settings and service-role grants restored. Other signatures/settings/grants remain. account_owner_streak_lookup reads no preferences; its body and the other 24 untouched bodies remain identical.

07-verify retains all 31 functions (23 service, eight owner), re-pins the six changed literal bodies, and checks exact preference columns/default, named arguments, owner/security/grants and existing schema contracts. All stored/expected source comparisons strip carriage returns. 06-verify intentionally fails after set 07. Rollback requires exact set 07, restores the old column with no default and the exact six set-06 bodies/claim argument/grants, then verifies set 06. Current values, revisions and timestamps remain; original flash values are not recoverable from rollback.

Server claim/patch validation accepts fastModeEnabled and refuses healthFlashEnabled with INVALID_REQUEST. Existing PREFERENCE_CONFLICT returns the latest envelope for the existing one-retry client path; no refetch was added. New password JSON includes preferenceSchema: "fast-mode-v1"; missing/incorrect values are INVALID_REQUEST (field preferenceSchema) before credential reads, hashing, password changes or token revocation. This is the owner-selected stale-tab mitigation, with no new error code, header, CORS change or dual-shape response.

### Client carry-over

The unified store contains soundEnabled, fastModeEnabled, chatMinimized, battleLogPreferred and musicEnabled. Fast Mode defaults false and uses shapeships.fastMode.v1 unchanged from 25.2. Construction attempts one idempotent deletion of shapeships.boardFlashEnabled.v1; failures are ignored. The interim store and its obsolete test file are removed; existing guest persistence/storage-event coverage moved into playerPreferences tests. GameScreen reads the unified hook and forwards the same value/actions to runtime and both menus.

On a successful current resume/sign-in/password result, accountStore captures local Fast Mode before sync.start applies account values. The first hydration consumes shapeships.fastModeCarry.v1=true regardless of carry or save outcome. Local On plus account Off applies ordinary hydration/pending overlay, then contributes one deliberate true edit through the existing setter/debounce/conflict/unsaved handling. Pending deliberate Fast Mode wins over synthetic carry; unrelated pending fields remain. Existing epochs/generations fence logout, disposal and obsolete responses.

Other local/account combinations use account values. Successful claim consumes the marker without patching because the existing App snapshot already carries Fast Mode. Failed/malformed/obsolete results do not consume it. Later hydration uses account-wins plus pending edits. Guests make no account calls and never consume the marker. Storage failures use completion in the running store; durable once-per-browser behavior requires available storage.

Accepted edge: device B with pre-25.3 local On and no hydration yet can turn the account back On once after device A switched it Off.

### Coordinated deployment and stale tabs

1. With account activity idle, take the usual private export and **wait for it to finish**.
2. As postgres, paste the **whole** [07-forward.sql](../../../supabase/manual/account/07-forward.sql) in one run, then run [07-verify.sql](../../../supabase/manual/account/07-verify.sql); every row, including SET 07, must PASS.
3. Immediately deploy the function with `deno task deploy`.
4. Upload the matching client. Retain [07-rollback.sql](../../../supabase/manual/account/07-rollback.sql), the backup and verification evidence.

The old function cannot use set 07 (renamed JSON key and claim argument); the new function cannot use set 06. Stale clients reject the renamed successful preference envelopes. Guests have no new account dependency and remain unaffected. Keep account mutations idle throughout the gap: the new password guard cannot protect a request still handled by the old function. Apply SQL, function and client back to back when nobody is playing. No deployment is performed by this pass.

| Stale pre-25.3 action | After the new function and set 07 are installed | Token / data result |
| --- | --- | --- |
| Resume on load | Old strict parser rejects the new five-key envelope; unavailable/Entry until reload. | Remembered token retained; identity hidden; canonical games and progress retained. |
| Sound, Music, chat or battle-log toggle | A current-revision patch can commit, but success is unparseable; a stale revision returns an unparseable conflict and does not write. Local edit remains unsaved. | No token removal or immediate sign-out; accepted writes persist. An unaccepted edit can be replaced by account values after reload. Reload before further account edits. |
| Claim | Legacy Health Flash preference is INVALID_REQUEST before creation. | No new account/token or data loss; existing remembered token unchanged. Reload and retry. |
| Sign-in | May issue an unused token and relink S before the old client rejects success. | New token is not remembered; a previously remembered token is retained. Reload then resume/sign in repairs access/linking; credentials/progress stay intact. |
| Change password | Missing preferenceSchema marker is INVALID_REQUEST before credential reads, hashing or mutation. | Credentials and tokens retained. Without this guard, mutation would revoke old tokens before the stale parser rejects success; later requests could erase the remembered token. Reload and retry. |
| Logout | Existing 204 contract works. | Intentional local token removal and remote revocation; account data retained. |
| Mission state/add/reset | Preference-independent bodies/RPCs remain compatible while signed in. Account calls pause if resume became unavailable; browser progress remains for later sync. | No rename-induced token clearing or progress loss; explicit reset retains its existing semantics. |

Ordinary expiry, revocation, forced password-change handling and deliberate logout retain their existing behavior. No dual-shape response compatibility layer is added.

### Files and line endings

32 paths: 26 modified, four new, two removed. Counts are physical CRLF / lone-LF before and after. Existing LF/CRLF styles are retained; Account Design retains its mixed 566 / 71 endings. App's mixed 1133 / 101 endings and bytes are untouched. Hash comparison confirms all 19 set-01-through-06 SQL/seed files are unchanged. No generator/tooling edits were needed.

| File | Purpose | Before CRLF / LF | After CRLF / LF |
| --- | --- | --- | --- |
| `src/documentation/plans/Phase 20 Game UI and Health Bars.md` | Update stored-preference policy and superseding note. | 1427 / 0 | 1427 / 0 |
| `src/documentation/plans/Phase 22 Addendum - Account Design.md` | Rename current SQL/JSON/local-key contracts, defaults and password request contract. | 566 / 71 | 566 / 71 |
| `src/documentation/plans/Phase 25 Fast Mode.md` | Correct six-function inventory, rollback wording and four stray dashes; append this record. | 0 / 798 | 0 / 911 |
| `src/game/client/account/accountApi.ts` | Send the password schema marker; retain strict derived preference parsing. | 0 / 279 | 0 / 280 |
| `src/game/client/account/accountStore.ts` | Capture pre-hydration local Fast Mode, consume browser marker, distinguish successful claims. | 0 / 356 | 0 / 372 |
| `src/game/client/account/preferenceSync.ts` | Contribute carry through the deliberate setter after hydration, preserving pending edits and generation guards. | 0 / 199 | 0 / 207 |
| `src/game/client/preferences/fastModePreference.ts` | Remove interim independent browser store. | 0 / 47 | deleted |
| `src/game/client/preferences/playerPreferences.ts` | Unify Fast Mode at the existing guest key, default Off; best-effort legacy flash cleanup. | 0 / 146 | 0 / 151 |
| `src/game/client/tests/account/accountApi_test.ts` | Assert new password transport and refusal of old envelopes/conflicts across preference-bearing operations. | 0 / 141 | 0 / 159 |
| `src/game/client/tests/account/accountStore_test.ts` | Assert incompatible resume preserves token/values/opportunity; update marker storage inventory. | 0 / 554 | 0 / 567 |
| `src/game/client/tests/account/entryAccountWiring_test.ts` | Update existing forced-password request assertion for schema marker. | 0 / 154 | 0 / 154 |
| `src/game/client/tests/account/playerPreferencesSeams_test.ts` | Unified hydration/save/claim and pure GameScreen/runtime/menu wiring seams. | 0 / 105 | 0 / 110 |
| `src/game/client/tests/account/preferenceSync_test.ts` | Rename the five-key hydration fixture; preserve existing sync coverage. | 0 / 287 | 0 / 287 |
| `src/game/client/tests/preferences/fastModePreference_test.ts` | Remove obsolete independent-store tests after transferring guest behavior coverage. | 0 / 42 | deleted |
| `src/game/client/tests/preferences/playerPreferences_test.ts` | Default/key, existing guest choice, cleanup, storage failures and storage-event coverage. | 0 / 172 | 0 / 210 |
| `src/game/display/GameScreen.tsx` | Use unified preference hook/getter/setter; existing menu prop chain unchanged. | 0 / 585 | 0 / 584 |
| `src/supabase/functions/server/accounts/accountRepository.ts` | Rename server preference type/parser and named claim RPC argument. | 0 / 600 | 0 / 600 |
| `src/supabase/functions/server/accounts/accountRequests.ts` | Accept the new exact five-key claim shape. | 0 / 90 | 0 / 90 |
| `src/supabase/functions/server/accounts/accountService.ts` | Rename patch key; refuse stale password requests before credential work. | 0 / 510 | 0 / 515 |
| `src/supabase/functions/server/tests/accounts/accountRepository_test.ts` | Assert claim RPC argument and refusal of old result envelopes. | 0 / 377 | 0 / 394 |
| `src/supabase/functions/server/tests/accounts/accountService_test.ts` | Four entry-operation round trips; mutation-free stale-password refusal; mark existing valid password requests. | 0 / 563 | 0 / 615 |
| `src/supabase/functions/server/tests/accounts/accountTestFixture.ts` | Rename shared fixture. | 0 / 173 | 0 / 173 |
| `src/supabase/functions/server/tests/accounts/gameIdentityFixture.ts` | Rename fixture only; identity semantics unchanged. | 0 / 126 | 0 / 126 |
| `src/supabase/functions/server/tests/accounts/rateLimit_test.ts` | Mark existing password request so CAPTCHA escalation remains exercised. | 0 / 309 | 0 / 310 |
| `src/supabase/functions/server/tests/accounts/streakRepositoryContract_test.ts` | Rename preference fixture only; streak semantics unchanged. | 0 / 799 | 0 / 799 |
| `src/supabase/functions/server/tests/routes/account_enabled_routes_test.ts` | Refuse old-shape and extra legacy-key claims before hashing. | 0 / 431 | 0 / 435 |
| `src/supabase/functions/server/tests/routes/account_preferences_routes_test.ts` | Fast Mode read/write/conflict parity and legacy patch refusal. | 0 / 262 | 0 / 281 |
| `supabase/manual/account/README.md` | Set 07 owner instructions, corrected set-06 status, coordination, stale tabs and rollback order. | 386 / 0 | 437 / 0 |
| `src/game/client/tests/account/fastModeCarry_test.ts` | Four combinations, resume/password/claim, repeat/reload, conflicts, failures, pending changes, cancellation and guests. | new | 0 / 166 |
| `supabase/manual/account/07-forward.sql` | New guarded rename/default/reset and six function replacements. | new | 0 / 3785 |
| `supabase/manual/account/07-rollback.sql` | New guarded exact set-06 schema/routine restoration, retaining current values. | new | 0 / 3784 |
| `supabase/manual/account/07-verify.sql` | New single-SELECT schema/security and 31 literal-source verification. | new | 0 / 1740 |

The generic fakeAccountRepository already stores typed incoming preference values and patches; renamed fixtures and route tests establish parity without an unnecessary implementation edit. The existing App claim snapshot, account/types.ts, usePlayerPreference and menu prop chain need no edits.

### Tests and validation

| Check | Final result |
| --- | --- |
| deno check --frozen --deny-import src/supabase/functions/server/index.tsx | PASS; existing ignored-compiler-option notice for allowImportingTsExtensions/allowJs. |
| Offline server suite: deno test --cached-only --frozen --no-prompt --allow-env --allow-read, excluding tests/routes/intent_persistence_live_integration_test.ts | 1,012 passed + 16 steps, zero failed; baseline 1,008 + 16. Live integration flag unset; no --allow-net/--allow-run. |
| npm run typecheck | PASS. |
| npm run test:client -- --maxWorkers=2; EQU_BROWSER_REPLAY=0 | 2,136 passed / 7 skipped; 93 files passed / one skipped. Baseline 2,110 / 7. |
| npm run lint | PASS, zero errors / 28 existing warnings. |
| npm run build | PASS, 2,079 modules; existing mixed-import and chunk-size warnings. Production build only. |
| SQL static comparison | PASS: 31 literal pins, exactly six changed / 25 identical; all six forward DDL bodies match 07 pins and rollback bodies match 06 pins; verifier embedding, revision-reset statement and claim inventory checked. |
| git diff --check; byte/EOL/scope review | PASS. Sets 01–06 and App hashes unchanged; no config/deployment changes. |

New server cases cover account entry Fast Mode On, stale password rejection with unchanged account/credential/token/link/preference state and zero credential/hash work, legacy RPC result refusal, and Fast Mode get/update/conflict parity. Existing claim/patch validation now includes legacy-key refusal.

Client cases cover exact keys/default/storage, legacy cleanup and failures, all local/account carry combinations, resume/password/claim, marker/reload behavior, conflict retry, retained failed saves, pending edits including deliberate Off versus synthetic carry, obsolete results and logout reentrancy, guests, strict old-envelope/conflict refusal, token retention and production wiring.

The first broad server run exposed an existing limiter test's unmarked password request; adding the transport marker preserves its CAPTCHA escalation assertion. The first broad client run timed out in an unrelated unchanged health-bar scale test while checks competed for CPU; the full suite passed with two workers without changing that test or its timeout.

**Not run — the planning assistant tests set 07 on PostgreSQL 17 and the routes/browser on the local stack; Judd owns live checks/deployment.** Required acceptance remains: LF/CRLF populated forward with differing revisions, all 07-verify PASS, repeated-forward refusal, rollback → 06-verify → reapply, isolated source tampering, PostgREST round trips, unknown legacy-key refusal, and the guest/claim/two-browser/carry/Off/stale-tab browser scenarios from the brief. No dev server, browser runner, PostgreSQL, live project, commit or ZIP was used.

### Deviations, guest impact and assumptions

The inspected SQL required six changed routines rather than seven, and a new false default rather than retaining a nonexistent default. The README's stale set-06 status is corrected to owner-reported applied on 27 November 2026. Entry and limiter test assertions were updated for the selected password marker. Fake repository, App and the menu chain remain untouched because their existing seams already support the rename.

Guest play adds no steps, requests, waits or account failure mode. Existing guest Fast Mode values stay at the same key; legacy flash cleanup cannot interrupt store creation. Coordinated owner deployment and the accepted carry-over/storage caveats above remain required.

## 25.4 implementation record — 16 December 2026

**Pass type:** approved Mixed Pass. The server grants a frozen presentation allowance at each timed turn release; the client projects its charge boundary. Fast terminal health bars now honor the captured 0.65 scale. Server rule authority, increment rules, phase order and presentation capture ownership remain unchanged.

### Files and line endings

S/ = `src/supabase/functions/server/`; C/ = `src/game/client/`; D/ = `src/game/display/`. LF/CRLF entries describe the before → after style; mixed entries give CRLF / bare-LF counts. New files use LF. Changed lines retain their local terminators; no file-wide normalization was applied.

| File | Change | Endings before → after |
| --- | --- | --- |
| S/engine/clock/clockAllowance.ts (new) | Constants, types, immutable latch, current boundaries and response metadata stripping. | new → LF |
| S/engine/clock/clock.ts | Optional clock metadata; per-player overlap/deadlines with unchanged legacy arithmetic and terminal output. | LF → LF |
| S/engine/phase/advancePhase.ts | Latch at setup exit and turn bump after clearing readiness. | LF → LF |
| S/engine/intent/IntentReducer.ts | Thread existing nowMs into the legacy species-select helper. | LF → LF |
| S/routes/intent_routes.ts | Tentative declaration before reduction; restoration on rejection/duplicate; strip internal metadata. | LF → LF |
| S/routes/game_routes.ts | Full/fallback-head boundaries, legacy response stripping and nowMs threading. | CRLF → CRLF (3,151 → 3,154) |
| S/routes/game_state_head.ts | Optional timing-only latch in schema 1; strict compatible parsing and shared accrual. | LF → LF |
| C/useGameSession.ts | Send-time preference read at the single active intent POST seam. | 7,551 / 1,478 → 7,553 / 1,478 |
| C/gameSession/clienteffects/useClockPresentation.ts | Local application anchor and boundary-aware extrapolation. | LF → LF |
| C/gameSession/selectors.ts | Optional boundary extraction using existing clock precedence. | LF → LF |
| C/gameSession/types.ts | Optional public clock boundary map. | 522 / 691 → 523 / 691 |
| D/healthBars/healthBarSequence.ts | Terminal sequences honor requested duration scale. | LF → LF |
| S/tests/engine/clock/clockAllowance_test.ts (new) | Values/cap, bots, spectators, setup/bump timing, immutable/frozen latches and response metadata. | new → LF |
| S/tests/engine/clock/clockAccrual_test.ts (new) | Overlap, readiness, zero/near-zero expiry, deadline ordering/draws, increment and legacy goldens. | new → LF |
| S/tests/routes/clock_allowance_routes_test.ts (new) | Declarations, repair/CAS isolation, READY/CONTINUE and intro releases, projection parity and timeout persistence. | new → LF |
| S/tests/routes/game_state_head_test.ts | Schema-1 allowance round-trip, old heads, stale latch and malformed optional-field rejection. | LF → LF |
| C/tests/gameSession/clockPresentation_test.ts (new) | Real clock hook with skew, grace, tick, ready/finished/paused, reapplication and game-change cases. | new → LF |
| C/tests/gameSession/clockData_test.ts | Boundary precedence and legacy omission. | LF → LF |
| C/tests/gameSession/intentFullView_test.ts | Current preference at each send and additive snapshot validation. | LF → LF |
| C/tests/gameSession/endOfTurnPresentation_test.ts | Real timed polling with old/new head snapshots and unchanged request cadence. | LF → LF |
| C/tests/gameSession/fastModePresentation_test.ts | Real synchronous intent/poll terminal claim through profile capture and controller acceptance. | LF → LF |
| C/tests/gameSession/turnPresentationTiming_test.ts | Test-only server import pins allowance values to both client READY profiles. | LF → LF |
| D/tests/healthBarSequence_test.ts | Fast terminal durations and unchanged Normal geometry/timing. | CRLF → CRLF (251 → 259) |
| D/tests/healthBarAnimationController_test.ts | Fast terminal 195 ms number tail and frozen accepted timing. | CRLF → CRLF (412 → 412) |
| D/tests/sessionHealthBarPresentation_test.ts | Third existing terminal-Normal expectation updated; identity fallback retained. | LF → LF |
| D/tests/sessionHealthBarLifecycle_test.ts | Both terminal profiles, one completion receipt and unchanged 400 ms outcome letters. | CRLF → CRLF (707 → 711) |
| documentation/plans/Phase 25 Fast Mode.md | D12/O7/owner-check amendments and this record. | LF → LF |

### Clock contract, declaration and latch

`engine/clock/clockAllowance.ts` owns `CLOCK_PRESENTATION_MS_BY_MODE` (Normal 4,000 ms; Fast 1,400 ms) and `CLOCK_NETWORK_MARGIN_MS` (1,000 ms). Presentation is capped at Normal. Human charge starts are release + 5,000 / 2,400 ms; bot charge starts are the release instant. Bots use the existing `controllersByPlayerId[id].kind === 'bot'` criterion. Spectators receive no allowance entry.

`clock.presentationModeByPlayerId` stores the latest accepted exact `normal`/`fast` declaration. `clock.allowance` contains `{ turnNumber, releasedAtMs, modeByPlayerId, chargeStartsAtMsByPlayerId }`; mode maps cover humans, while boundaries cover both player seats. Missing declarations default to Normal at release. Invalid/absent declarations leave stored values unchanged; untimed, finished and spectator requests cannot record them.

The only active game-client `/intent` POST is `submitIntent`. It reads `getPlayerPreference('fastModeEnabled')` at every send and adds the envelope field beside `responseView`, including retained callbacks/retries and spectator sends. BUILD, READY, choices/charges, CONTINUE, species, Mission acknowledgement, chat and menu intents use this seam. The unused `utils/sessionManager.ts` intent helper has no call sites and is unchanged. Metadata does not enter the gameplay request type, payload or commit hash.

The route records the declaration on an immutable working state after initial accrual and before `applyIntent`. Compatibility-repair eligibility is computed first. Every rejected/duplicate result restores the original declaration field, including its absence, before existing response/repair handling. Only an already-accepted request's existing game CAS can persist a declaration; no additional write, revision, database work or declaration failure is introduced. CAS conflicts reload and replay against fresh state.

Both `advancePhaseCore` release points latch the request's nowMs after readiness clears. Turn-bump increment order is unchanged. Setup waits for matchup/Mission release. Latches copy their mode/boundary maps, remain frozen through later declarations, reads and reconnects, and are replaced only on the next turn. Other-turn latches are ignored; legacy released turns get no retroactive grace. The two omitted-nowMs callers now forward their existing parameter; their containing helpers remain uncalled, so neither path was activated.

### Accrual, projections and client display

For a current allowance, each running player's chargeable overlap begins at `max(lastUpdateAtMs, chargeStart)` and its deadline is that instant plus remaining time. Accrual ends at the earliest deadline at/before nowMs, or at the ordinary accrual endpoint. Every running player accrues only its own overlap to that instant. Deadline equality identifies timeout losers/draws, preventing even a zero balance from expiring before its charge start. Ready, finished, paused and once-only increment behavior remain unchanged.

No-current-allowance arithmetic remains intact, including backwards-time clamping. Twenty-seven SHA-256 goldens, captured from serialized outputs of the untouched pre-pass clock implementation, verify nine legacy scenarios with absent metadata, declaration-only metadata and stale allowances. Inputs remain immutable.

Full GETs and accepted full replies share `buildGameStateView`; root/public clock snapshots add optional `chargeStartsAtMsByPlayerId`. Both head response builders add the same field. Persisted head `clockInputs.allowance` carries only turn, release instant and boundaries; schemaVersion remains 1. Old heads still parse; malformed present timing fields take the existing canonical fallback. Compact heads reconstruct the timing state and call the same accrual function. `possibleTimeout` still drives authoritative CAS finalization, not a new timeout rule.

Mode/declaration maps and the internal latch are stripped from legacy nested clock responses too, including thin intent, join and switch-role responses. Only boundaries are projected. Full/reply/stored-head/fallback-head parity is tested before, across and after grace, plus the exact near-zero timeout boundary and once-only persistence.

The existing clock hook captures `{ snapshot, appliedAtMs }` when accepted full raw state is applied. It estimates `serverNowMs + max(0, localNow - appliedAtMs)`, then subtracts only time after `max(serverNowMs, chargeStart)`. Static client clock skew cancels. Ready, finished and not-live clocks stay flat. Spectators see both player boundaries; heads remain isolated from display anchoring. No timer beyond the existing one-second interval was added. Missing boundaries count down from application time.

### Terminal bars, compatibility and accepted trade-offs

Terminal health-bar sequences now use the requested scale: Fast 0.65, Normal 1. Their existing shared number tail consequently uses 195 / 300 ms. Outcome-letter fade remains 400 ms; ship effects, card and flash timings are unchanged. Production callback/hook/controller tests cover accepted intent and poll/full-state inputs, the synchronous terminal claim, matching capture on first acceptance, later toggle immutability and the matching completion gate. Existing results-menu and ship-effect gates remain unchanged.

D15 remains local. Computer release requests carry the human's current declaration. In multiplayer, toggling after the last request can leave one release using the previous declaration: Normal → Fast gets Normal grace once; Fast → Normal can begin charging 2,600 ms earlier once. No metadata-only request or server-selected presentation profile was added. A modified Fast client claiming Normal remains capped at Normal grace. Turn 1 retains the accepted approximately 400 ms Normal windfall.

The fixed margin is approximate. Delivery lag beyond 1,000 ms can consume time, especially while waiting for an unchanged polling cadence; no arbitrary-stall guarantee is claimed. Stale clients tolerate added snapshot fields without validation failures or additional full-sync triggers, but cosmetically count during grace until reload. Old servers ignore the declaration and new clients tolerate absent boundaries. Either owner deployment order remains supported, with no SQL.

Guest and untimed play gain no requests, steps, waits, account dependency or failure mode. Untimed server states gain no clock metadata. The conditional clock note was not added to `ServerClientTurnPhaseContract.md` because it does not document clock snapshots. Networking validators, timing profiles, the health-bar session hook and mixed-ending `intents.ts` needed no production edits. Polling tests reused the existing hook harness in `endOfTurnPresentation_test.ts` rather than duplicating it in `computerPolling_test.ts`; no scope or behavior deviation.

### Validation

| Check | Final result |
| --- | --- |
| `deno check --frozen --deny-import src/supabase/functions/server/index.tsx` | PASS; existing ignored-compiler-option notice only. |
| Offline server suite, `--cached-only --frozen --no-prompt --allow-env --allow-read`; live integration excluded and its flag unset | **1,049 passed + 16 steps, 0 failed**; baseline 1,012 + 16, 37 added tests. No network/run permission. |
| `npm run typecheck` | PASS. |
| `npm run test:client -- --maxWorkers=2`, `EQU_BROWSER_REPLAY=0` | **2,156 passed / 7 skipped**, 94 files passed / one skipped; baseline 2,136 / 7, 20 added tests. |
| `npm run lint` | PASS, **0 errors / 28 existing warnings**. |
| `npm run build` | PASS, 2,079 modules; existing mixed-import and large-chunk warnings only. Production build only. |
| `git diff --check`, file scope and byte/EOL review | PASS; 27 changed/new files, original ending styles retained, mixed-file bare-LF counts unchanged. No config, SQL, environment or deployment changes. |

**Not run — the planning assistant tests on the local stack; Judd checks live.** Remaining owner checks are timed Normal/Fast 5+3 computer games, two-browser multiplayer, near-zero expiry, full/head parity, stale 1216 clients, toggling while waiting, and Fast terminal bars/results. No dev server, browser runner, live project request, commit or ZIP was used.

Pass 26.1 and R1–R4 refinements (16 December 2026, Client/UI): supersede D11 with Normal 0.65× / Fast 0.45× health bars and number tails; add an independent last-turn marker, regular side stats, responsive desktop spacing and delta pills. Refinements fix pill reservations and two-digit stability, introduce a shared 400ms delta pulse, and prefer resolution-time metadata for settled markers. Card/dice/READY/clock/ship-effect timing and the 400ms outcome fade remain unchanged; see the Phase 20 current contract and records.

## Phase 25 closing record — 16 December 2026

**Phase 25 is complete (Judd, 16 Dec 2026).** Every pass is implemented, reviewed and live. Pass 25.5 closes without a separate code pass: final-turn bars were folded into 25.4, bar speeds were settled in 26.1, and this documentation pass records the close-out.

### Live status (owner-reported)

| Pass | Status |
| --- | --- |
| 25.0 investigation | Approved 12 Dec. |
| 25.1a region pin | Live 15 Dec. |
| 25.1c computer polling | Live 15 Dec. |
| 25.1b full action views | Live 15 Dec. |
| 25.2 Fast Mode presentation | Live 15 Dec. |
| 25.3 account rename | Live 16 Dec (SQL set 07 → function → client). |
| 25.4 clock allowance + Fast final-turn bars | Live 16 Dec. |
| 26.1 health bars and stats + R1–R4 | Client, live 16 Dec; records in [Phase 20 Game UI and Health Bars](<Phase 20 Game UI and Health Bars.md>). |

### Results

- **Turn speed:** a steady computer turn's network time from Melbourne fell from ≈ 3.5 s (12 Dec) to ≈ 1.0–1.3 s (15 Dec). A computer turn now takes two foreground requests instead of four. Pinning helps every region except US East (unchanged); 25.1b's fewer requests help everyone.
- **Fast Mode:** READY ≈ 1.36–1.45 s after Turn Resolution, against ≈ 4.0 s in Normal (local measurement, 15 Dec). The setting is account-synced since 25.3.
- **Clock allowance:** each human player is charged from release + presentation (Normal 4,000 / Fast 1,400 ms) + a 1,000 ms margin. Bots are charged from release.
- **Health bars:** 0.65× in Normal and 0.45× in Fast (D11 as amended by 26.1). The final turn follows the same scale (D12 amended).

### Decisions amended and closed

- **D4:** closed 16 Dec without change; flash timing is not shortened in Fast.
- **D11:** amended by 26.1 to Normal 0.65× / Fast 0.45× health bars and number tails.
- **D12:** amended so the final turn uses the same captured health-bar scale; outcome letters and ship effects keep their timing.
- **O1:** resolved 15 Dec; no minimum Reveal time in either profile.
- **O5:** closed without change; Fast card choreography stays as shipped in 25.2.
- **O6:** resolved; 25.1b went ahead after the 25.1a measurement and was live 15 Dec.
- **O7:** resolved 16 Dec; the fixed network margin is 1,000 ms for every human player and both modes.

The 25.2 and 25.4 “acceptance pending” notes in their older records were completed by the planning assistant's browser runs and Judd's live checks.

### Validation baseline at close

The planning assistant reran the **1216-5 snapshot** on 16 December 2026. These are the supplied closing results; this documentation-only pass does not rerun code checks.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass. |
| `npm run test:client` | 2,201 passed + 7 skipped (95 files + 1 skipped). |
| `npm run lint` | 0 errors / 28 warnings. |
| `npm run build` | Pass (2,080 modules). |
| `deno check` | Pass. |
| Offline server suite | 1,049 passed + 16 steps, 0 failed; live integration test excluded. |

### Carried forward (outside Phase 25)

- **D23 deferrals:** session cache (O2); parallel database reads; faster multiplayer waiting polls; SQL combining game and history writes.
- **Unbriefed candidates:** the pre-submit Carrier freshness GET may be redundant now that replies carry full views; the chat burst after a newly discovered tail could be limited to own sends; re-check function usage after sustained 25.1b traffic.
- **Accepted trade-offs** (already in the 25.3/25.4 records): the margin is approximate; a multiplayer toggle made while waiting latches the previous mode once; stale tabs need a reload.

**Next account SQL set: 08.**

## 26.10 record - 17 December 2026

**Pass:** Client, medium; approved with R1-R3. No server, SQL, polling-cadence, ship-effect timing or Ancient-flow changes. No commits, ZIPs or deployment.

**25.1b regression:** READY ingested the intermediate ACTIONS_SUBMIT full view before DECLARE_READY. Charges then offered no actions, clearing the live targeting draft and folding exact target cells back into stacks. The effect baseline captured that merged frame, so resolution pulled the targets back out. The intermediate view also changed the action panel and rail.

**Fix:** First Strike and Charges hold accepted batch replies while preserving their events, intent-result handling, dice counts and logging. Accepted READY reconciles its own view and drops the held reply. Failed/rejected READY applies the held reply through existing context/revision fencing for continuity without clearing needsReconciliation; eligible computer games still make the single finally read. Superseded held views cannot replace newer GETs. Dice-roll batches still ingest immediately; Ancient CHARGE_DECLARATION_SUBMIT remains unchanged.

An in-memory click-time capture holds every ordinary family's exact targets, selected tones and source previews. It matches game, participant, session/load context and phase instance; targets cannot be hovered, focused or edited while captured. Phase changes exclude it during render, leaving the preceding split cells in the existing ship-effect frame and preserving their render keys. Explicit batch rejection or recovered non-landing evidence resumes live editing; accepted actions survive READY failure and retry.

**R1/R2 recovery:** HTTP 200 ok:false and batch 429 are explicit rejections. All other non-2xx responses are uncertain regardless of structured body, including PERSISTENCE_ERROR after an attempted write. Both the non-2xx branch and transport/decoding catch record batch uncertainty before finally begins recovery. The accepted recovery GET must have started after uncertainty, remain current, show the requester not ready, and offer a captured source's targeted action; First Strike must also lack any captured source's staged selection. Release waits until the submission flow settles. Empty Charges actions or a staged First Strike selection retain the capture. A held batch view never proves READY was reconciled.

Untimed computer games have no safety full refresh: the finally read is the expected recovery evidence, including when the action did not land. Multiplayer adds no immediate recovery read; an uncertain capture remains until the next accepted qualifying full view from polling or the applicable 15-second safety refresh. Existing HTTP 429 read exemptions remain intact.

**R3:** Capture writes compare before dispatch, reducer/updater no-ops preserve object identity, repeated uncertainty preserves the original read boundary, and cleanup dispatches only for an actually ineligible stored capture. Node hook tests exercise repeated cleanup and equivalent writes; the owner browser pass must still watch for update-depth errors.

### Supplied per-power evidence before this fix

These are the owner's 16-17 December local-stack observations, not new browser results from this pass (150 ms per DB call, Normal; GUA also Fast and timed 5 + 3).

| Power | Phase / path | Computer game | Multiplayer waiting for opponent |
| --- | --- | --- | --- |
| EQU (paired destroy) | Charges; ACTIONS_SUBMIT then DECLARE_READY | 25.1b regression: folds back about 0.8 s; panel/rail flip | Folds back throughout the wait, including 1207 (pre-existing) |
| Black Hole (SBLA, 2 targets) | Charges/Solar; one CHARGE_DECLARATION_SUBMIT | Fine | Targets stayed during a 3 s wait via presentationSolarCasts; resolution not observed |
| GUA (single, stacked, two Guardians) | First Strike; staged ACTIONS_SUBMIT then DECLARE_READY | Fine: staged action keeps its target | Not run |
| DOM (steal 2) | First Strike; same staged path | Fine | Not run |
| SAC, SPI | First Strike; same staged path | Not run | Not run |

SSIM copies rather than destroys and retains its separate Ancient presentation.

### Offline validation

| Check | Result |
| --- | --- |
| npm run typecheck | Passed |
| npm run test:client, EQU_BROWSER_REPLAY=0 | 2,327 passed, 7 skipped; 98 files passed, 1 skipped |
| npm run lint | 0 errors / 28 existing warnings |
| npm run build | Passed; 2,081 modules; existing dynamic/static-import and chunk-size warnings |
| git diff --check | Passed |
| File scope | Three client runtime files, five client test files, this record; no src/supabase/, SQL or configuration changes |

Flow tests cover held-view sequencing/fencing, READY rejection and transport recovery, 200/429 versus other status classification, and immediate KNO/Cube ingestion. Pure capture/projection tests cover release conditions, tones, previews, exact identities and equality. Production callback/hook tests cover the only computer recovery read, landed Charges/First Strike, multiplayer deferred recovery, poll-driven live-draft clearing, all First Strike families with two Guardians, accepted-action READY retry/failure, and guarded cleanup. A projector/effect-reconciler frame sequence verifies that no intermediate frame merges the captured target and resolution retains the same render key.

### Line endings

Byte baselines were taken before edits. Every unchanged existing line retains its original bytes and terminator; no whole-file normalization was performed. Counts are CRLF / standalone LF.

| File | Before | After |
| --- | --- | --- |
| gameSession/intents.ts | 332 / 960 | 332 / 991 |
| useGameSession.ts | 7,569 / 1,478 | 7,570 / 1,552 |
| tests/gameSession/intentFullView_test.ts | 0 / 295 | 0 / 346 |
| tests/gameSession/intentRecovery_test.ts | 0 / 242 | 0 / 340 |
| tests/gameSession/fleetPresentation_test.ts | 0 / 1,333 | 0 / 1,366 |
| gameSession/submittedBattleTargets.ts | New | 0 / 127 |
| tests/gameSession/submittedBattleTargets_test.ts | New | 0 / 144 |
| tests/gameSession/submittedBattleTargetsRuntime_test.ts | New | 0 / 254 |
| Phase 25 Fast Mode.md | 0 / 1,056 | 0 / 1,123 |

### Guest impact, limits and owner follow-up

Guest entry adds no steps, waits or successful-path requests. Captures are presentation-only and disappear on reload: a player reloading while waiting may see targets folded back until resolution, as on 1207. A requester-only accepted-target echo using existing retained charge data is a future server/privacy candidate, outside this pass.

A background poll/head landing in the READY gap can still change the panel and rail, including in timed games, as on 1207. The board is protected independently; multiplayer's designed opponent-waiting panels remain unchanged.

**Not run — handled by the planning assistant and Judd:** Vite/dev server, browser and local-stack play checks. EQU_BROWSER_REPLAY stayed off. Remaining owner checks are the supplied EQU/GUA/DOM/Black Hole Normal/Fast/timed matrix, multiplayer 3-second waits, panel/rail continuity, KNO/Cube settling, forced READY failure, update-depth monitoring, then client-only deployment and live EQU/GUA replay.
