# Help Desk — teammate manual testing guide

> **Release candidate:** `release/help-desk-final` is the final correction branch. Independent Linux verification covered frozen `7194d6ac830453d33d4d158fbc5186c56df6bd5d` (368/368 tests, 61 files), not the release successor. See [FINAL-RELEASE-STATUS.md](FINAL-RELEASE-STATUS.md) for the exact scope and remaining gates; do not treat this branch as approved until the owner records acceptance. Hosted Actions minutes are exhausted.

Repository: https://github.com/supergoodhackathon2026/Hackathon-project

Testing only. The owner will provide the exact release candidate SHA and tree, or accepted main SHA after merge. Pin that SHA. The previously tested `integration/help-desk-final-testing` is a preserved fallback, not the latest release candidate. Do not modify or merge any branch, schedule tasks, or edit, move, rename or delete Description.md.

## Setup and pinning (Windows PowerShell)

Install Git and Node.js 22 LTS, at least 22.12 in the 22 series. Verify repository access; if credentials are required, use your own authorized GitHub account. Never share tokens. Install dependencies online; modern Chromium/Edge is recommended for matching automated evidence.

First installation:

```powershell
git clone --branch release/help-desk-final --single-branch https://github.com/supergoodhackathon2026/Hackathon-project.git
Set-Location Hackathon-project
git rev-parse HEAD
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Compare `git rev-parse HEAD` to the exact SHA in the release handoff before playing. If different, stop the server, fetch the release branch and use `git switch --detach EXACT_SHA_FROM_HANDOFF` (replace the placeholder), then run npm.cmd ci again. No branch edits.

Existing installation: stop the server (Ctrl+C). Back up valuable saves through Settings & saves. Save your own uncommitted code on an authorized local branch or stash it; never use destructive reset/clean commands.

```powershell
git status
git fetch origin release/help-desk-final
git switch --detach FETCH_HEAD
git rev-parse HEAD
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Again compare the exact SHA with the release handoff. Open http://127.0.0.1:5173. For the production demonstration stop dev and run:

```powershell
node scripts/check-module-case.mjs
npm.cmd test
npm.cmd run test:runtime-notices
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://127.0.0.1:4173. Confirm `dist/THIRD-PARTY-NOTICES.txt` contains the actual React, React DOM, Scheduler and Vite notices. Keep it with the production distribution. Use npm instead of npm.cmd on Linux/macOS. Both servers must bind the requested port; a port conflict is an error. Save origins differ between localhost and 127.0.0.1 and between ports. Use a separate browser profile for fresh tests; export saves before switching versions or replacing progress. Do not clear valuable browser data. Offline gameplay after load is local; cold boot/reload without a running local server is not promised.

## Spoiler-free manual testing

- [ ] Ordinary New Game starts a v5 career (scenarioVersion 2) at $200; Kit costs $1,000 and Dev $2,000. Continue Game restores the active save. Confirmed restart replaces it; cancel preserves it.
- [ ] Optional training: investigate, make a mistake, repair, verify, pause/resume, skip/replay, explicit Begin career; confirm training does not change campaign finances or progress.
- [ ] Documentation at the top, Client records directly below Desktop, six consistent steps; beginner can identify the goal without seeing solutions.
- [ ] Relevant stars and knowledge search/filter; locked concepts remain inaccessible until their career rank; earlier reading stays available.
- [ ] All seven main assignments in one campaign. In a separate campaign use all six side alternatives and the corporate breach. Do not use solution scripts.
- [ ] Inspect and read freely. Make a harmful accepted change, check the exact fee, correct it, confirm no refund. Check retained/invalidation behavior and current final verification before filing.
- [ ] Fail one paid job and use its alternative. In a separate group exhaust both alternatives, fail recovery once, then succeed: no further fees or payout; original paid reports stay visible; only one credit.
- [ ] Corporate breach singleton recovery behavior; no second paid attempt or completed-job replay. Check correct promotion and victory requirements.
- [ ] Hire assistants, choose an eligible task, and use Assign and perform in v5; verify the specific accepted work receipt, effect, remaining allowance and rapid-click duplicate protection. For historical v4 journals separately exercise Assign, change the scope, reject stale completion and reassign; no passive income.
- [ ] Dedicated career map, achievement collection, actual report/ledger history, paid vs recovery distinction, filters and no extra settlement from reviewing.
- [ ] Wider office, seated and expanded computer, cosmetic purchase, plaques, keyboard, narrow viewport and monitor usability at 1920×1080, 1366×768, 1280×720, 390×844.
- [ ] Settings, audio, reduced motion, preference persistence; save export/import, cancellation, rejected invalid save, active reload and victory reload.
- [ ] Historical v1–v3 backups in a separate profile retain original rules, retry, income and progress; v4 and v5 scenarioVersion 1 preserve their original puzzles and economy. Test v5 scenarioVersion 2 export/import without converting a historical save.
- [ ] Offline gameplay after load, terminal bankruptcy, reload, confirmed restart.
- [ ] Record actual elapsed human play duration (including breaks), confusing steps, hints needed, repeated controls, perceived difficulty, and financial outcomes. Automated routes know answers; they do not prove human pacing.

## Bug report template

```text
Exact testing SHA (git rev-parse HEAD):
OS / browser / Node version:
Viewport:
Save version / new or continued:
Current rank / assignment / paid or recovery:
Steps to reproduce:
1.
2.
Expected:
Actual:
Balance before and after, if relevant:
Screenshot:
Console error (if any):
Did reload help?
```

Do not include passwords, tokens, personal data or unrelated storage. Send to the owner or agreed GitHub issue. Known limitations: fictional models, deterministic employees, no live AI or cloud save, no anti-cheat, no offline cold boot promise. Human usability, timing, economy calibration, owner approval of equivalence and recovery policies, licensing/event rules and any public release remain outstanding.

- [ ] Verify Developer Mode on a separate slot: all assignments available; all achievements sandbox-complete, reputation 100 even after failed reports; optional Guided Testing; free hires, hints, cosmetics; actual harms and hypothetical fee receipts; restart, replay, reload, exit, cross-mode import rejection and unchanged normal save.
- [ ] Verify active time in normal features, with no accumulation in training, sandbox, idle or hidden tabs. Check export/import and prospective historical tracking.
- [ ] Verify consolidated Desktop sections, read-only Expand All / Collapse All, objective checks always visible, required owner notes and correct session counts.
