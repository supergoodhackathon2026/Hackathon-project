import {ToolEducation} from "../../education/Education";
import { useId, useState } from 'react';
import type { SystemCatalog, SystemState } from './model';
import { deliveryPreview, readAutomationSettings, filterActivity, type AutomationSettingAction, type AutomationAuditRecord } from './automation-view';
import './system-admin.css';

export type { AutomationAuditRecord } from './automation-view';
export interface AutomationPolicyConsoleProps {
  catalog: SystemCatalog;
  system: SystemState;
  settings: Readonly<Record<string, string>>;
  records: readonly AutomationAuditRecord[];
  onAction: (action: AutomationSettingAction) => void;
  disabled?: boolean;
}

/** A controlled view of the existing campaign settings and immutable case records. */
export function AutomationPolicyConsole({catalog,system,settings,records,onAction,disabled=false}: AutomationPolicyConsoleProps) {
  const heading=useId();
  const [selected,setSelected]=useState<string|null>(null);
  const [filter,setFilter]=useState('All');
  const [identity,setIdentity]=useState('All');
  const [search,setSearch]=useState('');
  const [order,setOrder]=useState<'oldest'|'newest'>('oldest');
  const identities=['bot-review','svc-index'];
  const config=readAutomationSettings(settings);
  if (!config) return <p role="alert">Automation settings are unavailable. Return to the case desk.</p>;
  const forecast=deliveryPreview(catalog,system,config);
  const sources=['All',...new Set(records.map(r=>r.source))];
  const filtered=filterActivity(records,{source:filter,identity,text:search,order});
  const inspected=filtered.find(r=>r.id===selected);
  return <section className="ns-system-admin ns-policy-console" aria-labelledby={heading}>
    <h2 id={heading}>Automation policy console</h2>
    <p>Fictional service administration · Historical audit records are immutable. This is deterministic simulated behavior, not a live AI service.</p>
    <ToolEducation tool="automation"/>
    <h3>Service identity grants</h3>
    <p className="ns-admin-note">A grant authorizes an operation for a workload identity. Compare access scope with the documented purpose; a running process is not necessarily authorized to perform every operation.</p>
    <div className="ns-system-table"><table><thead><tr><th>Grant / identity</th><th>Access scope</th><th>Current access</th><th>Control</th></tr></thead><tbody>
      <tr><th scope="row">G-41 · bot-review</th><td>External delivery</td><td>{config.grant==='Allow'?'Granted':'Revoked'}</td><td><button type="button" disabled={disabled} onClick={()=>onAction({key:'grant',value:config.grant==='Allow'?'Deny':'Allow'})}>{config.grant==='Allow'?'Revoke external-send':'Restore external-send'}</button></td></tr>
      <tr><th scope="row">G-42 · svc-index</th><td>Internal search-read</td><td>Granted</td><td>Fixed reference · independent grant</td></tr>
      <tr><th scope="row">bot-review</th><td>Internal read / draft creation</td><td>Granted</td><td>Fixed reference · approved workload</td></tr>
      <tr><th scope="row">bot-review</th><td>Production database write</td><td>Denied</td><td>Fixed reference · no grant</td></tr>
    </tbody></table></div>
    <p>Revocation changes authorization, not the process state. Compare the identity, action receipts and approved policy before changing a grant. Fixed reference rows are informational, not editable grants in this incident.</p>
    <h3>Delivery policy and queue</h3>
    <div className="ns-policy-grid">
      <section><h4>Current operating policy</h4><p>{config.policy}</p><div className="ns-system-actions">{(['Automatic','Human review'] as const).map(value=><button type="button" key={value} aria-pressed={config.policy===value} disabled={disabled||config.policy===value} onClick={()=>onAction({key:'policy',value})}>{value}</button>)}</div></section>
      <section><h4>Approved policy reference</h4><p>R-16 · Internal reading and draft creation; external messages require human approval. Direct external sends by the review identity and database writes are prohibited. See A01 and A05 in the original audit records.</p></section>
      <section><h4>Pending outbound items</h4><p>{config.queue} · original receipts preserved</p><p className="ns-admin-note">Queue containment is reversible; it does not undo completed deliveries or erase audit history. No individual message controls exist in this simulation.</p><button type="button" disabled={disabled} onClick={()=>onAction({key:'queue',value:config.queue==='Released'?'Quarantined':'Released'})}>{config.queue==='Released'?'Quarantine pending items':'Release pending items'}</button></section>
    </div>
    <section className="ns-admin-impact" aria-label="Delivery forecast">
      <h3>Operation forecast · preview only</h3><p>Current controls for a hypothetical unapproved delivery; no action is executed. This is not a new execution receipt or a submission check.</p>
      <ul>{forecast.gates.map(g=><li key={g.key}>{g.detail} · {g.open?'Allows passage':'Blocks passage'}</li>)}</ul>
      <p role="status">Unapproved delivery: {forecast.canDeliverWithoutApproval?'all gates open':'blocked by at least one gate'}.</p>
      <h4>Legitimate services</h4><ul>{forecast.internal.map(service=><li key={service.id}>{service.name} · {service.status??'unavailable'}</li>)}</ul>
    </section>
    <h3>Activity records</h3>
    <p>Original incident records remain unchanged by current configuration changes. Search for a grant, action, policy revision or identity to correlate related entries.</p>
    <div className="ns-admin-filters">
      <label>Filter source <select value={filter} onChange={event=>{setFilter(event.target.value);setSelected(null);}}>{sources.map(source=><option key={source}>{source}</option>)}</select></label>
      <label>Service identity <select value={identity} onChange={event=>{setIdentity(event.target.value);setSelected(null);}}>{['All',...identities].map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Chronology <select value={order} onChange={event=>setOrder(event.target.value==='newest'?'newest':'oldest')}><option value="oldest">Oldest first</option><option value="newest">Newest first</option></select></label>
      <label>Search records <input type="search" value={search} onChange={event=>{setSearch(event.target.value);setSelected(null);}} placeholder="Grant, action, revision…" /></label>
      <button type="button" onClick={()=>{setFilter('All');setIdentity('All');setSearch('');setOrder('oldest');setSelected(null);}}>Clear filters</button>
    </div>
    <p aria-live="polite">{filtered.length} of {records.length} original records shown. Identity filtering matches recorded references, not inferred ownership.</p>
    <div className="ns-system-layout">
      <div className="ns-system-processes" aria-label="Activity record list">{!filtered.length&&<p>No matching records. Change or clear filters.</p>}{filtered.map(r=><button type="button" key={r.id} aria-pressed={selected===r.id} onClick={()=>setSelected(r.id)}><span>{r.time} · {r.title}</span><small>{r.id} · {r.source}</small></button>)}</div>
      <section className="ns-system-inspection" aria-label="Activity record inspection">{inspected?<><h4>{inspected.title}</h4><p>{inspected.detail}</p><small>{inspected.id} · {inspected.source} · {inspected.time}</small><p className="ns-admin-note">Historical record — not a live status.</p></>:<p>Select an activity record to inspect its original details.</p>}</section>
    </div>
    <details className="ns-admin-reference"><summary>Security administration reference</summary><dl>
      <dt>Service identity</dt><dd>An account or principal representing a workload, not a human operator.</dd>
      <dt>Excessive privilege</dt><dd>Access beyond the workload’s approved purpose. Least privilege means limiting scope to the necessary operations.</dd>
      <dt>Human approval</dt><dd>A separate decision boundary for sensitive operations; it does not itself remove a grant.</dd>
      <dt>Containment</dt><dd>Limit ongoing unsafe activity while preserving original evidence and necessary services. A stopped process, a revoked grant and a quarantined queue affect different boundaries.</dd>
    </dl></details>
  </section>;
}
