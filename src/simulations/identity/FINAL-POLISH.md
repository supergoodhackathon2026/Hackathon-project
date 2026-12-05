# Identity final polish — RD1 handoff

Base is exact PR #84 `12320892eafe5f1a708d485c83c67c839c4c51ed`. RD3's refined checkpoint `95d0f829387f8b9eb06ce9a29264e2cc7f211df2` already contains this ancestor and the tutorial/grant mounts. This branch is deliberately based on #84, not a recreation of those features. The PR changes only identity UI, its scoped styles and tests/CI. Integrate the descendant commits, not a replay of #84.

## Presentation-only changes

- Authentication rows show original outcome and separate current session state, compact timestamp column and sorting semantics; keyboard-focusable scroll region. Event and session inspection links in both directions focus the selected detail. Neutral device labels and original IDs/evidence retained.
- Contextual expandable free reference with eight general concepts; no job-specific procedural answers. Account disabling shows actual session count and possible disruption, session revocation shows service impact. Action receipts distinguish change, interruption, restore, rejection, already configured and pending; successful receipts are gated by actual controlled props, not optimistic local simulation. The model preflight is read-only.
- Personal mailbox authentication is governed by existing operations settings rather than the identity model's static MFA field. Without optional current authentication prop, the desk directs the player to Application grants instead of displaying stale password-only status.
- Existing seven-step tutorial uses its original sessionStorage key. Legacy dismissed preferences still work. New step values support pause/resume, including remount and reload; never writes campaign state. Guide remains inline, skippable, no modal or new tutorial system.
- Scoped slate palette, blue selection/focus, textual success/warning states, compact table and responsive filters match RD6's existing desktop conventions. No host geometry changes.

## RD3 integration

Existing mounts work unchanged. Optional enhancement (not required for current integration): make the existing OperationsDesk edit callback return its authoritative accepted boolean from act after updating notice, and pass `onAction={action=>edit({tool:"Identity desk",action})}` and `onChange={(key,value)=>edit({tool:"settings",key,value})}` rather than void wrappers. Both identity components accept void or Promise<boolean>; on explicit rejection they can distinguish a stale request from a pending request. Without this optional acknowledgment, receipts still never show predicted success as applied, and the existing parent notice handles rejected actions. Optionally pass `authenticationLabel={id==="personal-033"?s.settings.mfa:undefined}` to IdentityDesk; applied only to mailbox owner, not support. Keep current pending fieldset, action scopes and final verification unchanged. No new objective or action, no save schema or economy change.

CI tests the committed head directly; then in the disposable checkout switches to the exact refined baseline and overlays only identity folder and focused test script from candidate, with existing production mounts and RD3's actual runtime. Test-only script extends existing full campaign browser checks; does not commit any shared test script or integration change. The refined combination must be retested when additional candidates are incorporated.
