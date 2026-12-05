/** Fictional, local-only incident evidence. The caller owns the serializable state. */
export type EvidenceRecord = Readonly<{
  id: string; kind: "log" | "file"; source: string; time: string;
  title: string; detail: string; path?: string;
  metadata?: Readonly<Record<string, string>>;
}>;
export type PreservedEvidence = Readonly<{ id: string; snapshot: string }>;
export type EvidenceState = Readonly<{
  collected: readonly string[];
  preserved: readonly PreservedEvidence[];
}>;
export type EvidenceAction =
  | { type: "collect"; id: string }
  | { type: "remove"; id: string }
  | { type: "preserve"; id: string };
export type Integrity = "not preserved" | "intact" | "changed" | "missing source";
export const initialEvidenceState = (): EvidenceState => ({ collected: [], preserved: [] });
/** Canonical content snapshot; equality is a simulation integrity check, not a cryptographic hash. */
export function snapshot(record: EvidenceRecord): string {
  return JSON.stringify([record.id, record.kind, record.source, record.time, record.title,
    record.detail, record.path ?? null, Object.entries(record.metadata ?? {}).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)]);
}
export function evidenceIntegrity(records: readonly EvidenceRecord[], state: EvidenceState, id: string): Integrity {
  const preserved = state.preserved.find(p => p.id === id);
  if (!preserved) return "not preserved";
  const source = records.find(r => r.id === id);
  if (!source) return "missing source";
  return snapshot(source) === preserved.snapshot ? "intact" : "changed";
}
export function validateEvidenceState(value: unknown, records: readonly EvidenceRecord[]): value is EvidenceState {
  if (!value || typeof value !== "object") return false;
  const s = value as Partial<EvidenceState>;
  if (!Array.isArray(s.collected) || !Array.isArray(s.preserved)) return false;
  const ids = new Set(records.map(r => r.id));
  if (ids.size !== records.length || new Set(s.collected).size !== s.collected.length ||
      !s.collected.every(id => typeof id === "string" && ids.has(id))) return false;
  const seen = new Set<string>();
  for (const entry of s.preserved) {
    if (!entry || typeof entry !== "object" || !s.collected.includes(entry.id) ||
        seen.has(entry.id) || typeof entry.snapshot !== "string") return false;
    // Validated restoration against immutable original fixture, not a live or modified source.
    const record = records.find(r => r.id === entry.id);
    if (!record || entry.snapshot !== snapshot(record)) return false;
    seen.add(entry.id);
  }
  return true;
}
export function applyEvidenceAction(records: readonly EvidenceRecord[], state: EvidenceState, action: EvidenceAction): EvidenceState {
  const record = records.find(r => r.id === action.id);
  if (!record) return state;
  const collected = state.collected.includes(action.id);
  const preserved = state.preserved.some(p => p.id === action.id);
  switch (action.type) {
    case "collect": return collected ? state : { ...state, collected: [...state.collected, action.id] };
    case "remove": return !collected || preserved ? state : { ...state, collected: state.collected.filter(id => id !== action.id) };
    case "preserve": return !collected || preserved ? state : {
      ...state, preserved: [...state.preserved, { id: action.id, snapshot: snapshot(record) }]
    };
    default: return state;
  }
}
export function filterRecords(records: readonly EvidenceRecord[], kind: EvidenceRecord["kind"], query: string, source: string): EvidenceRecord[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return records.filter(r => r.kind === kind && (source === "" || r.source === source) &&
    terms.every(term => [r.id, r.source, r.time, r.title, r.detail, r.path ?? "",
      ...Object.entries(r.metadata ?? {}).flat()].join(" ").toLowerCase().includes(term)))
    .sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
