# Shapeships Documentation Index

This directory contains the current documentation spine for the Shapeships codebase.

## Reading Order

1. [Current repository status](../VERSION.md)
2. [Canonical handoff](contracts/canonical-handoff.md)
3. [Code ownership map](contracts/code-ownership-map.md)
4. [Guidelines](Guidelines.md)
5. [Server/client turn-phase contract](contracts/ServerClientTurnPhaseContract.md)

For AI agents and implementation rules, also read:
- [../../AGENTS.md](../../AGENTS.md)

## Structure

### Current status

- [Current repository status](../VERSION.md) - primary snapshot for implementation completion, supported species, validation posture, and current testing work

### `contracts/`
Canonical architecture and integration rules.

- [canonical-handoff.md](contracts/canonical-handoff.md) - architectural invariants and ownership boundaries
- [code-ownership-map.md](contracts/code-ownership-map.md) - quick ownership map for where changes belong
- [ServerClientTurnPhaseContract.md](contracts/ServerClientTurnPhaseContract.md) - turn/phase integration contract

### `workflows/`
Operational templates and pass formats for implementation work.

- [CodexPassTemplate.md](workflows/CodexPassTemplate.md) - reusable template for implementation passes

### `plans/`

Historical phase roadmaps and planning records retained as implementation context. These records are not current-state authority; executable code, [VERSION.md](../VERSION.md), and the current contracts above govern present behavior.

- [Phase 13 Ancient Species - GPT-5.6 Planning Record](<plans/Phase 13 Ancient Species - GPT-5.6 Planning Record.md>) - historical Phase 13 planning and implementation record
- [Phase 14 Simplified Phases and Ship Tags](<plans/Phase 14 Simplified Phases and Ship Tags.md>) - historical Phase 14 implementation roadmap
- [Phase 14 Rules v1.63 Alignment Addendum](<plans/Phase 14 Rules v1.63 Alignment Addendum.md>) - historical Phase 14 rules-alignment and refinement record
- [Phase 15 Missions and Challenges - Revised with Mission Findings](<plans/Phase 15 Missions and Challenges - Revised with Mission Findings.md>) - historical Phase 15 planning record
- [Phase 15 Addendum - Mission Findings Discovery](<plans/Phase 15 Addendum - Mission Findings Discovery .md>) - historical Phase 15 discovery addendum
- [Phase 15 Addendum - Multiplayer Matchup Intro](<plans/Phase 15 Addendum - Multiplayer Matchup Intro.md>) - historical Phase 15 multiplayer addendum
- [Phase 20 Game UI and Health Bars](<plans/Phase 20 Game UI and Health Bars.md>) - health-bar contract and implementation records, including 26.1
- [Phase 22 Menu and Account](<plans/Phase 22 Menu and Account.md>) - menu and account roadmap and implementation records
- [Phase 22 Addendum - Account Design](<plans/Phase 22 Addendum - Account Design.md>) - account design and implementation records
- [Phase 22 Addendum - Account Streak Design](<plans/Phase 22 Addendum - Account Streak Design.md>) - account streak design and implementation records
- [Phase 22 Addendum - Integration Review](<plans/Phase 22 Addendum - Integration Review.md>) - account integration review and operational guidance
- [Phase 23 Music](<plans/Phase 23 Music.md>) - background music roadmap and 23.1–23.3 implementation records
- [Phase 24 Undo](<plans/Phase 24 Undo.md>) - Drawing Undo roadmap and implementation records
- [Phase 25 Fast Mode](<plans/Phase 25 Fast Mode.md>) - Fast Mode and turn speed roadmap and records (complete 16 Dec 2026)
- [Phase 25 Addendum - Turn Speed Investigation](<plans/Phase 25 Addendum - Turn Speed Investigation.md>) - 25.0 network, server and clock investigation

Use [the current repository status](../VERSION.md) for current implementation posture, the canonical definitions and authoritative server implementation for current gameplay, and the contracts for stable architecture and ownership rules.

### `infrastructure/`
Non-normative operational and runtime notes.

- [polling-and-scaling.md](infrastructure/polling-and-scaling.md)

## Documentation policy
- Keep architecture docs current and concise.
- Keep current implementation status in [../VERSION.md](../VERSION.md).
- Prefer updating canonical docs over creating scattered one-off notes.
- Put workflow/process guidance in `workflows/`, not in architecture contracts.
- Put infrastructure and runtime posture notes under `infrastructure/`.
- Put historical phase planning records under `plans/`.
