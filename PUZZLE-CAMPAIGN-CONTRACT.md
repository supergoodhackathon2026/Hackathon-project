# Night Shift puzzle campaign — historical shared contract (RD7)

**Current authority:** RD9 permanently succeeds RD7 as sole integration developer. The following is the preserved historical v4 contract; for new Help Desk v5/scenarioVersion 2 campaigns and current ownership, use [HELP-DESK-REFINEMENT-CONTRACT.md](HELP-DESK-REFINEMENT-CONTRACT.md). No historical rules or definitions are overwritten.
Frozen starting application: 490141e16a4860f3b609b30e3b7d08a8d484846b (all six exact-head workflows green). Work exclusively from integration/puzzle-campaign-testing or isolated developer branches based on this SHA. Description.md is user-owned: never edit, overwrite, rename, move, delete or commit changes to it. No main/frozen branch writes, force pushes, external APIs or runtime AI.

## Stable identities and progression
Proposed stable IDs for RD4's six authored side puzzles; coordinate any mismatch with RD7 before changing IDs. Use the existing canonical job definition registry and runtime validation; no new parallel registry of gameplay definitions.

| Requirement ID | Career | Main | Equivalent side |
|---|---|---|---|
| identity | Intern | nd-014 | side-account-recovery |
| connectivity | Intern | network-021 | side-basic-connectivity |
| permissions | Junior | personal-033 | side-folder-permissions |
| incident | Junior | breach-047 | none |
| configuration | Junior | patching-052 | side-service-configuration |
| network-incident | Senior Analyst | university-061 | side-network-outage |
| dependencies | Senior Analyst | ai-073 | side-app-dependency |

Side titles: Account access recovery; Basic connectivity troubleshooting; Shared-folder permissions; Service configuration troubleshooting; Complex network outage; Application dependency failure. Each requirement awards at most one advancement credit. Two Intern requirements unlock Junior; all three Junior requirements unlock Senior Analyst; both Senior requirements complete career. Within a career, unlock the next main/side group when previous group has credit. An unattempted alternative remains optional after credit, subject to terminal victory/bankruptcy. The incident group has no equivalent side: its single failed paid attempt exhausts alternatives. This is a deliberate design decision to preserve seven main slots with only six alternatives; owner may review. No global completed-job count for promotion.

## Rules, journal and projections
Historical envelopes 1/2/3 and their economy versions and reducers are immutable. Proposed new envelope v4 with rulesVersion:2 and economyVersion:3, experience operations-v1, legacyWorkThrough:0. Old saves do not migrate into puzzle rules. New game only after full integration, no implicit conversion. Single journal and ledger; never persist independent UI progress. A state projection can expose rulesVersion, paidReports by job (original filed result incl attempt), recoveryReports by attempt, credits by group, active attempt mode paid/recovery, assistant task receipts. Existing reports/history must not erase a paid result on recovery. Globally increasing attempt IDs; stale job/attempt/revision/step rejected.
Job projection statuses: locked, available, in-progress, completed, failed, recovery-available, recovered. Project paid and recovery eligibility independently so a failed paid result stays visible. start is one paid attempt; retry rejected for puzzle rules; startRecovery requires all members' paid reports Failed, group unsatisfied, rank accessible, live balance, no active job. Recover using real validated puzzle from fresh state, current verification, no positive settlement or further charges (including paid hints); failed recovery repeatable, successful recovery grants only missing group credit. No recovery after bankruptcy or victory. Positive balance required. No reopening accepted paid jobs. Paid alternatives after earned group credit do not add credit.
## Penalties and economy
Classification derived from accepted simulation before/after, never from arbitrary UI labels. Required service true to false (or documented harmful patch attempt) costs a deterministic amount once per accepted operation, capped by balance; no charge on inspect, read, select, verification or rejected no-op. Receipt ID job/attempt/N/harm/revision/R (or patch step), label and exact amount, existing ledger. Multiple affected services in one transition incur one charge; repair no refund. Patch harm must not also reduce settlement for the same economic loss; preserve score educational consequence. Recovery harm recorded for feedback but zero monetary charge. Proposed baseline $1000, preserve existing main reward schedule for calibration; side prices and assistant hire adjustment subject to verified scenario analysis.
## Assistant adapter
RD5: supply pure capability/task catalogue and validated action/finding adapter, not a wallet or independent state. assignAssistantTask {jobId,attempt,employeeId,taskId,revision?}; completeAssistantTask same scoped IDs plus revision/step if applicable. One completed task per assistant per attempt; unique task receipt per attempt, prevent duplicates across assistants. Assignment records scope; completion revalidates capability, current puzzle and accepted action/read-only evidence, records output; never mark objectives directly or verify/submit. No passive work events or income in rules v2; old work behavior unchanged. Availability derived from assignment receipts; no timer or external AI. RD7 owns reducer and persistence.
## Developer interfaces
RD1: use accepted action feedback and read-only projection; training isolated; never auto-solve or advance on a click.
RD2: career unlock metadata derived from rank and job concepts; essential concepts accessible before assignment, previously unlocked remain; relevance stars not solutions. Local client docs keyed by stable job ID.
RD4: deliver six unique local puzzle definitions and real operation adapters, objective checks, current verification, report examples, harmful transition metadata, price proposals. Do not change global reducer, save or economy policy.
RD5: deliver task descriptors/capabilities/validation as above; use existing employee IDs kit/dev, no passive income in new rule path.
RD6: career map consumes RD7 projection only; dedicated map/achievement/history pages, callbacks to start/startRecovery/navigate; no independent progression. Keep active job mounted or safely restore scope. Puzzle rules hide completed-job practice; legacy practice retained as applicable.
All developers: preserve seven main IDs, existing simulation tools, visuals and historical replay. Changes require exact-head tests and handoff. No claim of finished redesign until integrated and verified. 
