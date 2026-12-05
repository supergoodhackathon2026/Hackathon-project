# Interactive cybersecurity training — RD1 integration

Exact frozen base `97b36d6152f2c8c177222507ba719f5b67135c3e`. The original FirstJobGuide is now the entry for a single action-driven practice incident, with the old guidance retained as an expandable reference. The Lantern Harbor Gallery ticket is not a campaign job. No authoritative files are committed in this PR.

## RD3 production route

The controlled `TrainingWorkspace` accepts `state:TrainingState`, `onAction:(TrainingAction)=>boolean`, notice, onExit and onRestart. `TrainingRoute` is the ready-to-mount controller with a separate sessionStorage journal, validated deterministic replay and an optional onComplete callback. Use the existing FirstJobGuide entry in OperationsDesk and optional `TrainingEntry` in the main menu/dashboard. Do NOT mount the practice controls inside the campaign operations reducer or leave the assistant work clock running.

1. Import `TrainingEntryContext,TrainingEntry,TrainingRoute` from `./simulations/training/TrainingRoute` in App.
2. Own a UI-only `training: {restart:boolean}|null` route flag. Pass `screen !== "menu" && !training` to the existing useCampaign hook. This pauses assistant work during practice; don't dispatch work, start, report, hint, hire or progression events from training.
3. After the existing App hooks, when training is active render `<TrainingRoute restart={training.restart} onExit={()=>setTraining(null)} onComplete={optionalUiOnlyCallback}/>` instead of all campaign controls. Keep the underlying screen and application route unchanged so returning restores the exact entry location. No additional campaign save.
4. Wrap the existing normal App tree in `<TrainingEntryContext.Provider value={restart=>setTraining({restart:!!restart})}>`. Existing FirstJobGuide automatically uses it. Add `<TrainingEntry/>` on the main menu for fresh players and replay, and optionally dashboard for convenient replay. Never make practice a prerequisite to starting a campaign.
5. Skip/pause/return exit the practice route. Pause saves accepted practice events and preserves the skip preference; skip dismisses unsolicited training but retains manual resume/replay. The report callback fires once on an accepted practice submit, not on reload. Keep it UI-only. Replay restarts the local scenario; no callback awards progression. The existing `night-shift.identity.guide.v1` dismissed preference is honored; old `step:n` instructional values cannot establish completed interactive stages and reopen the offer. The new `night-shift.identity.practice.v1` journal is sessionStorage-only, not the authoritative localStorage save. Refresh returns to the normal menu; Resume training reconstructs the last accepted practice stage. Corrupt/incompatible practice journals reset to a new offer. The journal limit is 1000 accepted actions; restart is available if exceeded.

`scripts/training-mount.mjs --test-only` implements the exact proposed mounts in the pinned checkout and adjusts the obsolete instructional-wizard browser assertions, without committing shared navigation or tests. RD3 should reconcile these mounts in the latest candidate and retain the focused training browser test. No competing tutorial component.

## Training flow

Open original ticket → inspect denied and accepted loaner events → inspect linked session → revoke returned loaner → verify actual conditions → explicitly introduce and repair a practice maintenance interruption → run current checks and submit practice report. The learner can revoke a legitimate session or disable an account and recover it. Failed/duplicate actions never move stages. Relevant changed checks become invalidated while unrelated successes persist; stale final verification never permits a practice report. No credentials or live systems.

## Coordination with RD2/RD6

RD2 contextual help should remain the existing free expandable tool concepts and paid assignment-specific hints. The training-only `IdentityDesk` observation/cue props are optional; ordinary campaign calls do not change action meanings or add inspection events. No incident answer is shown on real jobs. RD6 desktop styling and native keyboard navigation are reused; scoped practice highlights and inline guidance do not add overlays or focus traps. Do not add another onboarding system.

## Verification

CI builds/tests the committed tree, then applies the temporary RD3 mount and builds/tests the actual application. The dedicated browser script tests fresh entry without a campaign, every stage, wrong and rejected actions, pause/resume/reload, skip/restart/replay, narrow layout, keyboard, and an actual campaign with a hired assistant (70 seconds of practice time leaves the authoritative journal unchanged). Full seven-job campaign regression then runs with new entry/skip assertions. Screenshots are published as artifacts. The production route must still be mounted by RD3; do not claim the standalone branch's unmounted FirstJobGuide launches training.
