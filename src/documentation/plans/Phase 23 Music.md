# Phase 23 — Music

## Planning baseline

- **Owner:** Judd Madden
- **Prepared:** 27 November 2026
- **Status:** Product behaviour agreed (Judd, 26–27 Nov). Audio files final (27 Nov, §3).
- **Audience:** Codex working in the live Shapeships repository.
- **Repository location:** `src/documentation/plans/Phase 23 Music.md`
- **Pass type:** Client only. No server, SQL, account API or game-state changes.

> This is the phase roadmap. Each pass is briefed separately; the approved brief may refine it. Phase 9 Sound and its technical addendum still govern sound effects and remain the house style for client audio (presentation only, quiet failure, cancellable timers, no autoplay errors shown to players).

## 1. Scope

**In:** four background music tracks (menu + one per non-Human species); playback on Welcome, menu screens and in games; silent first Entry with gesture unlock and automatic music on arrival at Welcome or a game; species-based switching for players; matchup-based playback for spectators; pause in the background; Music and Sound controls on the rail and in-game menus, with browser-local volume levels where page volume is writable and existing account-synced on/off preferences.

**Out:** a mixer beyond the two channel levels; crossfades; playlists beyond the spectator rule; music on the dev dashboard; new account preference keys or level sync; server-side music state; changes to sound-effect cue timing or ownership. Pass 26.15 adds device-local gain to the existing sound-effect runtime without changing the files.

## 2. Locked decisions

| # | Decision |
|---|---|
| D1 | Tracks: `menu` (also the Human track), `xenite`, `centaur`, `ancient`. |
| D2 | Plays on Welcome, menu screens and in games. Later returns to Entry keep the audible track. |
| D3 | Refined in 23.3 (27 Nov): first Entry is silent. Entry interactions record activation and, with Music on, attempt one embedded silent unlock on the same element. Real music starts automatically when Welcome or a game appears, only if Music is on; refusal falls back to the next interaction there. Remembered accounts that skip Entry still start on their first menu interaction. No preference/default changes. |
| D4 | File levels remain as mastered (§3): music −18 LUFS, sound effects raised 3 dB. Refined in 26.15 (27 Dec): separate player levels 1–100, default 100, saved per browser. Gain is `(level / 100) ** 1.7`; music multiplies this by its fade position. Zero means off through the existing boolean preferences, which remain local + account-synced; zero is never stored as a level. |
| D5 | Plays on mobile; pauses whenever the page is hidden (desktop included) and resumes when visible. |
| D6 | Music and Sound sliders on the main-menu rail, desktop game panel and mobile takeover. Icons/labels remain mute buttons; unmute restores the saved level with a minimum of 20. Locked-volume devices, including iPhones, retain their existing toggles and layout. Fast Mode is unchanged. |
| D7 | Switching: ~1 s fade-out, then the new track from the top with a ~0.5 s fade-in. Detect locked volume with `:volume-locked`, falling back to a restored write/read probe; locked devices cut tracks and Music off instantly. Do not assume all iPads remain volume-locked. |
| D8 | iOS: set `navigator.audioSession.type = 'ambient'` where supported so game audio mixes with the player's own audio and obeys the silent switch (affects sound effects too). |
| D9 | Spectators hear the matchup: mirror → loop that species' track; asymmetric → alternate the two tracks at each track's end. Human counts as `menu`. |

## 3. Music files

- Source: 44.1 kHz 16-bit stereo masters (WAV/FLAC), mastered loud (−7 to −9 LUFS, peaks ≈ 0 dBFS).
- Final format (owner, 27 Nov): MP3, 44.1 kHz stereo, CBR 128 kbps, **−18 LUFS integrated** (the mobile game norm), linear gain only, no ID3 tags or cover art, Xing/LAME header kept (Chromium reports exact durations).

| File | Length | Size | Edits |
|---|---|---|---|
| `music/menu.mp3` (Human) | 2:31 | 2.4 MB | — |
| `music/centaur.mp3` | 2:35 | 2.5 MB | — |
| `music/xenite.mp3` | 4:08 | 4.0 MB | trailing silence trimmed from 2.8 s to 0.5 s |
| `music/ancient.mp3` | 3:45 | 3.6 MB | stops at 3:45; eased (half-sine S-curve) fade-out from 3:30 (owner) |

- All tracks end in silence, so a plain loop restart is acceptable. Total 12.5 MB in the build; a Human player streams 2.4 MB, other players up to 6.4 MB, spectators up to two tracks.
- Sound effects re-levelled +3 dB (owner): `dice.mp3` I −26.0 → −23.1 LUFS through a limiter (true peak −3.3 dBFS), `destroy.mp3` I −18.9 → −15.9 LUFS (true peak −4.9). Same format as before (24 kHz stereo, 160 kbps). Simulated dice/destroy hits over every track at −18 produce no samples above 0 dBFS. Re-export from the original SFX sources if they turn up (current files are 24 kHz).
- Location (placed in the repo by Judd, 27 Nov): `src/game/client/audio/music/{menu,xenite,centaur,ancient}.mp3` (new) and `src/game/client/audio/{dice,destroy}.mp3` (replaced; no code change). Music is imported like the sound effects, so Vite emits separate hashed files under `build/assets/`; nothing enters the JS bundle and nothing downloads until played.

## 4. Behaviour

### 4.1 Desired track

A pure function decides the desired track from the current context:

| Context | Desired track |
|---|---|
| Dev dashboard (`mode === 'dev'`) | none (silent) |
| Entry shell (`currentShell === 'login'`), before any real music has played in this page load | silent (no music source or request) |
| Entry shell after real music has played | keep current |
| Welcome, menu shell, player loading screens without Entry | `menu` |
| In a game, viewer is a player with a confirmed species | that species' track (`human` → `menu`) |
| In a game, viewer is a player without a confirmed species (species selection, including after a rematch) | keep current |
| In a game, viewer is a spectator and both species are revealed | mirror: that track, looping; asymmetric: the pair, alternating |
| In a game, spectator before both species are revealed, or game still loading | keep current |

"Keep current" means: whatever is playing continues; if nothing has played yet, `menu`.

Rules:

- First Entry includes the name screen, claimed-name password, forced password change and invite JOIN GAME while the login shell is showing. No real music loads or plays there. When Entry ends, the menu/game rule applies automatically using the already-recorded activation; an unresolved invite game starts with `menu`.
- Returning to Entry after real playback (Change Name, Logout or a refused invite) keeps the last audible track. A reload resets first-Entry silence. The embedded unlock clip never counts as music playback.
- If the desired track is already playing, it never restarts or fades. A Human player hears one unbroken track from Welcome, through game launch and back to the menu.
- Card clicks during species selection never change music. The signal is the authoritative species the server returns once the player confirms (it is also present after a mid-game reload).
- Spectator alternation: if the current track is one of the pair, it continues and the other follows at its end; otherwise start with the left-hand displayed player's track. Alternation uses the track's natural end (no fade). Mirror matchups and players use `loop`.
- Returning to the menu after a Xenite/Centaur/Ancient game starts `menu` from the top. A finished game keeps its music until the player leaves.

### 4.2 Playback mechanics

- One module-level controller outside React, owning **one** `HTMLAudioElement` reused for every track (swap `src`). An element started by a user gesture stays playable later on iOS, so later switches (species confirm after a server round trip, spectator alternation, resume from background) aren't blocked.
- First activation: capture-phase, passive listeners for `keydown`, `pointerup` and `touchend` (plus `pointerdown` for mouse). On touch screens `pointerdown` is not a user activation. Entry interactions record activation even with Music off. On menus/games without Entry, `play()` is called synchronously inside the handler. Listeners stay armed until real music playback starts.
- First Entry unlock: with Music on, attempt the supplied embedded 12.5 ms silent WAV once, synchronously inside an Entry activation, on the same music element; then pause it. The embedded source stays on that element until a real track is wanted, or Music off, backgrounding or disposal clears it. It fetches no music file, never sets the current/last-played track, never consumes the activation listeners, and quietly ignores refusal. If Entry ends while unlock is pending, the latest target waits for completion; stale completions are fenced after hiding, Music off or disposal.
- Leaving Entry starts the normal target from the top with the usual fade-in, without another interaction, only when Music is on. Account sign-in applies its saved preference before Entry navigation completes, so saved Music off never starts a real track. Refused automatic playback re-arms the existing first-interaction fallback on Welcome/the game.
- If `play()` is ever refused (`NotAllowedError`), stay quiet and re-arm the activation listeners.
- Preference: the controller subscribes to the preferences store directly (not through a React effect), so turning Music on inside a click starts playback within that gesture. Off → fade/pause, clear `src` (stop downloading). Account-synced changes apply the same way.
- Loading: `preload="none"` until a track is wanted; no real track downloads before the first activation, during first Entry or while Music is off. The embedded unlock has no network request. A species track is fetched only when it becomes the desired track.
- Fades use an independent 0–1 position multiplied by player gain where element volume is writable; a short fade-in (~0.5 s) on start and after a switch. Initialize gain from saved levels even when Music starts off. While off, ignore level changes until enabling rereads the store, preserving an in-progress fade-out. On volume-locked devices cut instantly.
- Background: `visibilitychange` hidden → pause and remember position; visible → resume if Music is on and the desired track is unchanged; otherwise start the desired track.
- Media Session metadata (where supported): title = the track's label ("Human Theme" etc.), artist "Shapeships", so phone media cards don't show a hashed file name. No action handlers.
- Every timer and listener is cancellable; nothing plays after the controller is disposed (tests).

### 4.3 Music and Sound controls

Music and Sound use labelled speaker toggles above native 0–100 ranges on the menu rail and both in-game menus. Dragging uses steps of 1; arrow keys use 5. A gesture reaching zero disables first, then restores its starting stored level. Pointer cancellation restores both its starting level and on/off state, so a vertical scroll beginning on a range does not retain a volume change. Positive changes save the level before enabling synchronously. Volume-locked devices retain their previous toggle markup and spacing; Fast Mode keeps its current appearance. Sound previews the dice once on pointer release, changed-key release or deliberate unmute (including locked devices); zero, cancelled, blurred or lost-capture endings stay quiet, and a new Sound slider press or mute stops the preview.

## 5. Integration points (verify in the live repo)

- `src/game/client/preferences/playerPreferences.ts` — `musicEnabled`, `subscribe`, synchronous `setPreference`.
- `src/App.tsx` — `mode` (`player` / `game` / `dev`); `launchGame` is in-app (pushState), so the controller survives menu → game.
- `src/game/display/GameScreen.tsx` / `useGameSession` — viewer role, authoritative `mySpecies` (`me.faction`), `displayLeftSpeciesId` / `displayRightSpeciesId` for spectators. Confirm spectators receive no species before selection completes.
- `src/game/client/audio/` — existing `soundManifest.ts` / `useGameSound.ts` (sound effects; 26.15 applies device-local gain and restores current gain after unlock without changing cue timing).
- Suggested new files: `audio/music/musicManifest.ts`, `musicTrackRule.ts` (pure), `musicController.ts` (injectable audio factory, document and store for tests), and a small hook through which App and GameScreen report context.

## 6. Tests

Pure-logic tests only (no UI/layout tests): the desired-track table (§4.1) including keep-current and dev; spectator alternation order; controller with a fake element/document/store: no play before activation; activation plays the desired track; same track never restarts; switch = fade then swap; Music off clears `src` and never loads; Music on inside a handler plays synchronously; hidden pauses and visible resumes; refused play re-arms listeners; disposal cancels timers.

## 7. Passes

- **23.0 — Files (Judd + Claude, no Codex). Done 27 Nov.** Level −18 LUFS, 128 kbps, SFX +3 dB, Ancient cut at 3:45; files placed in the repo by Judd (§3).
- **23.1 — Client implementation (Codex).** §4–§6, plus this document and its `INDEX.md` entry. Briefed 27 Nov.
- **Conditional refinement:** if the owner check finds the first dice sound silent on a phone, switch the sound-effect unlock listeners to the same activation events as §4.2.
- **23.2 — Fixes** after Claude's browser run and Judd's phone check, if needed.

## 8. Owner checks (desktop, iPhone, Android)

1. Entry is silent through taps/clicks/typing with no music-file requests. Music starts when Welcome or the game appears, with a first-interaction fallback if automatic playback is refused. Music off from a fresh load downloads no music files (Network tab).
2. Menu → create game → species selection: menu track uninterrupted.
3. Confirm Xenite/Centaur/Ancient: fade to that track. Confirm Human: no change.
4. Rematch: track continues through selection; a new confirm switches as in 3.
5. Return to Main Menu: menu track.
6. Spectate a mirror match (loops) and an asymmetric match (alternates at track end).
7. Music toggles on the rail and in game (desktop and mobile) take effect immediately and persist; a signed-in change reaches another device.
8. Switching app/tab pauses; returning resumes.
9. iPhone: silent switch mutes game audio; the player's own music keeps playing alongside.
10. Sound effects stay clearly audible over the music; the first dice sound plays on phones.

## 9. 23.1 implementation record

Implemented 27 November 2026 as a Client/UI Pass. Playback remains presentation-only and guest-first, using the existing local/account-synced `musicEnabled` preference without new screens, storage, or APIs.

- **Files:** four modules under `src/game/client/audio/music/` (manifest, pure track rule, controller, reporting hooks); scene reporting in App; game reporting in GameScreen; Music checkboxes in MenuActionPanel and MobileMenuTakeover; three files under `src/game/client/tests/audio/` (rule tests, controller/reporting tests, shared doubles); this plan and INDEX.
- **Approved scope addition:** optional `displayLeftSpeciesId` / `displayRightSpeciesId` (`SpeciesId | null`) in `gameSession/types.ts`, populated directly in `mapVm.ts`. Music consumes these existing viewer-safe authoritative IDs, preserving unknown species instead of reading previews or formatted HUD defaults. No changes to useGameSession or server projection.
- **Approved test scope addition:** one hook mock each in `src/game/display/tests/sessionHealthBarLifecycle_test.ts` and `winStreakPresentation_test.ts`. These existing Node harnesses stub the new music reporting hook and preference hook respectively; their assertions and production behaviour are unchanged.
- **Behaviour:** one lazy singleton and one reusable audio element; lazy source assignment; synchronous activation/preference playback; quiet refusals; 1000 ms out / 500 ms in fades, or instant cuts for read-only volume; spectator looping/alternation; background pause/resume; ambient Audio Session and theme metadata where supported; cancellable timers/listeners and fenced promises/reports.
- **Approved refinements R1–R6:** App scene follows mode even on loading screens; activation is remembered while Music is off; cancelled fades restore full volume before applying the newest target; reports coalesce in a microtask while input/preference callbacks read pending values synchronously; reporting tests call the controller directly; paired pointerup/touchend events cannot duplicate a tap's playback attempt. Keep-current loops the last audible track and cancels previous spectator alternation during rematch selection.
- **Test layout:** reporting coverage shares the controller test suite; the third allowed audio test file contains reusable media/browser/storage doubles. No React rendering, new dependencies, or tooling changes.
- **Assets and guest impact:** supplied music and re-levelled sound-effect files are unchanged. No account requirement or extra guest interaction. Existing sound-effect cue/unlock code remains untouched.
- **Validation:** `npm run typecheck` passed; all 58 new audio tests passed; the full `npm run test:client -- --silent` suite passed with 1530 tests passed and 7 skipped (77 files passed, 1 skipped); `npm run lint` passed with 0 errors and the same 28 existing warnings; `npm run build` passed with separate hashed menu/xenite/centaur/ancient MP3 assets (byte-identical to the sources); tracked/new source whitespace checks passed. Existing build warnings concern the mixed static/dynamic sessionManager import and bundle size. The two approved harness mock updates resolved the initial three component-test failures; their 35 tests also passed in isolation.

Browser checks: **Not run — browser/Vite testing handled by user**. Judd supplies the repo zip for the planning assistant's Chromium activation/loading/continuity/species/rematch/spectator/toggle/visibility checks and 360px/desktop menu screenshots, then performs §8 on desktop, iPhone, and Android. Actual browser activation policy, mobile volume/audio-session support, and the wrapped three-toggle layout remain owner checks.

### 23.2 refinement record

- **Display changes:** added the shared `AudioToggle` primitive and its index export; Music and Sound now use labelled 30px speaker icons in MenuActionPanel and MobileMenuTakeover, with white/on and grey/off colours, `aria-pressed`, and the rail's pastel-purple keyboard focus outline. Health Flash retains its existing checkbox control. Existing preference/callback wiring is preserved; caller props remain accepted, so no callers needed edits.
- **Health hover:** changed only HealthTrigger in BoardStage. The summary wrapper spans both grid rows using subgrid and includes the existing 12px separation as padding. Its nested summary remains centred in row one, keeping the CombatValues anchor and the button's number-column layout width. Both sides now share a continuous descendant hit area through the gap and beneath the summary, without changing hover keys, close timing, keyboard, focus, or disabled handling.
- **Files:** `components/ui/primitives/controls/AudioToggle.tsx`, the primitives index, the two in-game menus, `game/display/layout/BoardStage.tsx` (HealthTrigger only), and this §9 record. Corrected the 23.1 audio test count to 58. No new cosmetic tests or changes to audio runtime, preferences, the menu rail, other hovers, or mobile board layouts.
- **Validation:** `npm run typecheck` passed; `npm run test:client -- --silent` passed with 1530 tests passed and 7 skipped (77 files passed, 1 skipped), including the existing menu display harnesses; `npm run lint` passed with 0 errors and the same 28 existing warnings; `npm run build` passed with the existing sessionManager import/chunk-size warnings; `git diff --check` passed. Confirmed the production CSS includes `grid-template-rows: subgrid`. No new cosmetic UI tests were added.
- **Owner checks:** browser checks **Not run — browser/Vite testing handled by user**. After Judd supplies the zip, the planning assistant re-runs the music suite, captures both menus' on/off states at desktop 1440 and mobile 360, and repeats both health hover sweeps at 1280, 1440, and 1920 to verify continuous activation and unchanged number/summary positions.

### 23.3 record

- **Changes/files:** musicTrackRule adds a distinct first-Entry `silent` result and keeps the last audible track on later Entry visits; musicController adds ownership-guarded Entry reports and one gesture-bound embedded silent unlock on its existing audio element; useMusic adds the thin `useMusicEntry` effect and ScreenManager reports `currentShell === 'login'` with unmount cleanup. Updated the existing audio rule tests/harness and added pure Entry controller tests; amended this roadmap. No layouts, account code, preference defaults/storage, sound effects, or App changes.
- **Account-order finding (item 2):** `accountStore.enter()` assigns signed-in state and synchronously calls `preferenceSync.start()` → `apply()` → `preferences.applyExternalSnapshot()` before the sign-in/change-password promise resolves. `createEntryAccountActions.submit()` awaits that operation before returning success; AlphaEntryPanel/ChangePasswordPanel call `onEntered` only after success, then ScreenManager enters Welcome or launches the invite. Although the signed-in snapshot is published during preference application, that publication does not move ScreenManager out of Entry. The saved Music value is therefore applied before the Entry report clears; no App hold is needed. A test uses the real account store/preference sync with an account Music-off response and confirms no real track starts.
- **Lifecycle:** Entry activations stay recorded while Music is off. The supplied silent clip is attempted at most once; its resolution/refusal never changes music history or listener ownership. Pending unlock completion defers the automatic start, while Music off, backgrounding and disposal cancel/fence stale work. Reports still coalesce with a microtask. Refused automatic playback uses the existing next-interaction fallback. Later Entry visits retain the audible track and position; remembered accounts without Entry retain first-interaction playback.
- **Validation:** 77 audio tests passed, including first-Entry silence, the one gesture-bound silent clip, Music-off activation, automatic Welcome/invite start, refusal fallback, report ordering/ownership, background/disposal races and real account preference ordering. `npm run typecheck` passed; `npm run test:client -- --silent` passed with 1549 tests passed and 7 skipped (78 files passed, 1 skipped); `npm run lint` passed with 0 errors and the same 28 existing warnings; `npm run build` passed with the existing sessionManager import/chunk-size warnings; `git diff --check` passed. No UI rendering tests or new dependencies.
- **Guest impact/owner checks:** no new interaction, account requirement, preference reset or guest flow change. Browser checks **Not run — browser/Vite testing handled by user**. After Judd supplies the zip, verify silent Entry and zero music requests, PLAY → automatic Welcome music, invite JOIN GAME → automatic game music, Change Name → continued playback, and Music off → no requests. Judd verifies Welcome arrival on iPhone; actual Safari gesture-unlock behaviour remains a device check.

**23.4 docs record — 27 November 2026:** updated `src/VERSION.md`, `README.md`, `src/README.md`, `src/documentation/contracts/canonical-handoff.md`, `src/documentation/contracts/code-ownership-map.md`, `AGENTS.md`, `src/documentation/INDEX.md`, and `src/documentation/plans/Phase 23 Music.md` with high-level accounts and audio documentation.

### 26.15 record — 27 December 2026

- **Controls and storage:** Music and Sound gain sliders on the rail and both game menus; native range accessibility, 1-point dragging and 5-point arrows. Levels remain device-local under separate versioned storage keys, tolerate unavailable storage and follow other tabs. Existing five-key boolean account preferences are unchanged. Locked devices keep their previous toggle layouts.
- **Playback:** music uses fade position × player gain, reads saved gain at controller creation (R1), and ignores level updates while off until the next enable. Sound reads current gain before cues, follows live changes directly, and restores current gain after its awaited unlock. Pointercancel restores the gesture's starting level and enabled state in the correct order (R2); native trailing change events do not recommit a cancelled value.
- **Sound preview follow-up:** one separate dice element is created/loaded only on a Sound slider press or unmute, applies current gain and restarts synchronously on eligible commits/unmutes; gesture-source/change guards suppress unwanted previews, with no layout, preference, Music or gameplay-cue changes.
- **iPhone finding supplied with this pass:** WebKit can initially echo a volume write before reverting it in a later task, defeating the old synchronous readback-only check. The shared helper checks `audio.matches(':volume-locked')` first, then uses a restored write/read fallback. This makes intended instant Music-off and track-switch cuts effective on locked devices without changing Entry activation or audio-session handling.
- **Scope and guest impact:** presentation-only client/runtime and UI changes, Sound prop cleanup, tests and these audio docs. No account/server/SQL, game-state, manifest, track-rule, asset or tooling changes; no new guest step or request. Existing defaults stay on at level 100.
- **Validation:** `npm run typecheck` passed; `EQU_BROWSER_REPLAY=0 npm run test:client` passed with 2,553 tests passed and 7 skipped (112 files passed, 1 skipped), including the unchanged level-100 controller/Entry assertions and new R1/R2 coverage. `npm run lint` passed with 0 errors and the same 28 warnings. `npm run build` passed with the existing sessionManager import and chunk-size warnings. Source whitespace, LF endings, generated browser-specific range styling and the client-only file scope were checked.
- **Browser/device review:** **Not run — handled by the planning assistant and Judd**. The brief's measurements define layout; browser review covers widths, touch cancellation, keyboard/mute/persistence/cross-tab behavior and Phase 23 playback. Judd checks Firefox styling, iPhone toggles/instant cuts/Welcome activation and Android if available. Client-only deployment; no commit or ZIP.
