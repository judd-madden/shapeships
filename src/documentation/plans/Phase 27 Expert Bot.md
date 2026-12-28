# Phase 27 — Expert computer opponent

Updated 27 December 2026, after pass 27.1. Checked against 1227. How it was developed: `claude/reactive-bot-exploration.md` (history, up to version 4).

- **Repository location:** `src/documentation/plans/Phase 27 Expert Bot.md`
- Paths starting with `claude/` are in the planning assistant's project, not in the repo.

## Goal

A **Normal / Expert** choice on the species selection screen, on every device size. Normal is today's bots, unchanged and always the default. Expert is the look-ahead bot.

## Decisions (Judd, 27 December)

| # | Decision |
|---|---|
| E1 | Expert games count toward the win streak, same rules as Normal |
| E2 | Wins against Expert unlock Missions and Lore, same as Normal |
| E3 | The choice isn't remembered: every new game and rematch starts at Normal |
| E4 | On phones, the names-and-dice strip goes from species selection in computer games |
| E5 | The opponent is still called "Computer". An Expert game shows "/ Expert" after its species on desktop and tablet, and in the in-game menu's title on every device (28 December) |
| E6 | Bot files are added to the repo by hand from a zip. Then one Codex pass does server, then client |

## Passes

| Pass | Who | What | Status |
|---|---|---|---|
| **27.1 Bot files** | Claude | Fix the weak spots, production files, tests | **Done** |
| **27.2 Wiring** | Codex | Server, then client. Brief: `claude/briefs/27.2.md` | Ready to start |
| **27.3 Trial** | Judd, Claude | 20–30 games on the local server, tune, then deploy: function first, then client | After 27.2 |

## 27.1 result

**Strength, real engine, against all 45 current bots:**

| | Version 4 | Shipped files (540 games) |
|---|---|---|
| All | 88% | **94%** |
| Human | 92% | 94% |
| Xenite | 80% | 94% |
| Centaur | 84% | 91% |
| Ancient | 96% | 96% |

- No current bot beats it more often than it loses. No illegal moves.
- **It can still be too easy or too hard for people.** Bots are the only opponents it has been measured against.

**What changed in how it plays**

- **Defence.** It now buys only as much healing as it needs to survive the next few turns, and imagines opponents doing the same. That was the Xenite problem: it kept choosing all-in rushes against an imagined Human who never defended. Xenite against an equal Human went from 19% to about 50%.
- **Small detours.** Each turn it also tries one, two or many of each ship before going back to a plan.
- **Charges.** It thinks again once both fleets are revealed: damage, heal or hold, and how many Black Holes. Worth about 5 points against the same bot without it.
- **One-track players.** It expects the opponent may simply do more of the same. Before this, a player who only drew Defenders held Centaur off for 318 turns. Now it wins in about 17.

**How it's built**

- Seven files in `engine/bot/expert/`, 112 KB of source. One connection point in the bot runner, instead of the nine the prototype needed.
- **Nothing extra is saved with the game** except the difficulty. It works out what it has built from the board.
- It never reads a submitted draw or unrevealed Carrier ships. A test covers this.
- On any error or rejected move, the Normal bot takes that step.
- **Thinking time:** 62 ms for a typical request, 312 ms at worst, about 250 ms for a first decision in a fresh process. It is cut off so that one request can't take much over 1 second. The server limit is 2 seconds.

**Checked:** 1,055 existing server tests pass before and after wiring, plus 11 new ones. Full Expert games as all four species over the real HTTP routes. The species screen in Chrome at 12 sizes.

## When ship powers change

1. Make the same change in `engine/bot/expert/expertRules.ts`. Costs, parts, charges and limits are read from the ship definitions automatically. **Powers are not.**
2. Run `expertRulesParity_test.ts`. It plays 80 games in the real engine and fails if the two disagree.
3. For a big change, re-breed the affected species with `claude/tools/expert-bot/breed.ts`, and compare before and after with `claude/tools/expert-bot/arena.ts`.

The files in `claude/tools/reactive-bot/` are version 4 and are out of date.

## Noticed along the way

- **Expert against itself** (80 games a pairing, ±11 points): Human beats Ancient 70%, Ancient beats Centaur 70%, Xenite beats Centaur 57%. Human–Xenite, Human–Centaur and Xenite–Ancient are about even. Treat it as a hint about balance, not proof.
- **Rare Normal-bot problem, from reading the code:** a Centaur bot that already controls two Spirals and draws another Ark of Domination may pick two more Spirals. The server refuses, because nobody may control four, and the bot would try the same move for ever. Expert avoids it. It needs two Arks against Ancient, so it's a small later fix.

## Later, separate

- **Neptune** (Judd, 27 December): possibly "Heal 3, once only on the turn it is built", as its own pass. It can be A/B tested first. The Tactical Cruiser change is dropped.
- Simulacrum, and Quantum Mystic numbers other than 6. Expert doesn't use either.
