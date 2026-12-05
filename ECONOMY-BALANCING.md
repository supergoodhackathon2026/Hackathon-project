# Economy balancing — RD2 proposal for RD3
Baseline: 048394531f4802ffd779bf972246926f2591ade2 (integration/hands-on-playtest-1). Description.md read only. New policy is **not yet active in gameplay**; the existing reducers and all existing campaign saves still use the baseline configuration. RD3 owns authoritative wiring. No external services or new wallet.

## Baseline audit and proposed policy
Source of truth inspected: src/game.ts, jobs.ts and six case JSONs, simulations/patching/model.ts, office.ts, office-state.ts, assistants.ts, workClock.ts, useCampaign.ts, contracts/contracts.ts, operations/scenarios.ts, operations/OperationsDesk.tsx, save.ts. All prices in game dollars. Starting balance 1000 in both policies; ledger opening entry exactly 1000. Career progression remains two distinct Intern jobs, three distinct Junior jobs, then two Senior Analyst jobs; no spending prerequisite. Assistant completions do not promote. Reputation bounds 0–100, report changes +8/+5/+1/-4 at Exceptional/Successful/Partial/Failed. Job prerequisites/order and IDs unchanged.

| Job ID | Max reward old → new | Partial old → new | Failed loss old → new | Rationale |
|---|---:|---:|---:|---|
| nd-014 | 400 → 300 | 140 → 105 | 120 → 90 | Beginner reward; accessible recovery |
| network-021 | 550 → 420 | 193 → 147 | 165 → 126 | Reward promotion without buying whole office |
| personal-033 | 800 → 600 | 280 → 210 | 240 → 180 | Junior income step |
| breach-047 | 1100 → 800 | 385 → 280 | 330 → 240 | Increased complexity without sudden windfall |
| patching-052 | 1200 → 950 | 420 → 333* | 360 → 285 | Larger client job, still above breach |
| university-061 | 1600 → 1250 | 560 → 438 | 480 → 375 | Senior Analyst savings milestone |
| ai-073 | 2100 → 1600 | 735 → 560 | 630 → 480 | Highest reward, less excess final cash |
| Total direct maximum | 7750 → 5920 | | | 23.6% reduction |

Investigation evaluation: score from authored objectives, Exceptional >=95, Successful >=80, Partial >=60; success/exceptional rounded score percentage of quote/base; partial rounded 35%; failure rounded -30% of BASE (not premium). Failure losses clamp to current balance, zero terminates. Correctable operations checks are free and mandatory; live operations submission is Exceptional 100 or Failed <=59. No new immediate mistake charge. *Patching uses existing reward minus rejected deployment count × patchPenalty, score 100 minus 10 per rejected deployment when all devices verified; partial-rate column is nominal catalogue rate, not actual patching payout. Patch penalty 120 → 95 (proportional to new maximum); failed tier still uses 30% base. Existing patching behavior not redesigned.

### Hints: complete audit
Legacy investigation has four hints; live operations uses only three, historically priced at first three catalogue entries (last one already gives full procedure). Patching has four in both modes. Revised first hint cheap and all sequences strictly increasing; final at least 4× first. Keep the existing authored procedures. Historical hints never repriced.

| Job | Legacy four old | Legacy four new | Live three old | Live three new |
|---|---|---|---|---|
| nd-014 | 25/40/65/100 | 20/40/70/110 | 25/40/65 | 20/45/110 |
| network-021 | 35/60/90/130 | 30/55/90/145 | 35/60/90 | 30/65/145 |
| personal-033 | 50/85/125/180 | 40/75/120/190 | 50/85/125 | 40/85/190 |
| breach-047 | 70/110/160/230 | 55/100/155/250 | 70/110/160 | 55/115/250 |
| patching-052 | 80/120/160/200 | 65/120/185/290 | same four | same four |
| university-061 | 110/160/240/320 | 80/145/220/350 | 110/160/240 | 80/165/350 |
| ai-073 | 140/210/300/400 | 100/180/270/430 | 140/210/300 | 100/205/430 |

Lower first costs encourage help; mid hints escalate with complexity; full procedure is priced as a shortcut rather than a trivia answer. The old patch/breach ordering inconsistency is removed in v2. On retry keep hint index and charged IDs; no second charge; no hint auto-submit.

### Cosmetics (all 18)
Default-owned equipment stays owned, prices listed for completeness (no change); equip free, no skill effect.
| Stable ID | Old | New | Reason |
|---|---:|---:|---|
| desk-oak | 80 | 80 | Default owned |
| desk-carbon | 120 | 550 | Mid desk |
| desk-white | 150 | 1850 | Premium |
| computer-classic | 60 | 60 | Default owned |
| computer-neon | 110 | 850 | Deliberate investment |
| computer-retro | 130 | 600 | Mid computer |
| monitor-studio | 70 | 70 | Default owned |
| monitor-ultrawide | 140 | 2200 | Premium beyond Intern budget |
| monitor-amber | 125 | 750 | Mid monitor |
| chair-mesh | 65 | 65 | Default owned |
| chair-leather | 135 | 1700 | Executive, would consume nearly all Intern funds |
| chair-violet | 115 | 500 | Mid chair |
| wall-slate | 90 | 90 | Default owned |
| wall-sage | 100 | 350 | Accessible early |
| wall-midnight | 145 | 1400 | Save for it |
| decor-plants | 35 | 35 | Default owned |
| decor-lamp | 55 | 180 | Accessible decoration |
| decor-books | 40 | 120 | Accessible decoration |

12 unowned items cost 1365 → 11050. All 18 sticker prices sum 1765 → 11450; six defaults sum 400, not charged. After first direct job old balance 1400 (can buy every unowned cosmetic and retain 35). Revised after first/second/third is 1300/1720/2320. After three jobs can buy ultrawide but leave only 120; cannot own entire collection. No new career purchase lock.

### Assistant scheduling and investment
| Employee | Hire old/new | Base seconds old/new | Eligible work |
|---|---|---|---|
| kit | 250/500 | 60/65 | Completed Intern jobs once player is Junior or Senior |
| dev | 600/850 | 40/45 | Completed Intern when Junior; completed Intern and Junior when Senior |
Both can be hired even as Intern, including before a single job. Neither works before promotion after job 2. Eligible options are catalogue order, completedTasks modulo eligible count; work in progress never changes its frozen duration/reward when promotion occurs. Clock advances only when visible gameplay outside menu and at least one worker has a task, no offline income; action max 60s, real tick caps delayed callbacks at 2s. Prior replay uses legacyWorkThrough rank cap 1 where applicable, then current rank. Work is not blocked by office/menu-independent purchases during active play (menu pauses). Duration = ceil(base seconds × (1 + rank of delegated job) × difficulty factor), Beginner 1, Developing 1.25, other 1. Reward = round(base job max × fraction), old 0.10/new 0.11. Increased fraction offsets lower job rates; total income still falls; increased upfront cost prevents effortless double hire. No premium contract multiplier for assistant tasks. No changes to eligibility, task order, clock, or cap.
| Delegated job | Kit duration old/new | Dev duration old/new | Payout per task old/new |
|---|---|---|---|
| nd-014 | 60/65 | 40/45 | 40/33 |
| network-021 | 75/82 | 50/57 | 55/46 |
| personal-033 | n/a | 80/90 | 80/66 |
| breach-047 | n/a | 80/90 | 110/88 |
| patching-052 | n/a | 80/90 | 120/105 |
| university-061, ai-073 | n/a | n/a | not eligible |

### Contracts
Quote = round(baseReward × (baseBps + reputation × bonusBpsPerReputation) / 10000). Direct always base. Eligibility remains actual career/job/prerequisites, rep >=5 for Silverline and >=12 plus Junior for Summit; Fieldstone Intern/0. Frozen accepted max used across retries; losses based on base. No extra bonus transaction.
| Company | Minimum | Old base+bonus/rep (bps) | New | Reason |
|---|---|---|---|---|
| Fieldstone | Intern / 0 | 10500 + 20 | 10250 + 5 | Modest first bid |
| Silverline | Intern / 5 | 11500 + 30 | 10750 + 10 | Earned premium |
| Summit | Junior / 12 | 12500 + 40 | 11250 + 15 | Meaningful but capped inflation |
Max old at rep100: 1.25/1.45/1.65; new 1.075/1.175/1.275. No termsVersion change necessary if economy policy binds whole campaign and accepted snapshot remains frozen.

## Deterministic balance audit
Reproducible with src/economy/analysis.ts and audit.test.ts. Initial exact-head executable run 47548188618 passed 150 tests/27 files and production build. Scenario duration is **visible active minutes** (not wall clock including idle menus/hidden tabs), jobs finish at weights 2/3/3/4/3/5/5 of 25 total: Junior at 20%, Senior at 60%. No idle grinding after completion. Hires at start or just after specified job, before next contract. Ordinary buys first hint each job plus second for jobs 3 & 6; failures adds two failed Job 2 and one failed Job 4 attempts within same fixed time budget, all eventually pass. Premium chooses highest eligible quote at acceptance, using actual generateOffers and calculateReward; direct otherwise. All successes use 100 (mandatory operations checks); patching no rejected deployment. Cosmetic spending attempts books at start, lamp after job1, sage after job2, ultrawide after job3, leather after job5, white desk after job7; skip unaffordable without retry. Simulation tracks actual eligible task rotation and frozen assignment terms, no assistant income during first 20% of campaign; old both-assistant income and final balance checked against real authoritative reducer work journal on all three durations. This is a sensitivity model, not measured player pacing.

| Scenario | 20 min old/new final | 30 min old/new final | 40 min old/new final |
|---|---:|---:|---:|
| Perfect | 8750/6920 | 8750/6920 | 8750/6920 |
| Ordinary | 7995/6280 | 7995/6280 | 7995/6280 |
| Failures | 7335/5788 | 7335/5788 | 7335/5788 |
| Kit hired at start | 9165/6927 | 9490/7164 | 9830/7447 |
| Kit early + Dev after job2 | 9620/6843 | 10500/7471 | 11395/8201 |
| Dev hired after job5 | 8650/6487 | 9000/6641 | 9245/6891 |
| Cosmetic focus | 8130/2720 | 8130/2720 | 8130/2720 |
| Best eligible contracts | 11536/7891 | 11536/7891 | 11536/7891 |
| Premium + both + ordinary hints | 11651/7174 | 12531/7802 | 13426/8532 |

Ordinary hints cost 755 → 640; three failures 660 → 492. Cosmetic focus spends 620 → 4200 and one purchase is skipped in revised. Premium direct compensation increases 7750 to 10536 (35.9%), revised 5920 to 6891 (16.4%). At 40min even the premium+both-hire scenario earns less than the full unowned cosmetic collection before cosmetic spending.

| Assistant strategy | 20m gross old/new | 30m gross old/new | 40m gross old/new |
|---|---:|---:|---:|
| Kit early | 665/507 | 990/744 | 1330/1027 |
| Both early | 1720/1273 | 2600/1901 | 3495/2631 |
| Dev after job5 | 500/417 | 850/571 | 1095/821 |

Kit alternating Intern tasks revised earns 79 per 147 active seconds; first recoup on task 13 (507, 947 eligible active seconds; old task 6, 285 at 405s). Include prepromotion delay: at 20m campaign, 4m idle then ~15m47s eligible = just before ending. At 30m, both net +551 after 1350 hire cost; at 20m both net -77; 40m net +1281. Late Dev may not recover within 20–40m; early hire provides longer earning window. No artificial play-time cap; post-completion active grinding can still buy everything eventually. Owner should decide whether that is desirable; current scope preserves existing clock and career design. Revised rewards are provisional, not a claim of optimal balance.

## Versioning and RD3 integration (mandatory before enabling v2)
Files: src/economy/policy.ts (immutable policy 1/2), adapter.ts (typed price-bound catalogue, quote inputs, assignment terms), analysis.ts (test-only model, never import as app wallet). Do not replace shared economy engine; no changes to authoritative files in this PR.

1. Bind policy version at creation, never change mid-campaign. Keep v1/v2 envelope legacy (missing economyVersion =1); new campaigns should use envelope v3 with economyVersion:2, validated by policyForEnvelope. Keep existing storage slot; older builds reject v3 rather than silently replay wrong prices. Do not upgrade existing v1/v2 campaigns to v3 or reinterpret historical events. Reject unknown versions, validate header/events as before; preserve legacyWorkThrough and experience flags. No retroactive transaction, refund, or new ownership entry.
2. RD3 must thread selected immutable policy through initial, transition/transitionHistorical, restore/recordAction and UI. Initial balance and opening ledger from policy. Use economyAdapter(policy).jobs for findJob, catalogue reward, eligibility, careerFor, plaques, scoring/patch config. No job/prerequisite changes. Existing job definitions remain baseline metadata. Direct payouts and accepted-contract settlement must both use bound job values. Keep applyTransaction, transaction IDs, clamps, duplicate protection, report completion, score/tier rules and bankruptcy checks.
3. Both OperationsDesk and game reducer hint branch must use hintPrice(jobId,index, Boolean(state.operations)); validate index against scenario count, reject duplicates/stale revisions, and preserve purchased hint count on retry. For legacy investigation and patching use four prices from bound job catalogue; patch config uses identical costs. Display same bound price at buy button, confirmation and authoritative settlement. Existing operations hints historically use first three legacy prices, not revised schedule.
4. Contracts: listOffers/generateOffers/transitionContracts/restoreContracts must receive policy-bound catalogue and company config. Keep accepted snapshot maxReward and termsVersion 1; revalidate saved acceptance under same historical policy; calculateReward and settlementForReport use bound job/patch terms. Keep stale quotedMaxReward check and exact attempt/offer IDs. Do not recompute accepted terms from current reputation.
5. Staff/assistants: use bound employees for hire charge and Staff display. eligibleWork takes bound job catalogue, preserve rankCap argument (historical prefix), option rotation and current clock. assign uses adapter.assignmentTerms; stored task duration/reward freeze; advance settles task.reward unchanged. No work before eligibility, no new clock or passive income source.
6. OfficeView and transitionOffice use same bound cosmetic catalogue for price, affordability, exact balance warning and settlement. Default-owned items and equipment/plaque placement unchanged; getCosmetic visual metadata unchanged. Main dashboard, Investigation, OperationsDesk, Patching, Staff, contract offer components and any workstation UI price label use same adapter via current campaign policy. Never use latest-policy global default in replay.
7. Verify using actual live reducer/browser after integration: historical v1/v2 mixed journals with purchases, accepted quotes, failed retries, paid hints, assistant assignments/payouts, legacy rank cap, ownership/plaques and completed reports reproduce exact old ledger/balance; new v3 round-trips and refuses stale prices, unsupported versions, duplicate actions, bankruptcy; all seven hands-on jobs finish with no cosmetics; test each policy's UI price equals actual charge/reward; browser restart creates new v3 without mutating old stored journal unless explicit restart. No live authoritative integration in this branch.
