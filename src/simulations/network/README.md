# Reusable fictional network tools (#50)

Cycle 1 / starting baseline #53 at 6679ef560c999a08239d85a2e41b9ba7f4cf99e5. No real devices, addresses, scanning or network traffic. The root network-preview.html is a standalone Vite development fixture (not a campaign route). It loads a controlled React view backed by a pure local inventory model.

## Contract for RD3 and RD4
- topology.ts: NetworkTopology, NetworkZone, NetworkDevice, NetworkLink, TopologyState, TopologyAction; validateTopology, initialTopologyState, inspectTopology, restoreTopologyState, connectedLinks.
- NetworkTopologyView takes topology, state, onAction and optional display-only deviceStatus. Device and link inspections use stable IDs, return serializable state, and do not score, settle or persist money. The controller owns action dispatch and state; invalid and duplicate actions are no-ops.
- Physical connections are not proof of permitted application traffic. Firewall rules, isolation, segmentation, connectivity tests and legitimate-service objectives are Cycle 2 work; do not infer security or rewards from the inspection counts.
- fixture.ts is the synthetic Cedar Grove preview, not a job registration. Subsequent Jobs 2 and 6 consume the same topology and future firewall model. Coordinates are percentages in the map. Narrow layouts use a horizontally scrollable map and text connection inventory with native buttons.
- RD3 alone wires the shared journal, eligibility, job IDs, economy, navigation, scoring and save behavior. RD4 incident containment should coordinate device IDs and isolation ownership; no independent state/payout systems.
- Verification: network-tools-verification workflow runs the full existing Vitest suite, TypeScript/Vite build and isolated Chromium fixture smoke test. The fixture is dev-only; production route registration is RD3-owned.

## Remaining queue
Cycle 2: firewall and connectivity model and controlled editor; Cycle 3: Cedar Grove interactive job; Cycle 4: university job with incident-tool dependency; Cycle 5: combined test and exact-head handoff. Stabilize each stage before advancing.
