# Hands-on playtest integration

Branch: integration/hands-on-playtest-1. Review only. All supplied branch heads matched the frozen checkpoints at intake. No later integration head or open competing integration PR was visible. The frozen playtest-3 branch remains recoverable.

| PR | Exact head | Scope and integration work | Evidence at intake |
|---|---|---|---|
| #53 | `6679ef560c999a08239d85a2e41b9ba7f4cf99e5` | Seven-job fallback, inherited via core | success |
| #72 | `e92d45661584faa4f86f8ff0b9b3d18d9c725cc3` | Starting runtime, includes #46, #47, #52. Shared ABI needs live adapters. | success |
| #70 | `38cddedf8f92d31ebc646c016ee9557f7c100837` | Identity account/session component; requires job policies. | success |
| #71 | `00a91a243c27a7016923199f8bef3a38d60cad86` | Network topology inspector; requires mutable access and service controls. | Verify combined tree |
| #68 | `94d303fdee5ba45d57b6ca0ce81d52901b76232b` | Evidence preservation desk; requires chronology and containment. | Verify combined tree |
| #69 | `3f11bc2eca396b35db6ba133297a049e1f9e8c3f` | Service/process dependencies; requires permissions and policy controls. | Verify combined tree |
| #77 | `2d2191a5c8f2c3d3f545978161ef3b74816b3e0a` | Scene, desktop, view transitions, appearance; inherited via #78 including #73–76. | Prior run 47500663530 |
| #78 | `d0f84e29a80a857c94cca4177572a9f64e1c49d0` | Cumulative workstation and presentation. Wire to actual jobs and office projection. | Prior run 47502348965 |
