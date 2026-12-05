# RD6 workstation scene (#62)

## Integration contract
Import `WorkstationScene` and `WorkstationAppearance` from `./workstation/scene/WorkstationScene` relative to src. Place the actual React application inside its children. The screen region scrolls independently; do not put a static screenshot in it. The parent owns selected application, job, progress, inventory, save, navigation and expanded state. Pass `expanded` and `onExpandedChange` together if expansion is desired. Changing expansion does not replace children.

The scene accepts optional presentational desk (laminate/walnut/oak), lighting (neutral/warm/cool), monitor (standard/premium), plant and plaque list. RD3/#66 must map authoritative equipped IDs and plaque positions to these props. The initial wall projection uses x to select visible left/right wall rails and clamps y to [0,1]; it is a provisional projection, not faithful free-placement or a new persistence contract. Close positions can overlap; resolve in #66. At narrow widths decoration rails are hidden to prioritize the live display.

The normal monitor frame is 87.6% wide and 85% high (~74.5% of the scene rectangle before bezel), with a narrow-screen and controlled expanded fallback. These are authored dimensions, not measured browser acceptance results. The full-height shell assumes the parent provides a viewport-sized gameplay region. RD3 may need to remove competing outer padding or adjust shell sizing.

## Isolated preview and tests
Vite development preview path: /src/workstation/scene/preview.html. It is not linked into the production campaign. Fixture controls allow typing notes, verification and expansion without game state. WorkstationScene.test.tsx covers server-rendered markup and controlled props; interactive browser tests, keyboard traversal and viewport measurements remain required. No local test/build/browser execution was available under the no-terminal restriction.

## Asset provenance and replacement list
All visual artwork is original procedural CSS authored for this repository; no third-party media, network URLs, textures, fonts, or external asset dependencies. No photorealistic raster assets have been created or shipped. Current gradients, shadows, perspective and layered objects provide a functional stylized scene; realistic-material fidelity has not been visually validated.

Optional replacement assets for #67, if local asset authoring is available:
- Matte wall and walnut/oak/laminate desk surfaces, matching fixed seated camera (1920x1080 reference; separate transparent desk foreground).
- Dark monitor bezel and stand, transparent screen cutout, standard/premium variants with identical aperture.
- Perspective keyboard and mouse, transparent WebP/PNG, matching desk plane.
- Side computer tower, small bookshelf and plant, separate transparent layers.
- Bronze/gold plaque frames with empty label regions and consistent lighting.
Keep local optimized WebP or SVG, use no baked-in interactive content, document source and rights, and retain CSS fallbacks.

Do not modify Description.md, shared state files, main, frozen playtest branches or other developers' branches.

## Extended scene checkpoint
Original 512×256 procedural SVG desk grain (assets/desk-grain.svg) is bundled locally, used only on the desk. No external source or license dependency. Material refinements add tower vents, key markings, contact shading and consistent upper-left light. Normal monitor frame is now 90% × 86.5% (~77.85% authored rectangle, not measured); the interactive screen remains planar. The scene is still procedural, not photorealistic. Existing optional replacement asset list remains applicable; viewport screenshots and actual build evidence remain pending.
