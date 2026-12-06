import {ToolEducation} from "../../education/Education";
import { useState, useEffect, useRef } from "react";
import { evidenceIntegrity, filterRecords, type EvidenceAction, type EvidenceRecord, type EvidenceState } from "./evidence";
import {useInvestigationView,useInvestigationScroll,updateView} from "./InvestigationContext";
import "./evidence.css";

export type EvidenceWorkstationProps = {
  records: readonly EvidenceRecord[];
  state: EvidenceState;
  onAction: (action: EvidenceAction) => void;
  disabled?: boolean;
};
type View = "all" | "log" | "file" | "collection" | "preserved";
const directory = (r: EvidenceRecord) => (r.path ?? "").split("/").slice(0, -1).join("/");
export function recordStatus(records: readonly EvidenceRecord[], state: EvidenceState, id: string) {
  const integrity = evidenceIntegrity(records, state, id);
  return integrity !== "not preserved" ? "Preserved · " + integrity : state.collected.includes(id) ? "Collected · not preserved" : "Not collected";
}
export function visibleEvidence(records: readonly EvidenceRecord[], state: EvidenceState, view: View, query: string, source: string, folder: string, newest: boolean) {
  const kinds: EvidenceRecord["kind"][] = view === "log" || view === "file" ? [view] : ["log", "file"];
  return kinds.flatMap(kind => filterRecords(records, kind, query, source))
    .filter(r => (view !== "collection" || state.collected.includes(r.id)) && (view !== "preserved" || state.preserved.some(p => p.id === r.id)) && (view !== "file" || !folder || directory(r) === folder))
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
export function EvidenceWorkstation({ records, state, onAction, disabled=false }: EvidenceWorkstationProps) {
  const [ui,setUI]=useInvestigationView<{view:View;kind:"all"|"log"|"file";query:string;source:string;selected:string;folder:string;newest:boolean}>("vault",{view:"all",kind:"all",query:"",source:"",selected:"",folder:"",newest:false});
  const {view,kind,query,source,selected,folder,newest}=ui;
  const patch=(next:Partial<typeof ui>)=>updateView(setUI,next);
  const listScroll=useInvestigationScroll("vault-list");
  const detailScroll=useInvestigationScroll("vault-detail/"+selected);
  const [receipt,setReceipt]=useState("");
  const previous=useRef(state);
  useEffect(()=>{const old=previous.current;previous.current=state;if(old===state)return;const added=state.collected.filter(id=>!old.collected.includes(id)),removed=old.collected.filter(id=>!state.collected.includes(id)),saved=state.preserved.filter(p=>!old.preserved.some(o=>o.id===p.id));const changes=[...added.map(id=>"Collected "+id),...saved.map(p=>"Preserved "+p.id),...removed.map(id=>"Removed "+id+" from collection")];if(changes.length)setReceipt(changes.join(" · "));},[state]);
  const sources = [...new Set(records.filter(r => kind==="all"||r.kind===kind).map(r => r.source))].sort();
  const folders = [...new Set(records.filter(r => r.kind === "file").map(directory))].filter(Boolean).sort();
  const filtered = visibleEvidence(records,state,view,query,source,"",newest).filter(r=>(kind==="all"||r.kind===kind)&&(!folder||directory(r)===folder));
  // An explicitly selected record must never silently become another actionable record.
  const record = selected?filtered.find(r=>r.id===selected):filtered[0];
  const selectionHidden=!!selected&&!record;
  const sourceChanged=!!selected&&!records.some(r=>r.id===selected);
  const collected = record ? state.collected.includes(record.id) : false;
  const integrity = record ? evidenceIntegrity(records,state,record.id) : "not preserved";
  function changeView(next: View) {patch({view:next});}
  function changeKind(next:"all"|"log"|"file"){patch({kind:next,source:records.some(r=>(next==="all"||r.kind===next)&&r.source===source)?source:"",folder:next==="file"?folder:""});}
  function clear() {patch({query:"",source:"",folder:"",kind:"all"});}
  return <section className="ir-evidence ir-vault" aria-label="Evidence workstation">
    <header><h2>Evidence Vault</h2><p>Review original records, collect relevant items, then preserve snapshots for the investigation.</p></header>
    <ToolEducation tool="evidence"/>
    <div className="ir-custody" role="group" aria-label="Evidence custody views">
      {([["all","Original records",records.length],["collection","Evidence collection",state.collected.length],["preserved","Preserved evidence",state.preserved.length]] as const).map(([key,label,count])=><button key={key} type="button" data-guide-key={key==="all"?"evidence-originals":undefined} aria-label={label} aria-pressed={view===key} onClick={()=>changeView(key)}><strong>{count}</strong><span>{label}</span></button>)}
    </div>
    <div className="ir-controls ir-types" role="group" aria-label="Evidence views">
      {([["all","All records"],["log","Event logs"],["file","File explorer"]] as const).map(([key,label]) =>
        <button key={key} type="button" aria-pressed={kind===key} onClick={()=>changeKind(key)}>{label}</button>)}
    </div>
    <div className="ir-controls ir-filters">
      <label>Search records <input value={query} onChange={e=>patch({query:e.target.value})} placeholder="Account, file, event…" /></label>
      <label>Source <select aria-label="Source" value={source} onChange={e=>patch({source:e.target.value})}><option value="">All sources</option>{sources.map(s=><option key={s}>{s}</option>)}</select></label>
      {kind==="file" && <label>Folder <select aria-label="Folder" value={folder} onChange={e=>patch({folder:e.target.value})}><option value="">All folders</option>{folders.map(f=><option key={f}>{f}</option>)}</select></label>}
      <label>Timestamp order <select aria-label="Timestamp order" value={newest?"newest":"oldest"} onChange={e=>patch({newest:e.target.value==="newest"})}><option value="oldest">Oldest first</option><option value="newest">Newest first</option></select></label>
      <button type="button" data-guide-key="evidence-clear" onClick={clear}>Clear filters</button>
    </div>
    <p role="status" className="ir-match-count">{filtered.length} matching records · {state.collected.length} collected · {state.preserved.length} preserved</p>
    <div className="ir-action-feedback" role="status">{receipt||"Select a record to inspect its details."}</div>
    <div className="ir-split">
      <div {...listScroll} className="ir-records" role="group" aria-label="Matching evidence">
        {filtered.map(r=><button key={r.id} type="button" data-guide-key={"evidence:"+r.id} aria-pressed={record?.id===r.id} onClick={()=>patch({selected:r.id})}>
          <small className="ir-record-meta">{r.time} UTC · {r.id} · {r.kind === "file" ? "FILE" : "LOG"}</small><span className="ir-record-title">{r.title}</span>
          <small>{r.source}{r.path?" · "+r.path:""}</small><small className="ir-custody-status">{recordStatus(records,state,r.id)}</small>
        </button>)}
        {!filtered.length && <p>{view==="collection"&&!state.collected.length?"Nothing collected yet. Inspect a record and collect it first.":view==="preserved"&&!state.preserved.length?"No preserved evidence. Collect a record before preserving its snapshot.":"No matching records. Clear filters or choose another view."}</p>}
      </div>
      {selectionHidden&&<article className="ir-detail" aria-label="Record details"><p role="status">{sourceChanged?"The previously selected record is no longer available.":"Selected record "+selected+" is outside the current view or filters."} Select a matching record to continue.</p><button type="button" onClick={()=>patch({selected:""})} disabled={!filtered.length}>Select first matching record</button></article>}
      {record && <article className="ir-detail" aria-label="Record details">
        <div className="ir-detail-heading"><span>Selected original record · {record.id}</span><strong role="status">{recordStatus(records,state,record.id)}</strong></div>
        <div className="ir-controls ir-custody-actions hd-evidence-actions" role="group" aria-label="Evidence actions">
          <button type="button" data-guide-key={"evidence-collect:"+record.id} disabled={disabled||collected} onClick={()=>onAction({type:"collect",id:record.id})}>Collect evidence</button>
          <button type="button" data-guide-key={"evidence-preserve:"+record.id} disabled={disabled||!collected||integrity!=="not preserved"} onClick={()=>onAction({type:"preserve",id:record.id})}>Preserve snapshot</button>
          <button type="button" disabled={disabled||!collected||integrity!=="not preserved"} onClick={()=>onAction({type:"remove",id:record.id})}>Remove from collection</button>
        </div>
        <p className="ir-integrity">Integrity: {integrity}. {integrity==="not preserved"?"Collect and preserve to retain a snapshot.":"Snapshot comparison; preserved records cannot be removed."}</p>
        <div {...detailScroll} className="ir-inspector-body" tabIndex={0} aria-label="Selected record contents"><RecordInspector record={record}/></div>
      </article>}
    </div>
  </section>;
}
