# Phase 25 Addendum — Turn Speed Investigation

- **Pass:** 25.0, Tooling Pass; investigation and documentation only.
- **Date:** 12 December 2026 (Australia/Sydney).
- **Roadmap:** [Phase 25 Fast Mode](<Phase 25 Fast Mode.md>).
- **Status:** Repository investigation and offline baseline complete. Recommendations below require separately briefed implementation passes; no deployment or live project requests were made.
- **Authority:** Server rules, intent meanings and bot behaviour remain unchanged. Guest play has priority. No new guest entry, account, CAPTCHA or transport requirement is proposed.

## 1. Findings and evidence posture

Evidence shorthand in this report expands to actual repository paths: **S/** = `src/supabase/functions/server/`; **C/** = `src/game/client/`; **U/** = `src/utils/`. Line numbers refer to the inspected checkout. These source files were not edited.

The Ohio database location, Melbourne execution times, 772 ms maximum CPU, frequent worker shutdown/boot log entries and placement emulations are **owner/planning-assistant supplied evidence** in roadmap §2.2. They were not remeasured against the project here. **Players are worldwide, mostly in the US and Europe (Judd, 12 December); Australia is the measurement location, not the assumed audience.** The additional Australian live samples supplied on 12 December are recorded separately in §3.2. Round trips in the regional model are explicit assumptions, not measurements or guarantees. Offline measurements in §6 are explicitly separate.

| ID | Area and finding | Recommendation | Expected saving / cost | Proposed pass |
| --- | --- | --- | --- | --- |
| TS1 | Region: remote database waits matter worldwide; benefit depends on distance | Pin deployed function requests with a shared `x-region` adapter | Model saving/turn: US East 0.000 s; US West 0.385 s; Europe 0.695 s; Asia example 1.505 s; Australia 1.475 s; no fewer requests (§3.2) | 25.1a, Mixed |
| TS2 | Preflights and quotas: brief conflicts with current official billing documentation | Count HTTP requests and non-OPTIONS quota usage separately | Full replies remove 30 GETs per 15 turns, but usually no OPTIONS for already-used URLs | 25.0 record; 25.1a/b validation |
| TS3 | Modern scratch skips legacy history seeding, but the next build normally checks the previous archive checkpoint | Preserve existing fast paths; defer broad speculative read parallelism | Steady computer path: 13 serial calls, or 9 with full replies; no-checkpoint path 12/8. No saving claimed for an already-removed legacy read | Deferred Server pass after 25.1a measurement |
| TS4 | Game-session caching differs from account identity caching | Defer a new session cache pending warm-worker evidence and owner acceptance | Per cache hit: one DB call, about 10–15 ms pinned; no invocation saving | Optional later Server pass |
| TS5 | History has a recovery checkpoint and independent CAS | Keep ordered game/checkpoint/archive persistence | No saving claimed; bulk upsert is not a safe atomic replacement | Keep in 25.1b; SQL optimization deferred |
| TS6 | Thin replies cause two follow-up GETs on ordinary computer turns | Extract and reuse the complete GET view builder in accepted replies | Additional saving after pinning/turn: US East 0.100 s; US West 0.200 s; Europe 0.240 s; Asia example 0.420 s; Australia 0.500 s; 30 fewer calls/15 turns (§3.2) | 25.1b, Mixed |
| TS7 | Current client guards accept only sequenced full GETs | Add explicit action-view ingestion and shared revision/order handling | Enables TS6; no independent saving to add | 25.1b, Mixed |
| TS8 | Reveal is a persisted visibility barrier, not a self-expiring transition | Keep it; consume the reply before scheduling continuation | TS6 saving without deleting a canonical observation point; a minimum dwell adds chosen time | 25.1b; dwell tuning in 25.2/25.5 |
| TS9 | Computer games currently poll state and chat too | After full replies, reduce untimed computer background state/chat polling to 15 s | Nominal 242–272 fewer HTTP/non-OPTIONS calls per 450 s computer game; timed state polls retained | 25.1c, Client/UI |
| TS10 | Waiting multiplayer clients pay head detection plus full GET latency | Consider 750 ms heads only while READY and waiting | Roughly 0.625 s less average scheduling delay; about 101 more heads per 150 s waiting | Optional 25.1c, Client/UI |
| TS11 | Clocks have no presentation allowance or durable turn-start timestamp | Add server-latched per-player charge-start timestamps and bounded delivery/latency margins | About 4.0 s Normal / 1.4 s Fast uncharged per release; distant players need larger network compensation, equal across modes (§8.3); no speed saving | 25.4, Mixed |
| TS12 | Local view cost is small; hosted CPU is an isolate budget | Proceed with full-view design, retain hosted CPU gate | Added bot post-action view p95 7.67–9.96 ms locally; no guarantee about hosted CPU | 25.1b and owner measurement |
| TS13 | Account IP handling is gateway-dependent | Keep IP/CAPTCHA/token logic; verify forwarding with pinning | No separate saving; avoids breaking account and guest entry | 25.1a owner check |

Savings in this table overlap. In particular TS7/TS8/TS12 enable TS6; they are not additional latency savings. The regional model in §3.2 supersedes the Australia-only savings shorthand: after both changes it gives US East 0.475 s, US West 0.575 s, Europe 0.615 s, Asia example 0.795 s and Australia 0.875 s. These are model totals with a common 0.3 s client term, not new measured end-to-end results. The roadmap's supplied ~1.45 s pinned emulation remains historical evidence rather than a worldwide forecast.

Latency savings describe authoritative board/phase arrival. Health capture can already start from a resolving intent reply before its follow-up GET (§5.2); health-card onset, phase-indicator arrival and next-turn board arrival must therefore be measured separately rather than assuming the same two-GET saving for all three.

## 2. Request map (Q1; TS2, TS9, TS10)

### 2.1 Request inventory and dependencies

All paths below are relative to `/functions/v1/make-server-825e19ab`. **PF** means a cross-origin browser request requires preflight when its relevant permission cache is cold, not before every call. Normal game GETs also use Authorization, apikey, JSON Content-Type and X-Session-Token (`U/sessionManager.ts:369`). Signed-in requests may add X-Account-Token. Body contents, intent type, turn number and nonce do not change the `/intent` URL.

| Route / method | Trigger and sequential dependency | Does gameplay/UI wait? | PF / URL cache identity | Count in a 15-turn game |
| --- | --- | --- | --- | --- |
| POST `/session/start` | New tab/invalid session before protected entry | Entry waits; not per turn | Yes, exact session-start URL | Usually 0 or 1; cold-start retry can add one |
| GET `/session/me` | Validate a remembered tab session before use | Entry/session readiness waits | Yes, separate URL | 0 or 1 on entry/re-entry, not per poll |
| POST `/create-computer-game` or `/create-game` | Player chooses a new game; session first | Creation waits | Yes, one URL per creation route | 1 for creator |
| POST `/join-game/:id` | Game runtime auto-join, session first | Initial loading waits | Yes, game-specific URL | 1 per participant mount/entry; no routine mutation replay |
| GET `/game-state/:id` (bootstrap) | Join confirmation, then initial polling load | Loading waits | Yes, same URL as later full reads | Normally 2: confirmation plus accepted initial load; confirmation can retry twice |
| POST `/intent`, `SPECIES_SUBMIT` → full GET | Atomic species confirmation | Species/mission surface waits for full state | Yes, common intent URL then full URL | 1 POST + 1 GET per player; computer includes bot selection internally |
| POST `/intent`, `MISSION_INTRO_ACK` → full GET | Manual/automatic acknowledgement where intro pending | Gameplay/clock gate waits for confirmed state | Same intent/full URLs | 0 or 1 pair per computer game, plus uncertainty recovery |
| POST `/intent`, matchup `CONTINUE_PHASE_HOLD` → full GET | Multiplayer setup hold after both species; either player may continue | Setup waits; spectator cannot continue | Same intent/full URLs | Up to 1 pair per player; early/still-held retry possible |
| POST `/build-preview/:id` | Initial eligible draft and settled draft/context changes, 225 ms debounce | Preview waits; READY does not require advisory estimate | Yes, game-specific preview URL | Variable P; example P=30 (two settled previews per turn) |
| POST `/charge-declaration-preview/:id` | Settled Ancient charge selection changes | Advisory preview only | Yes, separate game-specific URL | Variable Q; 0 without Ancient charge selection |
| POST `/intent`, Drawing `ACTIONS_SUBMIT` → full GET | Carrier prelude batch; fresh GET also precedes batch | Prelude completion waits | Same intent/full URLs | Per interactive prelude pass: normally 1 POST + 2 GETs, not in ordinary-turn base |
| POST `/intent`, `BUILD_SUBMIT` → full GET | READY from Drawing; bot runs within POST | Board advances from full GET | Same intent/full URLs | 15 pairs for a player; zero for spectator |
| POST `/intent`, reveal `CONTINUE_PHASE_HOLD` → full GET | Observe continuable reveal; wait until server hold eligible | Board/phase progression waits | Same intent/full URLs | Normally 15 pairs for computer; 0–15 per multiplayer player |
| POST `/intent`, First Strike `ACTIONS_SUBMIT` → `DECLARE_READY` → full GET | Selected batch, then readiness; no intervening GET | Choices/next phase wait | Same intent URL for both POSTs | +3 requests per such phase; +2 when no batch is needed |
| POST `/intent`, ordinary Charges `ACTIONS_SUBMIT` → `DECLARE_READY` → full GET | Ordinary charge actions plus readiness | Same dependency as First Strike | Same intent/full URLs | +3, or +2 without batch, per phase |
| POST `/intent`, `CHARGE_DECLARATION_SUBMIT` → full GET | Atomic Ancient declaration; no separate DECLARE_READY | Charge phase waits | Same intent/full URLs | +2 per such phase; transport retry can add one POST |
| POST `/intent`, other `ACTION` / `DECLARE_READY` → full GET | Dice/prelude or other active choice; context may first refresh | Appropriate choice/phase waits | Same intent/full URLs | Variable, driven by fleet/choices |
| GET `/game-state-head/:id` | Recurring active/idle change detection after initial full load | Background; remote changes await head then full GET | Yes, distinct game-specific URL | H(T), calculated below |
| GET `/game-state/:id` (poll) | Head differs/finished, invalid head, active safety refresh, resume/recovery | Remote board updates wait | Reuses full URL permission | Changes + S(T) + recovery, not one per head |
| GET `/game-history/:id` | Initial observed turn, turn number change, finish; recovery coordinator | Battle-log archive waits; not READY critical path | Yes, separate game-specific URL | Normally 16 for 15 completed turns; up to three delayed recovery attempts per missing-turn episode |
| GET `/chat-state/:id` | Baseline/burst/idle polling; initial fetch and post-send fetch | Chat only | Yes, separate game-specific URL | C(T); example ~90 baseline calls |
| POST `/intent`, chat `ACTION` → chat GET | User sends a message, followed by immediate chat read/burst | Send/chat waits; no required full GET | Intent URL then chat URL | 2 per send, plus induced burst polls |
| POST `/intent`, surrender/draw menu action → full GET | Explicit menu action; uncertain failures also refresh | Menu/outcome waits | Intent/full URLs | 0 in an ordinary full-length game |
| POST `/leave-spectator/:id` | Spectator exits | Exit handling waits on request | Yes, distinct URL | 0 or 1 per viewing session |
| POST `/new-game-from/:id`, `/reset-win-streak/:id` | Rematch/restart, including account streak workflows | New game/reset waits | Yes, distinct URL per source game | 0 inside baseline; count when chosen |

Evidence: `src/App.tsx:322,387`; `U/sessionManager.ts:180,250,343`; `C/gameSession/clienteffects/useNetworkingEffects.ts:173,202,488,579,700`; `C/useGameSession.ts:1716,1835,1921,2037,2147,4548,6865,7771,7809`; `C/gameSession/intents.ts:379,657,671,710,921,969,1074,1182,1194`; `C/gameSession/historyRecovery.ts:3,282`; `C/gameSession/currentTurnPreview.ts:7,485,595`.

The active preview URL is **`/charge-declaration-preview/:id`**, selected at `C/useGameSession.ts:4551`; it must be included in any all-request pinning change. Generic stale-context retries and uncertain action retries add calls outside the successful base. Setup confirmation GETs are distinct requests even though their preflight permission is reusable.

Account function requests are conditional on account interactions, not a fixed per-turn toll: POST `/accounts/name-check`, `/claim`, `/sign-in`, `/password`, `/resume`, `/logout`; GET/PUT `/accounts/preferences`; GET `/accounts/missions/state`, POST `/accounts/missions/add`, `/reset`; POST `/accounts/streak/state`, `/import`, `/reset`. Each exact route URL has its own cold preflight permission, and GET/PUT method/header coverage matters. Name-check count follows settled typing; preference writes follow actual edits; mission progress writes follow completion/sync, not every turn. Their UI waits are account/entry/sync waits. Guests do not acquire a new dependency on any of them. Evidence: `C/account/accountApi.ts:33,59,190,213,226,261`; preference coalescing is roadmap §2.6.

Development diagnostics use `/health`, `/echo`, `/endpoints` from `src/App.tsx:247,752,774`; they are not game-turn traffic. An older `src/game/hooks/useGameState.tsx:22,74` constructs hard-coded state/send-action URLs, but repository search found no runtime importer of this hook. Do not remove it in this pass or claim its dormant calls are part of player traffic. No production `sendBeacon` or `SB_REGION` read was found. Turnstile's external script and server Siteverify call are not requests to the Shapeships function (§3.3).

### 2.2 Ordinary and optional turn sequences

| Situation | Successful foreground sequence | Extra reads/observations |
| --- | --- | --- |
| Computer, ordinary turn | BUILD POST → full GET showing Reveal → CONTINUE POST → full GET showing next turn/finish | History after completion; previews while drafting; head/chat continue independently |
| Computer, First Strike and ordinary Charges | Ordinary chain reaches First Strike; actions POST → ready POST → full GET; then charge actions POST → ready POST → full GET | +6 requests with both nonempty choice batches; 10 foreground requests total |
| Computer, First Strike and Ancient Charges | Ordinary chain plus First Strike actions/ready/full and Ancient declaration/full | +5, or 9 foreground requests total; choice/prelude/dice variations add more |
| Multiplayer, last submitter | BUILD POST → full GET; on observed Reveal, CONTINUE POST → full GET | Normally 4 foreground calls; peer may continue first; no guarantee every client observes Reveal |
| Multiplayer, first/ waiting submitter | Own BUILD POST → full GET still Drawing; heads until peer changes state → full GET; if Reveal still active, CONTINUE POST → full GET | Normally 5 non-head foreground/full calls when this client also continues; can be 3 if peer already released; adds unchanged waiting heads |
| Spectator | Head → full GET for observed revisions; history/chat in parallel | No BUILD, choice, preview or CONTINUE. May observe Reveal and next turn, or jump directly to next turn |

Both multiplayer players can send CONTINUE for the same hold. The server permits successful no-op continuation when the hold is gone; a race can still add a CAS/revision and full read. Do not budget a globally unique continuation. First Strike/ordinary Charges use a batch **then** READY, not an assumed GET after each POST (`intents.ts:966`).

### 2.3 Poll rates, cache keys and example game counts

Current constants: ACTIVE_POLL_MS=2,000; UNTIMED_IDLE_POLL_MS=12,000; jitter=0–250; SAFETY_FULL_REFRESH_MS=15,000 (`useNetworkingEffects.ts:15`). Chat baseline=5,000; burst=800 during a 15,000 ms window; untimed idle floor=12,000 (`useChatPolling.ts:7,83`). Untimed idle begins after 90 s without activity, checked every 5 s; hidden untimed clients stop both loops (`useUntimedPollingThrottle.ts:5,100`). The runtime passes POSTGAME_POLL_MS=0, so full-state polling stops after finish; chat has no equivalent finished flag (`C/useGameSession.ts:909,1663`).

| Drawing posture | Nominal heads/minute | Additional full GETs | Nominal chat calls/minute |
| --- | --- | --- | --- |
| Timed or active untimed | 26.7–30, ~28.2 at mean jitter | At most ~4/minute safety reads while unchanged and active | 12 baseline; up to 75 during sustained burst |
| Untimed idle, after threshold | 4.90–5, ~4.95 | No unchanged safety refresh; changed head still triggers full GET | 5; burst does not override idle floor |
| Untimed hidden | 0 | Resume sync when foregrounded | 0 |

These are scheduling rates with negligible request duration. Loops schedule **after completion**, so actual rates are lower: roughly H(T)=T/(2.125+head RTT), minus time spent in full reads, and C(T)=T/(5+chat RTT). With 823 ms head *execution* alone, the active ceiling falls near 20.4/minute before client network cost. The brief's 2.25 s bound describes the timer gap, not complete opponent-to-board latency.

For a comparable example, use 15 turns, 450 s total active runtime, no chat sends, two issued build previews per turn (P=30), no optional phases or retries. Let H≈212, C≈90 and S=0–30 (safety reads are displaced by actions/changed-head reads). Figures below exclude setup, account operations and OPTIONS; they are nominal conservative scheduling estimates, not observed counts.

| Viewer / role pattern | Turn requests excluding heads/chat/safety | Archive + previews | Nominal total non-OPTIONS calls |
| --- | --- | --- | --- |
| Computer player | 60 (four per turn) | 16 + 30 | 408–438 |
| Multiplayer player always last | 60 | 16 + 30 | 408–438 |
| Multiplayer player always waiting and continuing | 75, including changed-head full reads | 16 + 30 | 423–453 |
| Spectator | 15–30 full reads, depending on observed barriers | 16 + 0 | 333–378 |

Multiplayer total is the sum of actual client roles, not 15 last turns and 15 waiting turns for each player. The two illustrative player totals sum to 831–891 calls. Optional First Strike/ordinary Charges on every turn add 90 foreground calls per player; the Ancient variant adds 75, plus declaration previews Q. Different thinking time, activity and fleets materially change these totals. A longer idle game must be modelled with the idle/hidden rates, not this active example.

**TS2 — OPTIONS and quota correction.** `accountCorsOptions` sets maxAge=600 and Hono handles OPTIONS before session/database routes (`S/routes/account_routes.ts:10`; `S/index.tsx:216`). Preflight permission matches the exact URL including game ID/query, plus network partition, requesting origin, credentials and allowed methods/header names; it is not a universal function-wide cache. Header *values* such as token/region do not themselves form the permission key. Browsers may evict entries early. See the [Fetch standard, CORS-preflight cache](https://fetch.spec.whatwg.org/#cors-preflight-cache).

The brief says OPTIONS count against 500,000 invocations. Current [Supabase invocation usage documentation](https://supabase.com/docs/guides/platform/manage-your-usage/edge-function-invocations) confirms the Free allowance but explicitly excludes OPTIONS from billing. Treat two metrics separately: HTTP/function work includes OPTIONS; quota estimates count non-OPTIONS under that documentation. For conservative owner budgeting, also retain the all-HTTP count until Judd confirms dashboard accounting. This is a correction to a supplied assumption, not a claim about a live invoice.

Cold permission example: established guest turn traffic uses five distinct URLs—intent, full, head, history, build-preview—so approximately five OPTIONS, rather than 60 OPTIONS for 60 foreground turn calls; chat gives a sixth. Add a seventh for charge-preview when used. A 450 s game fits a 600 s permission lifetime; newly added account headers, browser eviction, a changed query, origin or game ID can add OPTIONS. Each new game's `/intent` permission can carry over while its other game-specific URLs change. A warm accepted reply removes GET requests, not necessarily a preflight, because initial loading and other reads keep using the full URL.

Options: budget all HTTP as a conservative ceiling, or use the documented quota plus a separate preflight latency/work budget. Recommend the latter with the conservative count retained alongside. Risks: silently equating request reduction with billed-OPTIONS reduction overstates savings. Guest impact: unchanged request/auth mechanics; no entry friction. Pass: 25.0 evidence and 25.1 validation.

## 3. Region, request coverage and accounts (Q2; TS1, TS13)

### 3.1 Mechanism, options and recommendation

The [Supabase Regional Invocations documentation](https://supabase.com/docs/guides/functions/regional-invocation), checked 12 December, confirms nearest-caller default placement, `x-region`, `forceFunctionRegion`, and the `x-sb-edge-region` response header. Its available list includes `us-east-1` and omits `us-east-2`. It explicitly warns that header-pinned requests do not automatically fail over. Treat query pinning with the same outage assumption; the warning's wording names the header. The 10–15 ms Ohio/Virginia distance is the roadmap's estimate, not guaranteed by this page.

| Option | Benefit | Risk / cost |
| --- | --- | --- |
| `x-region` header | Keeps current URLs and cache identities; shared fetch adapter can cover all active function clients | Add CORS allowance; account/mission and diagnostic fetches must also use adapter |
| `forceFunctionRegion` query | Does not require a new allowed header; useful when headers cannot be supplied | Every final URL builder must append/merge parameters correctly; OPTIONS URL is pinned too; changes URL/preflight cache identity |
| Unpinned | Automatic regional selection remains | Supplied Australian measurements imply serial Pacific DB waits |

**TS1 recommendation:** header pinning, build-time `VITE_GAME_FUNCTION_REGION=us-east-1`, empty/unset=unpinned. Put region interpretation and a narrowly scoped function-fetch adapter beside `U/supabase/runtimeConfig.ts:1`; merge headers without replacing tokens/options or altering caller retry policy. Only attach the header to the configured game-function origin/path. Explicit local/loopback function overrides stay unpinned, including local-live; do not infer hosted placement merely from a nonempty base override. An explicit deployed target can be pinned. Disabling means emptying the variable and rebuilding/redeploying the client; VITE values are not a runtime instant switch.

A plain edit to `gameFunctionBaseUrl` cannot safely add a query: callers append route paths after it. Nor does changing `authenticatedFetch` alone cover account/mission callers. Required coverage:

- `U/sessionManager.ts:67,180,250,369`: common fetch timeout path, session validation, session start, all authenticated game/chat/history/preview/streak calls.
- `C/account/accountStore.ts:350` and `C/gameSession/mission/missionProgressRuntime.ts:257`: inject the same adapted fetch into both account APIs; keep their existing deadlines/no-replay semantics. Their builders live in `C/account/accountApi.ts:45,237`.
- `src/App.tsx:247,752,774`: existing direct diagnostic fetches; preserve the localhost dashboard entry posture.
- Dormant `src/game/hooks/useGameState.tsx`: record as an uncovered legacy caller, not active traffic. Route it through the adapter only if its reactivation is separately authorized.

With header pinning, a browser preflight lists `x-region` in Access-Control-Request-Headers but does not send its value. Therefore OPTIONS is **expected** to run in the nearest/default region and avoid DB calls. With a query, the same pinned URL is sent on OPTIONS, so regional routing is **expected** there too. These are routing inferences requiring owner DevTools/log confirmation, not promises made by Hono. Add `x-region` to allowHeaders (`S/routes/account_routes.ts:12`); optionally expose `x-sb-edge-region` if application JavaScript must inspect it—DevTools inspection needs no exposeHeaders change.

Outage choices: (a) accept temporary outage and rebuild unpinned; (b) automatically retry reads unpinned; (c) replay any failed request unpinned. Recommend **(a)** for a small first pass. (b) adds read retry/fencing complexity; (c) is rejected for mutations. Network/abort/502 failure can occur after a successful commit. Existing BUILD/Ancient-declaration retries reuse identity, but not every intent has equivalent idempotency and a gateway failure does not prove non-execution. A new global retry layer would duplicate existing policies. A rebuild does not instantly update already-open tabs, which may need reload.

Expected saving: regional model in §3.2 gives 0.000/0.385/0.695/1.505/1.475 s per turn for US East/US West/Europe/Asia example/Australia respectively, with zero request-count reduction. The supplied Australian ~2.85→1.4–1.5 s emulation is consistent in scale but does not establish other regions' actual times. Guest impact: same entry and session flow; neutral modelled pinning latency for US East and lower modelled latency elsewhere; outage failure would affect guests too. Pass: 25.1a, Mixed because the CORS source and client callers change together.

### 3.2 Worldwide READY → Turn Resolution model (12 December follow-up)

This comparison is for an ordinary computer turn with successful, warm-permission requests and no optional First Strike/Charges, retries, account identity misses, renewal or timeout. It uses the requested model:

`turn time = requests × client–function RTT + serial DB calls × function–Ohio DB RTT + 0.300 s client time`

Today and pinned-only both use four requests: BUILD_SUBMIT → full GET → CONTINUE_PHASE_HOLD → full GET. **Steady state has 13 serial DB calls:** BUILD 4 (session, game, previous-checkpoint history check, game CAS), GET 2, CONTINUE 5 (including the newly finalized archive read/write), GET 2. With accepted full views there are two requests and nine calls; removing two GETs removes four DB reads. A first/no-checkpoint turn instead has 12 and eight calls. Evidence: `S/routes/intent_routes.ts:493,497,518,705,741`: the finalized checkpoint is persisted with the game, its archive is then written, and the next accepted intent checks that checkpoint before clearing it. If a prelude/other action has already cleared it, the later BUILD follows the no-checkpoint branch. This corrects the earlier report's overstatement that a four-call BUILD necessarily meant legacy scratch.

The RTTs below are representative planning inputs. “US East” assumes the nearest default function already runs in us-east-1; “US West” assumes western-US execution; “Europe” assumes a western-European region. The two Australia/Asia rows deliberately avoid treating all of Asia as Sydney. There are no regional user-count percentages from which to compute a defensible weighted global average.

| Player region | Client → nearby/default function RTT today | Nearby/default function → Ohio DB RTT today | Client → pinned us-east-1 RTT | us-east-1 → Ohio DB RTT |
| --- | --- | --- | --- | --- |
| US East | 20 ms | 15 ms | 20 ms | 15 ms |
| US West | 20 ms | 60 ms | 70 ms | 15 ms |
| Europe | 20 ms | 90 ms | 90 ms | 15 ms |
| Asia, illustrative Singapore/Tokyo placement | 20 ms | 180 ms | 180 ms | 15 ms |
| Australia, Sydney placement | 20 ms | 190 ms | 220 ms | 15 ms |

These client RTTs are network round trips, not the live total route times listed below. The 0.300 s term represents the requested client transition/processing allowance, not the 4 s Normal end-of-turn presentation. Route CPU, connection setup, payload transmission variation, cold starts, OPTIONS, optional holds/dwell and tail latency are not separately fitted into this simple model; actual hosted timings can therefore be higher. The same client term cancels when comparing alternatives.

| Player region | Today: 4 requests, 13 DB calls | Pinned only: 4 requests, 13 DB calls | Pinned + full replies: 2 requests, 9 DB calls | Pinning saving | Further two-request saving | Combined saving |
| --- | --- | --- | --- | --- | --- | --- |
| US East | 0.575 s | 0.575 s | 0.475 s | 0.000 s | 0.100 s | 0.100 s |
| US West | 1.160 s | 0.775 s | 0.575 s | 0.385 s | 0.200 s | 0.585 s |
| Europe | 1.550 s | 0.855 s | 0.615 s | 0.695 s | 0.240 s | 0.935 s |
| Asia example | 2.720 s | 1.215 s | 0.795 s | 1.505 s | 0.420 s | 1.925 s |
| Australia | 2.850 s | 1.375 s | 0.875 s | 1.475 s | 0.500 s | 1.975 s |

For example, Europe today is `4×0.020 + 13×0.090 + 0.300 = 1.550 s`; pinned is `4×0.090 + 13×0.015 + 0.300 = 0.855 s`; two requests is `2×0.090 + 9×0.015 + 0.300 = 0.615 s`. Pinning plus full replies remains recommended for the predominantly US/European audience: its regional gain is smaller than Australia's, but positive in the representative US West/European cases and positive even for US East once the GETs are removed. Request savings are geographic-independent: 30 foreground calls per 15 ordinary turns.

**No representative region is worse off under these assumptions.** Pinning alone is neutral in US East; its saving is strictly positive in the other rows. Full replies improve every row. This is a conditional model result, not a guarantee for every worldwide connection. The exact pinning-only break-even is `4×(RTT_pinned − RTT_nearby) ≤ 13×(DB_RTT_nearby − 0.015)`. For US West, for example, the assumed extra client RTT is 50 ms and break-even is ~146 ms extra per request. An unusually poor route that adds 170 ms instead would make pinning alone **0.095 s worse per turn** (`4×0.170 − 13×0.045`); that is a sensitivity example, not an observed regional regression. US East has no serial-DB benefit in this model, so any real increase in its client RTT becomes a four-times-per-turn cost for pinning alone. Check US East/West and Europe before claiming universal live improvement; no automatic location-based bypass is proposed without that evidence.

For a no-checkpoint turn subtract one nearby DB RTT from “today” and 15 ms from each pinned total; the two-request incremental saving is unchanged. Over 15 turns with one first/no-checkpoint turn and 14 steady turns, pinning saves approximately **0.00/5.73/10.35/22.41/21.95 s** (US East/US West/Europe/Asia example/Australia), and full replies save a further **1.50/3.00/3.60/6.30/7.50 s**. Additional checkpoint-clearing actions change the baseline DB count and must be counted with their own request costs; do not delete their requests from the model.

**Australian live reference, supplied by Judd on 12 December:** x-sb-edge-region=`ap-southeast-2`; client totals intent ≈1.24 s, game-state ≈0.50 s, game-state-head ≈0.51 s, game-history ≈0.73 s; GETs ≈4–6 kB transferred. These are observed route totals from Australia, not global averages or isolated network RTTs. They support Sydney placement for that check; no pinned live timings were supplied. If both foreground intents were represented by the 1.24 s sample, the four-request route sum would be `2×1.24 + 2×0.50 = 3.48 s`, or ~3.78 s after the separate 0.3 s client term. That stitched estimate is **not** an observed full turn and does not prove BUILD and CONTINUE have equal cost. Head/history are background requests, excluded from that serial sum. The difference from the 2.85 s network model remains unallocated route/runtime/RTT variation; do not absorb it into every region or claim a measured pinned speedup. The 4–6 kB transferred reference complements §6's uncompressed JSON sizes; they are different metrics.

### 3.3 TS13 — IP, CAPTCHA, accounts and sessions

Evidence: `S/accounts/clientIp.ts:8,70` accepts one configured header and fails account admission if absent/malformed; `S/accounts/accountService.ts:495` reads ACCOUNTS_IP_SOURCE; `S/accounts/humanCheck.ts:68,83` posts only secret and proof to Siteverify, not `remoteip`; `U/sessionManager.ts:343` fences session/account generations; `C/account/accountApi.ts:233` owns separate account headers. No production code reads SB_REGION or chooses identity by region.

Pinning changes execution placement, not the application's declared account-token, session-token or CAPTCHA contract. The Turnstile script (`src/components/ui/turnstile/turnstileLoader.ts:48`) remains on Cloudflare; Siteverify remains server-side. Do not attach the Supabase region header to either external destination. Tokens remain in existing headers; never place them in a region query or log them.

The repo cannot prove Supabase preserves `cf-connecting-ip` across regional routing, nor that an arbitrary forwarded value is gateway-authenticated. Options are preserve current source and verify, or change the trust/source configuration. Recommend **preserve and verify**; changing it without gateway evidence can merge unrelated users' rate limits or block account entry. Judd should compare presence, canonicalized caller consistency and trust of the configured header pinned/unpinned using a controlled check, without publishing raw IPs or tokens. Check account name-check/claim/sign-in/resume and a real Turnstile flow after pinning. No account SQL/secrets or fallback-header change belongs in 25.1a. Guest impact: protect existing guest entry/name handling from a silent account-admission regression. Saving: none additional; this is a compatibility gate for TS1. Pass: 25.1a.

## 4. Database paths, caching and history (Q3; TS3–TS5)

### 4.1 TS3 — Normal and conditional route costs

`requireSession` (`S/index.tsx:185`) calls token validation (`:151`), which uses the inline `kvGet` adapter (`:72`), not a cache. `S/kv_store.tsx:49` provides the parallel generated KV interface; it also performs a real PostgREST operation per get/set. Do not count inline KV and generated KV as two reads for one call. `S/routes/intent_persistence.ts:114,156,187,208` implements canonical loads, CAS, compact-head loads and head-only repair. Canonical game writes update **value and game_head together in the same row/request**; this is already implemented.

| Successful path | Ordered DB operations, normal guest/accounts-off path | Calls | Branches that add work |
| --- | --- | --- | --- |
| Full GET | Session → full game | 2 | Timeout finalization adds game CAS; conflict reload/CAS retries; ordinary derived maintenance is not persisted |
| Head GET, valid stored head | Session → game_head column | 2 | Missing/invalid head or possible timeout: full game load, possible timeout CAS, conditional head fill |
| Chat GET | Session → chat KV | 2 | No game-row read in this route (`intent_routes.ts:853`); do not invent one in the baseline |
| Build preview / charge preview | Session → full game | 2 | Invalid payload can stop before game load; estimator does no extra DB work |
| History GET | Session → game membership/checkpoint → history | 3 | In-memory checkpoint merge, no archive write from this GET |
| BUILD_SUBMIT, modern scratch, no old checkpoint | Session → game → game CAS | **3** | Missing legacy scratch adds history load; old archive checkpoint adds reconciliation; account identity/renewal below |
| CONTINUE that finalizes a turn | Session → game → game CAS → history read → history CAS or first insert | **5** | Old checkpoint reconciliation happens before reducer; history conflicts retry; hourly session renewal is extra |
| ACTIONS_SUBMIT, DECLARE_READY, charge/species/mission intent | Session → game → game CAS, ordinarily | 3 | Any finalizing result adds archive read/write; chat action adds chat read/write after commit; duplicate/still-held paths differ |
| Session start | Token-row insert/upsert → session-id mirror insert/upsert | 2 | This public route does not require a prior session read (`auth_routes.ts:82,85`) |

Evidence: `S/routes/game_routes.ts:1154,1186,1195,2577,2998,3033,3058,3082,3103`; `S/routes/current_turn_projection_routes.ts:473,495,679`; `S/routes/intent_routes.ts:425,453,490,608,705,740,853`.

BUILD_SUBMIT=4 can arise from a legacy scratch fallback **or from normal previous-turn archive-checkpoint reconciliation**. Modern scratch avoids history seeding, but does not mean every modern build has zero history reads. `S/tests/routes/intent_persistence_concurrency_test.ts:855` deliberately fails history loads and proves the modern **no-checkpoint** branch succeeds with zero history reads; the offline bot fixtures in §6 also represent that branch. The usual later-turn checkpoint check adds a history read, giving the 13-call steady turn in §3.2. Do not brief either an already-removed legacy read or a still-required checkpoint check as free 25.1 savings.

Additional account-on work is conditional. Intent seat validation uses `gameIdentityRequest` (`intent_routes.ts:449,475`); account token/link snapshots and name checks may hit the DB on a cold identity cache (`accounts/gameRequestIdentity.ts:136,147`). A new name binder reads/CASes token and updates metadata (`:304`). Read routes do not all run this identity path. Hourly accepted-intent renewal (`intent_routes.ts:840`; `accounts/gameRequestIdentity.ts:355`) adds up to **four** operations: token read → CAS → mirror read → CAS. Younger sessions pay zero renewal operations. Terminal account streak settlement and posted chat add further conditional work, not ordinary turn costs.

Lifecycle/account request paths, excluded from the per-turn base, complete the request inventory:

| Route group | Ordered database work / count basis | Evidence |
| --- | --- | --- |
| `/session/me` | Game token read (1); optional account identity RPC (1 more), without renewal | `S/routes/account_routes.ts:99,111` |
| Guest/accounts-off create routes | Session read → collision-safe game insert → history write: 3 if first candidate succeeds; every collision adds an insert attempt | `S/routes/game_routes.ts:1268,1302,1332,1352,1393,1424` |
| `/join-game/:id` | Session → game load → conditional game CAS if changed; new spectator then chat read → chat write. Normally 2 for an unchanged rejoin, 3 for a new player, 5 for new spectator; identity/binding work and retries are additional | `S/routes/game_routes.ts:1934,1950,2128,2151` |
| `/leave-spectator/:id` | Session → game load → game CAS → chat read → chat write (5); already absent stops after reads; conflicts reload | `S/routes/game_routes.ts:2219,2279,2294`; `S/routes/chat_kv.ts:49,61` |
| Guest `/new-game-from/:id` | Session → source read → new game insert → new history write (4 first-candidate bot rematch); human rematch also appends source chat (6). Account-owned bot rematch delegates to streak transaction instead | `S/routes/game_routes.ts:1760,1764,1820,1831,1870,1888` |
| Guest `/reset-win-streak/:id` | Session → source load → reserve source/replacement identity with CAS → replacement insert and checkpoint/history recovery → completed source CAS; pre-existing pending/completed lifecycle, collisions and timeout maintenance choose different paths. This is a restart workflow, not a fixed per-turn cost | `S/routes/game_routes.ts:1445,1462,1533,1591,1615,1634` |
| Account name-check | Entry rate RPC(s) → target rate RPC(s) → account_name_status RPC; no S read | `S/accounts/accountService.ts:198,334`; repository RPC adapter `accounts/accountRepository.ts:447` |
| Account claim | Entry rate → S validation → target rate → CAPTCHA replay check / external Siteverify → pre-hash admission → CPU hash → CAPTCHA consume → account_claim RPC | `S/accounts/accountService.ts:198,326,380,382,384,387,388` |
| Account sign-in / password | Entry rate → S validation → target rate → pre-hash admission (conditional CAPTCHA/protection RPCs) → credential read → CPU verify/hash → verification rate RPC(s) → account_finish_signin/account_change_password RPC; optional rehash/reconciliation add calls | `S/accounts/accountService.ts:198,326,380,400,401,424,431,438,445,463` |
| Account resume / logout | Entry rate → token admission rate → S validation for resume only → account_resume/account_logout RPC. Logout does not require S | `S/accounts/accountService.ts:198,219,326,342` |
| Account preferences and Mission progress | Entry rate → token admission rate → corresponding get/update/add/reset RPC. Preferences and Mission calls do not introduce a game-row load or S validation; protection cleanup can add a conditional RPC | `S/accounts/accountService.ts:219,224,255,276`; `accounts/accountRepository.ts:535,543,560` |
| Account streak state/import/reset and account computer create/rematch/restart | Entry/token protection for account routes → S validation → streak service's identity/reconcile/transaction RPC and conditional game loads. Computer creation routes enter through their game session/identity path instead of account route admission | `S/accounts/accountService.ts:265`; `S/routes/game_routes.ts:1383,1500,1820`; `S/accounts/streakService.ts` |
| Dev `/health`, `/echo`, `/endpoints` | Diagnostic requests, no game session/state round trip required; not used for normal turn progression | `src/App.tsx:247,752,774`; `S/index.tsx` route registration |

Each named repository RPC is one database round trip, not one round trip per SQL statement inside it. Account protection cleanup, challenge requirements, caches and streak reconciliation prevent a single honest constant for all account requests. These ordered paths are included to avoid the brief's overbroad “every request starts with a session read”; they are **not** candidates for a speculative account pipeline refactor in 25.1. Region pinning benefits their sequential I/O without changing admission semantics.

Parallelism options:

- Session and game are data-independent, but launching the game read before session acceptance changes work on unauthorized/missing sessions. Naive Promise.all also lets DB errors override the current 401 response. It is not a behaviour-free substitution.
- After session acceptance, history-route game and history reads can overlap if both are awaited with explicit game/membership-first response/error handling and the existing checkpoint merge is retained. This preserves response failure precedence, but does extra history work for forbidden/missing games; it is not an atomic cross-row snapshot.
- A pending archive reconciliation depends on the checkpoint read from the game; a history update depends on the loaded revision. Game/identity/CAS and pre/post-commit archive order must remain ordered.
- Hourly token and mirror renewal are intentionally ordered against token-row identity/CAS. Do not speculatively write the mirror before token acceptance.

Recommend pinning first and deferring speculative ingress reads. Consider only measured history-route overlap in a separate small Server pass. One avoided serial span saves about 10–15 ms pinned versus ~190 ms in the unpinned model, without reducing calls. In the four-request computer chain, trimming one session span from every request would save only ~40–60 ms pinned and is not an implemented result. Guest impact: preserve immediate session failures and avoid extra guest retry/entry behaviour. Risks: altered failure order, work amplification and stale identity decisions. No SQL change is justified for these reads.

### 4.2 TS4 — Session cache assessment

Game token validity is 24 h since last accepted-intent renewal (or creation for legacy rows), with best-effort hourly renewal, not 24 h of polling activity (`accounts/gameRequestIdentity.ts:342–395`). `validateSessionToken` checks expiry each request. Logout revokes the **account** token and detaches linked sessions; password/owner reset/block revokes account tokens/links. These operations do not delete every corresponding KV game token. Browser logout clears local tab identity and broadcasts removal to siblings; server account-seat checks remain necessary for an account-owned game. Evidence: `accounts/accountService.ts:342`; `supabase/manual/account/06-verify.sql:520,558,808`; Phase 22 Account Design L6 and local 22C.5 record. Read routes continue to use their existing game-session/membership policy; a game-session cache must not be described as a replacement account authorization mechanism.

Precedent GAME_IDENTITY_CACHE_MS=15,000 already caches account token/link snapshots, keyed by token digest and session ID and capped by account expiry (`accounts/gameRequestIdentity.ts:13,136,171`). That precedent accepts a bounded account snapshot, not a blanket guarantee that caching raw game sessions is safe.

Options: no additional cache; a positive per-worker 15 s cache; or independent distributed caching/invalidation. Recommend **no additional cache in the first 25.1 passes**. If later adopted, cache only positive validated sessions, bound entry lifetime by token validity, recheck expiry at use, cap memory, invalidate/update local name/renewal paths and never bypass account identity validation. Cross-worker invalidation would remain absent.

Worst stale positive effects include allowing a deleted/replaced KV token until TTL, returning an old display name, or attempting hourly renewal against an old snapshot; an expiry cap prevents extending known expiry by 15 s. Existing account cache revocation exposure is distinct and does not get fixed by an S cache. A cache should not turn transient validation failures into accepted sessions or reuse one session's identity for another.

At 2 s polling a stable warm worker could obtain several hits during 15 s, but supplied shutdown/boot logs contain no attributable worker lifetimes or request affinity. Free worker wall-clock limits and accumulated CPU encourage churn; **hit rate cannot be quantified from this repo**. Required evidence is same-worker cache-hit/miss and lifetime samples, not aggregate log frequency. Saving per hit is one DB read (~10–15 ms pinned, ~190 ms modelled unpinned), zero invocations; missed/restarted workers save nothing. Guest impact: direct benefit if it hits, but guest session revocation/expiry must remain bounded. Owner O2 remains an optional decision, not a precondition for pinning.

### 4.3 TS5 — History persistence and atomic writes

Modern battleLogScratch lives in the canonical game row. `prepareBattleLogPersistenceFromEvents` (`intent_routes.ts:205`) updates it in memory and only creates an archive summary on explicit finalization. `reconcileArchiveCheckpoint` (`:91`) reads/conditionally appends archive history, idempotently detects already-present summaries, and preserves divergent/unresolved checkpoints. The accepted game CAS precedes a new archive write (`:705,740`); post-commit failures cannot change accepted HTTP success (`:729`). A later intent may reconcile the old checkpoint before making a new finalizing mutation.

Options are retain this recoverable two-row scheme; bulk upsert game and history; or introduce a transactional SQL RPC with both revision predicates. A bulk `kvMset` can issue one statement but loses the independent conditional guards and conflict classification. It is **not** a safe way to combine these writes under the present concurrency contract. Combining safely into one transactional operation needs a purpose-built RPC/SQL function (or a substantive same-row storage redesign).

Recommend retain current ordering and checkpoints. No per-intent history read should be added to build the full view. A safe SQL alternative would be a separate medium pass: one guarded transaction/RPC plus adapter work, multi-row revision/error contract, recovery changes and concurrent game/history failure tests; roughly 150–300 SQL lines plus server/tests is a sizing estimate, not an approved design. SQL is out of 25.1. Saving only one or two 10–15 ms pinned round trips per finalizing turn does not currently justify that change. Guest impact: retained battle-log recovery and no setup change. Pass: preserve in 25.1b; reconsider only with measured archive bottlenecks.

## 5. Full views in action replies and reveal (Q4–Q5; TS6–TS8)

### 5.1 TS6 — Field-by-field response contract

The current accepted envelope is `{ ok, state, events, rejected }` (`S/routes/intent_routes.ts:382`). Its state sanitizer (`:158`) invokes the existing Ancient/viewer sanitizer, commitment projection and Mission stripping. It is thin in **curated view completeness**, not necessarily tiny in bytes: it still contains sanitized legacy game state. Full GET adds a separately constructed view (`S/routes/game_routes.ts:2574–2990`). Phase 14 §13.3 requires a common viewer boundary; Phase 18 §8.2 / line 422 deliberately keeps its new projections out of raw intent replies and orders refresh after accepted actions. A full-reply change must explicitly revise that transport decision, not weaken absence checks.

| Field / group | Current accepted intent | Full GET and viewer distinctions |
| --- | --- | --- |
| `ok`, `events`, `rejected` | Intent success/error and viewer-filtered event tape | Not a GET envelope; retain around the new full `state` |
| `gameId`, status, revision, turn, result identifiers and sanitized legacy game data | Present as canonical/sanitized values; available for diagnostics and health capture | Present too; GET synchronizes phase fields and computes current clock view before projection |
| `players[].isReady` | No GET-specific recomputation | Recomputed for current phase; species selection always false (`game_routes.ts:2604`) |
| Pending charge/First Strike selections, commitments and dice data | Common sanitizer/commitment privacy, without all GET construction | GET explicitly filters owner pending selection, projects commitments/dice, and applies charge visibility. Owner gets permitted own choices; opponent/spectator do not gain hidden choices |
| Root `meta` | Not built | `{ turnNumber, phaseKey, subPhaseKey }` |
| Root `clock` | No curated snapshot builder; nested clock may exist | Remaining values, timeControl, clocksAreLive, serverNowMs, or null; shared public snapshot |
| `publicState.players`, `phaseReadiness` | Not built | Viewer-safe players/maxHealth; charge readiness filtered to requester |
| `publicState.ships`, `voidShipsByPlayerId`, `ancient` | Not built as curated fields | Drawing-entry snapshots hide opponent new builds; Reveal publishes permitted fleets; Ancient internals stay private |
| `publicState.visibleDice` | Not built | Public main/base/effective/Cube/Chronoswarm values, not opponents' hidden candidate rolls |
| `publicState.controllersByPlayerId`, `winStreakBonus` | No equivalent curated block | Public seat controllers after species barrier, no private bot plan/evidence |
| `publicState.savedLinesByPlayerId`, `joiningLinesByPlayerId`, `bonusLinesByPlayerId`, `bonusLinesOnEvenByPlayerId`, `joiningBonusLinesByPlayerId`, `bonusBreakdownByPlayerId` | Not built | Shared public saved resources/bonuses with existing declaration projection rules |
| `publicState.lastTurnStats` | Legacy exact completed facts may exist | Curated healthResolution/net/damage/heal; used by health presentation across next turn/finish |
| `publicState.presentationEvents.shipActivationCueBatches` | Only permitted legacy/event information | Curated public activation batches; private Drawing cues redacted |
| `publicState.thisTurn`, `turnPhaseProgress` | Phase 18/forecast DTOs not built | Public current-turn capture/estimates and optional-phase forecast; forecast conditional, not raw turn scratch |
| `requester.playerId`, `availableActions`, `winStreakReset` | Not built | Actions/restart affordances for authenticated requester; spectator actions empty and restart unavailable |
| Optional `requester.drawingPrelude`, `missionChallenge`, `speciesSelection` | No curated requester projection; internal Mission assignment stripped | Only when projector authorizes that viewer; never another player's private intro/build workflow |
| `requester.buildEconomy`, `buildEconomyByPlayerId`, last-turn damage/healing breakdown maps | Not built | Own live economy; others use allowed public resources; spectator's own economy is null |
| `requester.presentationEvents`, `thisTurn` | Not built | Own private allowed cues/projections, including Ancient Base/With Charge/Autocast data; spectator `thisTurn` null |
| Root `result` | No GET wrapper | `{ winnerPlayerId, resultReason }` |
| `battleLogScratch`, archive checkpoint, canonical Mission assignment and secret projection scratch | Removed / never intentionally introduced | Remain absent; full builder also removes raw cue/phase-progress fields in favour of curated channels |

Evidence for the precise fields is `game_routes.ts:2620,2687,2698,2814,2828,2853,2877,2930,2957,2976`; current projection privacy tests cited below define presence and absence, not only this table.

**Recommended implementation shape:** mechanically extract/export the existing full-view construction from `game_routes.ts` as a pure builder accepting an already authorized canonical state, requester identity, committed/request time and optional timing observer. Reuse existing module-local action/privacy helpers; a new architectural layer or second sanitizer is unnecessary. Both GET and accepted intent use that **same** builder. Clone before projection: GET currently rewrites readiness on its working state. Never let projection mutate the object about to be persisted or alter reducer/bot work.

Keep the intent envelope, replace its accepted `state` with the full view, and add an explicit full-view version marker (proposed `stateViewVersion: 1`) so the client cannot accidentally ingest a legacy/rejected thin response. The authoritative version remains `state.stateRevision`. All accepted state-bearing intents can use this: BUILD_SUBMIT, CONTINUE_PHASE_HOLD, ACTIONS_SUBMIT, DECLARE_READY, CHARGE_DECLARATION_SUBMIT, SPECIES_SUBMIT, MISSION_INTRO_ACK, other choices/menu intents and duplicate-success responses. Chat can retain a thin reply because its caller refreshes chat, not the board; document that exception instead of generating unnecessary estimates. Spectators cannot submit gameplay continuations, but the builder must still support and test spectator views for GET and permitted route contexts.

Separate projection from `prepareGameStateRead`. The latter loads/retries, normalizes revision/Ancient state, synchronizes fields and accrues clocks. **It can write:** a newly detected timeout is committed with a game CAS and revision increment (`:1195`), even though the adjacent maintenance comment says read-only. Ordinary accrual/normalization is returned without persistence. Calling this helper after an intent CAS would add a load and could make an unreported second state transition. Build from the committed candidate, with the same request timestamp/clock anchor; do not accrue a newer uncommitted timeout just for the reply. Later reads/intent maintenance retain timeout responsibility.

Projection must remain unable to turn a committed action into a retryable error. Either prebuild the view before the game CAS and discard it on conflict, or catch post-CAS projection failures and return the already-supported thin committed fallback without the full-view marker, causing a read reconciliation. Recommend prebuild plus retained fallback. Do not send a 500 suggesting the accepted intent can safely be replayed.

Required existing privacy/absence scenarios to extend to full accepted replies: `S/tests/routes/ancient_state_routes_test.ts:485,657,2532,2856` (Ancient, Cube, Drawing); `current_turn_projection_routes_test.ts:578,657,857,954,997,1017` (requester projection and hidden-data noninterference); `species_selection_visibility_routes_test.ts:245,327`; Mission route tests; `intent_persistence_concurrency_test.ts:313,481,855,1007` (private events/absence, duplicate builds, no history read, post-CAS failures). Assert allowed Phase 18 fields only in the full view's curated blocks while raw state/event/private scratch remains absent. Compare GET/builder/reply for identical canonical revision, viewer and clock instant. Do not compare two live-time accruals as byte-identical states.

Options: retain thin replies (lowest code change, keeps four calls); shared full replies (recommended); or a partial second projection (rejected: privacy/drift risk and uncertain GET elimination). Expected additional saving after pinning is `2×client_pinned_RTT + 4×0.015`: US East 0.100 s; US West 0.200 s; Europe 0.240 s; Asia example 0.420 s; Australia 0.500 s per ordinary turn (§3.2). The earlier ~0.53–0.54 s figure came from the supplied Australian GET emulation, not a worldwide estimate. All regions save 30 non-OPTIONS calls over 15 ordinary turns, excluding optional actions. Local view overhead remains as quantified in §6; it is not a new DB read. Guest impact: same READY/entry flow and stronger immediate state delivery; preserve read recovery on uncertain failures. Pass: 25.1b, a focused Mixed pass with explicit approval for the extraction.

### 5.2 TS7 — Client ingestion, ordering and observations

Current `applyAuthoritativeRawState` only accepts source `game_state` with requestSeq exactly equal to latest-started GET (`C/useGameSession.ts:1236`). It does **not** already accept action views or compare canonical revisions to resolve cross-source races. `beginGameStateRequest` / `refreshGameStateOnce` (`:1835`) manage GET sequencing and resume locks. A GET started after an action POST can still have read older state before its CAS; discarding the action solely because a later GET started would be incorrect.

Recommendation: one acceptance seam for full GET and marked full intent views, fenced by game ID, tab session/account generation and viewer. Use canonical revision to reject lower revisions; use request order and clock observation time to resolve equivalent-revision views without rewinding clocks. Older GETs must not overwrite a committed action, and older actions must not overwrite a genuinely newer poll. An accepted committed view must remain ingestible when a later-started GET is stale. Keep begin/finish accounting, accepted fingerprint and last-full-sync time aligned, so an action view also displaces an unnecessary safety GET. A thin/rejected/malformed/uncertain reply remains a read-reconciliation case.

Health/events are a separate lifecycle. `handleIntentResultForHealthPresentation` (`:2930`) observes the streak with incomplete-view authority, captures resolved health from the intent, records history expectation and publishes board override. The phase-hold handler invokes it before a fire-and-forget GET (`:2115`). Poll observation (`:2992`) captures/publishes the same resolved turn. Deduplication uses resolved-turn identities (`clienteffects/useEndOfTurnPresentation.ts:753,763`) and publication boundaries, not merely HTTP source. Preserve **capture first, then apply view**, keep events/paired health facts once, and do not replay a health overlay when a later equal-revision GET arrives. Next-turn view arrival still must not release the frozen This Turn/health presentation before dice publication (`:900`).

`applyAuthoritativeRawState` currently calls `enqueueWinStreakObservation(nextState, true)`; action handlers call it with false. Once an action contains a validated complete view, the complete observation must run exactly once. Mission acknowledgement confirmation (`:1983`), normalized requester Mission effects (`:5813`) and mission completion observation must see the new full view. Do not retain both old incomplete action observation and duplicate complete ingestion as independent writes.

Refresh call-site checklist for 25.1b:

- `C/gameSession/intents.ts:415` species; `:657` Ancient declaration; `:741` prelude completion; `:1008` generic batch/READY; `:1140,1182` duplicate/accepted build; `:1236` generic ready. Accepted marked views can replace these **post-action** GETs.
- `intents.ts:195` missing-action recovery; `:590,599,611,622,631,637` Ancient uncertainty; `:671` pre-submit Carrier freshness; `:1038` ambiguous build commitment; prelude failure refreshes and remaining context recovery stay reads. They are not post-success savings.
- `C/useGameSession.ts:1983` mission ACK; `:2120` accepted hold; `:2185` accepted menu action can use complete views. Keep `:2058,2070,2125,2167,2179,2189` rejection/failure recovery and `:7585` uncertain build reconciliation.
- Refresh recursion at `:1861,1891` is GET/resume recovery, not a successful action refresh. Chat `:7792` is a chat GET and remains. Additional preview stale-context recovery is advisory and should not be removed mechanically.

Options: shared cross-source revision acceptance (recommended) or keep action views advisory and retain GET (safe but no TS6 saving). Risks: stale poll overwrite, hidden viewer crossover, double health/streak observation, Mission gate stranded without confirmation. Saving: enables TS6, no independent figure. Guest impact: keep session/resume/uncertain-action recovery fully available. Pass: 25.1b; cover old GET→new action, old action→new GET, later-started stale GET, equal revisions/clock, game/account switch and intent→poll health deduplication in tests.

### 5.3 TS8 — Reveal hold and minimum presentation

`S/engine/phase/onEnterPhase.ts:436` applies Reveal powers, Ancient energy preparation and public forecast, captures Simulacrum reveal fleets, and creates a real `battle.reveal` hold once per turn for 25 ms (`:72,465`). Bots settle inside the request (`intent_routes.ts:587`); they do not require a browser to read the state. Continuation checks the server hold deadline, removes it and advances through normal entry logic (`engine/intent/IntentReducer.ts:2465`). Hold expiry itself performs no asynchronous write or automatic GET phase advance.

Observed Reveal lets the board publish opponent new builds before damage/removal, start ship entry/public activation cues, and show two-sided build/estimate information in This Turn. Later charge declaration creates its own snapshot (`onEnterPhase.ts:485`); do not fold declarations back into a hidden Drawing projection. Archive finalization is based on engine events, not the client having watched Reveal. Reveal blur is less strict than the brief suggests: the client pulse triggers on the first **any battle phase** of a turn (`C/useGameSession.ts:5820`), not exclusively `battle.reveal`. Jumping directly to next Drawing can still miss it and newly entered/destroyed opponents entirely.

The continuation scheduler uses a hold signature, one in-flight/completed identity, and `max(0, holdUntilMs-Date.now()+50)` (`useEndOfTurnPresentation.ts:1232`). Usually the network has already consumed that deadline, but locally it is not literally an unconditional zero wait. Both multiplayer clients may continue; spectators cannot (`useGameSession.ts:2044`). A slow spectator or peer can miss the hold today; it is not a barrier acknowledged by every viewer.

Options: send CONTINUE from the current thin BUILD reply without ingesting/rendering a full view; ingest the shared full BUILD view then schedule continuation; or skip the server hold for computer games. Recommend **the second**, and reject skipping the server hold in Phase 25. It preserves the visibility snapshot, engine order, bot path and future declaration boundaries while removing the GET. Directly continuing a thin reply can run before a complete board/cue view exists; skipping merges Reveal and later resolution into one response and loses intermediate fleets/captures even though some events remain. Combining bot/reveal/resolution also raises per-request CPU work and changes the four-to-two objective into a broader server progression change.

Minimum reveal time is a **client presentation** choice. If approved, capture a viewer-safe Reveal frame keyed by game+turn, start a monotonic local timer when that frame is actually presented, and hold local continuation until both the server deadline and profile minimum are eligible. In multiplayer/spectator views the peer may already have progressed: accept new canonical state immediately but retain only the bounded captured presentation, block stale choices, and never manufacture a server phase. Clear timers on game change/reconnect/finish. Ship animation durations remain unchanged. Measure readability after 25.1a before selecting values for both profiles (O1); no arbitrary minimum is introduced by this report.

Saving: retains TS6's GET reduction; skipping the remaining continuation could save another ~0.3 s pinned request but is **not recommended**. A minimum adds `max(0, chosen minimum minus already visible reveal time)`, possibly masking part of networking savings. Guest impact: preserve a comprehensible opponent reveal without new inputs. Pass: keep barrier in 25.1b; profile/dwell implementation and tuning in 25.2/25.5.

## 6. Offline timing, response size and CPU (Q4; TS12)

The temporary `.phase25_turn_speed_bench.ts` loaded fixture/helper definitions from the existing tests without executing their Deno.test bodies; it rewrote relative imports to file URLs in transient data modules. Production modules and tests were not changed. Hono `app.request` ran in process, persistence/session adapters were synthetic, no network permission was granted, and global fetch threw on any unexpected HTTP. ACCOUNTS_MODE was off. Fixtures were the eight-ship/27-ship Phase 18 states in `S/tests/routes/current_turn_projection_performance_test.ts:22`, its accepted Ancient declaration (`:395`), and the build/Carrier bot fixtures in `intent_persistence_concurrency_test.ts:123` and `tests/engine/bot/drawingPreludeBotRunner_test.ts:12`.

Each case had 25 warm-ups followed by 200 serial samples on Windows, Deno 2.7.14 / V8 14.7.173.20-rusty / TypeScript 5.9.2. Samples use performance.now(), consume the serialized response body, and exclude in-memory load-clone time from the reported view-only estimate. That estimate still includes route dispatch/maintenance/response consumption; it is a conservative local proxy for extraction cost, not a direct benchmark of code that has not been implemented. Bot cases reset canonical state each sample and verified a bot BUILD_SUBMITTED event and zero history loads. No client/server/network latency was emulated in this pass.

| Full GET fixture / viewer | Total median / p95 ms | View excluding load median / p95 ms | View range ms | JSON bytes |
| --- | --- | --- | --- | --- |
| 8 ships, Drawing, p1 | 0.837 / 1.167 | 0.804 / 1.137 | 0.635–1.744 | 6,494 |
| 8 ships, Drawing, p2 | 0.731 / 1.018 | 0.700 / 0.988 | 0.591–2.621 | 6,494 |
| 8 ships, Drawing, spectator | 0.699 / 0.911 | 0.666 / 0.873 | 0.550–1.115 | 6,054 |
| 8 ships, Reveal, p1 | 0.590 / 0.829 | 0.559 / 0.798 | 0.479–1.252 | 6,153 |
| 8 ships, Reveal, p2 Ancient private pair | 1.011 / 1.360 | 0.978 / 1.322 | 0.793–1.686 | 7,008 |
| 8 ships, Reveal, spectator | 0.547 / 0.763 | 0.518 / 0.734 | 0.449–1.748 | 5,960 |
| 27 ships, Drawing, p1 | 1.157 / 1.414 | 1.109 / 1.365 | 0.953–1.589 | 9,533 |
| 27 ships, Drawing, p2 | 1.101 / 1.466 | 1.048 / 1.402 | 0.925–1.724 | 9,533 |
| 27 ships, Drawing, spectator | 1.081 / 1.391 | 1.030 / 1.345 | 0.905–3.257 | 9,093 |
| 27 ships, Reveal, p1 | 0.909 / 1.219 | 0.857 / 1.169 | 0.756–1.691 | 9,328 |
| 27 ships, Reveal, p2 Ancient private pair | 1.464 / 1.810 | 1.412 / 1.733 | 1.296–2.454 | 10,804 |
| 27 ships, Reveal, spectator | 0.928 / 1.242 | 0.874 / 1.176 | 0.753–2.319 | 9,135 |
| 8 ships, accepted Ancient charge, p2 | 9.062 / 28.444 | 8.835 / 27.989 | 4.152–37.708 | 7,255 |

The accepted-charge estimator component was 7.214 ms median / 23.143 ms p95, versus 1.116 / 1.372 ms for complex revealed Ancient data. These are fixture- and process-specific results with GC/scheduler variation, not a universal per-builder cost.

| Bot BUILD_SUBMIT followed by independent view of committed state | Action median / p95 ms | Added view median / p95 ms | Combined median / p95 ms | Combined range ms |
| --- | --- | --- | --- | --- |
| Empty-fleet Human bot | 2.109 / 6.756 | 2.688 / 9.958 | 5.034 / 16.399 | 1.936–27.723 |
| Carrier Human bot, including prelude/build | 1.903 / 7.618 | 1.896 / 7.671 | 3.938 / 13.989 | 2.472–46.695 |

The combined metric adds action route elapsed time and the load-excluded GET time on the same sample. It does not claim the new reply integration is built, include account-on work, or cover the largest legal late-game bot state. A first harness attempt used an incomplete generic Charge snapshot and correctly got CHARGE_DECLARATION_LEGALITY_SNAPSHOT_MISSING; it was discarded in favour of the existing complete accepted-declaration fixture. Only successful final samples above are reported. The temporary harness was deleted after measurement.

Response-size comparison from the same bot samples (UTF-8 serialized JSON, no gzip/HTTP headers):

| Fixture | Current action | Separate GET | Current pair | Hypothetical envelope replacing `state` with full view | Reduction |
| --- | --- | --- | --- | --- | --- |
| Empty bot | 2,514 B | 5,444 B | 7,958 B | 6,373 B | 1,585 B, ~20% |
| Carrier bot | 2,714 B | 5,801 B | 8,515 B | 6,545 B | 1,970 B, ~23% |

Thus the action reply grows ~3.8 KB, but replacing its state rather than adding a second state removes duplicated canonical JSON across the old POST+GET pair. New full-view marker bytes are not included. Over 30 similar eliminated action/GET pairs in 15 turns, extrapolated payload savings would be ~47.6–59.1 KB. These examples measured BUILD replies only; CONTINUE and later fleets have different payloads, so this is an illustrative range, not measured game egress. Compression, protocol overhead and actual egress accounting need live measurement.

**TS12 — CPU interpretation and recommendation.** The [current Supabase limits page](https://supabase.com/docs/guides/functions/limits) describes 2 s active CPU per worker; [its linked limit troubleshooting page](https://supabase.com/kb/troubleshooting/edge-function-limits) specifies accumulated per-isolate CPU and retiring workers. This contradicts the brief's simple per-request formulation. Treat the supplied 772 ms maximum as historical owner evidence, not proof of a fixed 1,228 ms reserve for every future request. Extra projection can also reduce worker lifetime/cache reuse even when a single request is small.

Options: retain current transport; add the shared builder with hosted checks; or infer hosted safety directly from local timing. Recommend the second and reject the third. The local p95 added bot views are ~8–10 ms and the Charge view ~28 ms, so no local CPU-sized obstacle was found; asymptotic fleet/estimator work and hosted variation remain. Keep bot caps, avoid computing the full view twice, measure the actual combined deployed BUILD and complex charge paths, and compare CPU/worker churn before wider tuning. Guest impact: faster state arrival without more guest interaction; preserve post-commit success if projection fails. Pass: 25.1b gate; no hosted measurements performed here.

## 7. Polling recommendations and costs (Q6; TS9–TS10)

**TS9 — Computer games.** Bots run within the player's accepted intent, with no background bot job (`S/routes/intent_routes.ts:587`; `tests/routes/bot_game_state_read_only_test.ts`). GETs do not advance a hold when its deadline passes. Dice/prelude automatic work occurs inside engine transitions. Therefore an untimed solitary computer player's next gameplay phase does not need discovery by 2 s polling after each own action has a full view.

Computer games nevertheless have chat: the hook is unconditional on controllers (`C/useGameSession.ts:1663`) and the server chat route has no computer exclusion (`intent_routes.ts:853`). Bots do not independently chat, but spectator join/leave and system/rematch entries can exist. Joining/leaving spectators changes participant state and appends chat (`game_routes.ts:1931,2217,2294`); another client using the same session/game can also act. Timed games have clock timeout maintenance, detected on reads/intents; there is no autonomous scheduler that commits at the wall-clock deadline. A timely read remains needed to show the finished result without a click. Account expiry/revocation checks and foreground resume are also reasons not to remove all reads indiscriminately.

Options: drop all computer state/chat polls; retain current cadence; or reduce untimed computer background reads after shared action views exist. Recommend **15 s head polling with no unchanged safety full GET in active untimed computer games**, retaining changed-head full reads, initial/foreground/recovery reads and failure backoff. Keep timed computer head cadence at 2 s until timeout UX is deliberately changed. Reduce computer chat to 15 s baseline, keep immediate post-send fetch/burst if a conversation is actually active, and preserve hidden untimed suspension. Do not silently eliminate chat or spectator presence.

At 450 s nominal scheduling, untimed heads drop ~212→30, saving ~182; baseline chat ~90→30, saving ~60; unchanged safety refreshes save 0–30. Total **~242–272** calls saved, plus TS6's separate 30 if implemented. Real RTT reduces both baseline/new rates and therefore savings. Timed computer games save only the chat portion under this recommendation. Risks: passive participant/chat changes become up to ~15 s late; disabling all polls would strand timeout/presence updates. Guest impact: largest quota reduction is in the guest computer experience, with unchanged click-driven responsiveness. Owner should accept the passive delay before the 25.1c brief.

**TS10 — Multiplayer waiting.** Existing flow is head → full GET when revision/phase/turn/status differs; an unchanged head updates clock transport data but does not replace the authoritative board (`useNetworkingEffects.ts:700`). Faster heads do not remove the sequential GET. Detection-to-board latency includes residual timer, head RTT and full-GET RTT, plus any reveal continuation; 2.25 s is not the entire wait.

Options: retain 2 s; use 750 ms only in active multiplayer Drawing while this player is authoritatively READY and the opponent is not; or speed all clients/spectators. Recommend the narrow 750 ms option **only if owner timing warrants the quota tradeoff**, retaining 0–250 ms jitter, no overlap, idle/hidden policy, existing error backoff and immediate return to baseline when waiting ends. No Realtime/push.

With negligible RTT, mean cycle shrinks 2.125→0.875 s: residual scheduling mean 1.063→0.438 s (~0.625 s saved), maximum timer gap 2.25→1.0 s (~1.25 s saved). Under the pinned ~0.266 s head plus full GET model, approximate mean discovery-to-board becomes 1.59→0.97 s before other work. Actual fixed-delay-after-completion loops change both estimates. For cumulative waiting W seconds, added heads are approximately `W*(1/0.875 - 1/2.125)`; W=150 s (10 s on each of 15 turns) gives **~101 additional calls** for the client that waits every turn. Sum actual waiting intervals across both players; do not charge both for the same waiting period by default. Risk: unnecessary invocation growth if eligibility flickers or timer effects restart repeatedly. Guest impact: quicker multiplayer response, no setup friction. Pass: optional Client/UI part of 25.1c; computer polling savings can subsidize this budget but are not proof of net monthly capacity.

## 8. Clock allowance proposal (Q7; TS11)

### 8.1 Current charging and start boundaries

`S/engine/clock/clock.ts:187` charges non-ready players from shared lastUpdateAtMs. Mission intro and matchup intro pause clocks (`:135`); untimed games have no clock object. At the earliest running-player timeout it truncates accrual to the terminal instant and decides win/draw (`:247`), with increment applied once per new turn (`:370`). `advancePhase.ts:330` bumps the turn, resets turn scratch/readiness and applies increment. It receives nowMs and emits a finalized-turn event with atMs, but there is **no dedicated persisted turn-start/allowance field**. lastUpdateAtMs is an accrual anchor, not a durable turn-start record. Existing timeouts are finalized by GET/head fallback CAS or intent handling, not a continuously running server timer.

The client clock hook anchors only from accepted raw full state and extrapolates once per second unless finished/not-live/ready (`C/gameSession/clienteffects/useClockPresentation.ts:38,68`). It does not currently stop extrapolating for a per-player presentation allowance. Compact heads accrue from persisted clock data (`S/routes/game_state_head.ts:348,386`); updating only clock.ts or only the full view would leave head timeout prediction/display inconsistent.

### 8.2 Proposed server and client contract

**TS11 recommendation:** server-defined, bounded per-player charge-start timestamps at turn release, rather than a client-controlled “presentation finished” acknowledgement. Illustrative Normal=4,000 ms and Fast=1,400 ms remain tuning values, not constants approved by 25.0.

- Add validated optional mode metadata to the ordinary `/intent` request envelope (proposed `presentationMode: 'normal' | 'fast'`), preserving every gameplay intent's meaning. Persist each human's latest declared preference in server clock/session game metadata. Seed Normal for missing declarations; spectators cannot declare a player mode and bots receive no human presentation grace.
- Declare on species confirmation and accepted player actions, including BUILD, choice/charge and hold continuation. At a new-turn release, latch each player's mode, turn identity, authoritative turnStartedAtMs and chargeStartsAtMs. Store them with the same game CAS; never establish them from a later GET. Freeze the allowance for that turn so repeated requests/toggles cannot renew it.
- Recommended economical declaration policy is piggybacking existing actions and returning the **latched mode** with the allowance. A timed client must present that release with the matching mode, not an unacknowledged late local preference. A toggle after the player's last request can be deferred until the first release with an acknowledged declaration. If immediate toggles while READY/waiting are mandatory, brief an explicit metadata-only declaration operation instead; it adds one request per change and needs CAS/order handling. This timing decision requires Judd's agreement before 25.4 because roadmap D15 currently captures the local profile at release.
- Set `chargeStartsAtMs[player] = turnStartedAtMs + presentationMs[latchedMode] + networkMargin[playerLatencyBand,deliveryClass]`. Cap the **presentation component** at Normal. Also cap total grace to Normal plus the server-defined maximum margin; do not let client-supplied duration/network measurements extend it without bounds. Delivery class distinguishes last submitter/own-action delivery from waiting multiplayer player, from authoritative request/last-ready identity; latency bands address distance as explained in §8.3. The waiting class needs a larger margin. No live state-arrival acknowledgement or new per-turn request is required by this default.
- Use server turn release as origin because it is durable and not under client control. A client-receipt origin would cover variable lag more exactly but requires a server-verifiable bound/acknowledgement and permits intentionally delayed receipts. Recommend fixed server-defined, bounded margins calibrated after 25.1 by delivery class and player latency band, then latched for the turn. Use the same network margin for both modes within each class/band so the intended difference remains presentation duration only. A single worldwide fallback is protective but not exactly fair to nearby players (§8.3).
- Accrue each player's chargeable overlap after its own chargeStartsAtMs. Earliest timeout calculation must compare actual absolute deadlines for players with different grace ends; reusing the current common elapsed/minimum-remaining calculation would be wrong. Preserve once-only increment, terminal result rules and readiness behaviour. No timeout may arise solely from elapsed allowance, and an already terminal state cannot be revived by mode metadata.
- Project turn identity, latched mode and each player's charge-start boundary in full/reply/head clock views. Client extrapolation stays flat before the boundary, then subtracts chargeable time; clock display visibly pauses. Head prediction must use identical accrual, not a separate approximate formula. Keep the clock as a presentation projection, never client authority.
- Reconnects receive the existing latch/deadline: no new grace and no timer reset. Finished/untimed games do not accrue allowances. Spectators observe player clocks and can choose their own presentation profile without affecting clocks. Bot work/readiness stays unchanged. Setup/mission gating retains its own pause, with first-turn grace established when gameplay is actually released, not consumed behind a Mission intro. Missing legacy metadata defaults to current behaviour for that already-running turn, never invents retroactive grace.

Options: fixed server grace (recommended), trusted client finish/receipt acknowledgements (rejected without bounds), or a single Normal allowance for everyone (simpler but grants Fast users ~2.6 s additional available thinking time). Risks: mode declaration/presentation mismatch, unequal network delivery, repeated grace, head/full divergence and timeout errors. A fixed margin cannot guarantee fairness for arbitrary network stalls; report the residual uncertainty rather than promising exact zero loss. Owner accepts the stated modified-client risk of claiming Normal while rendering Fast; the presentation cap bounds that advantage.

Expected effect: ~4.0 s Normal / ~1.4 s Fast per release plus the chosen delivery margin uncharged, with no network latency saving. Fifteen affected releases would be ~60 / ~21 s of grace before margins, not necessarily 15 transitions in every game's lifecycle. Guest impact: mode travels with ordinary requests, default Normal, no account needed and no per-turn acknowledgement friction. Pass: 25.4 Mixed, after presentation timing is tuned. Clarify roadmap D2's “server sees nothing different”: rules/outcomes stay identical, but clock fairness necessarily uses mode metadata under D6/§7. Do not implement mode or clock changes in 25.1.

### 8.3 Distant-player network fairness

Compensate the lag **after the server releases the new turn until that player's presentation can start**, not the entire READY → Turn Resolution duration in §3.2. Requests completed before canonical turn release must not become extra thinking-time allowance. Fast and Normal players at the same latency/delivery class receive identical network compensation; their presentation components differ by the actual profile duration.

Using §3.2's pinned RTT assumptions, the distance-sensitive components are:

| Player region | Direct action-reply return leg, approximated by half client RTT | Waiting player's fresh head + full GET, before polling/render/jitter allowance |
| --- | --- | --- |
| US East | 0.010 s | 0.100 s |
| US West | 0.035 s | 0.200 s |
| Europe | 0.045 s | 0.240 s |
| Asia example | 0.090 s | 0.420 s |
| Australia | 0.110 s | 0.500 s |

The waiting component is `2×client RTT + 4×0.015 s` for head and full GET database reads. Direct reply is only a return leg because the mutation request has already arrived when the server releases the turn. These figures are not final margins: add measured post-commit archive/projection work, client apply/render time and jitter; add the waiting player's polling-detection budget as well. An older in-flight head may return a stale snapshot and add delay before the next fresh cycle. Measure the complete p95 post-release path rather than calling a 2.25 s timer a universal delivery bound. If 25.1c changes that cadence, recalibrate it before 25.4. The aggregate 0.3 s client term in the turn model is not proof that all of it occurs after server release.

A margin calibrated only to US East would undercompensate the Australian example by about **0.100 s on the direct return leg and 0.400 s on the fresh-head/full path**, before tail/asymmetry differences. Conversely, granting everyone the Australian values gives nearby players those amounts of additional uncharged time. Pinning places everyone's function in us-east-1, so neither function execution region nor an Australian owner's location identifies a particular player's distance.

Recommend **bounded per-player latency bands plus delivery class**, with server-defined values captured at turn release. Calibrate bands from measured request paths across US East/West, Europe and distant clients. Prefer timing of existing requests; if separating network from DB/CPU needs server timing metadata, brief that explicitly in 25.4 rather than assuming it exists now. A client-reported RTT is untrusted: clamp band selection, limit changes, freeze the turn's accepted band and obtain owner agreement to the bounded gaming exposure. Do not add a GeoIP service, account requirement, compulsory latency probe or guest entry step. Reconnect receives the original charge-start boundary, not a fresh slower-band allowance.

Until band assignment and caps are agreed, a conservative worldwide p95 fallback can protect distant players from routine presentation charges, but its nearby-player windfall must be stated and accepted; it does not satisfy exact equal-thinking-time fairness. A bounded estimate cannot cover arbitrary stalls/asymmetric routes while also granting everyone exactly equal usable thinking time. For honest clients, if actual delivery lag is L and allocated network margin is M, premature charging is `max(0, L−M)` and excess grace is `max(0, M−L)`. Per-player bands reduce systematic distance bias; measured tails/caps bound the remaining approximation. This refines TS11 using the regional numbers while retaining server authority, per-mode presentation grace and no per-turn receipt acknowledgement.

## 9. Recommended 25.1 split, allowed files and owner decisions (Q8)

These are proposed later implementation scopes, not permission to edit them in 25.0. Deploy only when nobody is playing; no staged active-game compatibility programme is needed. Each Mixed brief needs explicit approval under AGENTS.md.

| Pass | Type / size | Exact proposed production scope and validation scope | Expected result |
| --- | --- | --- | --- |
| **25.1a — regional requests** | Mixed, small | `src/utils/supabase/runtimeConfig.ts`, `src/utils/sessionManager.ts`, `src/game/client/account/accountStore.ts`, `src/game/client/gameSession/mission/missionProgressRuntime.ts`, `src/App.tsx`, `src/supabase/functions/server/routes/account_routes.ts`; focused existing client account-network/API and server CORS tests, plus one region-adapter test if needed. No account API/schema, SQL, build config or .env edits. Owner supplies build variable outside this pass. | Model pinning saving/turn: US East 0.000 s; US West 0.385 s; Europe 0.695 s; Asia example 1.505 s; Australia 1.475 s. Deploy/measure independently first (O4 recommended yes), including the US/European audience and the US East regression sensitivity in §3.2. |
| **25.1b — shared complete action views** | Mixed, medium | `src/supabase/functions/server/routes/game_routes.ts`, `src/supabase/functions/server/routes/intent_routes.ts`, `src/game/client/useGameSession.ts`, `src/game/client/gameSession/intents.ts`, `src/game/client/gameSession/types.ts`, `src/game/client/gameSession/clienteffects/useNetworkingEffects.ts`, `src/game/client/gameSession/clienteffects/useEndOfTurnPresentation.ts`; existing server privacy/projection/species/Mission/concurrency tests and client health/history/species/Mission/order tests. Keep persistence/engine rules/bot modules unchanged. | Additional model saving/turn after pinning: US East 0.100 s; US West 0.200 s; Europe 0.240 s; Asia example 0.420 s; Australia 0.500 s. Two foreground requests; 30 fewer calls/15 turns everywhere. Combined saving vs today: 0.100/0.585/0.935/1.925/1.975 s in the same regional order. |
| **25.1c — polling** | Client/UI, small; two independently reviewable changes | `src/game/client/useGameSession.ts`, `src/game/client/gameSession/clienteffects/useNetworkingEffects.ts`, `src/game/client/gameSession/clienteffects/useChatPolling.ts`; focused polling scheduling tests. No transport replacement. Untimed throttle policy itself stays unchanged. | Computer background reduction first (~242–272 nominal calls/450 s); optional READY/waiting cadence second (~0.625 s mean timer saving at stated call cost). |
| **Deferred 25.1d candidate** | Server, small for history overlap; medium if session cache added | Only after measured need: `src/supabase/functions/server/index.tsx`, `src/supabase/functions/server/routes/game_routes.ts`, `src/supabase/functions/server/accounts/gameRequestIdentity.ts`, and related existing session/history tests. No SQL. | Typically ~10–15 ms per avoided serial span/cache hit pinned. Do not bundle into 25.1a without evidence. |

The complete-view extraction may move several hundred existing lines within game_routes.ts; approve that bounded extraction in 25.1b rather than treating it as an unrelated rewrite. Keep one view implementation and existing helper ownership. Do not add a new sanitizer or transport layer to avoid the move. Documentation completion records/validation results belong in separately named allowed documentation files in each later brief.

**Decisions needed from Judd before the corresponding implementation brief:**

1. Accept header pinning and build/reload outage recovery (O3), and ship 25.1a independently (O4). Recommended yes to both; reject generic mutation retry fallback.
2. Confirm live forwarding/trust of cf-connecting-ip and record pinned region on normal/account/session traffic. Verify quota/dashboard treatment of OPTIONS against the current docs; keep conservative all-HTTP accounting if uncertain.
3. Accept the complete-view envelope/marker and bounded extraction; preserve existing rejected/uncertain read recovery. Shared privacy tests are a release gate.
4. Choose whether Reveal needs a minimum after measuring 25.1a/b (O1); do not omit the persisted computer Reveal barrier. Minimum timing belongs to 25.2/25.5.
5. Accept up to ~15 s passive computer presence/chat delay for polling savings; separately approve or decline the narrow multiplayer waiting cadence and its invocation budget.
6. Defer session caching (recommended), or explicitly accept its stale-session interval after obtaining hit-rate evidence (O2). It need not block other network work.
7. For 25.4, agree mode declaration/latching versus D15, how late toggles while waiting behave, and bounded latency-band/delivery margins after regional timings (§8.3). Agree the trust/cap policy for latency reports or explicitly accept a conservative worldwide fallback's nearby-player windfall. Clarify D2 as unchanged gameplay rather than invisibility of clock metadata.

For 25.2, state can now arrive earlier and twice in quick succession; health capture, This Turn freeze, Reveal dwell and turn-release profile capture must use stable game/turn identity. For 25.4, reduced request RTT and waiting cadence change margins; use final measured values and ensure compact-head timeout logic is included. Neither later pass should reuse the old 2.25 s timer as an end-to-end network guarantee.

## 10. Validation, guest impact and handoff

The software-suite results below are the original 25.0 baseline; they were not rerun for the documentation-only regional follow-up. Follow-up arithmetic and file-format checks are recorded in §11.

| Check | Result |
| --- | --- |
| `deno task check --frozen` | Passed. Existing Deno warnings: allowImportingTsExtensions and allowJs are unsupported/ignored. An initial attempt to add --cached-only was rejected by this Deno check command before checking; rerun above succeeded without lock/config edits. |
| Offline server suite | **989 passed, 16 steps, 0 failed**, 1m13s. Enumerated all `*test.ts` under the server tests, excluding intent_persistence_live_integration_test.ts; used --cached-only --frozen --no-prompt --allow-env --allow-read, no --allow-net or --allow-run. PHASE14E0_RUN_LIVE_SUPABASE_INTEGRATION removed from the child command environment. |
| `npm run typecheck` | Passed. |
| `npm run test:client` | **1,673 passed, 7 skipped**, 83 files passed / 1 skipped. EQU_BROWSER_REPLAY removed from the child environment. Supplied brief baseline was 1,658 passed; current checkout has 15 more passing tests, with no tests edited here. |
| `npm run lint` | Passed: **0 errors / 28 warnings**, matching supplied warning baseline. |
| Offline timing harness | Final measurement passed; no network permission or actual HTTP; temporary source deleted. Initial permission/fixture setup failures were corrected in the temporary harness only. |
| `git diff --check` and documentation scope/link review | Passed; no whitespace diagnostics for either new/untracked document in no-index checks, and no trailing whitespace. All relative documentation links resolve. Roadmap body compared against its pre-edit snapshot: only the permitted location correction, Status line and appended record differ. Git reports its existing LF→CRLF normalization advisory. |
| Browser/live | **Not run — the planning assistant measures on the local stack; Judd takes live timings.** |

The only intended persistent outputs are this report, the roadmap's corrected Repository location / extra Status line / appended record, and the two INDEX entries. The roadmap was already untracked at start and is preserved as owner-supplied content. No code/test/config/SQL/environment file was changed, no service started, no deployment/commit/ZIP made. Runtime/fixture caches and temporary command-output logs are not deliverables. Public documentation browsing was limited to authoritative sources and never called the live project.

Guest impact by recommendation is recorded with TS1–TS13 above. The combined recommendation preserves guest entry and account-free play, optimizes the guest computer loop first, retains uncertain-action recovery, and makes clock mode declaration independent of account storage. The principal remaining risks are regional outage, gateway IP forwarding, incomplete viewer projection, cross-source stale state, missed Reveal presentation, quota growth from waiting polls, and bounded rather than exact network compensation. No new restriction is imposed on guests to obtain any speed improvement.

**Owner/planning-assistant handoff:** Judd makes the repository ZIP outside this pass; the planning assistant checks the route map, branch-sensitive DB counts and placement emulation on the local stack. Judd then records x-sb-edge-region, request totals across two computer turns and function execution/CPU/worker logs, including account entry/IP checks. Use both ordinary and optional-phase turns, a waiting multiplayer player and spectator. Compare initial/cold and warm permissions; count successful/rejected/retried requests separately. Confirm shared-view privacy and clock semantics before briefing 25.1b/25.4. Only then agree the next implementation scope.

## 11. Regional follow-up record — 12 December 2026

Only this report changed in the follow-up. Added the worldwide/mostly-US-and-Europe audience, regional RTT assumptions and turn-time arithmetic, Judd's Australian live reference, region-specific finding/pass savings and distance-sensitive clock compensation. Corrected the steady-state archive-checkpoint count on the evidence above. Region pinning followed by shared full replies remains recommended; no production or test behaviour changed.

Validation: recomputed every regional result from the stated equation, the 13→9 and 12→8 call branches, the sensitivity example and 15-turn totals; checked documentation links, whitespace and the final diff. No software suites, Vite/browser/live run, deployment, configuration change or commit was needed for this text-only follow-up.

Line endings were counted directly from file bytes before and after editing (not inferred from Git's autocrlf advisory). All three files are UTF-8 without BOM; zero CRLF pairs and zero bare CR before and after. The unchanged roadmap and INDEX also retain their original byte hashes for this follow-up.

| File | Before follow-up | After follow-up | Follow-up change |
| --- | --- | --- | --- |
| `Phase 25 Addendum - Turn Speed Investigation.md` | LF only | LF only | Report text updated |
| `Phase 25 Fast Mode.md` | LF only | LF only | None; byte-identical |
| `src/documentation/INDEX.md` | LF only | LF only | None; byte-identical |
