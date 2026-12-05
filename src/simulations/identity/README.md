# Identity tools — RD1 checkpoint 1

Issue #54. Baseline PR #53, `6679ef560c999a08239d85a2e41b9ba7f4cf99e5`. This folder contains isolated fictional simulations only. Description.md and authoritative shared files remain untouched.

## Implemented

- `model.ts`: validated identity fixture definitions, serializable versioned account/session state, pure typed action transitions, deterministic initialization and validated snapshot restore. Credential rotation clears simulated exposure but does not implicitly revoke existing sessions; account disable revokes every active session for that account. Owner-approved sessions can be restored after enabled account, rotated exposed credentials and approved recovery channel. Unknown or unauthorized restoration is rejected. No real credentials or network.
- `IdentityDesk.tsx`: controlled reusable React tool with authentication log filtering/search, account inspection and access controls, individual session management, credential reset, recovery-channel controls and current security-settings view. Native buttons/selects/inputs, visible focus and status feedback. Component local state controls only tool navigation, filters and selection.
- `fixture.ts`: fictional training desk with two accounts, three sessions and four log events. Deliberately separate from Northline and personal-security jobs.
- `preview.tsx` and `preview.html`: independent graphical fixture, reset and JSON round-trip. No campaign or localStorage writes.

## Interface for RD3 and next cycle

Use `initialIdentity(config)`, `applyIdentity(config,state,action)`, and `restoreIdentity(config,value)`. `applyIdentity` returns {state,accepted,message}; rejected actions retain the same state object. On accepted actions authoritative integration should journal the typed action, not trust client-provided snapshots. Mount IdentityDesk with {config,state,onAction,feedback,disabled}; player action dispatch must be validated by the eventual framework. Feedback is explanatory, not a report score or transaction. Config carries owner-approval metadata for pure fictional restoration validation; state is not a security boundary. This model does not submit, score, pay rewards, manage hints or touch the campaign. Coordinate adaptation to #10/#13's exact published interfaces before job integration. Do not change game.ts/jobs.ts/main.tsx/save.ts/useCampaign.ts here.

Cycle 2 adds actionable MFA, app permissions, richer recovery configuration and repeatable legitimate-access/security verification, with contextual documentation and browser checks. The current security settings tab displays MFA only; this is intentional pending the next checkpoint. Credential rotation is a distinct repeatable action, not a reward. Snapshot validation checks structural consistency; authoritative history should use validated event replay. Both jobs must reuse this tool, not copy it.

## Run isolated preview

From repository root, run npm ci, npm run dev and open /src/simulations/identity/preview.html on the Vite local URL. Run npm test and npm run build for the campaign. Build the fixture independently using:

    npx vite build --config src/simulations/identity/preview.vite.config.ts

Output: dist/identity-preview/src/simulations/identity/preview.html.

Cycle 1 verification: pure transition tests, model serialization and static React accessibility smoke. Actual browser keyboard and interaction verification remains required in later cycles.
