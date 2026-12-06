# Night Shift — local demonstration and player guide

A local React/TypeScript/Vite cybersecurity career simulation. All cases, services, identities and records are fictional; no real targets, scanning, credential access or AI service. Event times use UTC.

## Quick start (Windows PowerShell)

Use a supported Node.js 22 release at least 22.12 (the repository engine requires >=22.12; CI uses Node 22). Install dependencies from the repository root while online. Obtain the approved exact commit from the cumulative total-testing review PR; see [TEAMMATE_PROMPT.md](TEAMMATE_PROMPT.md) for clone/update instructions.

```powershell
node --version
npm.cmd --version
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open the printed local URL, normally http://127.0.0.1:5173. If your existing save is on http://localhost:5173, continue using that exact hostname and port instead. Do not open the HTML file directly. Stop the running server with Ctrl+C.

## Production demonstration (recommended for rehearsal)

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://127.0.0.1:4173. The server uses the locally built dist/ directory. For a previously saved demonstration on port 5173, stop the dev server and use --port 5173 instead, preserving the exact original hostname. A port conflict is an error; stop the existing server, do not silently switch ports. On macOS/Linux the equivalent command is npm without .cmd. No public deployment is required. Installing dependencies requires internet; serving an already built application and playing after loading do not require internet. Keep the local server running; the game is not a service-worker-installed offline app. Offline cold boot/reload with loopback unavailable is not promised.

## Save preservation

Continue Game restores the journal in the same browser profile and origin (scheme, hostname and port). localhost and 127.0.0.1 are different origins, as are ports 5173 and 4173. Use a separate browser profile for a fresh demonstration rather than clearing a valuable save. New Game/Restart requires confirmation when a save exists and replaces it. Do not use private browsing for a campaign you want to preserve. Older builds cannot read new v3 journals; use a separate profile to test older commits. No server-side save. If the game reports storage unavailable, keep the tab open; progress may only survive in memory.

## Hands-on campaign

Start as an Intern with $1,000. Read the client ticket, inspect records in the relevant applications, make targeted changes and preserve legitimate services. Use the separate interactive Training scenario from the menu or dashboard before Job 1 if desired. Verify & file runs free checks, retains successful checks until affected by a change, and requires a current final verification before filing. The displayed settlement preview is derived from the actual reducer. Paid hints are optional and progressively specific. A failed mandatory check in operations-mode produces a failed report (score capped at 59); the base penalty is 30% of the original reward, capped by remaining funds. Correct mistakes before filing; failed reports can be retried while funds remain. The patching job has its own deployment and scoring mechanics. Historical questionnaire campaigns retain their original report mechanics.

| Job | Career | New campaign base maximum |
|---|---|---:|
| After-hours access | Intern | $300 |
| Guest network exposure | Intern | $420 |
| Private account security review | Junior | $600 |
| Customer data breach | Junior | $800 |
| Security update rollout | Junior | $950 |
| Campus network incident | Senior Analyst | $1,250 |
| Rogue automation incident | Senior Analyst | $1,600 |

Two Intern jobs promote to Junior, three Junior jobs promote to Senior Analyst, and completing both advanced jobs wins the campaign. One plaque per completed career tier. The original assignment is always available when eligible; optional competing contract terms lock on acceptance, do not pay upfront, and remain subject to authoritative report settlement. Reputation affects offers, not promotion. Bankruptcy at zero funds ends the campaign; confirmed restart replaces it.

## Office and assistants

Use Office management to visit the wider office, Return to workstation to sit down, and Expand computer for a larger live workspace. Office also opens the dedicated studio. Buy/equip cosmetic items and place/move/remove earned plaques using pointer or arrow keys. Cosmetics never affect job rules. The shared ledger tracks purchases and reports.

New campaigns hire Kit for $500 (65 base active seconds) or Dev for $850 (45 base active seconds). Assistants rotate completed lower-rank jobs, with a base payout fraction of 11% and existing difficulty/career duration factors; they do not complete player assignments. Visible campaign play advances the clock; menu, training, practice, settings, reference library, historical report review, hidden tab and closed browser earn nothing. Existing v1/v2 saves retain historical prices and payout rules (Kit $250, Dev $600, historical 10%). See ECONOMY-BALANCING.md for exact policy and analytical assumptions.

## Demonstration checklist

Rehearse clean startup and same-origin Continue Game. Show a client ticket, inspect an actual tool, make and correct a mistake, run free verification, file a report, compare the ledger, switch office views, and reload. Complete all seven jobs for a full rehearsal, including promotions, plaques, victory and completed-save reload. Test bankruptcy/restart separately. Human 20–40 minute target requires a timed owner run; automated browser scripts use known answers and an accelerated clock. See the cumulative total-testing review PR for exact-head results, screenshot evidence and limitations. See RELEASE-AUDIT.md for educational scope, provenance and unresolved event requirements.
 
## Developer contracts

See SIMULATION-CONTRACT.md and REFINED-INTEGRATION.md for stable controlled interfaces and journal semantics. game.ts is the authoritative reducer/ledger, save.ts preserves versioned journal replay, economy/policy.ts selects the historical or revised policy, and operations/runtime.ts owns current verification. Do not mutate prices or historical event semantics without explicit versioning. The old storage key night-shift.campaign.v1 is intentional; new campaigns use envelope v3/economyVersion 2, historical v1/v2 use policy 1. Historical work-time boundaries preserve earlier assistant behavior. No second wallet, save or progression system.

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
