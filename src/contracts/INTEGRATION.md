# Company contract module — integration notes

Scope: PR #39 baseline `53d57474ad3223c56433a5568da1ecb5e5a68196`. All code in this folder is isolated; the existing campaign does not yet dispatch contract actions. No changes to shared game.ts, jobs.ts, main.tsx, save.ts, useCampaign.ts or the economy ledger.

## Rules and configuration

Companies are fictional intermediaries competing to sponsor the same original investigation, not alternative evidence sources. Each offer references a current catalogue job. A job keeps its existing title, evidence, objectives, career and prerequisites. All company requirements, bid multipliers and reputation bonuses are configurable in `contracts.ts`; terms version 1 is deterministic and uses integer basis points. Reputation 0–100 increases optional bids; Silverline unlocks at 5 and Summit at 12 plus Junior. A direct original assignment at 100% of the authored maximum remains available irrespective of reputation and declined offers. The original route cannot be declined; optional offers can be declined per job. No auction, upfront payments, real money or external calls.

For a $400 job at reputation 0: direct $400, Fieldstone $420. At reputation 10: Fieldstone $428, Silverline $472. For the $800 Junior job at reputation 16: Summit $1,051. Success uses the accepted maximum × score/100, partial uses the existing job partial rate, failure uses the unchanged original maximum × failure rate. Existing bankruptcy clipping remains the reducer's responsibility. These provisional values need balance review.

## Required authoritative integration (RD3)

1. Add `contracts: ContractState` to State; initialize with `initialContracts()`; extend Action with `ContractAction` and dispatch before job-specific action guards. The structural `ContractContext` uses existing state fields. Use the combined job catalogue, including patching jobs, not an independent list.
2. Decline: call `transitionContracts(s.contracts,s,action)`; if it returns the same object reject the action, otherwise update only contracts. Never change player completion, active job, reputation or balance.
3. Accept: validate the exact current quote via `transitionContracts`. If changed, atomically invoke the existing validated start transition for `action.jobId` on the original state and verify it changed, entered active status, and its attempt matches `accepted.initialAttempt`. Only then attach the accepted contract to the new state. If the start fails, return the original state. Do not permit another start or acceptance while a job is active or awaiting failed-report retry. A legacy/direct start may leave accepted null (base reward); optionally route new UI starts through the direct offer, but preserve old start events.
4. At each report settlement path (investigation and patching), after the existing legal submission and score checks, call `settlementForReport(s.contracts,s,definition,a.attempt,scored.score,scored.tier)`. Null means reject the submission. With no accepted contract, the original payout rules apply. With a contract, use the returned value as the replacement delta, not a bonus. Clamp to available funds, apply the existing single transaction ID `jobId/attempt/attempt` with `applyTransaction`, update result.delta and preserve reputation/career/plaque/assistant logic. Never create a second contract payout. Preserve failed contract terms across retry; clear the accepted contract and completed job's declines only after the validated non-failed completion via `afterReport(s.contracts,s,next,definition.id,a.attempt)`. Reject stale/completed actions as before. Do not apply contract rates to assistant income.
5. Save: existing v2 event replay can reconstruct contract declines and accepted terms using validated action events. A quote is stored in the accept action, checked against the deterministic historical reputation and v1 config during replay. Preserve original terms/config and catalogue reward history or version/migrate explicitly before changing them. Old v1/v2 histories without contract events replay with an empty contract state and unchanged base settlements. No separate storage. The module also exposes versioned snapshot serialization/restoration for test fixtures or a future snapshot-based adapter; restoration validates known offer IDs, historical quotes and binding to the active or failed job. It does not constitute a second game save.
6. UI: mount controlled `ContractBoard` on the dashboard in place of or alongside existing available job cards. Pass current authoritative context, contract state, dispatch callback and combined catalogue. On accepted action, navigate to case only when authoritative start succeeds. Show frozen terms in the investigation/report view; preserve retry and direct fallback. Clear/reset only through the existing campaign reset. Declining an optional offer must not hide the base job.
7. Combined verification: add end-to-end tests against the actual reducer for acceptance/start atomicity, contracted report payout through a single existing ledger transaction, failure/retry, save replay with office/assistant/patching events, and zero-reputation campaign completion. Existing module tests exercise the real pinned job and reducer gates, but no shared authoritative contract payout is connected in this PR.

## Preview

From the repository root with Node 22.12+:

    npm ci
    npm run dev

Open `/contracts-preview.html` at the Vite local URL. Switch between example Intern and Junior states, adjust reputation, accept/decline bids, simulate a perfect report, and round-trip the module snapshot. Preview state is explicitly a fixture, does not use localStorage, and does not credit the actual player ledger.

To build the main game and independent preview:

    npm test
    npm run build
    npx vite build --config src/contracts/preview.vite.config.ts

The preview output is `dist/contracts-preview/contracts-preview.html`. This is not a live-game integration or public release. The eventual coordinator should include this module in the combined test/build pipeline and keep the existing campaign verification workflow.
