# Training experience refinement — RD1 handoff

Starting point: integrated checkpoint `63a1d9727e044b7811961fa328b0d4b3cf4741f9`; PR #109 is already present. Do not replay it.

## Review findings and fixes

The existing interaction-driven scenario was functional, but its guide was primarily stage-driven. After a failed check or an interruption made while exploring, it could keep pointing toward verification instead of the actual blocked account/session/recovery prerequisite. A rejected restoration could leave the beginner guessing which tool to use. The stage-6 exercise also assumed the player had not disrupted services while exploring, and the stage-7 guide did not route back to repairs. The integrated identity tool additionally displayed RD2 first-use guidance inside the already-guided practice scenario, which could consume campaign educationSeen preferences. The hidden-but-mounted underlying entry could retain its initial skip state and show introductory guidance again after practice exit. The completion screen only offered generic return.

The existing practice reducer keeps the same accepted action meanings, objective predicates, stage progression, journal key and version. Updated educational messages are derived on replay. New practiceGuide derives instructions and control cues from current simulated conditions, including disabled accounts, unapproved recovery, missing legitimate sessions and stale checks. Failed or unrelated inspections give specific deterministic feedback; direct session inspection is now possible in practice in addition to the linked event route. No suggested control dispatches a change. The player still performs all corrective actions and verification. Stage 4 account disabling remains an intentional recoverable learning path; verification prevents advancement until legitimate access is restored.

The optional IdentityDesk practice prop suppresses duplicate ToolEducation during training only; free IdentityHelp remains accessible. No additional preference key or storage is introduced. Existing interactiveTutorial setting, session dismissal and practice journal are honored. Completion includes a skills summary and compact replay entry.

## RD3 completion navigation

Core improvements work with the current integrated mount. Add only the optional callbacks in the existing App route:

```tsx
{training&&<TrainingRoute
  restart={training.restart}
  onExit={()=>setTraining(null)}
  careerLabel={campaign?"Continue career":"Begin career"}
  onBeginCareer={()=>{
    setTraining(null);
    if(campaign)setScreen(state?.status==="active"?"case":"dashboard");
    else restart();
  }}
  onReturnToMenu={()=>{setTraining(null);setScreen("menu");}}
/>}
```

Keep the existing App-owned settings, useCampaign work-clock pause, paused CampaignFrame, hidden/inert campaign screen and new-game safeguards. Begin career is an explicit choice after completion and uses the normal start flow; Continue career never resets an existing campaign. Return to menu does not create a save. Completion itself never dispatches a campaign event. Without the callbacks, existing Return to game remains functional. The test-only script scripts/training-completion-mount.mjs --test-only applies exactly this optional mount in a disposable checkout. RD3 owns the production navigation commit.

## Verification

Workflow checks the original integrated baseline in Chromium, then exact candidate with actual integrated route, then with optional completion callbacks temporarily mounted. Unit and browser checks cover wrong records/sessions, recovery prerequisites, pre-exercise and final-stage mistakes, skip/pause/restart/replay/reload, actual preferences, narrow layout, keyboard, no first-use consumption, campaign journal isolation with a hired assistant, and existing paid campaign regression. Screenshots uploaded for all three training runs.
