# RD4 side-job candidate — RD7 integration handoff

Published starting SHA: 490141e16a4860f3b609b30e3b7d08a8d484846b. Contract: PUZZLE-CAMPAIGN-CONTRACT.md on integration/puzzle-campaign-testing. Six unique definitions in src/operations/side-jobs. No modifications to the seven historical job definitions, scoring rules, economy or saves.

## Inventory and proposed economy (not enacted)
| ID | Rank | Group | Proposed reward | Three proposed hint prices |
|---|---|---|---:|---|
| side-account-recovery | Intern | identity | 300 | 20,45,110 |
| side-basic-connectivity | Intern | connectivity | 420 | 30,65,145 |
| side-folder-permissions | Junior | permissions | 600 | 40,85,190 |
| side-service-configuration | Junior | configuration | 950 | 65,120,185 |
| side-network-outage | Senior Analyst | network-incident | 1250 | 80,165,350 |
| side-app-dependency | Senior Analyst | dependencies | 1600 | 100,205,430 |

Main incident group breach-047 has no equivalent under published contract. Prices match existing equivalent main rewards as a conservative comparison; RD7 owns actual new policy and balancing, advancement-only recovery and penalty application.

## Runtime registration
The definitions are registered in existing operations/scenarios.ts through sideScenarios; begin, perform, inspect, objectiveVerification and automaticReport now handle all six through existing validated identity, evidence, topology, process and settings operations. No new journal payload, engine or schema. Existing historical operations checks and fixtures unchanged. The sideJobs export supplies complete single-source metadata for RD7's versioned canonical job catalogue. Do not append these to historical jobs (that would alter old career counting, victory and assistant pools). RD7 should register the new operation-only definitions in v4/rulesVersion 2 catalogue, adapting metadata and existing consumers without inventing legacy questions. Keep findJob/catalog/version behavior scoped to the new rules. job.kind must not route to questionnaire or legacy simulation. The draft deliberately does not modify jobs.ts or game.ts; old saves cannot select side jobs. Use exact published IDs and groups.

## UI mounting
For sideJobFor(session.jobId), branch inside RD7-owned OperationsDesk or new campaign controller. Render existing WorkstationDesktop with apps Documentation, Client records, ...job.tools, Verify & file and authoritative optional hints, plus valid assistant actions. Use ticket, concepts and documentation from definition; RD2 owns global knowledge unlocks and reference integration. Render <SideJobTool session={session} applicationId={app} onAction={op=>void edit(op)} disabled={pending}/> in the tool slot (wrap in disabled fieldset while pending). edit must use real jobId, attempt, revision and operation scope. Add authoritative filing button outside the controlled view; current inspect(session).readyToSubmit and all objective flags are separate; do not mark verification by UI click. Never mount hardcoded main network/identity/process console on these IDs. SideJobTool directly reuses existing tools with case-specific configs and probes. No mount to shared navigation committed.

For filed side results mount SideJobReport(jobId, report=result.serviceReport) within read-only report route alongside authoritative result tier/score/settlement/hint history (use RD4 existing JobDebrief as wrapper or adapt, avoiding duplicated checks). SideJobReport only displays filed check results and local lessons. RD7 stores paid/recovery reports and attempt context. No report settlement callback.

## Harm and assistant contracts
sideHarm(before,after,op) returns exact IDs/labels for protected check transitions true→false across an accepted action. It ignores inspection, collection, verification and no-ops. Protected checks include service continuity and security boundaries; initial broken conditions are not charged. Multiple affected labels are one harmful operation; RD7 determines monetary cost, receipt and recovery zero-charge rules. A restored condition causes no refund. Use before/after from actual accepted authoritative transition. Examples: Maple stop queue; Orchard revoke supervisor; Birch broaden reviewer or finance grant; Juniper suspend audit/widen listener; Ridgeway deny scheduling or open visitor archive; Linden restart retired public export or stop shared dependency. Keep all scenarios recoverable, no automatic objective completion.

Each definition contains assistantTasks with allowed kit/dev capability IDs, unique task ID, human-readable label and existing operation. sideAssistantAction(jobId,employeeId,taskId) returns only the matching action. RD5/RD7 enforce ownership, scope, receipt uniqueness, one task per assistant per attempt, freshness and actual accepted operation; reject an action if no longer applicable. All candidate assistant actions are collection or device inspection; player still must preserve evidence/inspect links and remediate. Do not synthesize objective success or payment. No passive work loop or new wallet.

## Beginner and education integration
RD1 guidance: read client report and source records, inspect systems, compare approved and actual configuration, correct, verify. Never select a correct record/setting for the player; no answer labels. RD2 concept arrays and local general documents are supplied per job; relevance stars indicate general documentation only. The three staged paid hint texts are local and prices proposed, not free disclosure. Training stays isolated. All content is fictional.

## Verification scope
side-jobs.test.ts exercises the same runtime begin/perform/inspect/report methods used by the campaign. Isolated browser fixture mounts actual tool components and replays accepted operation journal; no paid campaign or progression integration claimed. Branch-only workflow uses temporary pinned Playwright 1.56.1 installation. RD7 must independently verify new-rules selection, equivalence credit, paid failure, recovery, penalties, assistant receipts, report navigation, reload, and seven legacy main jobs after integration. Do not integrate until exact-head verification passes.
