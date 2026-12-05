# Educational debrief — RD4 handoff

Base: 97b36d6152f2c8c177222507ba719f5b67135c3e. All files are isolated in src/debrief except the branch-only verification workflow. No authoritative report, game, save, pricing, or navigation change.

## Review of existing reports

The main report page repeats tier, score, settlement and contract text, and historical InvestigationFeedback repeats the result. Operations reports store summary, objectives, strengths and improvements; the last two duplicate objective feedback. The summary is a single technical string (settings, preserved IDs, timeline, sessions or processes); it does not capture sequence, mistakes, or recoveries. Patching reports retain score and settlement but no serviceReport; active simulation progress includes inspected/verified/installed and rejected counts. Historical investigation reports retain tier/score/delta/reputation, not objective-level checks. The save journal retains accepted actions; current state is unsafe for reconstructing older jobs because it belongs to the latest assignment.

## RD3 integration

Import JobDebrief and historyForReport from "./debrief". The component is entirely read-only: no act, submit, retry, settlement, localStorage or navigation props.

On the existing result screen, replace duplicate score/settlement/ContractTerms and Operations report text with:

```tsx
<JobDebrief job={job} result={state.result}
  history={historyForReport(campaign,job.id,state.result)} />
```

Guard with existing result/job/campaign availability. Keep the existing retry and return-to-dashboard buttons outside the component. For legacy investigation results, preserve authored finding explanations where previously allowed (only after nonfailed outcomes), preferably in a separate expandable panel without duplicate score/settlement. Failed reports must not expose authored solutions. Do not use live inspect(state.operations) as a fallback for an older result. Preserve terminal bankruptcy/victory and all settlement gates.

For completed report review, RD3 owns a read-only selectedJobId route or local UI state. Resolve findJob(selectedJobId) and state.reports[selectedJobId]; mount the same component using those values and the validated campaign journal. Never call update or dispatch in report navigation. Existing reports map stores only the latest filed result per job; no claim that earlier failed reports are individually navigable. Keep historical results and save envelope unchanged. The history adapter uses in-memory replay of the existing transitions including the legacy replay boundary; it never writes journal, state or wallet. It matches the latest filed result against the supplied authoritative result and returns undefined on missing, incompatible or mismatched history. Memoize by campaign reference/job/result if necessary; for very long journals RD3 may supply cached report-scoped data. Never call historyForReport on every unrelated clock tick.

## Data interface

DebriefProps: job {id,title,company}, result (existing game.Result), optional history (DebriefHistory). History contains jobId, attempt, mode, accepted journal actions with original step and attempt, recovered/unresolved/prevented observations, services, hintCount and actual ledger charges, and optional patch/legacy details. The adapter does not calculate money or scores; displayed result is the filed authoritative value. Its in-memory replay calls the existing reducer (which reproduces historical settlements in a disposable state only). Concern detection is educational, not a new acceptance rule. A negative transition must be observed or an explicit verification must reveal missing evidence/chronology; initial adverse conditions are not attributed to the player. A recovered item means the condition is absent at the selected filed result, not necessarily that a particular action alone fixed it. Rejected patch attempts remain recorded even when the job succeeds. Prior attempt observations are labeled by attempt. Not all possible errors are recorded; unavailable history is explicit. No new persisted data or actions are proposed.

## Verification

debrief.test.ts uses real accepted game transitions to produce seven filed reports, a failed first attempt, recovered mistakes, a legacy partial report and missing history. It tests replay and immutability. examples.ts and verification/ provide isolated browser examples using those actual reducer-generated results, not a production campaign navigation test. The dedicated workflow runs npm test, npm run build, then Playwright captures. See exact-head CI for actual results and screenshot artifacts. RD3 must perform integrated result navigation, historical reload, retry and full campaign checks after mounting.

## Completion refinement
Use the same mounting contract above. Optional history now includes resultKey derived from the exact stored Result; JobDebrief rejects history for a different result or job. Always use historyForReport with the validated campaign and the selected stored report. ReviewOverview and objectiveLesson are display-only, deterministic local teaching content. They never assign points or infer that a passed check necessarily involved a player change. Report-specific successful checks and recovered/unresolved observations are shown separately from general recommendations.
RD5 career statistics / practice PR #108: completed report links should pass the stored report job ID to an RD3-owned read-only route, not a practice or submission action. Do not re-run settlement via a campaign action. Report navigation may use local selection; preserve campaign ID and journal, and respect bankruptcy/victory route and clock policy. Historical report details unavailable from the stored journal must remain marked unavailable. Fixture reload restores serialized example journals and asserts immutable ledger/journal; this is isolated browser verification, not proof of RD3 mounting.
CI uses the known-good total-testing Ubuntu 24.04 temporary runner prefix and pinned Playwright 1.56.1; application package and lockfile are unchanged.
