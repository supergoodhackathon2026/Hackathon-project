# Final polish — historical independent verification handoff and local regression commands

WRV1 subsequently completed the frozen predecessor's Linux verification (368/368, 61 test files). The environment failure below is RD9's earlier integration-session limitation, not WRV1's result. For current release disposition and successor-specific results use [FINAL-RELEASE-STATUS.md](FINAL-RELEASE-STATUS.md).

Status: **NO-GO for release or manual acceptance; integrated verification candidate only.** Prior verified baseline PR #136 d462ea30182b6274bdb2f54ae25201a7786f0a4b. Last verified RD9 pre-merge checkpoint 8a38a41023aaec7c06d95d4d78b8f94695634618; 47635106325 / 47635106408 / 47635106310, 14 jobs passed (owner-provided record). These results do not transfer to the combined tree. RD8 restored tree 8ca2d6d9e21f20e27b9f58fe2a2d8918218d0b82 matches previously tested ff3461c41d7a69192ed8adf63d2068f6bdca5859. Final candidate manifest:

| Role | Original exact SHA | Integration merge |
|---|---|---|
| RD2 #140 | 8d17b3eb11d23f20a4ae079b39c8032e2c53eb35 | 0963ecd3ee09f90cd78a5f9abf3e16e3e9071fd0 |
| RD4 | 000204dfda5cdc1d81b1b3f79f91518873ee1dba | 94969d46d6adeb2d2f55d1e088d0330007b6d1e3 |
| RD5 #138 | 5bef54b4cee4fcd0e00c2030af8edc00cb7c0b2f | b77116e40a4a32c942930f04224d74b7d99eb5b2 |
| RD6 #141 | bbf400742f27b9eba9240243d1da2969f09453e8 | 96c3e76de4574b37518bc0eb60526c46a8b11b5d |
| RD8 #139 | acfb9e7dfef4e1cb4f98ded09e81361dcd10b8e2 | cf53043256b63694a16822221bb3110fbb43de89 |

RD9 reconciled reading/evidence cache, per-tool scroll and physical screen boundaries, v5 atomic assign+execute and historical v4 explicit controls, retained actual recognition/reputation, versioned guided targets, original scenarios and economy. Candidate browser assertions adjusted for the live single-click controls. RD4 process binding renamed and comparison checkout fetch-depth corrected. RD5 startup diagnostic and configurable port added; actual startup remains unverified. No disposable source overlay needed. No hosted reruns requested; skip-ci on final integration push. Do not run Actions; owner's minutes exhausted.

## Actual local environment result
Node v22.16.0; npm 10.9.2. git ls-remote https://github.com/supergoodhackathon2026/Hackathon-project.git HEAD failed exit 128: Could not resolve host: github.com. No local checkout, npm ci, tests, typecheck, build, browser screenshots or interaction measurements could be produced. Connector source/ancestry checks are not execution. Do not infer test counts or successful runs for a changed successor; WRV1's later 368/368 result applies only to the exact frozen predecessor.

## Work verification instructions
Use an authorized local clone with Node 22.12+ in 22 series. Pin final SHA supplied in handoff. Save console logs and exit status for every command; keep generated evidence outside tracked files. No new features, no main/frozen branch edits or hosted runs. Use separate checkout/worktree for original baseline d462ea30182b6274bdb2f54ae25201a7786f0a4b; verify it exists using git cat-file -t before comparison. Compare source trees and verify protected Description.md SHA e775c67524496200bf6fd561fee361a9e222d2da.

```sh
git status --short
git rev-parse HEAD
git rev-parse HEAD^{tree}
git rev-parse HEAD:Description.md
npm ci
node scripts/check-module-case.mjs
npm test
npm run test:runtime-notices
npx --no-install tsc --noEmit
npm run build
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
# Stop dev, then:
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Windows: npm.cmd/npx.cmd, verify actual HTTP on both ports, stop server before next test. Install Playwright 1.56.1 locally in disposable directory (not project dependency), use existing compatible Chromium or install with its CLI. Set OFFICE_PLAYWRIGHT_MODULE to absolute path of playwright/index.mjs; run sequentially, no shared server/port collisions. Capture stderr, exit code, screenshots and JSON audit outputs. Reproduce meaningful commands from repository workflows rather than requesting hosted runs.

```sh
node scripts/production-preview.mjs
node scripts/documented-startup.mjs
for route in main side side-v1 sandbox; do node scripts/puzzle-campaign-browser.mjs "$route" || break; done
node scripts/help-desk-mode-browser.mjs
node src/puzzle/help-desk-v5-browser.mjs
node src/puzzle/delegation-browser.mjs
RD5_CONFIRMED=1 node src/puzzle/final-assistant-browser.mjs
for route in main side side-v1 sandbox; do node scripts/rd2-reading-audit.mjs "$route" || break; done
for route in main side side-v1 sandbox; do RD4_FLOW_PHASE=after node scripts/puzzle-campaign-browser.mjs "$route" || break; done
node scripts/rd6-final-flow-browser.mjs
node scripts/rd8-guided-browser.mjs 1
node scripts/rd8-guided-browser.mjs 2
node scripts/rd8-guided-browser.mjs audit
BEGINNER_GUIDANCE_MOUNT=1 node scripts/training-browser.mjs
node scripts/training-completion-mount.mjs --test-only
node scripts/hands-on-browser.mjs
node scripts/rd6-declutter-browser.mjs
node scripts/player-settings-browser.mjs
```

Run baseline comparison in separate worktree (copy only the relevant audit scripts): RD4_FLOW_PHASE=before campaign sandbox with rd4-evidence-flow-audit.mjs; VISUAL_BASELINE=1 rd6-final-flow-browser.mjs; RD5_CONFIRMED=0 final-assistant-browser.mjs; rd8-guided-browser.mjs baseline. Ensure each server starts on its own port and prior process is terminated. Preserve actual behavioral assertions, investigate failures before changing tests. Run RD2 reading audit and manually compare same control sequences on baseline where audit requires candidate-only features. Record all 13 rows with before/after click counts, navigation, scroll distance/offset, selected-control retention, control accessibility, corrections, objective checks, verification and filing. Four required viewport sizes: 1920x1080, 1366x768, 1280x720, 390x844. Do not invent counts; automated interactions are not human usability. Review actual floating items, PC orientation, every object variant, plaques, view transitions, resize, move and reload. Verify actual guided v1/v2 and normal answer-neutral guidance, training, atomic rapid-click/stale rejection/reload, specific receipt, maximum reputation, all sandbox achievements, normal state isolation, save import/export, historical economy and neutral recovery, penalties/bankruptcy/victory. Record failures/unexecuted checks explicitly.

## Release readiness and provenance
Local deterministic React/TypeScript/Vite application; no live AI agents, external APIs, cloud saves, real cyber operations or public deployment. Offline after app loads while local server remains available; cold reload without local server not guaranteed. Save is per origin/profile, separate sandbox slot, validated journal supports historical v1–v4 and v5 scenarios 1/2; export backup before switching origins. Active time is prospective foreground normal play, Web Locks required, checkpoint loss possible. Owner-approved $200/$1000/$2000, mission solutions unchanged by integration intent. Independent verification must establish actual behavior.

Asset inventory from tracked tree: 4 original files under scene/assets, 9 under fidelity, 18 under overhaul (31 image files). Provenance records: src/workstation/scene/ASSET-SPEC.md, assets/fidelity/README.md, assets/overhaul/README.md, src/workstation/presentation/ASSET-READINESS.md (historical). Authored SVGs, deterministic procedural material PNGs, generated WebP room/equipment atlases and isolated crops. Fidelity README records generation IDs, compression and hashes; overhaul README documents original procedural/AI-generated work and no third-party assets claim. Independent asset/hash and rights audit required; no legal conclusion. Review event-specific AI disclosure/allowed tooling, source/asset authorship and attribution, license notices, dependency vulnerabilities, repository visibility, privacy, storage/input safety, accessibility and submission requirements; no event rule evidence supplied. No claim of legal or hackathon compliance. No LICENSE file observed in tracked tree; owner must select appropriate distribution terms before public release. Inventory is source-derived, not an installed dependency/security audit.

## Dependency lock inventory
99 locked package entries, including optional platform-specific dev dependencies. Runtime React 19.3.1, React DOM 19.3.1 and Scheduler 0.28.0 (MIT per lock); development Vite, TypeScript, Vitest and types. License identifiers from lock only, not legal clearance. Audit installed tree/NOTICE and vulnerabilities independently; Playwright is verification-only, not runtime.

| Locked package | Version | Scope | License |
|---|---|---|---|
| @esbuild/aix-ppc64 | 0.28.2 | Development, optional | MIT |
| @esbuild/android-arm | 0.28.2 | Development, optional | MIT |
| @esbuild/android-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/android-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/darwin-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/darwin-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/freebsd-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/freebsd-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-arm | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-ia32 | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-loong64 | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-mips64el | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-ppc64 | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-riscv64 | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-s390x | 0.28.2 | Development, optional | MIT |
| @esbuild/linux-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/netbsd-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/netbsd-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/openbsd-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/openbsd-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/openharmony-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/sunos-x64 | 0.28.2 | Development, optional | MIT |
| @esbuild/win32-arm64 | 0.28.2 | Development, optional | MIT |
| @esbuild/win32-ia32 | 0.28.2 | Development, optional | MIT |
| @esbuild/win32-x64 | 0.28.2 | Development, optional | MIT |
| @jridgewell/sourcemap-codec | 1.6.0 | Development | MIT |
| @rollup/rollup-android-arm-eabi | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-android-arm64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-android-x64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-darwin-arm64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-darwin-x64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-freebsd-arm64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-freebsd-x64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-arm-gnueabihf | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-arm-musleabihf | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-arm64-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-arm64-musl | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-loong64-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-loong64-musl | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-ppc64-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-ppc64-musl | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-riscv64-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-riscv64-musl | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-s390x-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-x64-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-linux-x64-musl | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-openbsd-x64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-openharmony-arm64 | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-win32-arm64-msvc | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-win32-ia32-msvc | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-win32-x64-gnu | 4.70.0 | Development, optional | MIT |
| @rollup/rollup-win32-x64-msvc | 4.70.0 | Development, optional | MIT |
| @standard-schema/spec | 1.1.0 | Development | MIT |
| @types/chai | 5.2.3 | Development | MIT |
| @types/deep-eql | 4.0.2 | Development | MIT |
| @types/estree | 1.0.11 | Development | MIT |
| @types/react | 19.3.3 | Development | MIT |
| @types/react-dom | 19.3.0 | Development | MIT |
| @vitest/expect | 4.1.12 | Development | MIT |
| @vitest/mocker | 4.1.12 | Development | MIT |
| @vitest/pretty-format | 4.1.12 | Development | MIT |
| @vitest/runner | 4.1.12 | Development | MIT |
| @vitest/snapshot | 4.1.12 | Development | MIT |
| @vitest/spy | 4.1.12 | Development | MIT |
| @vitest/utils | 4.1.12 | Development | MIT |
| assertion-error | 2.0.1 | Development | MIT |
| chai | 6.3.0 | Development | MIT |
| convert-source-map | 2.0.0 | Development | MIT |
| csstype | 3.2.4 | Development | MIT |
| es-module-lexer | 2.3.2 | Development | MIT |
| esbuild | 0.28.2 | Development | MIT |
| estree-walker | 3.0.3 | Development | MIT |
| expect-type | 1.4.0 | Development | Apache-2.0 |
| fdir | 6.5.0 | Development | MIT |
| fsevents | 2.3.3 | Development, optional | MIT |
| magic-string | 0.30.21 | Development | MIT |
| nanoid | 3.3.20 | Development | MIT |
| obug | 2.2.1 | Development | MIT |
| pathe | 2.0.3 | Development | MIT |
| picocolors | 1.1.1 | Development | ISC |
| picomatch | 4.0.7 | Development | MIT |
| postcss | 8.5.34 | Development | MIT |
| react | 19.3.1 | Runtime | MIT |
| react-dom | 19.3.1 | Runtime | MIT |
| rollup | 4.70.0 | Development | MIT |
| scheduler | 0.28.0 | Runtime | MIT |
| siginfo | 2.0.0 | Development | ISC |
| source-map-js | 1.3.0 | Development | BSD-3-Clause |
| stackback | 0.0.2 | Development | MIT |
| std-env | 4.3.0 | Development | MIT |
| tinybench | 2.9.0 | Development | MIT |
| tinyexec | 1.4.0 | Development | MIT |
| tinyglobby | 0.2.17 | Development | MIT |
| tinyrainbow | 3.2.0 | Development | MIT |
| typescript | 5.9.3 | Development | Apache-2.0 |
| vite | 7.3.8 | Development | MIT |
| vitest | 4.1.12 | Development | MIT |
| why-is-node-running | 2.3.0 | Development | MIT |
