# Phase 25 — Fast Mode and Turn Speed

## Planning baseline

- **Owner:** Judd Madden
- **Prepared:** 11 December 2026 (first draft), updated the same day with owner decisions and live Supabase data.
- **Status:** Starting point. Owner decisions recorded 11 Dec (§3). **25.0 (investigation) is next;** its report will update §2, §4 and §7–§10 before any implementation brief.
- **25.0 Status:** Investigation complete, 12 December 2026; see [Turn Speed Investigation](<Phase 25 Addendum - Turn Speed Investigation.md>) for findings, corrections, validation and the recommended 25.1 split.
- **Audience:** Codex working in the live Shapeships repository.
- **Repository location:** `src/documentation/plans/Phase 25 Fast Mode.md`
- **Pass types:** 25.0 docs only. 25.1 Mixed (network and server). 25.2 Client. 25.3 Mixed (SQL set 07 + account server + client). 25.4 Mixed (clock). 25.5 as needed. Mixed passes need explicit approval.

> This is the phase roadmap. Each pass is briefed separately; the approved brief may refine it. Game rules, intents' meaning, bots and the authority model don't change. Fast Mode only changes how long a viewer's client takes to present results it already has; the network work only changes how fast those results arrive.

## 1. Goals and scope

**Goals.**
- **A — Faster turns for everyone:** cut the server and network wait in both modes.
- **B — Fast Mode:** a player preference that shortens presentation.
- **C — Fair clocks:** nobody is charged for presentation time, whichever mode they use.

**In:**
- server and network latency: function region, database calls per request, requests per turn, the reveal continuation, and light-touch multiplayer polling;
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
- realtime/push transport, and moving the database;
- rules, help text, bots;
- `prefers-reduced-motion` behaviour (except the flash, D4).

## 2. Findings so far

### 2.1 Where a turn's time goes

| Segment | Today | After A (estimate) | Fast Mode |
|---|---|---|---|
| READY → Turn Resolution (network and server), computer game | emulated 2.85 s for a player in Australia (likely more live, §2.2) | ≈ 1.45 s with the region pinned (emulated); ≈ 0.8–0.9 s if a turn also needs two requests instead of four | unchanged by Fast Mode |
| Turn Resolution → READY (presentation) | 4.0 s (measured) | 4.0 s | ≈ 1.4 s (prototype) |
| Turn 1: board → READY | 3.6 s | 3.6 s | ≈ 1.4 s |

### 2.2 Network and server

**Live data (Judd, 11 Dec).**
- Database: East US (Ohio) `us-east-2`, Nano; CPU 2 %, RAM 55 %, 7 / 60 connections.
- Function `make-server-825e19ab`:
  - 1,533 invocations since the last deploy, no errors;
  - execution time average 401 ms, max 4,835 ms;
  - **CPU time** average 126 ms, max 772 ms (limit 2 s per request).
- Single requests from Melbourne: `game-state-head` 823 ms and `chat-state` 498 ms of execution. Both make only two small database reads.
- Query Performance: KV reads are ~0 ms mean; upserts and updates average 7–27 ms (a few history writes 188–240 ms).

**The database isn't slow; the distance is.**

- **N1 — Region.**
  - Supabase runs a function in the region nearest the caller by default. For Australian players that means each database call inside a request crosses the Pacific to Ohio. Execution time is about 3× CPU time: the function spends most of each request waiting.
  - Regional invocation can pin execution near the database, but Ohio is not offered for pinning. **`us-east-1` (N. Virginia) is the nearest** pinnable region, roughly 10–15 ms from Ohio.
  - The region is set per request (an `x-region` header, or the `forceFunctionRegion` query parameter where a header isn't practical) and confirmed by the `x-sb-edge-region` response header.
  - A pinned request is **not** re-routed during a regional outage.
  - Our CORS `allowHeaders` (`account_routes.ts`) don't include `x-region`.
- **N2 — Database calls per request (local stack, sequential).**
  - `game-state`, `game-state-head`, `chat-state`, `build-preview`: 2 calls (session, then game or chat).
  - `game-history`: 3.
  - `BUILD_SUBMIT`: 4 (session → game → history → game write).
  - `CONTINUE_PHASE_HOLD`: 5 (session → game → game write → history → history write).
  - Every request starts with a session read.
- **N3 — Four requests per computer-game turn.** `BUILD_SUBMIT` → `GET /game-state` → `CONTINUE_PHASE_HOLD` → `GET /game-state`. The board advances only after each follow-up GET, because action replies are deliberately thin. Phase 18 kept the viewer projections (This Turn, requester and public data, available actions) in the full GET only, as a single privacy boundary, and told the client to refresh after each accepted action. Reply and GET are built by different sanitizers (`intent_routes.ts` vs `game_routes.ts`).
- **N4 — Battle reveal hold.** It lasts 25 ms and the client continues immediately, so it costs one of those four requests. The Reveal moment on screen lasts exactly as long as the network takes: 0.2 s locally, 0.7–0.8 s pinned, 1.3 s with an Australian-run function (emulated).
- **N5 — Polling.** `game-state-head` every 2.0 s (+ ≤ 250 ms jitter), with a full GET when it changes. In multiplayer, the waiting player sees the opponent's READY up to ~2.25 s late. Chat polls separately.
- **N6 — Budget.** Supabase Free allows 500,000 function invocations a month, and every request counts. CPU headroom matters if an action reply grows to include the full view (max seen 772 ms vs the 2 s limit).

**Emulated (local stack: added latency per client request and per database call; computer game, two turns).**

| Placement | Per request | READY → Reveal | READY → Turn Resolution |
|---|---|---|---|
| Local, no latency | 10–85 ms | 0.15–0.35 s | 0.36–0.59 s |
| A: function near player, DB call 190 ms (today for Australia) | GET 422, head 417, `BUILD_SUBMIT` 803, `CONTINUE` 1,014 ms | 1.30–1.34 s | **2.85–2.87 s** |
| B: pinned `us-east-1`, client 220 ms, DB call 15 ms | GET 266–271, head 262–264, `BUILD_SUBMIT` 312, `CONTINUE` 316–324 ms | 0.71–0.82 s | **1.38–1.50 s** |

Live head checks (823 ms) run about twice emulation A (417 ms), so today's live turn wait is probably worse than 2.85 s. 25.0 measures it.

### 2.3 Presentation (Normal today)

Two parallel client chains, linked only by shared constants:

1. **Turn release** (next turn's state arrives): the health resolution card starts. It is a 4,000 ms timer in `useEndOfTurnPresentation` plus its own motion in `HealthResolutionPanel`, which has a duplicate `totalMs: 4000`. READY stays disabled while it shows.
2. **Phase indicator** (`useTurnPhasePresentation`): move to Turn Resolution (300–420 ms), hold 2,000, wrap 300 + 300, then a Dice Roll dwell of 1,000.
3. **Dice:** published after `TURN_START_DICE_PRESENTATION_DELAY_MS` = 2,600 (hold + wrap), roll 1,000. The settle releases new lines, held new-turn ships and Drawing (`normalDrawingInteractionHeld`).
4. **READY** comes after both the card (4.0 s) and the settle (3.6 s).

Measured (T0 = Turn Resolution appears): roll T0 + 2.61, settle + 3.60, READY + 3.99, indicator on Drawing + 4.06. Turn 1: the die sits 2.6 s before rolling; the first-turn helper stays visible after the roll anyway.

**Server holds:** only `battle_reveal` (N4) and the multiplayer `matchup_intro` (3.3 s, clocks paused, once per game). The legacy `end_of_turn_health` hold is no longer created. Nothing on the server holds the end of a turn.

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
| Fleet health flash | `FleetAreaHealthDeltaFlash.tsx` | 2,000 + 400 | shorten |
| Dice sound | `dice.mp3` (silent to ~0.28 s, rattle 0.30–0.95 s) | cue at roll start | cue earlier |
| Ship effects, entries, Solar, stars, slab moves, hover, battle log, catalogue, clock increment display | various | — | unchanged |

**Prototype (scratch copy).** Hold 300, roll 500, card ending at the settle: READY at T0 + 1.40 s, and turn 1 at 1.40 s. Nothing else is hard-wired. Three issues show only when fast:
- **G1 — indicator lags:** it reaches Drawing 0.47 s after READY, because its chain includes the 300–420 ms move that the dice-delay formula leaves out.
- **G2 — card/settle race:** two separate 1,400 ms timers raced, giving a ~40 ms flicker of "lines saved" with READY off.
- **G3 — readability:** a uniformly halved card leaves the outcome lines readable for only ~0.3 s.

### 2.4 Clock

The server clock runs whenever a player isn't ready. There's no presentation allowance (`engine/clock/clock.ts`). Measured in a 5 + 3 game, about 4 s comes off the player's clock between Turn Resolution and READY every turn, so the increment is used up by presentation. In multiplayer the waiting player also loses up to ~2.25 s to polling (N5).

### 2.5 Reduced motion

It removes motion, not waits: the card still holds 4 s, the die still cycles 1 s, the dice delay is still 2.6 s. Only the indicator skips its wrap (a small pre-existing mismatch). The fleet flash still shows under reduced motion (it snaps on and off).

### 2.6 Preferences

Five booleans in `playerPreferences.ts`.
- **Guests:** localStorage (this browser; survives closing the tab).
- **Signed in:** `account_preferences`, synced with 300 ms coalescing and a revision check, applied over local values on sign-in.
- **Health Flash:** `healthFlashEnabled`, key `shapeships.boardFlashEnabled.v1`, default On. The column `health_flash_enabled` is used by seven SQL functions: `account_claim` (parameter `p_health_flash_enabled`), `account_finish_signin`, `account_resume`, `account_change_password`, `account_get_preferences`, `account_update_preferences`, `account_owner_streak_lookup`. The account server accepts only the five current keys.

## 3. Decisions (Judd, 11 Dec)

| # | Decision | Code |
|---|---|---|
| D1 | Phase order: 25.0 investigation → network and server → Fast Mode presentation → account rename → clock allowance → tuning. | A |
| D2 | Fast Mode is a viewer-side presentation preference, default Off. The server, the opponent and spectators see nothing different. | A |
| D3 | Same choreography, shorter: only artificial holds and presentation durations shrink; ship, star and interface animations keep their timing. | A |
| D4 | **Health Flash** stays and is always on, **except under `prefers-reduced-motion`** (then no flash, in both modes). Shortened in Fast. Its toggle is replaced by Fast Mode. | A (Q1) |
| D5 | **Full rename** in the account: `fast_mode_enabled` / `fastModeEnabled`, every stored value reset to Off, no orphaned column. The old browser key `shapeships.boardFlashEnabled.v1` is deleted once by the client. | A (Q2) |
| D6 | Fast Mode is allowed everywhere, timed games included, with **a clock allowance per mode** so neither mode gains (§7). | A (Q3) |
| D7 | Fast target ≈ 1.4 s from Turn Resolution to READY. | A (Q4) |
| D8 | Dice sound file unchanged; in Fast the cue is scheduled so the rattle lines up with the shorter roll. | A (Q5) |
| D9 | Shorter card in Fast, with shorter entry and exit motion (not just a shorter hold). | A (Q6) |
| D10 | Toggle in the in-game menus only (desktop menu panel, mobile menu takeover), in Health Flash's place: Music, Sound, Fast Mode. | A (Q7) |
| D11 | Health bars in Fast run at **0.65×** duration (0.5× possible after tuning). | A (Q8) |
| D12 | Game end: Fast shortens the card only; terminal health bars, outcome letters and ship effects stay Normal. | A (Q9) |
| D13 | Multiplayer polling changes only if light touch. | A |
| D14 | One timing profile (Normal / Fast) feeds every timer in the chain; **Normal equals today's values exactly** (tested). | P |
| D15 | The profile is captured at each turn release; a toggle mid-presentation applies from the next turn. A die already rolling finishes at its captured duration. | P |
| D16 | In Fast, releasing Drawing is one event: the card's end and the indicator's move to Drawing follow the dice settle (fixes G1, G2). | P |
| D17 | Applies to players and spectators (their own view), desktop and mobile, computer and multiplayer. | P |
| D18 | Fast Mode and reduced motion are independent; both can be on. | P |

Codes (Phase 20): **E** existing, **P** proposed, **A** approved, **O** open.

## 4. Workstream A — Network and server (25.1; scope set by 25.0)

Candidates, in proposed order of value per effort:

- **A1 — Pin the function next to the database.**
  - Every request names `us-east-1`. Header or query parameter per 25.0; a header needs `x-region` added to CORS `allowHeaders`.
  - Verify with `x-sb-edge-region` and the function logs.
  - Decide the outage fallback (O3).
  - Measure with and without pinning, from Australia and ideally one other location.
  - Small client change and no server logic change; emulated READY → Turn Resolution 2.85 → 1.45 s for Australian players. Players near Ohio see little change; players elsewhere pay one ocean crossing per request instead of one per database call.
- **A2 — Fewer sequential database calls per request.** Run independent reads in parallel (session with game; history only when needed). Consider a short per-worker session cache (precedent: the 15 s account identity cache; O2). Smaller once A1 lands (~15 ms per call), so 25.0 should size it after A1.
- **A3 — Two requests per turn instead of four.**
  - Accepted actions return the same full view the GET builds, from the same builder (never a second sanitizer). The client ingests it through `applyAuthoritativeRawState` (which already ignores stale responses) and skips the follow-up GET.
  - The reveal continuation is sent straight from the action reply.
  - Guardrails: the existing privacy and absence tests run on action replies too; CPU stays well under 2 s (`BUILD_SUBMIT` already runs the computer's turn); ordering against in-flight polls is tested; the health capture path keeps its "intent then poll" de-duplication.
  - Also saves invocations.
- **A4 — Light-touch polling.** For example, a shorter head interval only while this player is READY and waiting on an opponent in an active multiplayer game. 25.0 prices it in invocations (N6).

**Interaction with Workstream B:**
- Faster networking starts the presentation sooner but doesn't change its timers.
- The Reveal moment shortens with the network (N4). If players should still register it, add a minimum reveal time to the timing profile (O1), decided after 25.1 is measured.
- Both workstreams edit the same state-arrival code in `useGameSession`, hence A before B.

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
| Health bars (scale / movement min–max / handover / number tween) | 350 / 700–1,400 / 200 / 300 | ×0.65 = 228 / 455–910 / 130 / 195 (A); terminal turn stays Normal (D12) |
| Fleet flash hold / fade | 2,000 / 400 | 700 / 300 (P); none under reduced motion in either mode (D4) |
| Dice sound cue | at roll start | ≈ 280 ms before the roll, so the rattle starts with the die and trails ~0.15 s past the settle (P) |
| Turn 1 pre-roll | 2,600 | 900 |
| Minimum reveal time | none (network-bound) | O1 (both profiles) |

Fast timeline:
- **T0:** card, health bars, board damage/heal pops and ship effects start.
- **≈ T0 + 0.3–0.7 s:** hold, then the normal wrap.
- **T0 + 0.9 s:** the die rolls.
- **T0 + 1.4 s:** settle; card gone, indicator on Drawing, READY.

Health bars finish by ≈ T0 + 2.4 s at worst; ship effects keep their 2 s and may run into Drawing.

### 5.2 Requirements

- One profile source; Normal values asserted equal to today's constants.
- The JS card timer and the panel's own total come from one value.
- G1: the indicator reaches Drawing no later than the settle. G2: the card never clears before the settle. G3: own card choreography.
- **Dice:** `Dice` gets an optional roll duration (default 1,000, so static uses don't change).
  - Animated sites: `DesktopDicePresentation` (main and helper dice), `MobileStatusRail`, `MobileDiceModifierSlots` (Chronoswarm, Cube, KNO, LEV helpers).
  - Static: Cube choice panel, battle log card, Login shell, BuildKitShowcase.
  - The dice sound is scheduled from the known roll start, not by seeking within the file.
- **Toggle:**
  - `fastModeEnabled` in `PlayerPreferences`, default `false`, key `shapeships.fastMode.v1`.
  - The Health Flash controls are removed; `healthFlashEnabled` stays hidden in the store and sync until 25.3.
  - **Fast Mode stays local only** (excluded from account sync and the claim payload) until 25.3, because the server accepts only the five current keys.

## 6. Workstream C — Account rename (25.3)

**SQL set 07** (forward / verify / rollback; Judd applies after a backup, **waiting for the export to finish** — 22F.1 lesson):
- rename `health_flash_enabled` → `fast_mode_enabled` and set every row to `false`;
- recreate the seven functions with the new column and JSON key `fastModeEnabled`. `account_claim` needs drop/create for its renamed parameter, with grants restored;
- add 07-verify, re-pinning the changed bodies. After set 07, 06-verify fails by design;
- rollback renames back and restores the old bodies; values stay `false`, so Health Flash's old values are not restored. That no longer matters, since the flash has no setting.

**Server:** `accountRequests.ts` (claim preferences), `accountService.ts` (patch keys), `accountRepository.ts` (parser, claim arguments), fixtures and tests.

**Client:** account types, `preferenceSync.ts`, the claim payload; `fastModeEnabled` joins sync; `healthFlashEnabled` leaves the store; the old browser key is removed once.

Existing accounts start Off. Guests are unaffected except for the toggle swap.

## 7. Workstream D — Clock allowance (25.4)

- **Principle (fairest to all):** each player's own presentation time at the start of a turn is not charged. Normal players get the Normal length, Fast players the Fast length, so neither mode gains thinking time. A small network margin is added (larger for the waiting multiplayer player, N5).
- **Mode declaration:** the server must know each player's mode, so the client declares it. A modified client could claim Normal while showing Fast; capping at the Normal length limits that to what an honest Normal player gets. Accepted as low risk.
- **Scope:** `clock.ts` charging, the turn-start timestamp, the client clock display (shows the allowance as paused), timeout behaviour, bots unaffected. 25.0 proposes the mechanism; the values come from the tuned profile (after 25.2).

## 8. Integration points (verify in the live repo; line numbers approximate)

- **Network (client):**
  - `src/utils/sessionManager.ts` (`authenticatedFetch`, headers);
  - `src/utils/supabase/runtimeConfig.ts` (function base URL);
  - `src/game/client/useGameSession.ts`: `refreshGameStateOnce` ~1835, `applyAuthoritativeRawState`, `continueAuthoritativePhaseHold` ~2030, submit paths;
  - `clienteffects/useNetworkingEffects.ts` (polling).
- **Network (server):**
  - `index.tsx` (CORS via `routes/account_routes.ts` `accountCorsOptions`, maxAge 600);
  - `routes/intent_routes.ts` (`responseBody`, `sanitizeStateForResponse`);
  - `routes/game_routes.ts` (`prepareGameStateRead` ~1154, full GET ~2574, head ~2998);
  - `routes/intent_persistence.ts`, `kv_store.tsx`, `requireSession`.
- **Presentation:** `turnPhasePresentationTiming.ts`, `useEndOfTurnPresentation.ts` (card timer ~593), `useTurnPhasePresentation.ts`, `turnStartPresentationGates.ts`, `Dice.tsx` and the sites in §5.2, `HealthResolutionPanel.tsx`, `healthBars/healthBarAnimationConfig.ts`, `FleetAreaHealthDeltaFlash.tsx`, `audio/useGameSound.ts`.
- **Toggle:** `preferences/playerPreferences.ts`, `GameScreen.tsx` (~191–270), `MenuActionPanel.tsx`, `MobileMenuTakeover.tsx`, `ActionPanelFrame.tsx`, `MainStage.tsx`, `MobileGameLayout.tsx`.
- **Account:** `supabase/manual/account/07-*`, the server and client files in §6.
- **Clock:** `engine/clock/clock.ts`, the clock presentation hook and TopHud clock.
- **Docs:** the new plan + `INDEX.md`; `infrastructure/polling-and-scaling.md` (region, requests per turn); Phase 20 §4.1 Preferences row; Phase 22 account design preference list.

## 9. Tests (pure logic; no UI or layout tests)

- **A:**
  - pinning applied to every function request (header or parameter), and CORS allows it if a header is used;
  - action-reply view equals the GET view for the same viewer and revision (player, opponent, spectator);
  - private-data absence on action replies;
  - stale reply vs newer poll ordering;
  - no follow-up GET after an accepted action that returns the view;
  - health capture de-duplication;
  - parallel reads keep the same failure behaviour.
- **B:**
  - Normal profile equals today's constants;
  - Fast derived values consistent;
  - chain with fake timers in both profiles (dice published at the profile delay, settled at the profile roll; card cleared no earlier than the settle; indicator on Drawing no later than the settle; turn 1 uses the profile delay);
  - capture on toggle mid-presentation;
  - Dice face schedule for 1,000 and 500 ms;
  - sound cue timing;
  - flash off under reduced motion;
  - preference default, storage key, local-only exclusion.
- **C:**
  - server accepts `fastModeEnabled` and refuses `healthFlashEnabled`;
  - repository mapping;
  - claim / sign-in round trip;
  - SQL forward / verify / rollback on PG17, LF and CRLF.
- **D:**
  - allowance charging per mode, with the cap;
  - timeout never inside the allowance;
  - bots unchanged;
  - clock display.

## 10. Passes

- **25.0 — Investigation (Codex, docs only).** A report in the style of 22D.0 / 22E.1, answering §11.
  - In parallel, Claude measures on the local stack.
  - Judd's live check: DevTools timings plus the `x-sb-edge-region` header from Australia, and the function logs.
- **25.1 — Network and server (Codex, Mixed).** A1 first, then A2–A4 as 25.0 recommends; may split into 25.1a (pin + database calls) and 25.1b (two-request turns). Live measurement after A1.
- **25.2 — Fast Mode presentation (Codex, Client).** §5, the toggle (local only), the flash rule (D4), plan doc + `INDEX.md`.
- **25.3 — Account rename (Codex, Mixed).** §6.
- **25.4 — Clock allowance (Codex, Mixed).** §7, with values from the tuned profile.
- **25.5 — Tuning and fixes.** After Claude's browser runs (desktop and mobile, both profiles) and Judd's device checks. Judd may adjust profile numbers by hand.
- **Deploy:** per Judd's usual rule (deploy when nobody is playing). A1 can ship on its own early if wanted (O4).

## 11. Questions for 25.0

1. **Request map:** every request per turn and which ones the UI waits on — computer games, and multiplayer for both the submitter and the waiting player. Include preflights and their caching (`maxAge` 600, cached per URL).
2. **Region:**
   - header vs `forceFunctionRegion` for this client (CORS, preflight, Supabase gateway behaviour);
   - whether every route can be pinned (game, account, chat, history, preview);
   - outage fallback options;
   - effect on Turnstile, account and IP-source handling (`cf-connecting-ip`).
3. **Database calls per route:** sequential vs parallelisable; whether the session read can be cached safely; history read/write necessity per intent.
4. **Action reply vs GET:**
   - field-by-field difference;
   - which intents can return the full view;
   - reusing the GET builder without a second sanitizer;
   - CPU cost of the view build added to `BUILD_SUBMIT` (with the bot turn) against the 2 s limit;
   - client ingestion, ordering and the health capture paths.
5. **Reveal:** what depends on clients observing `battle.reveal`, whether the continuation can be sent from the action reply, and what a minimum reveal time would need.
6. **Polling:** head → full GET pattern, a light-touch waiting cadence, and its invocation cost per game.
7. **Clock:** how `clock.ts` charges, where the turn start is recorded, a per-mode allowance design (declaration, cap, network margin), and the client display.
8. **Risks and the recommended 25.1 split,** with expected savings per item.

## 12. Owner checks (by pass)

- **25.1:**
  - turns feel faster in both modes;
  - DevTools shows `x-sb-edge-region: us-east-1`;
  - no new errors in the function logs;
  - the opponent and spectators see the same game;
  - chat, history and account screens work.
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
  - in a timed game the clock doesn't drop during presentation in either mode;
  - the waiting player isn't charged for polling lag;
  - the clock display pauses visibly.
- **Game end:** the finished menu appears after the final presentation (D12).

## 13. Open items

- **O1 — Minimum reveal time** in both profiles, once 25.1 shortens the Reveal moment.
- **O2 — Session cache:** accept up to ~15 s for a revoked session to stop working on a warm worker?
- **O3 — Pinned-region outage plan:** accept the risk, a client fallback to unpinned on network failure, or a quick rebuild.
- **O4 — Ship A1 early** on its own, or with the rest of Phase 25.
- **O5 — Fast flash values** and card choreography (tuned in 25.5).

## Appendix — Measurement and tools

- **Local stack (Claude):**
  - `claude/tools/kvmem.js` (in-memory PostgREST for the KV table; `KV_LATENCY_MS` adds per-call latency, `KV_LOG=1` logs each call);
  - the function under Deno with `ACCOUNTS_MODE=off`;
  - Vite;
  - samplers `claude/tools/fast-mode-timeline.js` (per-frame presentation timeline) and `claude/tools/turn-rtt.js` (per-request durations and READY → Reveal → Turn Resolution).
- **Live (Judd):**
  - Supabase → Edge Functions → `make-server-825e19ab` → Logs (execution time and region per request) and Overview (average execution vs CPU time);
  - Chrome DevTools → Network, filter `intent|game-state`, then response headers `x-sb-edge-region` and per-request totals over two computer turns.
- **Supabase references:**
  - Regional Invocations — https://supabase.com/docs/guides/functions/regional-invocation
  - Edge Function limits — https://supabase.com/docs/guides/functions/limits
  - Invocation quotas — https://supabase.com/docs/guides/platform/manage-your-usage/edge-function-invocations
  - Regions — https://supabase.com/regions

## 25.0 record — 12 December 2026

- Completed the documentation-only [Turn Speed Investigation](<Phase 25 Addendum - Turn Speed Investigation.md>), with request maps, conditional database costs, offline view timings, clock proposal and recommended 25.1 scopes.
- Recommended region pinning first, shared full action views second, then selective polling; deferred session caching and transactional history SQL. The report records corrections to the modern build count, preflight billing and CPU-budget assumptions without changing this roadmap body.
- Validation: server check passed; 989 offline server tests passed (16 steps); client typecheck passed; 1,673 client tests passed / 7 skipped; lint 0 errors / 28 warnings. Final documentation checks are recorded in the report.
- No gameplay, client, test, SQL, configuration or environment file changes; no live/browser run, service startup, deployment, commit or ZIP. Judd and the planning assistant review the report before briefing 25.1.
