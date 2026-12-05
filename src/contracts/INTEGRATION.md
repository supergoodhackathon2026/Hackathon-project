# Company contract module — integration notes

Scope: authoritative integration on PR #45 baseline `78d36f0787c8937538cae883bdd62ff4b20955f0`, preserving PR #44 ancestry. The live dashboard now dispatches contract actions through the existing reducer and campaign journal.

## Rules and configuration

Companies are fictional intermediaries competing to sponsor the same original investigation, not alternative evidence sources. Each offer references a current catalogue job. A job keeps its existing title, evidence, objectives, career and prerequisites. All company requirements, bid multipliers and reputation bonuses are configurable in `contracts.ts`; terms version 1 is deterministic and uses integer basis points. Reputation 0–100 increases optional bids; Silverline unlocks at 5 and Summit at 12 plus Junior. A direct original assignment at 100% of the authored maximum remains available irrespective of reputation and declined offers. The original route cannot be declined; optional offers can be declined per job. No auction, upfront payments, real money or external calls.

For a $400 job at reputation 0: direct $400, Fieldstone $420. At reputation 10: Fieldstone $428, Silverline $472. For the $800 Junior job at reputation 16: Summit $1,051. Investigation success uses the accepted maximum × score/100, partial uses the existing job partial rate. Patching preserves the existing fixed per-mistake penalty: non-failed reward = accepted maximum minus configured penalty × mistakes, floored at zero. For both types, failed reports use the unchanged original maximum × failure rate (clipped to available balance). Existing bankruptcy clipping remains the reducer's responsibility. These provisional values need balance review.

## Authoritative integration and coordination checklist

- `src/game.ts`: adds ContractState, ContractAction, initial state, optional immutable contract metadata on Result, and atomic accept/start dispatch. The old start action still works for historical journals; an accepted contract blocks another start. Declines only affect contract state. Both investigation and simulation submit paths use the same settle helper, one existing transaction ID and unchanged reputation, career, plaque and assistant behavior. On non-failed settlement clear the accepted contract and the completed job's declines; retain the accepted contract and quote on failure/retry. Result metadata retains the terms after the active contract is cleared.
- `src/contracts/contracts.ts`: uses shared catalogue and careerRank, supports both investigation and patching settlement policies; all offers are deterministic. Do not apply accepted rewards to assistant income. Legacy uncontracted report settlement uses the original calculated delta exactly.
- `src/main.tsx`: controlled ContractBoard replaces available-job cards; direct offer remains labelled Open job. ContractTerms renders the locked maximum and company during both job types and report review, with report history metadata. Preserve the existing office, staff, bankruptcy and active-job route branches when combining advanced campaign changes.
- `src/Investigation.tsx`: show accepted maximum in report form, while retaining base failure penalty. Patching has its own existing mistake-based scoring/penalty; ContractTerms renders accepted maximum outside the simulation.
- `src/useCampaign.ts`: update now returns boolean after the existing locked write and validation, so acceptance navigates only when the action succeeded. Preserve this return contract when integrating. Existing save format and save.ts are unchanged; accepted action stores the exact quoted amount and replay checks against historical reputation. Existing v1/v2 journals without contracts restore at original base economics; no second save or ledger. New contract actions are unsupported in older builds. Version the terms and historical job reward configuration explicitly before changing them, or earlier contract events may reject replay.
- `src/jobs.ts`, `src/assistants.ts`, office implementation, patching model and shared save.ts remain unchanged. RD3 should retain its seven-job catalogue and career definitions, not copy the five-job baseline over them. The board and engine use the catalogue and career ranks, with no fixed campaign length. Re-run all tests and adjust baseline-specific fixture expectations only where necessary.
- The isolated preview remains available. Use the integrated reducer tests as authority for reward/ledger/persistence behavior.

## Preview

From the repository root with Node 22.12+:

    npm ci
    npm run dev

Open `/contracts-preview.html` at the Vite local URL. Switch between example Intern and Junior states, adjust reputation, accept/decline bids, simulate a perfect report, and round-trip the module snapshot. Preview state is explicitly a fixture, does not use localStorage, and does not credit the actual player ledger.

To build the main game and independent preview:

    npm test
    npm run build
    npx vite build --config src/contracts/preview.vite.config.ts

The preview output is `dist/contracts-preview/contracts-preview.html`. This preview is separate from the live integrated dashboard and is not a public release. Keep both verification workflows when combining branches.
