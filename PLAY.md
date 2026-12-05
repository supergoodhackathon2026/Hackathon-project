# Night Shift

A local cybersecurity career prototype built with React, TypeScript and Vite. Investigate fictional incidents and advance from Intern to Junior to Senior Analyst. All timestamps are UTC.

## Run locally

Use Node.js 22.12 or newer. From the repository root run:

    npm ci
    npm run dev

Open the local URL printed by Vite. Run `npm test` for the Vitest suite. Run `npm run build` and `npm run preview` to serve the production build. Dependencies require internet access during installation; gameplay runs locally.

## Play

Choose **New Game** and open Northline Dispatch's **After-hours access**. Compare shift and authentication records with file events and correspondence. Pin two supporting records, enter all four findings in **Report** and submit. **Hints** shows each price before confirming a purchase. The final hint reveals the solution without submitting it.

Return to the dashboard after a partial, successful or exceptional report. Open Cedar Grove Books' **Guest network exposure**, review its access policy, connection logs and firewall policy, pin the two supporting records, and submit its three findings. The second job has higher rewards and hint costs. Two completed Intern jobs promote the player to Junior. The campaign continues with two progressively harder Junior investigations. Failed reports can be revised while funds remain; previously purchased hints remain available for that job.

As Junior, open **Private account security review** for Avery Marlowe. Compare the client's access requirements, authentication settings and third-party app grants, and distinguish a denied sign-in from a confirmed compromise. Submit four findings and two supporting records. Then open Harbor Vale Logistics' **Customer data breach**. Correlate identity and export logs, establish the actual transfer scope, and choose targeted containment. Submit five findings and two supporting records.

Next complete the Security update rollout, then Campus network incident and Rogue automation incident. Five primary completions promote the player to Senior Analyst; seven finish the campaign. Maximum rewards in order are $400, $550, $800, $1,100, $1,200, $1,600 and $2,100. Final hints reveal solutions without submitting.

**Continue Game** restores progress on the same browser and origin. **Restart** replaces the campaign after confirmation. The dashboard displays completed job results, position, available jobs and the shared financial ledger.

## Prototype rules

Start as an Intern with $1,000 and 0 reputation. Northline's original conclusions contribute 50 points, citations 30 and file impact 20. Exceptional (95+) and successful (80+) reports pay a proportional share of the job maximum. Partial (60+) pays 35%. These outcomes close the job. Failed reports cost up to 30% and may be revised while funds remain. Bankruptcy at $0 ends the campaign. Reputation is independent of career advancement.

## Engine extension contracts

- `src/jobs.ts` defines the job schema, validated catalog, prerequisites and career requirements. Add fictional JSON jobs with stable unique IDs, validated objectives, evidence, hints and reward configuration. For a different simulation type, extend the discriminated job definition with its own objective data, validation, deterministic evaluator and UI; do not make it use investigation-specific evidence fields.
- `careers` configures position ordering and number of completed player jobs required at each position. `eligibleJobs` enforces prerequisites and career rank, and `careerFor` counts unique known player job IDs. Assistant assignments use a separate completion count.
- `src/game.ts` owns the authoritative transitions and ledger. All new job actions carry a job ID; the globally increasing attempt ID prevents stale report submissions. Assistant purchases and income use `applyTransaction` from validated reducer actions with unique stable transaction IDs. No UI may directly change the balance.
- A promotion is observable by comparing the previous and next career in a validated transition. Future plaque awards should use stable career IDs and idempotent state updates; placement remains a separate UI concern. Contract eligibility may consume career and reputation independently.
- `src/save.ts` retains the historical browser storage slot but writes schema version 2. V1 action histories migrate to explicitly scoped Northline events; version 2 replays the complete campaign. Unknown or invalid saves are rejected. Migration is persisted on the next accepted action. Historical job definitions and economic rules must remain stable or gain an explicit save migration. Clearing site data removes the campaign.

The campaign contains two Intern, three Junior and two Senior Analyst jobs. Older two-job saves continue into Junior investigations.

## Assistants

On the dashboard, expand **Assistants** to hire Kit ($250) or Dev ($600) once per campaign. An Intern can hire early; the employee stays idle until a previously completed job is below the player's rank. Employees automatically rotate eligible jobs, independently of player reports. Their earnings only change the balance and ledger. An exact-balance hire ends the campaign.

Initial tuning is in `src/assistants.ts`. Kit covers Intern jobs; Dev covers up to Junior once the player has surpassed that rank. Base durations are 60 and 40 active seconds respectively. Developing jobs take 1.25× as long; higher career tiers multiply the base by rank plus one. Payouts are 10% of the job's maximum reward, rounded to whole dollars. The employee panel shows the current assignment, remaining seconds, payout and completion count.

Time advances in whole seconds during visible campaign play. The menu, hidden tab and closed browser earn nothing. Reload and Continue resume the saved whole-second checkpoint. Repeated progress updates replace the trailing time window in the save journal. Existing saves without employee actions start with an empty employee inventory; historical hires and assignments are replayed.

## Office studio

Use **Office** from campaign navigation. Buy and equip cosmetics with the shared ledger, or place, drag, move with arrow keys and remove earned plaques without a charge. Active investigations and patching resume after leaving the office; assistant work continues during visible play. The fifth job, Security update rollout, follows the corporate breach. Complete it to earn the Junior plaque and unlock Senior Analyst. Finish both advanced jobs for the final plaque. See `src/office.integration.md` for the event contract.

## Seven-job save compatibility

Valid v1 and v2 action journals replay in the existing storage slot. Five-job saves earn the same two plaques, preserve placements, balances, transaction IDs and in-flight assistant tasks, and open the university at Senior Analyst rank. The optional validated `legacyWorkThrough` index marks pre-expansion entries. These entries use the old assistant career cap (Junior) so past payouts, timing and purchases cannot be reinterpreted. New entries use the expanded eligibility; clock compaction cannot cross the boundary. New campaigns start with boundary zero. Historical prices, rewards and authored hints remain unchanged. Older builds cannot safely replay newly expanded journals; use a separate browser profile for downgrade testing.

Bankruptcy uses the authoritative zero-balance terminal state. The cutscene can be skipped or bypassed by reduced-motion preference. Reload restores terminal status immediately; only confirmed restart replaces the journal.

## Company contracts
Compare deterministic company offers for unlocked jobs. Accepting locks terms, no upfront payment; original assignments remain available, failed reports retain accepted terms and base penalties, successful settlement uses one authoritative ledger entry. See src/contracts/INTEGRATION.md.

## Campaign victory
Completing all seven primary jobs shows the campaign summary with final position, balance, reputation, plaques and employee count. Return to office or restart with confirmation. Bankruptcy takes precedence over victory.
