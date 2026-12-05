# Controlled office/workstation transitions (#65)

WorkstationViews receives view ('office' | 'seated' | 'expanded'), onViewChange, appearance, officeContent and live children. It composes WorkstationScene and keeps both content subtrees mounted; hidden panels use the native hidden attribute and explicit display:none. No duplicate authoritative route or save state. View buttons are native, and after a controlled view change focus moves to the active view button (not on initial mount). Brief opacity reveal with reduced-motion CSS; no camera traversal. The wide office illustration is procedural and intentionally secondary to actual customization content. RD3 supplies actual office management UI and controls route/job/clock/persistence; keeping children mounted does not replace authoritative progress storage.

Three static/pure tests authored; interactive focus, repeated transitions, reduced motion and actual progress preservation remain browser/integration checks.
