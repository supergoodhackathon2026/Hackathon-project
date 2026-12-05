# Authoritative office integration contract

This branch incorporates PR #36's office components on top of PR #38. The scene, catalogue and visual design remain the teammate's implementation. The office route is now part of the same campaign shell.

## State and events

- `State.office` contains `ownedCosmeticIds`, `equipped` and `plaques`. The six equipped default items are included free in a new campaign; all other items cost their published catalogue price.
- `buyCosmetic` validates ownership, price and available funds, charges `applyTransaction` once using stable ID `cosmetic/<id>`, then owns/equips the item atomically. `equipCosmetic` only equips owned items, at no cost.
- `placePlaque` accepts an owned ID and finite normalized coordinates; the reducer clamps the 14% × 18% footprint to the wall. `removePlaque` preserves ownership and coordinates. Drag preview is temporary UI state, with one persisted action on pointer-up; arrow keys also move plaques.
- `awardCompletedPlaques` runs only after a non-failed player report. It uses configured career counts and stable `career-<name>` IDs. Intern completion requires two Intern jobs. A terminal career with implemented jobs earns its plaque when all jobs at that level are completed; an empty career earns none. The displayed completion date is the authored final case date, ensuring deterministic replay.
- The existing v2 action journal persists every accepted office action and deterministically reconstructs awards. Old v1 and v2 histories require no new fields or separate storage. The existing assistant time compaction and cross-tab handling remain unchanged. Older builds cannot read new office events. Future changes to historical cosmetic prices, career thresholds, terminal career content or plaque IDs need an explicit replay compatibility decision, especially if adding jobs to a previously completed terminal level.

## Shared-file integration checklist

- `src/game.ts`: retain office imports, office action union, initial state, early office action dispatch and report-completion award when combining other branches. Do not replace assistant logic or use a second ledger. If patching has its own report settlement path, apply the same completion award helper there.
- `src/main.tsx`: preserve the office screen and navigation, controlled Office props, plaque notification, and active job resume. Keep the existing assistant clock playing on the office screen.
- `src/save.ts` and `src/useCampaign.ts`: unchanged; office events already pass through the existing reducer, action journal and storage.
- `src/jobs.ts`: unchanged; award helper reads career configuration and job catalogue.
- `src/office.ts`, `src/OfficeView.tsx`, `src/office.css`, `src/office-state.ts`: keep as a unit. Sample fixtures remain only for teammate regression tests; no runtime sample inventory or balance.
- All visual upgrades are cosmetic. No effect on scoring, rewards, eligibility, reputation, tool access or assistant timing except the intentional purchase charge and possible bankruptcy.
