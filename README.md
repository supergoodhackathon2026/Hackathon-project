# Help Desk

> **Independent verification candidate:** `integration/help-desk-final-testing` is intended for the separate Work verification session, not a fully verified release. Pin the exact commit and tree from the RD9 handoff; do not merge or deploy. The previous verified #136 branch remains immutable. Hosted minutes are exhausted; execute local checks in [FINAL-POLISH-VERIFICATION.md](FINAL-POLISH-VERIFICATION.md).

Local-first fictional IT and cybersecurity career puzzle game built with React, TypeScript and Vite. Thirteen assignments in seven advancement groups; progress from Intern to Junior to Senior Analyst. All systems, clients and evidence are fictional. No external APIs, runtime AI or actual cybersecurity operations.

## Manual testing candidate

The previous frozen `integration/puzzle-total-testing` branch remains unchanged. Help Desk refinement is under verification on `integration/help-desk-refinement`; no replacement frozen handoff is authorized yet. Use `integration/help-desk-final-testing` only at its pinned Work-verification SHA; all combined checks must be independently completed before acceptance. Do not follow the moving development branch. The testing candidate is not a public release. Main and previous frozen testing branches are unchanged.

- [Teammate setup, exact commit pinning, spoiler-free checklist and bug report](TEAMMATE_PROMPT.md)
- [Player guide and local startup](PLAY.md)
- [Implemented economy and provisional calibration](HELP-DESK-ECONOMY.md)
- [Authoritative refinement contract (RD9)](HELP-DESK-REFINEMENT-CONTRACT.md)
- [Educational accuracy and release audit](RELEASE-AUDIT.md)

Node.js 22 (at least 22.12); from the repository root in Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open http://127.0.0.1:5173. For production preview stop dev and run `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Keep the local server running. The two origins have separate saves.

## Player experience

Ordinary **New Game** creates v5 / rulesVersion 2 / economyVersion 4 / scenarioVersion 2 in campaign mode, with $200 starting balance, Kit $1,000 and Dev $2,000. The three revised assignments model a wired-link fault, bidirectional route failover and multiple application dependencies. Existing scenarioVersion 1 saves retain their original scenario definitions. Training is optional, isolated, replayable and uses actual simulated actions; Begin career explicitly creates a campaign. Existing Continue Game and imported v1–v5 journals retain their original versioned rules, rewards and scenario definitions (legacy retries and assistant income only where originally supported). New Game/Restart replaces the current campaign only after confirmation when a save exists.

Read Client records directly under Desktop and use Documentation at the top. Relevant stars indicate general reading, not answers. Knowledge unlocks with rank. Investigate, interpret evidence, apply a targeted change, verify security and required services, then file. The career map displays seven advancement groups, equivalent alternatives, paid reports and eligible recovery. One paid attempt per assignment; failed paid jobs cannot be retried for payment. Recovery becomes available only when all alternatives in an uncredited group fail (corporate breach has no side alternative); repeatable unpaid recovery awards advancement once, never additional money. Completed-job replay is disabled in normal v4/v5; historical practice remains separate.

The game uses one validated local journal and ledger. Harmful accepted changes incur fees; correction does not refund them. Harmless investigation and verification are free. Hired assistants perform real scoped deterministic supporting tasks with no passive income in v4/v5. Choose a hired assistant, select an eligible task, assign and perform it; v4 historical reservations retain explicit completion. Developer Mode is a separate opt-in sandbox with all thirteen jobs, free purchases, hypothetical penalties and no normal campaign writes. Dedicated career history, reports, achievements, office and victory/bankruptcy retain original local presentation. Inbox is locally authored; session read status resets. No cloud save or anti-cheat claim.

## Save and preferences

Export Save from Settings & saves before switching builds or browser origins. Imports accept raw v1–v5 journals and the version-1 backup wrapper (2 MiB / 10,000-event limits), validate history and preview before confirmed replacement. Existing historical versions retain their economics; v1 structural migration to historical v2 is not migration to puzzle rules. Rejected imports preserve existing progress. Preferences, audio and motion settings are stored separately. Offline gameplay after loading is supported; offline cold boot/reload without the local server is not promised.

Automated successful play is not human pacing, difficulty, accessibility or event-rule acceptance. Economy and progression proposals remain for owner review. Description.md is exclusively user-owned; never modify it.
