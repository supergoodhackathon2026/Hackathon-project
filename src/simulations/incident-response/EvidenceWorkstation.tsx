import {ToolEducation} from "../../education/Education";
import { useState } from "react";
import { evidenceIntegrity, filterRecords, type EvidenceAction, type EvidenceRecord, type EvidenceState } from "./evidence";
import "./evidence.css";

export type EvidenceWorkstationProps = {
  records: readonly EvidenceRecord[];
  state: EvidenceState;
  onAction: (action: EvidenceAction) => void;
};
type View = "all" | "log" | "file" | "collection";
const directory = (r: EvidenceRecord) => (r.path ?? "").split("/").slice(0, -1).join("/");
export function recordStatus(records: readonly EvidenceRecord[], state: EvidenceState, id: string) {
  const integrity = evidenceIntegrity(records, state, id);
  return integrity !== "not preserved" ? "Preserved · " + integrity : state.collected.includes(id) ? "Collected · not preserved" : "Not collected";
}
export function visibleEvidence(records: readonly EvidenceRecord[], state: EvidenceState, view: View, query: string, source: string, folder: string, newest: boolean) {
  const kinds: EvidenceRecord["kind"][] = view === "log" || view === "file" ? [view] : ["log", "file"];
  return kinds.flatMap(kind => filterRecords(records, kind, query, source))
    .filter(r => (view !== "collection" || state.collected.includes(r.id)) && (view !== "file" || !folder || directory(r) === folder))
    .sort((a,b) => (newest ? -1 : 1) * (a.time < b.time ? -1 : a.time > b.time ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
export function RecordInspector({record}: {record: EvidenceRecord}) {
  return <><h3>{record.title}</h3><dl>
    <dt>Record ID</dt><dd>{record.id}</dd><dt>Record type</dt><dd>{record.kind === "file" ? "File" : "Event log"}</dd>
    <dt>Source system</dt><dd>{record.source}</dd><dt>Timestamp (UTC)</dt><dd>{record.time}</dd>
    {record.path && <><dt>File path</dt><dd><code>{record.path}</code></dd></>}
    {Object.entries(record.metadata ?? {}).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}
    </dl><h4>{record.kind === "file" ? "File contents" : "Recorded event"}</h4><p className="ir-content">{record.detail}</p></>;
}
/** Controlled work surface. No campaign writes, filesystem access or network calls. */
export function EvidenceWorkstation({ records, state, onAction }: EvidenceWorkstationProps) {
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("");
  const [selected, setSelected] = useState("");
  const [folder, setFolder] = useState("");
  const [newest, setNewest] = useState(false);
  const sources = [...new Set(records.filter(r => view === "collection" ? state.collected.includes(r.id) : view === "all" || r.kind === view).map(r => r.source))].sort();
  const folders = [...new Set(records.filter(r => r.kind === "file").map(directory))].filter(Boolean).sort();
  const filtered = visibleEvidence(records,state,view,query,source,folder,newest);
  const record = filtered.find(r => r.id === selected) ?? filtered[0];
  const collected = record ? state.collected.includes(record.id) : false;
  const integrity = record ? evidenceIntegrity(records,state,record.id) : "not preserved";
  function changeView(next: View) { setView(next); setSource(""); setFolder(""); setSelected(""); }
  function clear() {setQuery(""); setSource(""); setFolder("");}
  return <section className="ir-evidence" aria-label="Evidence workstation">
    <header><h2>Evidence workstation</h2><p>Inspect fictional audit records and preserve relevant snapshots before remediation. Match identifiers across sources.</p></header>
    <ToolEducation tool="evidence"/>
    <div className="ir-controls" role="group" aria-label="Evidence views">
      {([["all","All records"],["log","Event logs"],["file","File explorer"],["collection","Evidence collection"]] as const).map(([key,label]) =>
        <button key={key} type="button" aria-pressed={view===key} onClick={()=>changeView(key)}>{label}</button>)}
    </div>
    <div className="ir-controls">
      <label>Search records <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Account, file, event…" /></label>
      <label>Source <select aria-label="Source" value={source} onChange={e=>setSource(e.target.value)}><option value="">All sources</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label>
      {view==="file" && <label>Folder <select aria-label="Folder" value={folder} onChange={e=>setFolder(e.target.value)}><option value="">All folders</option>{folders.map(f=><option key={f}>{f}</option>)}</select></label>}
      <label>Timestamp order <select aria-label="Timestamp order" value={newest?"newest":"oldest"} onChange={e=>setNewest(e.target.value==="newest")}><option value="oldest">Oldest first</option><option value="newest">Newest first</option></select></label>
      <button type="button" onClick={clear}>Clear filters</button>
    </div>
    <p role="status">{filtered.length} matching records · {state.collected.length} collected · {state.preserved.length} preserved</p>
    <div className="ir-split">
      <div className="ir-records" role="group" aria-label="Matching evidence">
        {filtered.map(r=><button key={r.id} type="button" aria-pressed={record?.id===r.id} onClick={()=>setSelected(r.id)}>
          <small>{r.time} UTC · {r.id} · {r.kind === "file" ? "FILE" : "LOG"}</small><span>{r.title}</span>
          <small>{r.source}{r.path?" · "+r.path:""}</small><small>{recordStatus(records,state,r.id)}</small>
        </button>)}
        {!filtered.length && <p>{view==="collection"&&!state.collected.length?"Nothing collected yet. Inspect a record and collect it first.":"No matching records. Clear filters or choose another view."}</p>}
      </div>
      {record && <article className="ir-detail" aria-label="Record details">
        <RecordInspector record={record}/>
        <p role="status"><strong>{recordStatus(records,state,record.id)}</strong></p>
        <p>Evidence integrity: {integrity}. Preservation compares the fictional source with its immutable snapshot; this is not a cryptographic hash.</p>
        <div className="ir-controls">
          <button type="button" disabled={collected} onClick={()=>onAction({type:"collect",id:record.id})}>Collect evidence</button>
          <button type="button" disabled={!collected||integrity!=="not preserved"} onClick={()=>onAction({type:"preserve",id:record.id})}>Preserve snapshot</button>
          <button type="button" disabled={!collected||integrity!=="not preserved"} onClick={()=>onAction({type:"remove",id:record.id})}>Remove from collection</button>
        </div>
      </article>}
    </div>
  </section>;
}
