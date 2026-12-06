# Night Shift

A seven-job, local-first fictional cybersecurity career game using React, TypeScript and Vite. Work through hands-on security investigations, earn promotions, manage a simulated office and complete the campaign. No live security operations or runtime AI provider.

- [Teammate setup and spoiler-free testing checklist](TEAMMATE_PROMPT.md)
- [Local startup, production demonstration and save preservation](PLAY.md)
- [Integration contract](REFINED-INTEGRATION.md)
- [Economy policy and analysis](ECONOMY-BALANCING.md)
- [Educational accuracy and release audit](RELEASE-AUDIT.md)

Development preview branch: `integration/puzzle-campaign-testing`. Clone using TEAMMATE_PROMPT.md; pin an explicitly verified commit. No new frozen testing release is approved. Main and older frozen playtests are not automatically updated. No public deployment or judging compliance is implied.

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
