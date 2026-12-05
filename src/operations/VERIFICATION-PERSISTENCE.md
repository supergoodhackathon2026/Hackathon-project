# Persistent objective verification — RD1 handoff

Baseline: `048394531f4802ffd779bf972246926f2591ade2`. The per-objective confirmation history is part of the deterministic operations session, not a separate save, UI cache or source of settlement truth.

## Behavior

- Before the first verification, all objectives are not yet verified, even when their actual conditions already pass.
- Verify captures the current relevant values and pass/fail state for each objective. Repeated verification without an accepted change remains a no-op, free and does not complete the job.
- Accepted operations preserve unrelated successful checks. A previously successful check becomes invalidated if its predicate fails or relevant values change, even when the new values also satisfy the predicate (credential rotation or a different strong authentication method). Reversing that change still requires an explicit recheck. Previously failed checks remain labelled Needs attention until the next verification; the UI does not disclose live predicate success for unchecked changes.
- Relevant signatures use only the specific service conditions: identity session activity, account recovery/access or credential version, MFA method and grants; VLAN/routing rules and required inspections; required preserved snapshots, ordered timeline, containment/service settings; process dependency status and policy. No broad object hashing of unrelated tools, feedback or navigation.
- The legacy global verified flag remains the conservative final-submission gate, reset on any accepted operation. A new final verification remains required after an accepted operation, including unrelated inspections, but **retained confirmations do not disappear**. This retains old accepted-action/revision semantics; changing the gate to ignore accepted inspection events could invalidate historical journals that include a subsequent Verify. The UI distinguishes retained confirmations from current filing authorization.
- On retry the existing game reducer increments attempt and clears the global flag while preserving simulated progress. The history is attempt-scoped: old confirmations are ignored immediately, and the first accepted operation replaces the old history. A new attempt must verify again. No game.ts change needed.
- Current evaluation and all mandatory checks still drive report settlement. No stored confirmation is used to calculate score or payout.

## RD3

No authoritative changes required. Keep game.ts, jobs.ts, save.ts, useCampaign.ts, operation action envelope, ABI/schema version 1 and settlement/revision guards unchanged. Existing v1/v2 legacy reports replay as before; existing operations-v1 event journals replay identical accepted actions and revisions, plus deterministic derived verification history. Never store a second snapshot or serialize a new verification command. The historical session is reconstructed, not migrated from arbitrary stored session snapshots. Keep objective IDs/order stable for the existing scenarios. If changing retry behavior later, ensure attempt increments and current final gate resets. The old attempt history can be ignored until the next accepted event, as implemented here.

## RD6 desktop coordination

Minimal backward-compatible presentation addition to `DesktopObjective`: optional `verificationStatus` union (unverified, verified, attention, invalidated), with textual status and verified-only progress count. Legacy callers still use achieved/feedback. OperationsDesk supplies the typed status derived from the runtime. Keep the new optional property/rendering and CSS status styles when integrating other desktop changes. No navigation, physical scene, layout, appearance or audio changes.

## Patching

Already tracks verified devices independently in `Progress.verified`; accepted installation invalidates only the affected device. Evaluation checks both security and device verification. Rejected deployments add mistakes without removing unrelated verified results. No patching runtime/UI rewrite; added regression only.

## Verification

Run npm test, npm run build, and the existing hands-on browser campaign (with new focused verification assertions). The browser script exercises the actual live app: verify, unrelated operations, explicit recheck, application switch, office, reload, invalidation and correction, no duplicate Verify journal event, final filing gate, seven-job campaign, bankruptcy/restart. Unit tests additionally exercise all six operations scenarios, attempt-scoped retry and historical event replay, invalid/stale actions and duplicate settlement.
