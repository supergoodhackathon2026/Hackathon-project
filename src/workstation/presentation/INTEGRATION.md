# RD6 optional immersion integration handoff

Baseline is frozen PR #77 at 2d2191a5c8f2c3d3f545978161ef3b74816b3e0a (81 tests, four Chromium viewports, run 47500663530). This branch is a descendant, not a replacement requirement; RD3 can integrate the frozen baseline without waiting. Do not replay PRs #73–#76 individually. All new modules are optional; no authoritative application files or campaign data changed.

## Presentation API

Import from `src/workstation/presentation/Presentation`:
- NightShiftBrand: optional subtitle.
- WorkstationPowerGate: phase ('ready'|'starting'|'locked'), onContinue callback, optional autoAdvanceMs (bounded to 250–2000ms; zero-delay reduced-motion callback). Place inside the monitor around the desktop; children stay mounted and are inert/hidden only during power presentation. RD3 owns phase, when startup happens, and whether an auto advance is desired. Callback must only dismiss the visual gate, not start another job. Do not replay on application switch. A lock is cosmetic, not authentication.
- ClientCommunications: tickets (ClientTicket[]), selectedId, onSelect(id), optional onOpen(id), onEvidence(id), openLabel. Populate from existing job contracts, approved business constraints/objectives and evidence references. No real messaging, no generated job data.
- WorkstationNotices: notices (WorkstationNotice[]), onDismiss(id), optional onAction(id); tone info/success/warning/error. Parent supplies stable IDs and consumes explicit dismissals; avoid repeated notifications on renders.
- JobFeedbackPanel: feedback (JobFeedback), onVerify/onSubmit. Status, objectives, legitimate service status, evidence status and readiness come from authoritative evaluation. Missing/unknown information must be represented as unknown by the adapter rather than guessed. Submission callback must go through the existing validation/settlement guard; disabled button is not authority.
- CompletionSummary: details (CompletionDetails), optional onContinue. Format real authoritative settlement/feedback values, never treat fixture report as payment.
- CareerRecognitionPanel: recognition (CareerRecognition), onContinue. Use only after authoritative promotion/award; final recognition complements, not replaces, the existing victory screen. Skip is presentation-only.

Existing WorkstationViews, WorkstationScene, WorkstationDesktop and mapWorkstationAppearance contracts remain available unchanged. Presentation CSS is automatically imported by its module.

## Audio API

Import createWorkstationAudio, DEFAULT_AUDIO, AudioSettings and WorkstationSound from `src/workstation/audio/workstationAudio`; optionally mount AudioControls from `src/workstation/audio/AudioControls`. Defaults: muted, 50% master, 60% effect, ambient disabled. Create an engine once per presentation lifetime; call unlock() only in a real click/key user gesture, and treat false as nonblocking. Call setSettings with controlled state and play(sound) only for appropriate user-visible events. No automatic audio on renders or initial load; call dispose on unmount. Ambient is quiet synthesized ventilation-like tone, not a recorded office sound. All eight effects use original oscillator/envelope recipes; no remote assets. Do not tie gameplay success to audio return value. No settings persistence is implemented; RD3 owns any approved persistence.

## Actual module contract review

Reviewed these published heads read-only:
- RD1 #70 38cddedf8f92d31ebc646c016ee9557f7c100837: IdentityDesk receives config/state/onAction/feedback/disabled; authentication table minimum width 620px already has its own horizontal scroll. Keep table readable; use expanded mode for long records.
- RD2 #71 00a91a243c27a7016923199f8bef3a38d60cad86: NetworkTopologyView receives topology/state/onAction/deviceStatus. Map minimum width 650px and side inspector 230px, with viewport-based breakpoint at 1000px. A desktop viewport can still give the embedded tool much less than 1000px. RD3 should check actual host width and coordinate a container-query breakpoint with RD2, rather than shrink map text or remove its scrolling.
- RD4 #68 94d303fdee5ba45d57b6ca0ce81d52901b76232b: EvidenceWorkstation receives records/state/onAction; list/detail split uses viewport breakpoint 640px. Check actual embedded width, list scroll, focus and preservation on tool switches; a container query may be needed.
- RD5 #69 3f11bc2eca396b35db6ba133297a049e1f9e8c3f: SystemAdminWorkspace receives validated catalog/state/onAction; process inspector split uses viewport breakpoint 600px. Confirm permission tables and inspector at constrained aperture; prefer stacked columns when required.
- RD3 #72 e92d45661584faa4f86f8ff0b9b3d18d9c725cc3: shared ABI v1 ToolDefinition has id/title/description/minimumCareer, SimulationToolProps config/state/toolId/dispatch/disabled, Evaluation objectives/score/readyToSubmit/feedback. Adapter supplies presentation-only availability and ticket/status/feedback data. VerificationSnapshot scope must be current before displaying authoritative readiness. Only RD3 owns dispatch, career eligibility, save/replay and settlement.

These are static contract/CSS observations, not a combined runtime test. No direct imports of the other branches or speculative overrides have been made. RD3 should mount the actual modules and test their container widths, expand mode and tool-specific keyboard navigation. Frozen monitor proportions are retained.

## Independent preview and verification

Open `src/workstation/scene/preview.html` through the existing Vite preview environment. Desktop home demonstrates two fictional client tickets; Presentation preview in launcher demonstrates startup (manual/optional timed), lock, notifications, four assessment statuses, report, three recognition states and audio controls. Existing layout fixtures and cosmetics remain. All data is demonstration only. Dedicated CI on development/workstation-immersion runs full tests, TypeScript/Vite, preview build and Chromium browser assertions with screenshot artifacts. Prior run 47502037004: 89 tests and both builds passed, browser stopped on ambiguous duplicate heading locator; corrected by scoping the selector to the actual presentation region. Final results must be tied to exact final head. No acoustic listening quality claim from headless audio API exercise.

Asset handoff: see ASSET-READINESS.md and frozen scene/ASSET-SPEC.md. Four existing procedural replacement layers are decoded in browser verification. No photographic raster artwork created or committed. No external runtime requests or new package dependencies intended. 
