import type { InvestigationJob } from "../jobs";
export type Evidence = InvestigationJob["records"][number];
export type SortOrder = "oldest" | "newest";
export function filterEvidence(records: readonly Evidence[], query: string, source: string, sort: SortOrder): Evidence[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return records.filter(r => (source === "All sources" || r.source === source) &&
    terms.every(t => [r.id,r.source,r.time,r.title,r.detail].join(" ").toLowerCase().includes(t)))
    .sort((a,b) => (sort === "oldest" ? 1 : -1) * a.time.localeCompare(b.time,undefined,{numeric:true}));
}
export function selectedEvidence(records: readonly Evidence[], id:string): Evidence | undefined {
  return records.find(r=>r.id===id) ?? records[0];
}
