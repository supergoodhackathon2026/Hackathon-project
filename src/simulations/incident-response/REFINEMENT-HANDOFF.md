# RD4 incident response refinement — integration handoff

Baseline: b3769f04b7935d113ef6e9666829da5e6e5445e1. Contract: 00df4eaff6ba4bdb2b3572c30cc9cfa0c99714ea / REFINED-INTEGRATION.md.
All files here are presentation-only except tests. No evidence snapshots, source IDs, runtime actions, objective semantics, economy or save formats changed.

## RD3 mounting instructions (OperationsDesk only)

Keep EvidenceWorkstation as currently mounted. It accepts exactly the existing records/state/onAction ABI.
Import IncidentTimeline, IncidentContainment, IncidentSummary and planTimelineReorder from ../simulations/incident-response.
For the existing Response console of breach-047 and university-061 only, replace the generic settings/timeline block with:

```tsx
<IncidentContainment fields={c.settings} settings={s.settings}
  records={records} evidence={s.evidence}
  pending={pending} onAction={op=>void edit(op)} />
<IncidentTimeline records={records} evidence={s.evidence}
  timeline={s.timeline} pending={pending} onAction={op=>void edit(op)}
  onReorder={reorderThroughCurrentRevisions} />
```

For Verify & file on those jobs, add the following read-only summary near the existing verification controls; avoid duplicating the objective list (retain submission gate, score and filing actions):

```tsx
<IncidentSummary records={records} evidence={s.evidence} timeline={s.timeline}
  fields={c.settings} settings={s.settings} verification={verification}
  finalVerified={checks.readyToSubmit} />
```

Do not pass scenario.timeline (expected solution) to a UI. No new persisted action is proposed.

### Reorder adapter
Optional onReorder may be omitted until RD3 implements the sequential adapter. Manual remove/reappend remains available and keyboard accessible. For onReorder(desired), lock all operation controls, capture authoritative current job/attempt/revision and current timeline, validate desired is a permutation, call planTimelineReorder(current,desired). Each returned operation is an existing {tool:"timeline",record,add} payload. Dispatch one at a time with the latest committed state/revision from the authoritative campaign writer. Wait for acceptance AND the new revision before dispatching the next; never reuse a captured stale scope, increment revision speculatively, batch into a new event or automatically sort. Stop on rejection, job/attempt change, unmount or stale state; show partial correction and let the player retry. Always release lock. Verification invalidation follows existing runtime. If the writer cannot expose a fresh authoritative revision between calls, leave onReorder omitted rather than changing journal semantics.

### Testing and limits
refinement.test.ts tests pure filters, status, deterministic reorder plans and static controlled rendering. Browser fixture uses real operations-v1 reducer against synthetic jobs 4/6 and is NOT integrated campaign navigation, save or settlement evidence. RD3 must run integrated campaign verification, historical reload and actual browser acceptance after mounting. Existing runtime record source labels are retained exactly, including existing transfer receipt file; no fixture changes or new clue labels.
