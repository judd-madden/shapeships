# Polling, Performance & Scaling Notes

> **Status:** Informational / non-normative
>
> Canonical architecture rules live in:
> - [../contracts/canonical-handoff.md](../contracts/canonical-handoff.md)
> - [../contracts/code-ownership-map.md](../contracts/code-ownership-map.md)

This document describes the current polling-based runtime posture as implemented in the repo today. It is not the source of truth for gameplay architecture.

## Purpose

This file exists to:
- describe the current read and refresh seams in the client runtime
- capture the practical trade-offs of the current polling posture
- provide a factual baseline for future infrastructure discussions

## Function region

The database is in Ohio (`us-east-2`). Hosted game-function requests use one shared fetch adapter to send `x-region: us-east-1`, the nearest pinnable region, reducing the distance covered by sequential database calls. Local, loopback, LAN and other non-`*.supabase.co` targets are never pinned.

`VITE_GAME_FUNCTION_REGION` is a build-time override: unset or empty uses `us-east-1`, a region-shaped code overrides it, and case-insensitive `none` disables pinning. Invalid syntax disables pinning and warns once in DEV only. Use only codes from [Supabase's regional-invocation list](https://supabase.com/docs/guides/functions/regional-invocation); **`us-east-2` (Ohio) is not pinnable**. The syntax check is not an availability check. Supabase does not document what an unsupported code does: use `none` to disable pinning, never an arbitrary code.

Confirm actual execution in browser DevTools using the response header `x-sb-edge-region` on session, game and account requests. There is no automatic failover. To disable, set `VITE_GAME_FUNCTION_REGION=none` in `.env.production.local`, rebuild and upload the client; already-open tabs need a reload.

Deploy the function **before** the client, so global CORS permits `x-region` before browsers send it. The CORS cache allowance stays at 600 seconds. Browser-generated preflights list the header name without its routing value; their regional placement is not documented by Supabase and remains an owner check. [Preflight OPTIONS requests are not billed](https://supabase.com/docs/guides/platform/manage-your-usage/edge-function-invocations).

## Current runtime seams

The current client runtime is centered on `src/game/client/useGameSession.ts` and extracted helper hooks under `src/game/client/gameSession/clienteffects/`.

The main live-read surfaces currently in use are:
- full authoritative reads from `/game-state/:gameId`
- lightweight head reads from `/game-state-head/:gameId`
- separate chat polling from `/chat-state/:gameId`
- separate battle-log history fetches from `/game-history/:gameId`

These seams are split on purpose in the current codebase:
- `useNetworkingEffects.ts` owns auto-join and live game-state polling behavior
- `useChatPolling.ts` owns separate chat polling and burst behavior
- `useGameSession.ts` triggers battle-log history fetches when a game loads, when the turn changes, and when a game finishes

## Accepted action replies (Phase 25.1b)

The client requests responseView: 'full-v1' on intent envelopes. Accepted state-bearing replies use the same viewer-aware builder as /game-state and carry stateViewVersion: 1. A steady computer turn therefore drops from four foreground requests (BUILD, GET, CONTINUE, GET) to two (BUILD, CONTINUE); the BUILD view supplies Reveal to the existing hold scheduler.

Marked views enter the same authoritative acceptance seam as GETs. A newer revision applies; an equal revision applies only for a newer timed clock observation. Equal/older marked replies already covered by current state count as reconciled without a GET. Applied views update the accepted fingerprint and full-sync time, so unchanged heads add no redundant read. GET sequence admission and resume/recovery remain.

Unmarked, malformed or uncertain replies fall back to existing reads. Older clients retain thin replies, and older servers ignore the opt-in, making either deploy order compatible; function first is preferred. Rejected intents and chat ACTION/message replies remain thin. Chat, initial/resume, pre-submit Carrier freshness, preview recovery and other non-success reads remain separate. No guest entry or account requirement is added.

## Game-state polling posture

Current repo posture:
- full `/game-state` views, including opted-in accepted action replies, supply authoritative board state
- `/game-state-head` is used as a lighter snapshot for change detection and clock data
- when the head snapshot changes or finishes, the runtime falls back to a full `/game-state` fetch; active polling also has a 15-second unchanged-head safety refresh, except for untimed computer players
- accepted state-bearing actions reconcile immediately through marked replies or fallback reads

The polling code currently distinguishes between more active polling and slower untimed-idle polling. This is implemented in the runtime today, but it is still a pragmatic transport posture rather than a finalized scaling design.

For the human player of a computer game (`bot` controller present and confirmed role `player`):

| Background read | Untimed computer player | Timed computer player | Multiplayer, spectators and unknown role |
|---|---|---|---|
| Head, active / idle | 15 s / 15 s | 2 s / 2 s | Existing 2 s active; untimed idle 12 s |
| Unchanged-head safety full read | Disabled | Existing active 15 s safety window | Unchanged |
| Chat baseline, active / idle | 15 s / 15 s | 15 s / 15 s | Existing 5 s baseline; untimed idle 12 s |

Head timers retain 0–250 ms jitter. Hidden untimed suspension, initial loading, immediate foreground/resume behavior, changed/finished/malformed-head full reads, failure backoff, `Retry-After` and post-game head stopping are unchanged. The real authoritative untimed flag is passed directly to both hooks, without a startup override.

Bots run inside the player's accepted intent, and successful own actions reconcile immediately through full replies or fallback reads. To preserve recovery when a foreground full read fails, the untimed computer player's pending healthy 15-second head timer can be brought forward once to 2 seconds plus jitter (at most 2.25 seconds). This does not overlap a background poll, postpone an already-near timer, restart stopped/hidden polling, or bypass backoff/`Retry-After`. A successful poll returns to 15 seconds; failed polls keep existing backoff. This is a dispatch bound, not a guarantee of completed board recovery within 2.25 seconds.

Eligible computer players also reconcile failed or rejected species and READY/choice operations with one foreground read where the flow would otherwise return without refreshing. This includes lost/unreadable replies, `ok: false` and HTTP 4xx other than 429. Existing 429 behavior, pre-request guards, caller-owned uncertain BUILD recovery and mutation retry rules are preserved. Spectators and multiplayer retain their existing polling and recovery behavior. Passive spectator/presence/chat changes can take approximately 15 seconds to be discovered, plus request time.

## Chat and history reads

Chat is not bundled into the main game-state polling loop. The current runtime polls chat separately, including a short burst window after new chat activity.

Computer players use the 15-second baseline above in both timed and untimed games. The immediate post-send fetch and 800 ms polling during a 15-second burst window remain available after an own send or a newly discovered tail. The untimed idle throttle takes precedence over bursts: 15 seconds for eligible computer players, and the existing 12 seconds for other viewers. Hidden untimed chat remains suspended; spectator and multiplayer cadence is unchanged. Post-send rescheduling uses the same computer-aware delay selector as recurring chat polling.

Battle-log history is also kept separate from the main live-state path. The client fetches persisted history through `/game-history/:gameId` when it needs that archive data rather than treating it as part of every polling response.

## Server read behavior

The current server read path in `src/supabase/functions/server/routes/game_routes.ts` uses `prepareGameStateRead(...)` before serving both `/game-state/:gameId` and `/game-state-head/:gameId`.

That read-time maintenance currently includes:
- state revision normalization
- phase-field synchronization
- clock accrual for up-to-date clock views

Since 25.4, timed views, accepted replies and both head builders also carry each player's charge boundary (`chargeStartsAtMsByPlayerId`); no requests were added.

The current implementation is careful not to use GET reads as a place to advance phases. Read maintenance updates presentation-safe derived state, but phase advancement remains elsewhere in the authoritative server flow.

## Why this posture exists

The current system favors:
- simple, inspectable HTTP flows
- clear authority boundaries
- targeted fetch surfaces instead of one oversized response
- correctness and debuggability before transport sophistication

## When to revisit

Revisit this document when:
- polling cadence becomes a user-facing latency problem
- the current split between full, head, chat, and history reads stops being sufficient
- deployment or concurrency patterns change enough to justify a different transport model
