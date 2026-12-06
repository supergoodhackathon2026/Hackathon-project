# Night Shift — teammate setup and total testing guide

Repository: https://github.com/supergoodhackathon2026/Hackathon-project
Development preview branch: integration/puzzle-campaign-testing. Pin an explicitly verified commit; no final testing release is approved (see README). This replaces the obsolete recurring-development instructions copied from coordination/teammate-prompt. **Testing only; do not create scheduled tasks, modify or merge this branch, or edit Description.md.** The original coordination document remains untouched.

## 1. Project overview
Night Shift is a local browser-based fictional cybersecurity career game. Complete seven assignments, progress from Intern to Junior to Senior Analyst, inspect simulated systems, make targeted changes and verify your work. Earn rewards, hire deterministic local assistants, personalize your office and earn plaques. No real cybersecurity operations, external AI, accounts or paid services are required during gameplay.

## 2. Required software
- [Git](https://git-scm.com/downloads).
- [Node.js](https://nodejs.org/en/download): use Node 22 LTS, version 22.12 or newer in the 22 series. package.json requires >=22.12; CI tests Node 22. npm comes with Node.
- Modern browser, e.g. Edge, Chrome or Firefox; automated browser evidence uses Chromium.
- Internet for Git clone/fetch and npm dependency installation. Gameplay after loading is local.

## 3. Repository access
The repository is private. Sign in to GitHub with your authorized account and accept the owner's invitation before cloning. Use Git's normal HTTPS authentication (e.g. Git Credential Manager/browser sign-in); never share credentials or tokens. If GitHub returns 404/403, verify the invitation, correct account and repository URL with the owner.

## 4. First-time Windows setup
Open PowerShell in the folder where you want the repository. Copy these commands:
```powershell
git clone --branch integration/puzzle-campaign-testing --single-branch https://github.com/supergoodhackathon2026/Hackathon-project.git
Set-Location Hackathon-project
git rev-parse HEAD
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```
Compare the reported SHA with the owner-approved review PR; if instructed to pin another commit, stop the server, fetch the branch and use git switch --detach followed by the exact approved SHA, then npm.cmd ci again.

## 5. Updating an existing installation
Stop any running Vite server using Ctrl+C. In the existing repository:
```powershell
git status
git fetch origin integration/puzzle-campaign-testing
git switch --detach FETCH_HEAD
git rev-parse HEAD
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```
If git status shows changes, first save them on your own authorized local branch or use git stash push -u -m "Before total testing"; keep that stash until you deliberately restore your work on its original branch. Never reset --hard, clean or discard work to switch. Detached HEAD is intentional for testing; do not commit on it or push to the testing branch. A single-branch clone can fetch this exact branch as above.

## 6. Starting the game
Open http://127.0.0.1:5173 in the browser. Keep the PowerShell server window open. Ctrl+C stops it. New Game starts a fresh campaign; Continue Game resumes saved progress. Use the optional tutorial, client inbox and tool navigation. Verify for free, then file the report when ready. The browser, not PowerShell, is the game.

## 7. Windows PowerShell troubleshooting
If npm.ps1 is blocked by execution policy, use npm.cmd rather than npm. Do not weaken execution policy. For example:
```powershell
npm.cmd ci
npm.cmd run dev
```
If node or git is not recognized, install the required software and reopen PowerShell. If port 5173 is occupied, stop the old Vite process; strictPort prevents silently changing save origins. If the page fails, check the exact printed URL, terminal errors, Node version, git rev-parse HEAD and npm.cmd ci output. Do not use an old branch with the Office.tsx/office.ts filename conflict. On macOS/Linux use npm instead of npm.cmd.

## 8. Automated tests
Stop the server if desired; from the repository root:
```powershell
node scripts/check-module-case.mjs
npm.cmd test
```
The case audit detects Windows module name collisions. Vitest runs the regression suite. Browser suites run in GitHub Actions with temporary Playwright tooling; no permanent browser dependency is required.

## 9. Production build and preview
```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```
Open http://127.0.0.1:4173. Build runs TypeScript and Vite and writes dist/. Keep the preview server running. Development and preview ports are distinct origins with separate saves. To reuse an existing 5173 save, stop the dev server and run preview on that exact original hostname and port instead.

## 10. Save-data precautions
New Game uses revised economy policy 2; historical campaigns preserve policy 1, settled rewards and original prices. Saves are local to a browser profile and origin (scheme, hostname, port); localhost differs from 127.0.0.1, and 5173 differs from 4173. New Game or Restart can replace a save after confirmation. Never clear valuable storage. Use a separate browser profile for fresh testing or downgrades. Older builds may reject newer v3 journals. No cloud save; storage-disabled mode may only persist in memory. Offline after load is supported, but an unavailable local server, cold boot or offline reload is not promised.

## 11. Spoiler-free manual testing checklist
- [ ] Clean startup, menu, New Game and Continue Game.
- [ ] Interactive training: wrong-device feedback, repair, actual verification, pause/resume, skip/replay, explicit career entry; no campaign changes.
- [ ] Workplace inbox: client and supervisor messages, no duplicate milestone deliveries, knowledge library search, session-only read status.
- [ ] Educational debrief, actual score/settlement, historical report and read-only career-history review.
- [ ] Completed-job practice entry/exit from dashboard and victory, restart/reload, feedback, filters, no campaign or assistant changes.
- [ ] Achievements, notifications, local audio, mute/volume persistence and reduced motion.
- [ ] Save export/import round trip, malformed/oversized/unsupported file rejection, cancellation, backup before confirmed replacement.
- [ ] Job 1 Northline: identity tools, authentication and sessions.
- [ ] Job 2 Cedar Grove: network topology, firewall and diagnostics.
- [ ] Job 3 personal cybersecurity: access and permissions.
- [ ] Job 4 corporate breach: evidence filters, preservation, chronology and containment.
- [ ] Job 5 patching: inspect installed versions, deployment and verification.
- [ ] Job 6 campus incident: network, service availability and evidence timeline.
- [ ] Job 7 rogue automation: process dependencies, policy and queue controls.
- [ ] Make and correct a mistake; unaffected verified objectives stay visible, changed objectives invalidate, final verification required; repeat checks are free.
- [ ] Filing preview, actual reward, ledger and no duplicate settlement; paid hints, contracts and assistant hiring/income.
- [ ] Wider office, seated workstation, expanded monitor, shop purchases and equipped art; plaque placement/movement and both promotions.
- [ ] Active job reload, victory, completed-save reload; separate fresh profile for bankruptcy and confirmed restart.
- [ ] Narrow window, keyboard controls, optional audio and offline interaction after loading.
- [ ] Both owner and teammate: record real campaign duration, breaks and confusing/repetitive steps. Intended 20–40 minutes is a target, not measured human acceptance.

## 12. Bug report format
Send to the owner or an agreed GitHub issue. Do not independently modify or merge total-testing.
```text
Testing commit SHA (git rev-parse HEAD):
Operating system / version:
Browser / version:
Node version:
Current job / screen:
Steps to reproduce:
1.
2.
Expected behavior:
Actual behavior:
Screenshot (attach):
Browser console errors (F12 > Console, if applicable):
Did reload help? Was this an old or new save?
```
Do not share tokens, authentication details, unrelated personal data or browser storage contents.

## 13. Known limitations
Fictional simplified models, not real forensic/security tools. Deterministic employees and simulated rogue automation are not genuine AI. Generated graphical assets are locally bundled; some details remain procedural or illustrated; higher-resolution owner pack not included. Actual visual quality, human timing and Jobs 4–7 owner acceptance remain outstanding; automated success is not manual acceptance. Event rules, actual AI requirement, licensing/public submission remain owner decisions. See [PLAY.md](PLAY.md), [RELEASE-AUDIT.md](RELEASE-AUDIT.md) and cumulative total-testing review PR for exact verification and any outstanding blockers. Do not treat a moving branch or draft PR as unconditional approval.

## Local save backups and preferences
Open **Settings & saves** from the header. This pauses assistant work time without discarding the current assignment. Export Save downloads the campaign journal as JSON (format night-shift.save, wrapper version 1); no unrelated browser storage is included. Import Save accepts the wrapper and raw schema 1/2/3/4 journals, up to 2 MiB and 10,000 events. The preview shows career, balance, job progress and economy. Confirm only if you want to overwrite the current campaign; cancel, rejected files, or failed storage writes leave it untouched. Historical events replay under their original policy. Local validation is not anti-cheat or tamper-proof. Save backups are separate from preferences.

Master mute/volume, sound effects, ambient audio, reduced motion, default monitor view, tutorial offer and contextual guidance preferences are stored in a single local versioned record; restore defaults does not reset progress. Browser audio still needs a real gesture. Contextual guidance and training preferences are active. System reduced-motion preferences remain honored. Review exact-head evidence in the cumulative testing PR; automated verification is not owner acceptance.

## Player experience

- Interactive Training is a separate seven-stage fictional incident. Actual accepted actions advance the guide; incorrect choices give repair instructions. Pause, resume, skip, restart or replay, then explicitly begin or continue your career. Completing training does not create or settle a paid job.
- Workplace inbox includes locally authored fictional client and supervisor communications. Messages are derived from actual campaign state and recorded report outcomes, not live messages or runtime AI. Read/unread flags are session-only and reset on reload or frame remount. The reference library and predefined general guidance are free; paid campaign hints remain separate.
- Educational debriefs show filed scores, actual financial outcomes, successful and unresolved checks, service availability and recorded actions where available. Review the latest filed report for an assignment from the dashboard or career history; older attempts retain recorded details where replay supports them. Viewing reports never settles a job again.
- Practice & statistics groups completed jobs by career. Practice is isolated, memory-only and discarded on exit/reload; it does not affect campaign finances, progression, hints, achievements or assistant work. Career history supports assignment, career and result filters; promotions and statistics derive from the authoritative journal. No fabricated human play time.
- Thirteen campaign-derived achievements and recognition notifications, original local sound effects, and persistent settings remain available. Sound honors mute/volume and requires a browser gesture; no external audio service.

No API keys, external subscriptions, runtime AI providers or paid services are needed. All content and behavior are locally authored and deterministic. Assistant work is paused in training, practice, settings, the knowledge library and historical report review. Export a backup before switching builds or origins; preferences are separate from campaign backups.

## Puzzle campaign redesign — integration preview, not a release

Branch: `integration/puzzle-campaign-testing`. See [shared contracts](PUZZLE-CAMPAIGN-CONTRACT.md) and [proposed economy](PUZZLE-ECONOMY.md). This branch is for development verification, not a frozen teammate playtest. The ordinary New Game button still creates the established v3 save until the complete integrated browser gate succeeds. All thirteen jobs are now registered in the v4 development preview; registration and reducer tests are not browser acceptance.

- New rules use envelope v4 / rulesVersion 2 / economyVersion 3. Historical v1–v3 journals retain original prices, retries and assistant income. No forced migration. Back up existing saves and use a separate browser profile or origin for fresh verification. Foundation tests create explicit v4 campaigns; browser verification uses the real import screen with an empty v4 journal before taking actual actions.
- Begin with documentation, inspect the fictional environment, preserve legitimate services, remediate and verify before filing. One paid attempt per assignment. Seven requirement groups each grant at most one advancement credit; six groups have a proposed equivalent side assignment. An unsuccessful paid report cannot be retried for payment. Once all alternatives fail, repeatable unpaid recovery can close the missing credit; successful recovery cannot be farmed. Completed-job replay is disabled for v4; read-only career history remains.
- Proposed economy: $1,000 opening balance, 15% failed paid report fee, $15/$25/$40 per accepted harmful transition by rank. Reading, inspection and verification do not incur harm fees; correction does not refund prior harm. Recovery settlement, hints and harm fees are zero. Bankruptcy remains terminal. Prices require combined playtesting.
- Hired assistants in v4 perform scoped deterministic tasks, one completion per employee per attempt, without passive income. Assignment/completion are journal validated and stale requests cannot mutate current work. Main-job task types and all registered RD4 side supporting-task descriptors are wired through RD5's fail-closed adapter.
- Run `npm.cmd ci`, `npm.cmd test` and `npm.cmd run build` on Windows; follow the existing local browser startup/preview commands above. On Linux use npm. No external service, key or terminal gameplay. The global progressive knowledge provider, dedicated career map, achievements and recovery-aware history are mounted. Full thirteen-job browser acceptance, offline and restart checks, and final human acceptance remain pending. Do not distribute this branch as an accepted release.


For development-only review of the new rules, use a separate browser profile and import the empty journal below through Settings & saves; do not overwrite valuable progress. This is not a release or an alternative ordinary New Game path.

```json
{"version":4,"rulesVersion":2,"economyVersion":3,"experience":"operations-v1","legacyWorkThrough":0,"id":"rd7-preview-only","events":[]}
```

Save the JSON as `puzzle-preview.json`, select it using Import Save, review the preview, confirm only in the separate profile, then select Continue Game. The map contains thirteen assignments grouped into seven advancement requirements. The singleton breach recovery exception, zero recovery costs, reward/fee amounts, assistant prices and one-task limit are provisional owner-review decisions. Legacy New Game and historical imports retain legacy rules. The current verification checkpoint is not a frozen release.
