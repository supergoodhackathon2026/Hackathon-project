# RD6 verification and integration checklist (#67)

Candidate: development/workstation-usability, descending through #76, #75, #74 and #73. Do not replay individual commits after integrating this descendant. All functionality is isolated under src/workstation; no authoritative route, save, progression, inventory, job or reward mutations.

## Standalone fixture
Open /src/workstation/scene/preview.html in the existing Vite development environment. This is development-only and not a playable campaign. Start seated; enter investigation notes, verify, switch to account manager and mark reviewed, then return to logs. Confirm retained notes and objective state. Open office management, select each fixture appearance, toggle plaques, return to active job, expand and restore. Verify locked network tool is disabled. Check app descriptions and hints/documentation.

## Browser acceptance (not yet executed)
At 1920x1080, 1366x768, 1280x720, 390x844 and short landscape, inspect normal and expanded display, scrollable tool content, keyboard focus, no decorative overlay or horizontal document overflow, plaque visibility, return to active fixture, repeated switching and reduced motion. Capture actual screenshots and browser measurements. Verify offline after assets load and inspect network for external requests. Normal monitor frame geometry is approximately 77.85% of scene rectangle before bezel at desktop widths; actual usable screen area must be measured. Narrow/expanded mode prioritizes screen over decorations. Check actual tools with RD3; a fixture is not campaign integration proof.

## Evidence status
Component and mapping tests authored; no execution or production build result claimed. GitHub Actions must be checked against the exact candidate. The existing stacked PRs are draft and no merge is authorized. Local CSS and SVG assets are procedural, not photorealistic; replacement material/equipment assets are still optional future visual work. No added dependencies, continuous animation, remote fonts or asset requests in the authored components. Runtime performance and browser accessibility remain unmeasured.
