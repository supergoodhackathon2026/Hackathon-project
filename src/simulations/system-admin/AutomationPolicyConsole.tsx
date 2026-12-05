import { useId, useState } from 'react';
import type { SystemCatalog, SystemState } from './model';
import { deliveryPreview, readAutomationSettings, type AutomationSettingAction } from './automation-view';
import './system-admin.css';

export type AutomationAuditRecord = { id: string; source: string; time: string; title: string; detail: string };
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
  const config=readAutomationSettings(settings);
  if (!config) return <p role="alert">Automation settings are unavailable. Return to the case desk.</p>;
  const forecast=deliveryPreview(catalog,system,config);
  const sources=['All',...new Set(records.map(r=>r.source))];
  const filtered=records.filter(r=>filter==='All'||r.source===filter);
  const inspected=filtered.find(r=>r.id===selected);
  return <section className="ns-system-admin ns-policy-console" aria-labelledby={heading}>
    <h2 id={heading}>Automation policy console</h2>
    <p>Fictional service administration · Historical audit records are immutable. This is deterministic simulated behavior, not a live AI service.</p>
    <h3>Service identity grants</h3>
    <div className="ns-system-table"><table><thead><tr><th>Grant / identity</th><th>Access scope</th><th>Current access</th><th>Control</th></tr></thead><tbody>
      <tr><th scope="row">G-41 · bot-review</th><td>External delivery</td><td>{config.grant==='Allow'?'Granted':'Revoked'}</td><td><button type="button" disabled={disabled} onClick={()=>onAction({key:'grant',value:config.grant==='Allow'?'Deny':'Allow'})}>{config.grant==='Allow'?'Revoke external-send':'Restore external-send'}</button></td></tr>
      <tr><th scope="row">G-42 · svc-index</th><td>Internal search-read</td><td>Granted</td><td>Read only · independent grant</td></tr>
      <tr><th scope="row">bot-review</th><td>Internal read / draft creation</td><td>Granted</td><td>Read only · approved workload</td></tr>
      <tr><th scope="row">bot-review</th><td>Production database write</td><td>Denied</td><td>Read only · no grant</td></tr>
    </tbody></table></div>
    <p>Revocation changes authorization, not the process state. Compare the identity, action receipts and approved policy before changing a grant.</p>
    <h3>Delivery policy and queue</h3>
    <div className="ns-policy-grid">
      <section><h4>Current operating policy</h4><p>{config.policy}</p><div className="ns-system-actions">{(['Automatic','Human review'] as const).map(value=><button type="button" key={value} aria-pressed={config.policy===value} disabled={disabled||config.policy===value} onClick={()=>onAction({key:'policy',value})}>{value}</button>)}</div></section>
      <section><h4>Approved policy reference</h4><p>R-16 · Internal reading and draft creation; external messages require human approval. Direct external sends by the review identity and database writes are prohibited.</p></section>
      <section><h4>Pending outbound items</h4><p>{config.queue} · original receipts preserved</p><button type="button" disabled={disabled} onClick={()=>onAction({key:'queue',value:config.queue==='Released'?'Quarantined':'Released'})}>{config.queue==='Released'?'Quarantine pending items':'Release pending items'}</button></section>
    </div>
    <section className="ns-admin-impact" aria-label="Delivery forecast">
      <h3>Operation forecast</h3><p>Current controls for a hypothetical unapproved delivery; not a new execution receipt or a submission check.</p>
      <ul>{forecast.gates.map(g=><li key={g.key}>{g.detail} · {g.open?'Allows passage':'Blocks passage'}</li>)}</ul>
      <p role="status">Unapproved delivery: {forecast.canDeliverWithoutApproval?'all gates open':'blocked by at least one gate'}.</p>
      <h4>Legitimate services</h4><ul>{forecast.internal.map(service=><li key={service.id}>{service.name} · {service.status??'unavailable'}</li>)}</ul>
    </section>
    <h3>Activity records</h3>
    <label>Filter source <select value={filter} onChange={event=>{setFilter(event.target.value);setSelected(null);}}>{sources.map(source=><option key={source}>{source}</option>)}</select></label>
    <div className="ns-system-layout">
      <div className="ns-system-processes" aria-label="Activity record list">{filtered.map(r=><button type="button" key={r.id} aria-pressed={selected===r.id} onClick={()=>setSelected(r.id)}><span>{r.time} · {r.title}</span><small>{r.id} · {r.source}</small></button>)}</div>
      <section className="ns-system-inspection" aria-label="Activity record inspection">{inspected?<><h4>{inspected.title}</h4><p>{inspected.detail}</p><small>{inspected.id} · {inspected.source} · {inspected.time}</small></>:<p>Select an activity record to inspect its original details.</p>}</section>
    </div>
  </section>;
}
