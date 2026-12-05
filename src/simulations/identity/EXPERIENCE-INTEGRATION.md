# Identity experience polish — RD1 handoff

Exact baseline: `b3769f04b7935d113ef6e9666829da5e6e5445e1` (hands-on playtest 2). This PR deliberately commits no edits to OperationsDesk.tsx, the operations runtime, scenarios, job registry, authoritative navigation, save or settlement. The existing IdentityDesk import automatically picks up the refined tools. The two remaining presentation mounts below belong to RD3. CI uses a test-only mount in a disposable checkout and builds/runs the actual live campaign with it; no test fixture replaces the reducer or economy.

## RD3 presentation integration

In `src/operations/OperationsDesk.tsx`, import:
```tsx
import {FirstJobGuide,ApplicationAccessPanel} from "../simulations/identity/IdentityExperience";
```
Wrap existing homeContent in a fragment with `{id==="nd-014"&&<FirstJobGuide/>}` before ClientCommunications. Keep existing client ticket and callbacks unchanged. Add:
```tsx
{app==="Application grants"&&id==="personal-033"&&
  <ApplicationAccessPanel fields={c.settings} settings={s.settings}
    feedback={s.message} disabled={pending}
    onChange={(key,value)=>void edit({tool:"settings",key,value})}/>}
```
Exclude "Application grants" from the generic settings-panel condition to avoid two controls for the same setting. Do not add a second settings state, alter objective predicates, or replace action payloads. The adapter uses the same field labels, keys, option values, and runtime dispatch. The tutorial is optional and nonblocking, with seven generic mechanics steps; skip/finish stores only a sessionStorage UI preference (not campaign state or a journal event). Reopen is always available on the first-job desktop; another browser session may offer it again. Contextual documentation remains in the identity tools and existing workstation documentation. No paid hints are modified.

`scripts/identity-experience-adapter.mjs --test-only` applies exactly these three presentation mounts to the pinned baseline in a disposable CI checkout, failing on mismatched anchors. RD3 should apply/reconcile the mounts manually against the current integration candidate; do not run the fixture script on a shared or frozen branch. The committed branch is deliberately not wired to show the new tutorial/grants panel until RD3 makes those mounts.

## Identity UI and replay

- Authentication log filters/search/sort/event selection are UI-only. All original fictional account, session, record IDs and details remain unchanged. Campaign tablet labels are neutral display aliases; original source detail and owner notes remain available on deliberate inspection. No automatic suspicious-row highlight or answer marker.
- The historical sign-in outcome is distinct from current session activity. Selected event links to its account and session. Search matches multiple terms, including display alias, original record text, account and timestamp.
- Account status, credential status, session access, authentication and recovery are shown in controlled panels. The read-only identity model preflight explains rejected controls without committing any state. Runtime still validates every dispatched action. Educational feedback explains effects rather than automatically remediating or listing the exact answer.
- Identity model, scenarios, hints, operation schema/revision, verification, save and settlement are unchanged. Existing sessions and historical journal events remain compatible.
- The existing hands-on browser script is updated for the neutral display label and focused identity tests; tutorial/grants assertions are conditional on the adapter mount for compatibility with the unmounted branch. The exact-head workflow tests/builds the committed tree, then tests/builds the ephemeral presentation-mounted tree and runs the live seven-job browser campaign. No gameplay terminal or network services are used.
