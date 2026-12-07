# Phase 24 — Undo

## Planning baseline

- **Owner:** Judd Madden
- **Prepared:** 7 December 2026
- **Status:** Behaviour agreed (Judd, 7 Dec: Carrier 1a, Evolver 2a, single click 3a). Designs received 7 Dec (desktop and mobile) with gaps, font rule and tooltip direction (§4.5–§4.6). Defaults to confirm: hidden after READY, touch shows no tooltip, tooltip sizing (§10).
- **Audience:** Codex working in the live Shapeships repository.
- **Repository location:** `src/documentation/plans/Phase 24 Undo.md`
- **Pass type:** Client only. No server, SQL, intent, payload, bot, clock or game-state changes.

> This is the phase roadmap. Each pass is briefed separately; the approved brief may refine it. Server authority is unchanged: Undo discards the player's own uncommitted Drawing draft, which the server has never seen.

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
| D6 | Unavailable from the moment READY is clicked (SENDING) onward, and hidden (the designs show no disabled state; owner leaning hidden). Returns if the server rejects the build. |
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
| Active action panel | the player's ship catalogue |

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

Consequences: Undo disappears the instant READY is clicked and comes back if the server rejects `BUILD_SUBMIT` (runtime returns to `idle`). Put the rule in a pure helper (suggested `src/game/client/gameSession/drawingUndo.ts`) so it can be tested.

### 4.3 The Undo action

`actions.onUndoActions` (today a console no-op) does the following:

1. Re-checks availability at click time from refs and current runtime state, not stale render values. With an empty draft it does nothing.
2. Clears every item in §4.1 in one handler. This is the same set the turn-boundary reset clears, but without touching `committedDrawingProjectionRef` or the submission runtime.
3. Routes the action panel to the player's ship catalogue.
4. Restores the board presentation snapshot (§4.4).

No network request, no event-tape entry, and no logging of draft contents outside DEV. The preview reacts like any other draft change (225 ms debounce; stale responses are already fenced).

### 4.4 Returned ships keep their slots

**Problem.** `useFleetOrder` is append-only, and `reconcileFleetRenderKeys` matches stacks by member overlap with the previously rendered fleet. A stack that was fully consumed (e.g. the only FIG going into a Frigate) and then returned by Undo would reappear at the end of the row, possibly under a new render key.

**Requirement.** At the first draft change of a Drawing (empty → not empty), snapshot the player's own rendered fleet and its render order. On Undo, restore both, so every returned stack reappears in its original slot under its original render key. Discard the snapshot on turn or game change and when READY is accepted. The opponent fleet is never touched. `useFleetOrder` needs a small restore path; the snapshot belongs to the client runtime, not the display layer.

**Animation (default, see O4).** Returned stacks use the existing entry (0 → n) and stack-add motions. Removed ships disappear without an exit animation, since none exists. There is no build sound, so audio is unaffected.

### 4.5 Control (designs, 7 Dec)

The control is the word **Undo**, underlined, in exactly the font the phase subheading uses at each breakpoint. It sits beside the subheading, rendered only while `canUndoActions` is true. Appearing and disappearing must never move READY, the subheading or the board.

**Desktop (≥768, `BottomActionRail.tsx`).** Undo sits inline after the subheading on the same line, with a 16px gap ("Spend lines to build ships   Undo").

- Restructure the subheading `<p>` into a baseline-aligned row: subheading text (with `AnimatedEllipsisText` unchanged) + Undo. Undo must not be inside the animated text.
- Undo is `shrink-0`, `whitespace-nowrap` and the same line height, so the rail height never changes.
- Remove the old placeholder link from the Ready Wrapper. Always render today's hidden-state spacer there (130px, 40px at 768–1599). READY then stays exactly where it is today, which also removes the old 20px shift.

**Mobile (≤767, `MobileBottomPhase.tsx`).** Undo sits right-aligned directly above the subheading in the title row's right-hand column, with a 4px gap. "X lines available" stays on the left, and the title and subheading keep their shared baseline.

- Undo must not add height to the row. Suggested approach: absolutely position it above the subheading (bottom = subheading top − 4px, right-aligned), outside the truncating element, whose `overflow: hidden` would clip it.
- Undo sits above the board's bottom edge, so confirm at 360×800 that it never covers ships, the first-turn build helper or health popovers, and that its z-order is above the board.

**Both layouts:**

- Undo is a real `<button type="button">`: keyboard focusable, visible focus ring, `cursor-pointer`.
- Its hit area is at least 24×24px through padding or an invisible extension, with no visual change.

| Item | Value | Code |
|---|---|---|
| Label | "Undo" | A |
| Font | same as the phase subheading: desktop 16px regular white, 13px at 768–1599; mobile 12px regular white, leading 20px | A (values E) |
| Decoration | underline (`underline decoration-solid [text-underline-position:from-font]`, as the old placeholder) | E |
| Desktop position | inline after the subheading, 16px gap | A |
| Mobile position | right-aligned, above the subheading, 4px gap | A |
| Layout shift | none when Undo appears or disappears (desktop inline; mobile out of flow) | P |
| Ready Wrapper | old placeholder removed; hidden-state spacer always rendered (130 / 40px) | P |
| Hit area | ≥ 24×24px, no visual change | P |
| Focus | visible focus ring | P |
| After READY | hidden | P (owner leaning) |

Codes (Phase 20): **E** existing CSS, **R** raster measurement, **P** proposed, **A** approved, **O** open. Where the designs' raster sizes differ from code, the code sizes and Judd's stated gaps win.

### 4.6 Tooltip

- **System:** reuse the in-game hover system: `HoverPanelFrame`, `useHoverPanelPresence` (80 ms motion) and a portal into `#ship-hover-layer`, present in both layouts. Follow the `TurnPhaseHoverLabel` pattern (text label, viewport-clamped, tail pointing at the anchor). The visual family matches the Claim Name tooltip in `MenuProfileRail.tsx`: grey-90 fill, 1px grey-70 border, radius 10, tail.
  - `TurnPhaseHoverLabel` only places downward. Codex may generalise it into a small shared text-label tooltip with top and bottom placement. If so, the Turn Phases tooltips must look and behave exactly as before.
- **Copy (P):** "Reset your actions from this Drawing phase" (Judd's wording, 7 Dec).
- **Direction:** desktop opens **down** (below the link, over the action panel); mobile layout opens **up** (above the link, over the board).
- **Triggers:**
  - Shows on mouse or pen hover (`pointerType !== 'touch'`) and on keyboard `:focus-visible`.
  - Hides on pointer leave, blur and Escape, when Undo is clicked, and whenever Undo becomes unavailable (the link unmounts; the exit motion must not leave an orphaned tooltip).
  - Touch taps undo immediately and never show the tooltip (default, see O5).
- **Accessibility:** `role="tooltip"`, `aria-describedby` on the button while the tooltip is shown, `pointer-events: none`.
- **Sizing (default, see O6):** in-game label sizing as the Turn Phases tooltip (16px regular, 12px × 6px padding, `w-max`, max width viewport − 24px).

## 5. Privacy, clock and authority

- Undo is client only; nothing is sent when it is clicked. The game state and revision seen by the opponent and spectators are identical before and after.
- After Undo, the preview POST is the same requester-only, read-only call already made after every build click.
- The clock is server-owned and unaffected (timeout = loss; there is no auto-submit). Bot games are unchanged.
- `BUILD_SUBMIT` validation is unchanged; the server still judges the final build.

## 6. Integration points (verify in the live repo; line numbers from snapshot 1127-4)

- `src/game/client/useGameSession.ts`:
  - draft state ~1335–1360 and turn-boundary reset ~2400;
  - Drawing stage and `canEditCurrentDrawingBuild` ~2310–2345;
  - `evaluateProvisionalBuild` call ~4171 and Evolver default effect ~4300;
  - rendered-fleet refs and `useFleetOrder` ~4600–4650;
  - `onBuildShip` ~7788 and `onSelectEvolverChoice` ~7989;
  - `handleReadyToggle` ~7108 (draft snapshot before the await, `buildSubmissionRuntime` transitions);
  - `onUndoActions` no-op ~7530 and fallback VM `canUndoActions: false` ~8657.
- `src/game/client/gameSession/mapVm.ts` ~1552: `canUndoActions: false` → value from the runtime.
- `src/game/client/gameSession/types.ts`: `BottomActionRailViewModel.canUndoActions` and `GameSessionActions.onUndoActions` already exist.
- `src/game/client/gameSession/phaseLabels.ts`: the normal-Drawing subheading is "Spend lines to build ships" (unchanged).
- `src/game/client/gameSession/provisionalBuild.ts` (`evaluateProvisionalBuild`), `intents.ts` (`makeCanonicalBuildPayload`): unchanged.
- `src/game/client/gameSession/clienteffects/useFleetOrder.ts` (restore path), `fleets.ts` (`reconcileFleetRenderKeys`), `clienteffects/useFleetAnimTokens.ts` (unchanged).
- Display:
  - `src/game/display/layout/BottomActionRail.tsx` (subheading row, placeholder removal);
  - `src/game/display/mobile/MobileBottomPhase.tsx` (right column; it receives no `actions` prop today, so pass `onUndoActions` from `MobileGameLayout.tsx` ~913);
  - `src/components/dev/ActionPanelsGallery.tsx` (NOOP action prop, must keep compiling).
- Hover system: `src/game/display/shared/HoverPanelFrame.tsx`, `useHoverPanelPresence.ts`, `TurnPhasePrimitives.tsx` (`TurnPhaseHoverLabel`), `#ship-hover-layer` in `GameScreen.tsx` (~389, ~440). Visual reference only: `src/components/shells/menu/MenuProfileRail.tsx` (`RailAction` tooltip).
- Tests: `src/game/client/tests/gameSession/` (`provisionalBuild_test.ts` and `drawingPrelude_test.ts` exist).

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
- **Payload invariant:** after reset, `makeCanonicalBuildPayload` equals the no-change payload (no builds, no Frigate or Quantum Mystic numbers, every Evolver on Hold).
- **Fleet order:** snapshot then restore returns every returned stack to its original index and render key.
- **Action guards:** Undo with an empty draft is a no-op; Undo while READY is sending is refused.
- **Tooltip positioning:** if the label is generalised, pure placement maths (top/bottom, viewport clamp, tail offset) where it is extracted into a function.

## 8. Passes

- **24.1 — Runtime and desktop control (Codex, Client/UI).**
  - Covers §4.1–§4.4, the desktop control in §4.5 (inline after the subheading, placeholder removed, spacer kept) and the tests in §7.
  - Also adds this document and its `INDEX.md` entry, plus one line in `ServerClientTurnPhaseContract.md` §2: the client may discard its own uncommitted Drawing draft (Undo); this is not an intent.
  - Report (don't change) whether catalogue clicks are accepted while READY is sending.
- **24.2 — Mobile control and tooltip (Codex, Client/UI).** ATTACH: both designs. Covers the mobile control in §4.5, the tooltip in §4.6 for both layouts, and hit areas.
- **24.3 — Fixes and records.**
  - Follows Claude's browser run: desktop 1920 / 1280 / 1024 / 768 and mobile 360×800; opponent and spectator in second browsers; rejected `BUILD_SUBMIT` by fault injection; timed game.
  - Then Judd's check.
  - Appends implementation records here.

## 9. Owner checks (desktop and mobile)

1. Change nothing and press READY: no Undo at any point; the turn plays as before.
2. Build DEF + FIG, upgrade to a Frigate and set its number, then Undo: DEF and FIG are back in their original slots, the Frigate and its number panel are gone, and ordinary and joining lines match the start of Drawing.
3. Carrier: CONFIRM a Fighter, build an Earth Ship or Leviathan from depleted Carriers, then Undo: the Carriers (still spent) and components return; the Carrier-made Fighter stays.
4. Xenite: an Evolver conversion alone shows Undo. Evolve, build an Oxite or Asterite Face, then Undo: back to the start.
5. Zenith: build it (Antlion appears), then Undo: both gone.
6. Centaur: build a Ship of Legacy, spend its 4 joining lines, then Undo: lines back exactly.
7. Ancient: build cores and a Quantum Mystic with a number, then Undo: dormant energy display and lines back.
8. Click READY: Undo disappears immediately and never returns that turn.
9. In a second browser as the opponent and as a spectator, Undo is invisible: nothing on their screen changes.
10. In a timed game, Undo changes neither clock.
11. The health and damage preview returns to the start-of-Drawing values.
12. Undo appears in no other phase or stage, including the Carrier CONFIRM step.
13. Computer games behave the same.
14. Appearance:
    - Desktop: Undo sits 16px after "Spend lines to build ships" in the same font, and READY doesn't move when it appears.
    - Mobile: Undo sits 4px above the subheading, nothing shifts, and it never covers ships.
15. Tooltip: hover shows "Reset your actions from this Drawing phase" (down on desktop, up in the mobile layout); a phone tap undoes without a tooltip; Tab focus shows it; Escape hides it.

## 10. Open items

- **O4** Motion for returned ships (default: existing entry and stack-add).
- **O5** Touch: tap undoes immediately with no tooltip (default). The alternative is long-press to show the tooltip without undoing.
- **O6** Tooltip sizing: in-game label (16px, 12 × 6 padding; default) or the larger Claim Name box (20 × 16 padding).
- **Resolved 7 Dec:** O1 copy "Undo"; O2 mobile placement (designs); O3 after READY hidden (owner leaning, designs show no disabled state; reopen if a disabled state is wanted).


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
