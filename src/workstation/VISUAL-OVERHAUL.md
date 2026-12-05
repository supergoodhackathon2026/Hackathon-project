# RD6 visual overhaul integration handoff

Base: integrated owner-tested 048394531f4802ffd779bf972246926f2591ade2 (PR #79), including prior PRs #73–#78 by ancestry. New branch development/visual-overhaul only. No authoritative state, actions, pricing, verification, jobs or save changes.

## Confirmed clipping cause

At the baseline .office-floor used overflow:hidden; .office-desk top:46px and .office-monitor bottom:25px; monitor height:92px. Therefore the monitor began at y=-46px relative to its containing floor, and Chromium measured exactly 50% of the monitor box visible at 1920×1080, 1366×768, 1280×720 and 390×844. Separate .wsv-office-decor duplicated the actual room and narrowed the interactive Office panel. The integrated header also added vertical space above a standalone 100svh workstation.

Fix: compose one OfficeView room with separate plaque wall and furniture floor, constrain the monitor art and furniture to available floor dimensions, remove floor clipping, suppress redundant decorative room only when real OfficeView is present, and fit live workstation height inside the actual masthead. Set explicit decorative z-order and keep live React screen at the front. No hidden gameplay UI or static screen substitution. Plaque hit targets retain exact 14%×18% footprint, existing drag math and actions.

## Visual asset contract

Local originals: 14 perspective SVG assets plus three 256×128 indexed raster material maps (33,744 bytes each), and the 768×512 generated room WebP (5,876 bytes) with exact blob hash. Asset provenance in scene/assets/overhaul/README.md. Shared wall photograph and equipment silhouettes, lighting from upper-left, oak/carbon/white desk materials, distinct monitor/tower/chair geometries and plant/lamp/book artwork. The seated live aperture uses existing CSS, not baked UI. Plaque wall and labels remain authoritative. Current photographic-style background and vector equipment are a mixed-media implementation, not a fully photographic environment.

### Further image-generation specifications

Generate each as original unbranded transparent WebP/PNG or opaque backdrop as appropriate, upper-left diffuse daylight, subtle lower-right contact shadows, no text/UI, no logos, no baked plaques; match room-photographic.webp. Prioritize:
1. Wide room plate: original 1536×1024 generated source, opaque, dark textured walls with window left, floor/baseboard at ~80%, no furniture; future higher-resolution 1280×853 optimized WebP <=180 KB. Use --room-art (wide) and --ws-room-art (seated). Preserve SVG fallback.
2. Desk surface: 1920×360 opaque horizontal perspective warm oak, matte charcoal composite and light solid-surface variants; clean front edge, grain in horizontal direction, no objects; <=110 KB each. Use --desk-material (wide) / --ws-desk-material (seated), gradient overlays and existing data attributes. 
3. Keyboard/mouse: individual transparent 920×174 keyboard and 132×186 mouse, slightly downward seated perspective, natural key labels and subtle shadow; <=65/25 KB; existing --ws-keyboard-art and --ws-mouse-art hooks. No desk texture baked into them.
4. Monitor: transparent 540×340 wide view, blank dark glass plus stand only; studio, wider ultrawide, amber frame variants. Seated frame remains a rectangular live aperture (88% width, 86.5% height at desktop); optional bezel-only art behind React via --ws-monitor-finish; no baked screen contents. <=80 KB each.
5. Tower/plant/lamp/books/chair: transparent sizes in existing ASSET-SPEC.md, use the original overhaul SVGs as geometry references, realistic surface detail, no text/logos; preserve silhouette and contact point. CSS hooks --tower-art, --chair-art, --decor-art, --ws-tower-art. 
6. Award frame: transparent 160×100, realistic brass/wood with blank center; existing interactive labels and positioning retained. <=15 KB. 
No remote dependencies. Reverify geometry, asset decode, and actual control interactions when replacing. Owner may supply higher fidelity assets later without changing game state.

## Coordination and verification

RD1 PR #80 owns per-objective persistence; merge its controlled status prop and styles without recalculating outcomes. RD2 #81 owns price policy; OfficeView continues using authoritative catalogue and callbacks. No independent prices. RD3 #64 owns navigation/integration; remove duplicate briefing only through authoritative presentation adapter when identical text is confirmed (source currently repeats c.brief between tool header and identity content). This branch does not change OperationsDesk.tsx or CampaignFrame.tsx. No independent replay of prior PRs.

Baseline exact capture commit 7ba3b895694be9d2899f124b5c3558dee594c1a4, run 47548058053, 141 tests and real seven-job regression; artifact 15943639565. First corrected visual commit d7a18d42f09c3512b044bcbe11f007151045c2d1, run 47548574065, 141 tests and build/real campaign passed; artifact 15944855999; measured monitor visibility 100% on all four viewports, 9/9 screen hit points, no JS errors/external requests. Generated room and fit refinement follow that checkpoint and require separate exact-head verification. Dedicated workflow only on development/visual-overhaul; baseline observation mode now disabled. Retain existing shared verification workflow untouched.

## Photographic checkpoint verification and review

Run 47549575342 passed the build/tests and room decode + monitor geometry; newly added plaque removal test asserted before asynchronous action committed. Test-only correction 30217cba85f3de6e7ecfa8c93d683574ab33186e passed run 47549771088: 141 tests, production build, 40 integrated viewport/state geometry captures, all seven jobs and bankruptcy/restart, keyboard plaque movement/removal/replacement, six additional actual cosmetic purchases, no page errors or external requests. Artifact 15944749474 (45 screenshots plus geometry). Starter office had 9 local response bodies totaling 233,776 bytes; identity view 10 totaling 267,520 bytes (cumulative browser response metrics, not an FPS or load-time benchmark). Owner-visible screenshot review found the short plaque title cramped; final follow-up moves the wall instruction into caption and uses a compact medallion/title arrangement, retaining the exact 14%×18% hit target. Final candidate must pass the new label-fit assertions. 
