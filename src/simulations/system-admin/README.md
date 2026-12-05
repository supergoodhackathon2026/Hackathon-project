# RD5 system administration — Cycle 1

Isolated fictional process and inventory tools for issue #55. No host operations, network requests, persistence, scoring or campaign changes.

RD3 can supply a validated catalog and serializable SystemState to SystemAdminWorkspace. Route onAction through applyProcessAction; commit only successful results to authoritative state. Process status is derived: suspended is an explicit operator decision, blocked is a dependency consequence. Restoring a process clears its explicit suspension but never silently restores separately suspended dependencies. The training fixture is intentionally unrelated to the final job solution.

Exports: model.ts (types, validation, reducer, inspection), fixture.ts (neutral example), SystemAdminWorkspace.tsx (controlled interface). Future permission/policy changes will extend this isolated module in coordination with RD1 and RD3. Do not mount a second wallet, state store or patch framework.

Verification: seven Vitest cases authored. Build and browser execution require a compatible environment or CI; no success claimed before exact-head results.
