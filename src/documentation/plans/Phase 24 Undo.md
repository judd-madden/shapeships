# Phase 24 — Undo

## Planning baseline

- **Owner:** Judd Madden
- **Prepared:** 7 December 2026
- **Status:** Behaviour agreed (Judd, 7 Dec: Carrier 1a, Evolver 2a, single click 3a). Designs received 7 Dec (desktop and mobile) with gaps, font rule and tooltip direction (§4.5–§4.6). **24.1 approved 7 Dec** (runtime + desktop control). **24.2 plan approved 7 Dec with Q1–Q3; at implementation review Judd changed mobile so Undo replaces the subheading** (§4.5). Defaults to confirm: hidden after READY, touch shows no tooltip, tooltip sizing, stacked-rail fix (§10).
- **Audience:** Codex working in the live Shapeships repository.
- **Repository location:** `src/documentation/plans/Phase 24 Undo.md`
- **Pass type:** Client only. No server, SQL, intent, payload, bot, clock or game-state changes.

> This is the phase roadmap. Each pass is briefed separately; the approved brief may refine it. Server authority is unchanged: Undo discards the player's own uncommitted Drawing draft, which the server has never seen. Implementation records are appended after §10 in the repository copy.

## 1. Scope

**In:** an Undo control for the local player during normal Drawing; one click resets every Drawing action back to the start of Drawing; returned ships reappear in their original board slots; availability rules; the designed desktop and mobile controls; a hover tooltip.

**Out:** Undo in any other phase or stage (species selection, Dice Roll including KNO and Cube, the Carrier CONFIRM step, Reveal, First Strike, Charges, Solar Powers, Turn Resolution); undoing the Carrier choice; step-by-step undo, redo or history; a confirmation step; keyboard shortcuts; server changes; changes to `BUILD_SUBMIT`, the current-turn preview route, bots or the clock; rules or help text.

## 2. How Drawing works today

- Each player's Drawing has stages: **Carrier prelude** (only when the server projects Carrier choices; the player picks Defender / Fighter / Hold and presses **CONFIRM**, sent as `ACTIONS_SUBMIT`; the server spends the charges and makes the ships; Bug Breeder, Queen and Zenith prelude work is automatic) → **normal Drawing** (local draft) → **READY** (`BUILD_SUBMIT`) → submitted / WAITING.
- **The normal Drawing draft exists only in the client** (`useGameSession`): ship counts, build group order, Frigate numbers, Quantum Mystic numbers and Evolver choices. The server receives it only at READY. The damage-estimate preview POST is requester-only and read-only (no writes).
- The baseline is the authoritative fleet and build economy, which already include dice, line generation, saved and bonus lines and the prelude results. `evaluateProvisionalBuild` overlays the draft on that baseline: line spend, joining lines, Ship of Legacy's +4 joining lines, Zenith's free Antlion, component reservation (including depleted `X(0)` components), Evolver conversions and the 12-line saved cap.
- Players can only add today: there is no per-ship remove, and Evolver conversions are locked once chosen (the Evolver leaves the choice panel). Undo is the way back for both.
- **Therefore Undo = discard the draft.** No game-state snapshot and no server call are needed. Only the board presentation needs a snapshot (§4.4).

## 3. Locked decisions

| # | Decision |
|---|---|
| D1 | Drawing only: the normal Drawing stage, after any Carrier CONFIRM. Every other phase and stage keeps its exact current flow. |
| D2 | Undo resets everything since the start of normal Drawing: builds, upgrades, Frigate numbers, Quantum Mystic numbers and Evolver conversions, plus everything derived from them (Zenith's Antlion, Ship of Legacy's joining lines, consumed components, saved-line projection). Lines are refunded exactly, including joining lines. Ships consumed into upgrades return (FIG + DEF → FRI → Undo → FIG + DEF). |
| D3 | Carrier (1a): Undo returns to just after CONFIRM. The Carrier choice, its spent charges and the ships it made stay. Depleted Carriers consumed into an Earth Ship or Leviathan this turn return at their post-CONFIRM charge. |
| D4 | Visibility (2a): Undo is available whenever the draft differs from the start of Drawing — any ship built or upgraded, or any Evolver conversion (even with no lines spent). A player who changes nothing never sees it. |
| D5 | Single click (3a): immediate reset, no confirmation, no redo. |
| D6 | Unavailable from the moment READY is clicked (SENDING) onward, and hidden (the designs show no disabled state; owner leaning hidden). Returns if the server rejects the build. Draft edits (builds, Evolver, Frigate and Quantum Mystic numbers) are also refused while READY is sending (24.1 P6). |
| D7 | Client only. Clicking Undo sends nothing. Opponent and spectators receive identical state before and after; clocks, readiness and every other game mechanism are unaffected. |
| D8 | Returned ships reappear in their original board slots. |
| D9 | Players only (never spectators), desktop and mobile, multiplayer and computer games alike. |
| D10 | Deliberately subtle: an underlined text link in the subheading's font beside the phase subheading (§4.5), with a hover tooltip from the existing in-game hover system (§4.6). |

## 4. Behaviour

### 4.1 What Undo resets

| Draft item (`useGameSession`) | After Undo |
|---|---|
| `buildPreviewCounts` / `buildPreviewTurnNumber` and their refs | empty / null |
| `buildGroupOrder` and ref | empty |
| `frigateSelectedTriggers` and its two refs | empty |
| `quantumMysticSelectedNumbers` and its two refs | empty |
| `evolverChoicesByRowId` and ref | Hold for every Evolver able to act (a missing choice already means Hold in the preview and the payload) |
| Drawing action family for this phase instance | cleared (falls back to the first available family) |
| Active action panel | the player's ship catalogue (also for Xenite players whose Evolver panel opened at Drawing start) |

Derived values need no state of their own and follow automatically: Zenith's free Antlion, Ship of Legacy's +4 joining lines, component reservations, saved-line projection and cap, Ancient dormant core energy, the health and damage preview, This Turn and the live log preview.

**Unchanged by Undo:** the Carrier choice, charges and Carrier-made ships; KNO and Cube results; anything from earlier phases or turns; the clock; either player's readiness; everything the opponent and spectators see.

**Invariants (tested, §7):**

- After Undo, `evaluateProvisionalBuild` returns exactly the result for an empty draft.
- After Undo, READY sends the same `BUILD_SUBMIT` payload as a READY with no changes.

### 4.2 Availability

`canUndoActions` is true only when all of these hold:

- the viewer is a participant player and the game is not finished;
- `phaseKey === 'build.drawing'` and the Drawing stage is `normal` (not `prelude`, `blocked` or `submitted`);
- `canEditCurrentDrawingBuild` is true;
- no READY is in flight or settled: `readyUx.sendingNow` is false and `buildSubmissionRuntime` is `idle` (not `submission_pending`, `uncertain`, `accepted` or `accepted_stored`). Note that `canEditCurrentDrawingBuild` stays true while READY is sending, because `buildSubmittedByTurn` is only set after acceptance;
- the dice presentation has settled (`normalDrawingInteractionHeld` false), and neither `resumeSyncLocked` nor `healthResolutionPresentationActive` is set;
- the draft differs from the start: any build count above 0, or any Evolver choice other than Hold.

Consequences: Undo disappears the instant READY is clicked and comes back if the server rejects `BUILD_SUBMIT` (runtime returns to `idle`). The rule lives in the pure helper `src/game/client/gameSession/drawingUndo.ts`.

### 4.3 The Undo action

`actions.onUndoActions` does the following:

1. Re-checks availability at click time from refs and current runtime state, not stale render values. With an empty draft it does nothing.
2. Clears every item in §4.1 in one handler. This is the same set the turn-boundary reset clears, but without touching `committedDrawingProjectionRef` or the submission runtime.
3. Routes the action panel to the player's ship catalogue. An Undo sequence counter in the Drawing route detector skips route generation on that run only.
4. Restores the board presentation snapshot (§4.4).

No network request, no event-tape entry, and no logging of draft contents outside DEV.

**Damage and healing preview after Undo (verified 7 Dec, no change needed; confirmed in the browser after 24.1).**

- **Request at Drawing start.** The preview scheduler (`currentTurnPreview.ts`) keys estimates by identity: game, player, turn, safe context fingerprint, capture identity and the canonical draft fingerprint. An empty-draft candidate exists throughout normal Drawing, so the empty-draft estimate is requested when Drawing starts. The server accepts an empty draft, which is the same as a READY with no builds.
- **Cache hit after Undo.** Undo returns the canonical payload to that empty draft (§4.1 payload invariant). The scheduler then republishes the cached start-of-Drawing estimate immediately, with no new request. This is the existing A → B → A path already used when a Frigate number is changed and changed back. It is covered by `currentTurnPreview_test.ts` ("scheduler reuses cached A after A to B to A").
- **Changed context.** If the safe context changed in between (rare during Drawing), a fresh request runs, and the previous numbers are held briefly, exactly as after any build click.
- **In-flight requests.** A request still in flight for the pre-Undo draft is discarded by the scheduler's generation and epoch fences.
- **One source for every number.** Board damage and healing numbers, health-bar projections and breakdowns all read the same This Turn presentation, which matches the preview by identity and draft fingerprint.
- **Nothing reaches the opponent.** The opponent's estimate of this player is concealed during Drawing and is computed server-side without any draft.

### 4.4 Returned ships keep their slots

**Problem.** `useFleetOrder` is append-only, and `reconcileFleetRenderKeys` matches stacks by member overlap with the previously rendered fleet. A stack that was fully consumed (e.g. the only FIG going into a Frigate) and then returned by Undo would reappear at the end of the row, possibly under a new render key.

**Requirement.** At the first draft change of a Drawing (empty → not empty), snapshot the player's own rendered fleet and its render order. On Undo, restore both, so every returned stack reappears in its original slot under its original render key. The snapshot is keyed by game + participant + turn, survives transient stage changes, and is discarded on identity change and READY acceptance. The opponent fleet is never touched. `useFleetOrder` has a small restore path; the snapshot belongs to the client runtime, not the display layer.

**Animation (default, see O4).** Returned stacks use the existing entry (0 → n) and stack-add motions. Removed ships disappear without an exit animation, since none exists. There is no build sound, so audio is unaffected.

### 4.5 Control (designs, 7 Dec)

The control is the word **Undo**, underlined, in exactly the font the phase subheading uses at each breakpoint. It sits beside the subheading, rendered only while `canUndoActions` is true. Appearing and disappearing should not move READY, the subheading or the board (one accepted exception at 1024–1107, below).

**Desktop (≥768, `BottomActionRail.tsx`; built in 24.1).** Undo is an inline button inside the subheading paragraph, straight after `AnimatedEllipsisText`, with `ml-[16px]`, no whitespace text node and `whitespace-nowrap`. The old placeholder beside READY is gone, and the Ready Wrapper always renders its spacer (130px, 40px at 768–1599), so READY never moves.

- **≥1108:** one line, 16px after "Spend lines to build ships"; rail 66px with or without Undo (measured 1920 / 1600 / 1440 / 1280).
- **1024–1107 (accepted trade-off):** the title already wraps to two lines here, so the Subphase column sets the rail height; Undo wraps as a unit to a second subheading line (indented by its 16px margin) and the rail grows 15px (88 → 103) while Undo is visible. Accepted because the band is narrow and the alternative costs height in every phase.
- **768–1023 (stacked rail; fix in 24.2, default):** pre-existing layout bug. Below `lg` the rail stacks, and the Subphase Info and Misc columns keep `basis-0`, so they collapse to ~1px; the title, subheading and Undo are drawn behind READY, and Undo can't be clicked. Fix: `basis-auto lg:basis-0` and `w-full lg:w-auto` on both columns. Prototype measurement: the rail becomes 129px (from 77) in this band in every phase, the title, subheading and Undo sit above READY, Undo is clickable, and toggling Undo moves nothing. No change at ≥1024.

**Mobile (≤767, `MobileBottomPhase.tsx`; 24.2; owner refinement 7 Dec).** Undo **replaces the subheading** in its own spot while it's available, so the row only ever shows one or the other. The title and subheading layout is unchanged, and nothing sits over the board.

- When `canUndoActions` is true, the right-hand column shows the Undo button instead of the subheading paragraph: the subheading's font and line height (12px regular white, leading 20px), right-aligned, underlined and never truncated (`shrink-0 whitespace-nowrap`). Otherwise the subheading renders exactly as before.
- **24.2 R3:** after READY is clicked, the mobile right-hand slot is blank while normal Drawing is sending, uncertain or locally submitted, including accepted-but-not-yet-authoritative state. An aria-hidden paragraph with the original subheading classes and one non-breaking space preserves the measured line box, title and READY positions at 360 and 412. On rejection, Undo returns for a changed draft or the original text for an empty draft; clicking Undo before READY restores the original text. The submitted stage keeps "Opponent drawing..." and desktop is unchanged.
- Undo sits in normal flow on the row's shared baseline: no absolute positioning, no extra height and no change to READY or the board. (Superseded: the 24.2 plan's Undo-above-the-subheading placement and its Q2 spacing.)

**Both layouts:**

- Undo is a real `<button type="button">`: keyboard focusable, visible focus ring, `cursor-pointer`.
- **Hit area (Q3):** at least 24px tall (the word is already wider than 24px) through an absolutely positioned pseudo-element, with no visual or layout change. Desktop extends 5px above and below (≈30–37 × 25–29px); the button has `z-[1]` so the stacked rail's Ready Wrapper (a later positioned sibling at 768–1023) doesn't cover the lower extension. Mobile extends 4px **downward only**, into the gap above READY (≈28 × 24px).

| Item | Value | Code |
|---|---|---|
| Label | "Undo" | A |
| Font | same as the phase subheading: desktop 16px regular white, 13px at 768–1599; mobile 12px regular white, leading 20px | A (values E) |
| Decoration | underline (`underline decoration-solid [text-underline-position:from-font]`) | E |
| Desktop position | inline after the subheading, 16px gap | A (built) |
| Mobile position | replaces the subheading in its place while Undo is available | A (owner, 7 Dec) |
| Layout shift | none, except +15px at 1024–1107 while Undo is visible | A (24.1 review) |
| Stacked rail 768–1023 | Subphase Info and Misc take their natural height (rail 129px) | P (default) |
| Ready Wrapper | old placeholder removed; spacer always rendered (130 / 40px) | A (built) |
| Hit area | ≥ 24px tall via pseudo-element; desktop 5px above and below (button `z-[1]`), mobile 4px below only | A (Q3) |
| Focus | white `focus-visible` ring | A (built) |
| After READY | hidden | P (owner leaning) |

Codes (Phase 20): **E** existing CSS, **R** raster measurement, **P** proposed, **A** approved, **O** open. Where the designs' raster sizes differ from code, the code sizes and Judd's stated gaps win.

### 4.6 Tooltip

- **System:** reuse the in-game hover system: `HoverPanelFrame`, `useHoverPanelPresence` (80 ms motion) and a portal into `#ship-hover-layer`, present in both layouts. Follow the `TurnPhaseHoverLabel` pattern (text label, viewport-clamped, tail pointing at the anchor). The visual family matches the Claim Name tooltip in `MenuProfileRail.tsx`: grey-90 fill, 1px grey-70 border, radius 10, tail.
  - 24.2 adds a shared `HoverTextLabel` with top and bottom placement; the Turn Phases tooltips keep their own implementation and must look and behave exactly as before.
- **Copy (P):** "Reset your actions from this Drawing phase" (Judd's wording, 7 Dec).
- **Direction:** desktop opens **down** (below the link, over the action panel); mobile layout opens **up** (above the link, over the board). No auto-flip.
- **Triggers:**
  - Shows on mouse or pen hover (`pointerType !== 'touch'`) and on keyboard `:focus-visible`.
  - Hides on pointer leave, blur and Escape, when Undo is clicked, and whenever Undo becomes unavailable (the link unmounts; the exit motion must not leave an orphaned tooltip).
  - Touch taps undo immediately and never show the tooltip (default, see O5).
- **Accessibility:** `role="tooltip"`, `aria-describedby` on the button while the tooltip is shown, `pointer-events: none`.
- **Sizing (default, see O6):** in-game label sizing as the Turn Phases tooltip (16px regular, 12px × 6px padding, `w-max`, max width viewport − 24px).

## 5. Privacy, clock and authority

- Undo is client only; nothing is sent when it is clicked. The game state and revision seen by the opponent and spectators are identical before and after (browser-verified after 24.1: zero requests on Undo, `stateRevision` and stored clocks unchanged, spectator view unchanged).
- After Undo, the preview republishes from cache; a fresh preview POST, when needed, is the same requester-only, read-only call already made after every build click.
- The clock is server-owned and unaffected (timeout = loss; there is no auto-submit). Bot games are unchanged.
- `BUILD_SUBMIT` validation is unchanged; the server still judges the final build.

## 6. Integration points (verify in the live repo; line numbers approximate)

- `src/game/client/useGameSession.ts`: Undo availability, click-time guard, draft reset, submission mirror (`setBuildSubmissionRuntime` wrapper), fleet snapshot capture/restore, route-detector Undo sequence, P6 guards on the four draft-edit handlers.
- `src/game/client/gameSession/drawingUndo.ts`: pure availability, reset, guard and snapshot helpers.
- `src/game/client/gameSession/mapVm.ts`: optional `canUndoActions` input.
- `src/game/client/gameSession/clienteffects/useFleetOrder.ts`: `restoreMyFleetRenderOrder`.
- `src/game/client/gameSession/types.ts`: `BottomActionRailViewModel.canUndoActions`, `GameSessionActions.onUndoActions`.
- `src/game/client/gameSession/phaseLabels.ts`: the normal-Drawing subheading is "Spend lines to build ships" (unchanged).
- Display:
  - `src/game/display/layout/BottomActionRail.tsx` (inline desktop Undo; stacked-rail column bases);
  - `src/game/display/mobile/MobileBottomPhase.tsx` (right column; receives `onUndoActions` from `MobileGameLayout.tsx`);
  - `src/game/display/shared/HoverTextLabel.tsx` (24.2 shared tooltip);
  - `src/components/dev/ActionPanelsGallery.tsx` (NOOP action prop, must keep compiling).
- Hover system: `src/game/display/shared/HoverPanelFrame.tsx`, `useHoverPanelPresence.ts`, `TurnPhasePrimitives.tsx` (`TurnPhaseHoverLabel`, unchanged), `#ship-hover-layer` in `GameScreen.tsx`. Visual reference only: `src/components/shells/menu/MenuProfileRail.tsx` (`RailAction` tooltip).
- Tests: `src/game/client/tests/gameSession/drawingUndo_test.ts`, `drawingUndoFleetOrder_test.ts`; 24.2 placement tests under `src/game/display/tests/`.

## 7. Tests

Pure-logic tests only (no UI or layout tests):

- **Availability table (§4.2):** each stage; sending, uncertain, accepted and rejected runtime; held dice presentation; resume sync; health resolution; finished; spectator; empty draft; Evolver-only draft.
- **Reset invariant (§4.1)** for each scenario, built then reset, equals the empty-draft result (remaining ordinary and joining lines, projected saved lines, fleet preview, eligibility):
  - DEF + FIG → Frigate with joining lines and a chosen number;
  - Ship of Legacy's +4 joining lines spent on an upgrade;
  - Zenith with its free Antlion;
  - Earth Ship consuming a Carrier depleted by the prelude baseline;
  - Evolver → Oxite → Oxite Face;
  - Quantum Mystic with a number;
  - saved-line cap at 12.
- **Payload invariant:** after reset, `makeCanonicalBuildPayload` equals the no-change payload (no builds, no Frigate or Quantum Mystic numbers, every Evolver on Hold). Its draft fingerprint equals the start-of-Drawing fingerprint, which guarantees the preview cache hit (§4.3).
- **Fleet order:** snapshot then restore returns every returned stack to its original index and render key.
- **Action guards:** Undo with an empty draft is a no-op; Undo and draft edits while READY is sending are refused.
- **Tooltip placement:** pure placement maths (top/bottom, measured height, viewport clamp, tail offset).

## 8. Passes

- **24.1 — Runtime and desktop control (Codex, Client/UI). Approved 7 Dec.** §4.1–§4.4, desktop control, P1–P6, tests, INDEX entry and the contract line.
- **24.2 — Mobile control, tooltip and stacked rail (Codex, Client/UI). Plan approved with Q1–Q3.** Mobile control (§4.5), tooltip for both layouts (§4.6), hit areas, the 768–1023 stacked-rail fix, and replacing this roadmap body in the repository copy (keeping the appended records).
- **24.3 — Fixes and records.**
  - Follows Claude's browser run: mobile 360×800, 390×844, 412×915 (Undo replaces the subheading; tap with no tooltip); stacked rail 768 / 900 / 1023; tooltip on desktop and mobile layouts; Turn Phases tooltips unchanged; regression of the 24.1 runs.
  - Then Judd's check (desktop, iPhone, Android).
  - Appends implementation records here.

## 9. Owner checks (desktop and mobile)

1. Change nothing and press READY: no Undo at any point; the turn plays as before.
2. Build DEF + FIG, upgrade to a Frigate and set its number, then Undo: DEF and FIG are back in their original slots, the Frigate and its number panel are gone, and ordinary and joining lines match the start of Drawing.
3. Carrier: CONFIRM a Fighter, build an Earth Ship or Leviathan from depleted Carriers, then Undo: the Carriers (still spent) and components return; the Carrier-made Fighter stays. (Browser-verified with an injected depleted Carrier; the real CONFIRM flow is an owner check.)
4. Xenite: an Evolver conversion alone shows Undo. Evolve, build an Oxite or Asterite Face, then Undo: back to the start.
5. Zenith: build it (Antlion appears), then Undo: both gone.
6. Centaur: build a Ship of Legacy, spend its 4 joining lines, then Undo: lines back exactly.
7. Ancient: build cores and a Quantum Mystic with a number, then Undo: dormant energy display and lines back.
8. Click READY: Undo disappears immediately and never returns that turn; ship clicks during SENDING do nothing.
9. In a second browser as the opponent and as a spectator, Undo is invisible: nothing on their screen changes.
10. In a timed game, Undo changes neither clock.
11. The health and damage preview returns to the start-of-Drawing values.
12. Undo appears in no other phase or stage, including the Carrier CONFIRM step.
13. Computer games behave the same.
14. Appearance:
    - Desktop: Undo sits 16px after "Spend lines to build ships" in the same font, and READY doesn't move when it appears (1024–1107: Undo on a second line, rail +15px).
    - 768–1023: title, subheading and Undo sit above READY and Undo is clickable.
    - Mobile: while Undo is available it replaces "Spend lines to build ships" in the same spot and font; nothing shifts and nothing covers the board.
15. Tooltip: hover shows "Reset your actions from this Drawing phase" (down on desktop, up in the mobile layout); a phone tap undoes without a tooltip; Tab focus shows it; Escape hides it.

## 10. Open items

- **O4** Motion for returned ships (default: existing entry and stack-add).
- **O5** Touch: tap undoes immediately with no tooltip (default). The alternative is long-press to show the tooltip without undoing.
- **O6** Tooltip sizing: in-game label (16px, 12 × 6 padding; default) or the larger Claim Name box (20 × 16 padding).
- **O7** Stacked rail at 768–1023 (default: fix in 24.2, rail 129px in that band in every phase) or leave the existing overlap (Undo unclickable there).
- **Resolved 7 Dec:** O1 copy "Undo"; O2 mobile placement (owner 7 Dec: Undo replaces the subheading); O3 after READY hidden (owner leaning, designs show no disabled state; reopen if a disabled state is wanted); 1024–1107 wrap accepted (24.1 review).
## 24.1 implementation record — 7 December 2026

**Pass:** Client/UI, runtime and desktop control, with owner refinements P1–P6. This record supersedes earlier roadmap descriptions where those refinements differ.

### Files and ownership

- `src/game/client/useGameSession.ts`: Undo availability/reset, synchronous submission mirror, fleet snapshot/restore, sequence-based routing suppression, and sending guards on `onBuildShip`, `onSelectEvolverChoice`, `onSelectFrigateTrigger` and `onSelectQuantumMysticNumber`.
- `src/game/client/gameSession/drawingUndo.ts` (new): deterministic draft/reset/availability helpers, submission mirror/click guard and snapshot copying/retention.
- `src/game/client/gameSession/mapVm.ts`: optional `canUndoActions` input defaulting false. Existing VM/action types and bootstrap fallback are unchanged.
- `src/game/client/gameSession/clienteffects/useFleetOrder.ts`: local-player order restore callback and exported existing pure order derivation.
- `src/game/display/layout/BottomActionRail.tsx`: inline desktop Undo button and unconditional Ready spacer.
- `src/game/client/tests/gameSession/drawingUndo_test.ts`, `drawingUndoFleetOrder_test.ts` (new): pure tests described below.
- `src/documentation/INDEX.md`, `src/documentation/contracts/ServerClientTurnPhaseContract.md` and this document: index, client draft-discard contract and record.

The runtime owns local draft mutation and presentation identity; the rail renders the VM and invokes its callback. No server, SQL, config, mobile, tooltip, intent serializer, provisional evaluator, preview scheduler, animation hook or catalogue eligibility changes.

### Behaviour and refinements

- Undo clears build counts, draft turn, group order, Frigate/Quantum Mystic numbers and both row maps, and Evolver choices (missing means Hold), synchronously in refs and in one React handler. It clears the current Drawing family and pending route request and lands on the player's ship catalogue.
- Availability follows §4.2. The click rechecks committed gate context, current draft/submission refs, resume lock and latest authoritative phase/turn/game/finish/commitment. Missing fleet snapshots never block a reset; slots then use existing append order.
- P3: an Undo state sequence is a route-detector dependency. A last-seen ref skips route generation only on the reset run while all previous-demand refs advance. A DEF-only Undo cannot swallow the next legitimate action route.
- P4: snapshot identity is game + participant + turn. Refresh while normal Drawing is empty, freeze before its first successful build/conversion, and restore original summaries/member IDs/render keys/order. Keep snapshots through transient blocked/resume/stage changes. Discard only on identity change or READY acceptance, including recovered acceptance. Restore only the local fleet's reconciliation input/order; existing preview-to-authoritative handoff remains intact.
- P5: all nine existing submission setter sites, including game and turn resets, use the synchronous mirror wrapper. Their values, call order and timing are unchanged. The wrapper has no additional lifecycle effects.
- P6 / R1 fixed: all four draft-edit handlers refuse edits while the mirror is non-idle or sending is active, including same-tick READY → edit. Rejection → idle and sending clearance re-enable them. Catalogue VM eligibility and the already-snapshotted payload path are unchanged.
- Undo itself sends no request, creates no intent/event entry, changes no readiness or clock and logs no draft. Existing requester-only preview scheduling reacts normally, with cache and stale-response fencing unchanged. Guest play gains only the Undo control.

### Desktop layout reasoning (P2; browser measurement pending)

Keep the full-width subheading paragraph. The button immediately follows `AnimatedEllipsisText` with no whitespace text node, `ml-[16px]`, atomic inline layout and `whitespace-nowrap`. It matches the regular white caption font/normal line-height (16px, or 13px at 768–1599), with underline and white focus-visible ring. Always keep the Ready Wrapper's 130px spacer (40px at 768–1599).

For an ordinary one/two-digit “N lines available” heading without a joining suffix:

| Width | Caption column after padding | Subheading with Undo | Estimated rail height |
|---|---:|---|---:|
| 1024 | 151px | Undo on line 2 | about 104px |
| 1100 | 189px | Undo on line 2 | about 104px |
| 1280 | 279px | one line | 66px |
| 1600 | 295px | one line | 66px |

At 1024/1100, the heading also wraps to two normal 30px text lines: `max(66px, heading height + 3px + caption height)`, roughly `2 × 35px + 3px + 2 × 15px`. Actual font metrics and longer/joining headings can increase the result. At 1280/1600, Ready Wrapper top padding (16px) + READY height (50px) sets 66px. P2 intentionally permits one caption line of narrow-width growth versus no Undo; READY width/padding remain fixed. These are reasoning estimates, not measurements.

### Tests and validation

- Pure availability/reset tests cover all stages, all submission kinds, sending, held dice, resume/health locks, finished/spectator, empty/Hold-only/Evolver-only drafts and repeat-reset refusal.
- Mirror/guard tests retain rendered idle state while the mirror becomes pending, verify click-time refusal and functional updates, and verify rejection/idle plus sending clearance re-enables all four edit families.
- Reset/evaluator/payload/fingerprint invariants cover existing and newly drawn DEF + FIG → FRI with numbers; LEG's four joining lines spent on FUR; ZEN's free ANT; EAR consuming baseline CAR(0) while its prelude FIG stays; EVO + XEN + an existing OXI → OXF; QUA with a number; and the twelve-line saved cap. Every dirty fixture is valid before reset.
- Fleet tests cover complete/partial consumption, original non-seed keys and indices, copied metadata, depleted Carrier restoration, repeat cycles, identity/acceptance invalidation and later authoritative handoff.
- `npm run typecheck`: passed (corrected a widened string literal in a new guard test, then reran successfully).
- `npm run test:client -- --reporter=dot`: 1,649 passed + 7 skipped across 82 passed / 1 skipped test files; includes 37 new passing pure tests in the two new files.
- `npm run lint`: passed, 0 errors / 28 existing warnings; no new warnings.
- `npm run build`: passed; existing large-chunk warning remains. Development gallery compiled unchanged.
- `git diff --check`: passed. The original roadmap was also verified retained byte-for-byte; new files have no trailing whitespace.
- Browser/Vite: Not run — browser/Vite testing handled by user.

### Deviations, risks and owner work

- P1 source confirmed by owner as `C:\Design\Shapeships\shapeships\src\documentation\plans\Phase 24 Undo.md`, the existing repository roadmap. That complete roadmap is retained verbatim and this record appended. There is no separate source/destination version to replace or compare, so no original roadmap edits were dropped or separately merged.
- Existing mixed line endings in `useGameSession.ts` and `mapVm.ts` are preserved; no whole-file normalization.
- Accepted animation batching edge: manual stack-add suppression can survive a batch with no visible count increase and later match a returned-stack increase. Recorded only; `useFleetAnimTokens` is unchanged.
- Owner/browser review remains for rail height/wrapping, opponent/spectator isolation, clocks, rejection, in-flight preview Undo, and the specified desktop widths. Mobile, tooltip and hit-area work remain for 24.2.
- No commit or ZIP created.

## 24.2 implementation record — 7 December 2026

**Pass:** Client/UI, display only, following the approved plan and Q1–Q3. Runtime, VM, networking, server, configuration, board layout, READY styles and Turn Phases tooltips are unchanged.

### Files and behaviour

- `src/game/display/mobile/MobileBottomPhase.tsx`: required Undo callback and conditional control in a `relative z-20` wrapper outside the truncating subheading. The existing paragraphs retain their classes and shared baseline; Undo is out of flow.
- `src/game/display/mobile/MobileGameLayout.tsx`: passes `mobileActions.onUndoActions` only.
- `src/game/display/layout/BottomActionRail.tsx`: shared tooltip and desktop hit extension; both side columns gain `basis-auto lg:basis-0` and `w-full lg:w-auto`. Misc keeps its 10px top padding. Desktop Undo remains inline with its existing 16px margin and no whitespace text node.
- `src/game/display/shared/HoverTextLabel.tsx` (new): shared trigger/label without a DOM wrapper, plus a pure placement helper.
- `src/game/display/tests/hoverTextLabelPlacement_test.ts` (new): nine pure placement cases.
- This roadmap: Q1 body copied verbatim; the complete existing 24.1 record and subsequent original content retained byte-for-byte. Superseded old-body material includes baseline-row restructuring instructions, no-op/approximate-line integration notes, the 225ms preview summary and the historical sending-click report request; none was manually merged into the supplied body.

### Position, hit areas and tooltip

- Q2: mobile Undo uses 12px regular white text, 20px leading, `right-0` and `bottom: calc(100% - 4px)`. Given a subheading box at 483–503px, Undo's box is 467–487px: 16px top-to-top with 4px box overlap. Q3 extends its hit area downward only to 491px, giving approximately 28 × 24px and retaining about 2px clearance above a fleet ending at 465px. These are reasoning estimates, not new browser measurements.
- Desktop hit area extends 5px above and below, with no horizontal extension: approximately 30–37 × 25–29px. Neither layout adds padding or line-box height. Production CSS was checked for the mobile calc and both pseudo-element extensions.
- Tooltip copy is "Reset your actions from this Drawing phase". It uses `HoverPanelFrame`, the existing 80ms presence/motion and `#ship-hover-layer`; 16px regular text, 12 × 6px padding and viewport-minus-24px maximum width. Placement is fixed below on desktop and above on mobile, using measured height, 12px viewport margins, the existing 8px gap plus tail allowance, and a clamped tail offset.
- Mouse/pen hover and focus-visible open it. Pointer leave, blur, document-level Escape and click capture dismiss it. Touch pointer-down suppresses touch-generated focus; tapping runs Undo without a tooltip. Conditional control unmount removes the portal and cleans up pending motion. The label is non-interactive, has `role="tooltip"`, and supplies `aria-describedby` only while rendered and positioned.

### Stacked rail reasoning

At 768 / 900 / 1023, the expected ordinary one-line, no-spectator height is approximately 129px: 35px title + 3px gap + 15px caption + 66px Ready Wrapper + 10px Misc. Spectator text adds its normal height. At ≥1024 the existing geometry remains, including the accepted 88 → 103px caption-wrap change at 1024–1107. These are reasoning estimates using the owner's prototype baseline.

### Validation, guest impact and risks

- `npm run typecheck`: passed.
- `npm run test:client`: 1,658 passed + 7 skipped; 83 passed / 1 skipped test files, including nine new passing pure placement tests for top/bottom, measured height, viewport clamps and tail offsets.
- `npm run lint`: passed, 0 errors / 28 existing warnings; no new warnings.
- `npm run build`: passed; existing mixed static/dynamic import and large-chunk warnings remain.
- `git diff --check`: passed. The approved body and preserved record bytes were separately verified, and all six changed files retain LF with no trailing whitespace.
- Browser/Vite: Not run — browser/Vite testing handled by user.
- Guest play gains the mobile control and display improvements through existing VM/actions; no new request or rule authority is introduced.
- No intentional deviations from Q1–Q3. Owner checks remain for actual glyph spacing, full-fleet clearance at the three specified mobile sizes, first-turn helper and health/stat popover overlap, stacked phases, focus/touch/Escape, tooltip cleanup and Turn Phases regressions. The helper at z-30 and health/stat popovers at z-52 retain priority over Undo at z-20.
- No commit or ZIP created.

### 24.2 refinement — 7 December 2026

- R1 (owner): mobile Undo now replaces the subheading in the existing right-hand slot while available. It is in normal flow on the shared baseline, never truncates, and keeps the top tooltip. Otherwise the original subheading paragraph renders unchanged. The wrapper and absolute container are removed; title/row classes, READY and board are unchanged. Its 4px downward-only hit extension reaches into the 6px gap above READY. This supersedes the Q2 placement recorded above.
- R2: desktop Undo gains only `z-[1]`, keeping its lower 5px hit extension above the later positioned Ready Wrapper at 768–1023.
- Applied all eight requested roadmap edits above the records. Both existing implementation records are retained byte-for-byte before this appended note; shared tooltip logic, callback wiring and pure tests are unchanged. Guest behavior continues through the existing VM/actions.
- Validation rerun: typecheck passed; client tests 1,658 passed / 7 skipped (83 passed / 1 skipped files); lint 0 errors / 28 existing warnings; build passed with existing warnings; `git diff --check` passed. LF endings preserved. No commit or ZIP created.
- Browser/Vite: Not run — browser/Vite testing handled by user. Owner checks remain for mobile baseline/no shift and the desktop lower hit area at 768 / 900 / 1023.

### 24.2 R3 — 7 December 2026

- Files: `src/game/client/gameSession/drawingUndo.ts`, `src/game/client/tests/gameSession/drawingUndo_test.ts`, `src/game/client/useGameSession.ts`, `src/game/client/gameSession/mapVm.ts`, `src/game/client/gameSession/types.ts`, `src/game/display/mobile/MobileBottomPhase.tsx` and this document.
- Behaviour: the pure `isDrawingSubmitInFlight` helper projects sending, non-idle submission runtime and the current turn local submitted lock through the VM. Mobile keeps Undo first, then shows a single aria-hidden non-breaking space in the original subheading paragraph while submission is in flight. Rejection restores the existing Undo/subheading choice; authoritative submitted Drawing restores "Opponent drawing...".
- Client/UI presentation only. No deviations; desktop rail, phase-label text, READY labels, Undo availability, P6 guards and server are unchanged. Existing line endings are preserved, including mixed endings. No commit created.
- Tests: 15 new pure cases cover idle, SENDING, each non-idle submission kind, the local lock, submitted/prelude/blocked/passive stages, other phases, spectators, finished games and rejection.
- Validation: `npm run typecheck` passed; `npm run test:client` passed with 1,673 passed / 7 skipped (83 passed / 1 skipped files); `npm run lint` passed with 0 errors / 28 existing warnings; `npm run build` passed with the existing mixed static/dynamic import and large-chunk warnings; `git diff --check` passed.
- Browser/Vite: Not run — browser/Vite testing handled by user. Visual verification at 360 and 412 remains with the user.
