# Realistic workstation asset specification (#62, #66, #67)

All shipped assets are original, procedural SVG/CSS authored for this repository. No borrowed third-party artwork, external fonts, or remote media. Four SVG files are currently bundled under scene/assets: keyboard-perspective.svg (920×174, ~24 KB), mouse-perspective.svg (132×186, ~1.5 KB), desk-grain.svg (512×256, ~13 KB), wall-plaster.svg (256×256, ~20 KB). These are vector illustrations, not photographs or image-generated raster layers. No generated image is claimed to be integrated.

## Camera and lighting reference

Reference scene canvas is 1920×1080 **excluding the separate view toolbar**; responsive placement is in percentages of the scene, not fixed screen pixels. Fixed seated camera, straight-on, horizon near upper monitor third, slight downward view of horizontal desk and keyboard; neutral perspective, no extreme wide-angle lens. Primary light from upper-left (soft daylight), ambient fill from front and monitor. Shadows fall toward lower-right. Match perspective, light, color temperature, and apparent scale between variants. Do not bake an interactive screen, UI, controls or plaque labels into the background.

Normal desktop frame after final sizing: x=6%, y=1.5%, w=88%, h=86.5%; on the reference canvas x=115.2, y=16.2, w=1689.6, h=934.2. The actual aperture follows CSS padding and border; standard at 1920×1080 is approximately (127,28) to (1793,925), but this is a design reference only; measure live .ws-screen and use the CSS aperture as authoritative. The normal frame is about 76.1% of scene area, before bezel. An asset must adapt to that rectangle; do not hard-code the aperture in game coordinates. Keep all decorative layers behind the live screen.

## Replacement asset handoff (priority 1–4)

| Priority | Suggested file (under scene/assets) | Subject, dimensions and aspect | Alpha / placement / budget |
|---|---|---|---|
| 1 | wall-slate.webp, wall-sage.webp, wall-midnight.webp | Seated office walls, subtle wall intersection, realistic plaster/panel surfaces; 1920×1080, 16:9; no monitor/desk/awards baked in | Opaque, behind all layers, full scene with crop to wall area. ≤180 KB each. Optional seamless plaster texture 512×512 ≤40 KB. |
| 1 | desk-oak.webp, desk-carbon.webp, desk-white.webp | Natural wood, matte dark composite and thick light solid surface, matching horizontal desk plane; 1920×360, 16:3 | Transparent top edge or opaque desk-only texture; bottom 18.5%, full width; no equipment. ≤110 KB each. |
| 1 | keyboard-perspective.webp | Unbranded realistic black full-size keyboard from seated viewpoint, individual keys, trapezoid foreshortening; 920×174, 5.29:1 | Transparent shadow included, x=28%, w=41%, bottom=.8%, h=11%; contain; ≤65 KB. |
| 1 | mouse-perspective.webp | Dark unbranded mouse with wheel and separate soft shadow; 132×186, 22:31 | Transparent, x=72.5%, w=4.8%, bottom=1.6%, h=9.5%; contain; ≤25 KB. |
| 2 | monitor-studio.webp, monitor-ultrawide.webp, monitor-amber.webp | Thin professional bezel and non-illuminated screen opening, 1690×934, ~1.81:1 | Transparent aperture; reference local opening approx x=12, y=12, w=1666, h=898 (standard); use .ws-monitor background under React; CSS padding controls actual opening per variant. ≤80 KB each. |
| 2 | monitor-stand.webp | Separate stand, stem and base, 360×140, 18:7 | Transparent with contact shadow; x=43%, w=14%, top=83%, bottom=5.5%; ≤35 KB. |
| 3 | tower-classic.webp, tower-neon.webp, tower-retro.webp | Modest vented tower, refined mesh-front tower, retro beige case; 144×400, 9:25 | Transparent, left .4%, width ~4.7%, bottom 15%, h24%; ≤40 KB each. |
| 3 | plant.webp, lamp.webp, reference-books.webp | Small plant, task lamp, stack of books at desk edge; 180×320, 9:16 (books 180×120, 3:2) | Transparent, right .35–.6%, width 4–5%, bottom 15–16%; ≤35 KB each. |
| 3 | plaque-frame.webp | Metal/wood award frame, blank title area, medal relief; 160×100, 8:5 | Transparent; seated wall rails left/right, never baked labels; ≤15 KB. |
| 4 | chair-mesh.webp, chair-leather.webp, chair-violet.webp | Small foreground chair edge / cushion, 240×120, 2:1 | Transparent, bottom-left, width ~8%; ≤20 KB each. |
| 4 | desk-pad.webp, shelf-books.webp | Textile desk mat (1000×200, 5:1), narrow shelf/books (180×230, 18:23) | Transparent, existing .ws-desk-pad/.ws-shelf placement; ≤35 KB each. |

Minimum meaningful raster upgrade: wall + desk + keyboard + mouse, then monitor bezel/stand. Optimize WebP with alpha only where required. Target total initial variant assets ≤500 KB, all variants ≤1.5 MB, no remote requests. Keep authored fallback CSS. The four implemented SVGs can be replaced with a licensed original WebP by assigning --ws-keyboard-art, --ws-mouse-art, --ws-desk-material and --ws-wall-material in scoped CSS; --ws-monitor-finish is an optional background below the live React aperture. Other layers have isolated .ws-monitor-stand, .ws-computer, .ws-plant, .ws-lamp, .ws-reference-stack, .ws-plaque and .ws-chair-edge hooks. Use the same equipped IDs/data attributes; never add new purchases or alter gameplay. Document provenance and rights for any supplied raster assets and re-run the exact-head screenshot workflow.

## Remaining limitations

Screen occupies most of scene by design; furniture and room boundaries have limited visible area. Original procedural assets improve material definition and equipment shape, but do not attain photographic realism. The narrow viewport intentionally sacrifices furniture and plaque visibility. Wider office wall positions are display-projected to two rails; central wall is hidden by monitor, so coordinates cannot be a pixel-exact match. All real campaign state and authoritative placement belong to RD3.
