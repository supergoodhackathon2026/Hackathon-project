import { useState } from "react";
import { evidenceIntegrity, filterRecords, type EvidenceAction, type EvidenceRecord, type EvidenceState } from "./evidence";
import "./evidence.css";

export type EvidenceWorkstationProps = {
  records: readonly EvidenceRecord[];
  state: EvidenceState;
  onAction: (action: EvidenceAction) => void;
};
/** Controlled work surface. No campaign writes, actual filesystem access or network calls. */
export function EvidenceWorkstation({ records, state, onAction }: EvidenceWorkstationProps) {
  const [kind, setKind] = useState<EvidenceRecord["kind"]>("log");
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("");
  const [selected, setSelected] = useState("");
  const [folder, setFolder] = useState("");
  const sources = [...new Set(records.filter(r => r.kind === kind).map(r => r.source))].sort();
  const files = records.filter(r => r.kind === "file");
  const directory = (r: EvidenceRecord) => (r.path ?? "").split("/").slice(0, -1).join("/");
  const folders = [...new Set(files.map(directory))].sort();
  const filtered = filterRecords(records, kind, query, source).filter(r => kind !== "file" || !folder || directory(r) === folder);
  const record = filtered.find(r => r.id === selected) ?? filtered[0];
  const collected = record ? state.collected.includes(record.id) : false;
  const integrity = record ? evidenceIntegrity(records, state, record.id) : "not preserved";
  return <section className="ir-evidence" aria-label="Evidence workstation">
    <header><h2>Evidence workstation</h2><p>Inspect fictional records and preserve relevant evidence before remediation.</p></header>
    <div className="ir-controls" role="group" aria-label="Evidence views">
      <button type="button" aria-pressed={kind === "log"} onClick={() => { setKind("log"); setSource(""); setSelected(""); }}>Event logs</button>
      <button type="button" aria-pressed={kind === "file"} onClick={() => { setKind("file"); setSource(""); setSelected(""); }}>File explorer</button>
    </div>
    <div className="ir-controls">
      <label>Search records <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Account, file, event…" /></label>
      <label>Source <select value={source} onChange={e => setSource(e.target.value)}><option value="">All sources</option>{sources.map(s => <option key={s}>{s}</option>)}</select></label>
      {kind === "file" && <label>Folder <select value={folder} onChange={e => setFolder(e.target.value)}><option value="">All folders</option>{folders.filter(Boolean).map(f => <option key={f}>{f}</option>)}</select></label>}
    </div>
    <p role="status">{filtered.length} matching records · {state.collected.length} collected · {state.preserved.length} preserved</p>
    <div className="ir-split">
      <div className="ir-records" role="group" aria-label="Matching evidence">
        {filtered.map(r => <button key={r.id} type="button" aria-pressed={record?.id === r.id} onClick={() => setSelected(r.id)}>
          <span>{r.title}</span><small>{r.path ?? r.time} · {r.source}</small>
          {state.collected.includes(r.id) && <small>{evidenceIntegrity(records, state, r.id) === "intact" ? "Preserved" : "Collected"}</small>}
        </button>)}
        {!filtered.length && <p>No records match. Try a different filter.</p>}
      </div>
      {record && <article className="ir-detail" aria-label="Record details">
        <h3>{record.title}</h3><dl><dt>Record ID</dt><dd>{record.id}</dd><dt>Source</dt><dd>{record.source}</dd><dt>Time (UTC)</dt><dd>{record.time}</dd>
        {record.path && <><dt>Simulated path</dt><dd>{record.path}</dd></>}
        {Object.entries(record.metadata ?? {}).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        <p className="ir-content">{record.detail}</p>
        <p role="status">Evidence integrity: <strong>{integrity}</strong></p>
        <div className="ir-controls">
          <button type="button" disabled={collected} onClick={() => onAction({ type: "collect", id: record.id })}>Collect evidence</button>
          <button type="button" disabled={!collected || integrity !== "not preserved"} onClick={() => onAction({ type: "preserve", id: record.id })}>Preserve snapshot</button>
          <button type="button" disabled={!collected || integrity !== "not preserved"} onClick={() => onAction({ type: "remove", id: record.id })}>Remove from collection</button>
        </div>
      </article>}
    </div>
    <section aria-label="Evidence collection"><h3>Evidence collection</h3>
      {!state.collected.length && <p>No evidence collected.</p>}
      <ul>{state.collected.map(id => <li key={id}>{records.find(r => r.id === id)?.title ?? id} — {evidenceIntegrity(records, state, id)}</li>)}</ul>
    </section>
  </section>;
}
