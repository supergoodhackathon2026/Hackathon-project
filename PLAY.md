# Help Desk — player and local demonstration guide

> **Release candidate:** `release/help-desk-final` is the final correction branch. Independent Linux verification covered frozen `7194d6ac830453d33d4d158fbc5186c56df6bd5d` (368/368 tests, 61 files), not the release successor. See [FINAL-RELEASE-STATUS.md](FINAL-RELEASE-STATUS.md) for the exact scope and remaining gates; do not treat this branch as approved until the owner records acceptance. Hosted Actions minutes are exhausted.

Use the exact release candidate SHA in the release handoff (or the accepted main SHA after merge), not an unpinned moving branch. See [TEAMMATE_PROMPT.md](TEAMMATE_PROMPT.md) for first install and safe update. Node 22.12+ in the Node 22 series, Git, and a modern browser. Windows PowerShell:

```powershell
node --version
npm.cmd ci
npm.cmd test
npm.cmd run test:runtime-notices
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://127.0.0.1:4173. Development: `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort` (stop preview first). On Linux use npm. Install dependencies while online; after loading the game runs locally. Keep the server running, use the exact original hostname and port for existing saves, and never clear a valuable save. Ctrl+C stops a server. No keys, live network security operations or runtime AI. Keep `dist/THIRD-PARTY-NOTICES.txt` in the standalone distribution produced by `npm run build`.

## Starting a fresh career

Use a separate browser profile for fresh testing. Select **New Game** or complete optional interactive training and select **Begin career**. Confirm replacement only if intended. New games and confirmed restarts use v5 Help Desk rules (economyVersion 4, rulesVersion 2, scenarioVersion 2). Continue Game and imported v1–v5 saves preserve their original economics and scenarios, including v5 scenarioVersion 1. The three revised alternatives concern wired connectivity, bidirectional failover and multiple service prerequisites. You do not need an imported development preview. Starting balance $200. Training pause/replay does not write paid campaign events.

Open the career map or eligible contract board. Each rank has required groups, not thirteen mandatory assignments. The original direct contract is available for eligible jobs; competing offers quote terms and do not pay upfront. Read Client records directly below Desktop. Documentation at the top explains concepts; relevance stars do not solve the assignment. Work through the six-step ticket workflow and use current final verification before filing. Unaffected checks stay confirmed until an affecting change invalidates them.

## Implemented provisional economy

| Rank | Main (direct maximum) | Equivalent side (direct maximum) |
|---|---|---|
| Intern | After-hours access — $300 | Account access recovery — $260 |
| Intern | Guest network exposure — $420 | Basic connectivity troubleshooting — $320 |
| Junior | Private account security review — $600 | Shared-folder permissions — $460 |
| Junior | Customer data breach — $800 | None |
| Junior | Security update rollout — $950 | Service configuration troubleshooting — $700 |
| Senior Analyst | Campus network incident — $1,250 | Complex network outage — $1,000 |
| Senior Analyst | Rogue automation incident — $1,600 | Application dependency failure — $1,250 |

Two Intern credits promote to Junior, three Junior credits promote to Senior Analyst, and two Senior credits complete the career. Each group grants at most one credit; unattempted alternatives can be optional before terminal victory. Failed paid report deductions are provisionally 10% of base reward (rounded, capped by balance). Harmful accepted changes charge $15 / $25 / $40 by rank; harmless inspection and verification are free. Repair does not refund a fee. Failed paid attempts are exhausted; if all alternatives fail in a group, use unpaid recovery. Corporate breach is a singleton and its paid failure alone exhausts the group. Recovery hints, harm and settlement are zero; a failed recovery can be repeated; a successful recovery grants the missing credit once. Bankruptcy at zero ends the campaign. Kit costs $1,000 and Dev $2,000, with one actual scoped task per assistant per attempt and no passive income. Open Request Assistance, choose an assistant and eligible task, Assign and perform; the accepted result identifies the actual task. Historical v4 uses separate Assign and Complete; changed conditions can require reassignment. The starting balance and assistant prices are owner-approved. Penalty and hint calibration remains provisional until human playtesting. See [HELP-DESK-ECONOMY.md](HELP-DESK-ECONOMY.md) for example paths.

## Office, reports and saves

Visit Office management, Return to workstation, Expand computer and the dedicated studio. Buy/equip cosmetics and place plaques; cosmetic purchases use the same ledger. Career history is read-only, including original failed paid attempts and separate recovery reports; there is no completed-job replay in normal v4/v5. Achievements and advancement come from validated campaign state. Older campaigns preserve their practice, retries, assistant work and original economy (v1/2 Kit $250 / Dev $600, 10%; v3 Kit $500 / Dev $850, 11%). Do not downgrade newer saves.

Open Settings & saves, Export Save, and store the JSON safely. Import Save validates the complete journal and previews before confirmed replacement. Cancel/rejection preserves the existing journal. Preferences are separate. Local storage is tied to browser profile, scheme, hostname and port. A missing local server or offline cold reload is not supported. No cloud save.

Run the spoiler-free checklist in [TEAMMATE_PROMPT.md](TEAMMATE_PROMPT.md). Actual human timing and difficulty remain owner testing tasks. See [FINAL-RELEASE-STATUS.md](FINAL-RELEASE-STATUS.md) for independently observed Linux results at the frozen predecessor, release-successor limitations and owner acceptance requirements. All gameplay is fictional and deterministic.

## Developer Mode and active campaign time

Developer Mode is a separate local sandbox from the main menu. It unlocks all 13 assignments, knowledge and career features, projects all 13 achievements as sandbox-complete and keeps reputation at 100; optional Guided Testing points to real controls without doing the work for you; hires, hints and cosmetic purchases cost $0. Real changes still affect simulated systems and produce hypothetical penalty receipts. Use Restart assignment to reset an attempt or Reset sandbox to clear sandbox progression. Exit Developer Mode returns to the normal menu. Sandbox saves use a separate slot and cross-mode imports are rejected. Neither mode modifies the other. Foreground normal-campaign time is tracked in five-second checkpoints, excludes training, Developer Mode, hidden/unfocused tabs and 60+ seconds without interaction, and discards sleep gaps. Older saves begin prospective timing only. Tracking requires Web Locks; up to one uncommitted checkpoint can be lost on abrupt exit.
