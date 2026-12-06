# Help Desk — final release status

**Release gate: HOLD pending exact-successor execution and owner acceptance.** No new missions, gameplay, economy or artwork changes. The user authorizes a main merge only after the remaining requirements are satisfied.

## Prior independent evidence
WRV1-Help-Desk.md, December 6, 2026, reports an independently reconstructed clean Linux checkout of frozen commit 7194d6ac830453d33d4d158fbc5186c56df6bd5d / tree 9977ec9c3925be8ad66ab0e7f36e40afa53b6313: 368/368 tests across 61 files, module-case audit, TypeScript/build, dev and production preview first-job activation, both campaigns victorious, all thirteen assignments, scenario v1/v2, Developer Mode isolation and Guided Testing, office four-viewports, reading/evidence/network, saves, offline, audit zero known advisories. RD5's punctuation-only diagnostic and the training command with --test-only passed. WRV1 did not verify Windows or obtain human acceptance. These are prior local results, not hosted or exact-successor verification.

## Corrections
- WRV-02: production build appends dist/THIRD-PARTY-NOTICES.txt from actual locked installed packages; preserves full license/notice bytes for React 19.3.1, React DOM 19.3.1, Scheduler 0.28.0 and conservatively Vite 7.3.8 browser helpers. Build fails on absent license or mismatched installed version. Four Node fixture tests passed in RD9's Linux environment (synthetic package fixtures, not the real package distribution). Real build inclusion remains unexecuted.
- WRV-03: only the incorrect exact receipt locator gains its rendered colon. Existing task-specific effect assertions and controller untouched. The exact changed browser suite remains unexecuted; WRV1's diagnostic copy passed.
- WRV-04: corrected documented training-completion invocation retains --test-only; script unchanged.
- WRV-05: current release candidate/setup, historical v4 versus v5 assignment semantics, local verification and production distribution notices clarified.
- WRV-06: verified actual WebP RIFF/VP8 dimensions 960x640 and size 6,708 bytes using authorized base64 retrieval; reported blob 913761f3bd585f93784089493304220ac94f8aa1. Updated two documentation references; no artwork bytes changed.

## Reconciliation and release constraints
Main observed 67d0d008fd6894360ae4cc86101902083b14d650, 735 commits behind and seven ahead of prior frozen candidate. Main-only addition do.md blob 0d712d7593761e7a20cb7d88ba030b6a6ccc99aa retained exactly; main's planning-stage README is superseded by current game setup while retaining shared-workspace purpose. Description.md protected blob e775c67524496200bf6fd561fee361a9e222d2da identical in both starting trees; no edit. Preserve both parent histories. Pin actual release SHA/tree from GitHub handoff. Frozen branches remain immutable. No CI requests or changes to protection.

## RD9 local verification limits
Node 22.16.0/npm 10.9.2. Direct git ls-remote fails exit 128: Could not resolve host github.com. Registry probe npm view react@19.3.1 version --fetch-retries=0 --fetch-timeout=5000 fails EAI_AGAIN registry.npmjs.org. Authorized GitHub connector can fetch source/asset blobs, but it has no direct file-system bridge for reconstructing the complete local checkout; empty npm cache and inaccessible registry would still prevent real dependency installation. No full exact-successor checkout, clean npm ci, Vitest, TypeScript, production build, browser tests or Windows execution claimed. Four isolated Node notice-packaging fixture tests passed. Actual distribution check and Windows/human acceptance remain open.

## Owner-side minimum release gate (Windows PowerShell)
Use a new checkout, Node 22.12+ in 22 series. Pin exact release head from the handoff before testing; stop on failures.
```powershell
git clone --branch release/help-desk-final https://github.com/supergoodhackathon2026/Hackathon-project.git HelpDeskRelease
Set-Location HelpDeskRelease
git status --short
git rev-parse HEAD
git rev-parse 'HEAD^{tree}'
git rev-parse 'HEAD:Description.md'
npm.cmd ci
node scripts/check-module-case.mjs
npm.cmd test
npm.cmd run test:runtime-notices
npx.cmd --no-install tsc --noEmit
npm.cmd run build
Get-Content dist/THIRD-PARTY-NOTICES.txt
$pwDir = Join-Path $env:TEMP ('helpdesk-playwright-' + [guid]::NewGuid())
npm.cmd install --prefix $pwDir --no-save playwright@1.56.1
node "$pwDir/node_modules/playwright/cli.js" install chromium
$env:OFFICE_PLAYWRIGHT_MODULE = "$pwDir/node_modules/playwright/index.mjs"
node scripts/documented-startup.mjs
node scripts/production-preview.mjs
node scripts/training-completion-mount.mjs --test-only
$env:RD5_CONFIRMED = '1'
node src/puzzle/final-assistant-browser.mjs
foreach ($route in @('main','side','side-v1','sandbox')) { node scripts/puzzle-campaign-browser.mjs $route; if ($LASTEXITCODE -ne 0) { throw "Route $route failed" } }
node scripts/help-desk-mode-browser.mjs
node scripts/player-settings-browser.mjs --test-only
```
Verify the exact installed license texts are present in dist. For demonstration use npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort and open http://127.0.0.1:4173; stop with Ctrl+C. On Linux use npm/npx and equivalent environment variables; Windows-specific startup suite remains Windows-only. Confirm normal New Game, first-job activation and save/restore, human pacing, readability, office and touch/keyboard usability. Export saves before switching origin. See FINAL-POLISH-VERIFICATION.md for extended local suites. Do not request hosted runs.

## Submission checklist
GitHub metadata observed public (private=false), contrary to WRV1's earlier private observation. No visibility modification by RD9. Confirm anonymous access to judged main commit once released. WRV1 directly retrieved Devpost's 8:30 a.m. CST Dec 6 cutoff; organizer schedule lists 8:00 soft / 8:45 final, so submit by the earlier 8:30 or preferably the soft deadline. Owner must complete Devpost project description, accurate team/school information, AI coding/art disclosures, eligible track opt-ins (consider Game Development / ACM Education; confirm rules), source link and judging demo. Deterministic game assistants are not runtime generative AI. Optional video. Confirm team rights, source/art distribution terms and original project licensing; repository has no project LICENSE, do not invent one. Runtime notice inclusion must be verified before standalone distribution. No claim of event/legal compliance; no submission or visibility change by RD9.
