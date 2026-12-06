# Help Desk

https://supergoodhackathon2026.github.io/Hackathon-project/

> **Release candidate:** `release/help-desk-final` is the final correction branch. Independent Linux verification covered frozen `7194d6ac830453d33d4d158fbc5186c56df6bd5d` (368/368 tests, 61 files), not the release successor. See [FINAL-RELEASE-STATUS.md](FINAL-RELEASE-STATUS.md) for the exact scope and remaining gates; do not treat this branch as approved until the owner records acceptance. Hosted Actions minutes are exhausted.

Local-first fictional IT and cybersecurity career puzzle game built with React, TypeScript and Vite. Thirteen assignments in seven advancement groups; progress from Intern to Junior to Senior Analyst. All systems, clients and evidence are fictional. No external APIs, runtime AI or actual cybersecurity operations.

## Installation and release status

This is the hackathon team's shared workspace, now containing the feature-complete Help Desk game. The frozen testing and refinement branches remain immutable. For a fresh clone, use Git and Node 22.12+ in the Node 22 series. Until the release PR is accepted, pin the SHA from its handoff; after main is released, use the accepted main SHA. No hosted exact-head success is asserted for this release correction.

```powershell
git clone --branch release/help-desk-final https://github.com/supergoodhackathon2026/Hackathon-project.git
Set-Location Hackathon-project
git rev-parse HEAD
```

- [Teammate setup, exact commit pinning, spoiler-free checklist and bug report](TEAMMATE_PROMPT.md)
- [Player guide and local startup](PLAY.md)
- [Implemented economy and provisional calibration](HELP-DESK-ECONOMY.md)
- [Authoritative refinement contract (RD9)](HELP-DESK-REFINEMENT-CONTRACT.md)
- [Educational accuracy and release audit](RELEASE-AUDIT.md)

Node.js 22 (at least 22.12); from the repository root in Windows PowerShell:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run test:runtime-notices
npm.cmd run build
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open http://127.0.0.1:5173. For production preview stop dev and run `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Keep the local server running. The two origins have separate saves. On Linux/macOS use `npm` instead of `npm.cmd`. The production build generates `dist/THIRD-PARTY-NOTICES.txt` from the actual installed locked packages; keep that file with any distributed `dist/` directory. The package notices are not a license for the original game or artwork.

## Player experience

Ordinary **New Game** creates v5 / rulesVersion 2 / economyVersion 4 / scenarioVersion 2 in campaign mode, with $200 starting balance, Kit $1,000 and Dev $2,000. The three revised assignments model a wired-link fault, bidirectional route failover and multiple application dependencies. Existing scenarioVersion 1 saves retain their original scenario definitions. Training is optional, isolated, replayable and uses actual simulated actions; Begin career explicitly creates a campaign. Existing Continue Game and imported v1–v5 journals retain their original versioned rules, rewards and scenario definitions (legacy retries and assistant income only where originally supported). New Game/Restart replaces the current campaign only after confirmation when a save exists.

Read Client records directly under Desktop and use Documentation at the top. Relevant stars indicate general reading, not answers. Knowledge unlocks with rank. Investigate, interpret evidence, apply a targeted change, verify security and required services, then file. The career map displays seven advancement groups, equivalent alternatives, paid reports and eligible recovery. One paid attempt per assignment; failed paid jobs cannot be retried for payment. Recovery becomes available only when all alternatives in an uncredited group fail (corporate breach has no side alternative); repeatable unpaid recovery awards advancement once, never additional money. Completed-job replay is disabled in normal v4/v5; historical practice remains separate.

The game uses one validated local journal and ledger. Harmful accepted changes incur fees; correction does not refund them. Harmless investigation and verification are free. Hired assistants perform real scoped deterministic supporting tasks with no passive income in v4/v5. Choose a hired assistant, select an eligible task, assign and perform it; historical version-4 journals retain the separate Assign/Complete interface; imported current v5 reservations may require explicit completion of the accepted assignment. Developer Mode is a separate opt-in sandbox with all thirteen jobs, free purchases, hypothetical penalties and no normal campaign writes. Dedicated career history, reports, achievements, office and victory/bankruptcy retain original local presentation. Inbox is locally authored; session read status resets. No cloud save or anti-cheat claim.

## Save and preferences

Export Save from Settings & saves before switching builds or browser origins. Imports accept raw v1–v5 journals and the version-1 backup wrapper (2 MiB / 10,000-event limits), validate history and preview before confirmed replacement. Existing historical versions retain their economics; v1 structural migration to historical v2 is not migration to puzzle rules. Rejected imports preserve existing progress. Preferences, audio and motion settings are stored separately. Offline gameplay after loading is supported; offline cold boot/reload without the local server is not promised.

Automated successful play is not human pacing, difficulty, accessibility or event-rule acceptance. Human pacing and economy calibration remain for owner acceptance. Developer Mode projects all existing achievements complete and pins reputation at 100 without changing normal achievements or reputation. Its optional Guided Testing highlights real controls without performing actions. Description.md is exclusively user-owned; never modify it.
