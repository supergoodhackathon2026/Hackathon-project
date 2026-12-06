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

## Completion refinement — RD1, RD2, RD5 and RD7 coordination

Browser failure 47600606299: actual account recovery selector was present, but nested label accessible text includes select options; exact label lookup timed out. Browser now selects the unique combobox by accessible name prefix, checks actual selected value, keeps real score/harm/recovery assertions, captures each failing case and proceeds to other cases before failing the suite. Earlier corrected exact checkpoint 3df1348e947623b098ab19ac000f291ac227e7e7 passed 259 tests, production build and all six actual tool browser paths (run 47601190491, artifact 15966758060). Later capability and report changes require their own exact-head evidence.

### Knowledge mappings (RD2 PR #123)
Reuse RD2's published article IDs, not a second unlock system:
| Job | Article IDs (available by rank) |
|---|---|
| side-account-recovery | accounts, authentication, credentials, sessions, recovery, mfa, evidence |
| side-basic-connectivity | ip, routing, segments, availability, verification, troubleshooting, evidence |
| side-folder-permissions | authorization, permissions, least-privilege, service-identities, evidence, verification |
| side-service-configuration | troubleshooting, compatibility, availability, processes, dependencies, evidence, verification |
| side-network-outage | routing, network-dependencies, isolation, availability, recovery-planning |
| side-app-dependency | processes, dependencies, service-identities, availability, verification |

Use RD1's six transferable ticket steps (#121) and RD2's records, article stars and documentation (#123) in the final shell. SideJobTool's local general reference is an isolated fallback; don't show two competing documentation surfaces. Client records now explicitly name available tools and investigation sequence without selecting answers. No automatic configuration edits. All six IDs and evidence IDs are unchanged.

### Exact assistant mapping (RD5 PR #125)
Kit remains Intern-only; junior/senior descriptors now Dev-only. No capability policy expansion.
| Job | Task ID | Capability | Accepted operation |
|---|---|---|---|
| side-account-recovery | collect-authorization | kit/dev | Evidence vault collect OR2 |
| side-basic-connectivity | inspect-reception | kit/dev | Network map inspect-device reception |
| side-basic-connectivity | collect-port-inventory | kit/dev | Evidence vault collect MP2 |
| side-folder-permissions | collect-role-request | dev | Evidence vault collect BA1 |
| side-folder-permissions | collect-review-agreement | dev | Evidence vault collect BA2 |
| side-service-configuration | collect-maintenance | dev | Evidence vault collect JW1 |
| side-network-outage | inspect-diagnostics | dev | Network map inspect-device diagnostics |
| side-network-outage | collect-closeout | dev | Evidence vault collect RC2 |
| side-app-dependency | collect-grants | dev | Evidence vault collect LM2 |
| side-app-dependency | collect-retirement | dev | Evidence vault collect LM3 |

RD7 supplies the authored opportunities to RD5's adaptRegisteredSupportingTasks(state, employeeId, opportunities) after registered-job and scope/capability checks. Require record/device not already collected/inspected; no player-supplied operation. Retain receipt and reservation validation. The tests exercise real operation acceptance, not the final RD7 receipt integration.

### Reports and recovery
SideJobReport additionally accepts optional history: {jobId, attempt, operations: readonly Operation[]}. Supply only the exact filed attempt's validated accepted operations in chronological order (including accepted assistant operations once, and final verify); never use live or another attempt's history. sideReportReview in report-history.ts compares original scenario checks to authoritative report objectives and replays history to corroborate recovered harmful transitions against the exact report. Missing, rejected or mismatched history produces an unavailable notice. Identical final reports can occur in distinct attempts, so caller must bind history to the exact paid/recovery receipt, not infer attempt from result equality. No financial computation. Use authoritative score, tier, settlement and hint history outside this component.

Recovery uses ordinary begin(jobId, globally unique attempt) and fresh revision 0, starting configuration, empty evidence/inspection and no current verification. Six tests solve a fresh high-numbered attempt with ordinary accepted actions after prior verified and harmful transitions. Isolated browser tests also check a separate attempt starts with original score and no harm/verification. RD7 alone grants eligibility, credit, zero charges and receipt persistence. Do not reuse prior paid attempt's journal or report as recovery progress. Earlier initial-state network probe incorrectly denied reception traffic even if visitor access was broadly allowed; the physical/managed policy result now reflects that insecure route, while objective additionally requires the intended Office segment. No new job, shared UI, save, or economy implementation.

### Acceptance boundary
Exact-head CI is reported in PR #124, not assumed from earlier green checkpoints. Keep the 7 main jobs unchanged. RD7 must resolve the versioned registry and integration of runtime/scenarios/clientBriefings deltas against the newer foundation, mount the tools and verify the actual campaign (including recovery and assistant receipts) before owner acceptance.
