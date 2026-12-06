import {ToolEducation} from "../../education/Education";
import {useState} from "react";
import {RecordInspector} from "./EvidenceWorkstation";
import type {EvidenceRecord,EvidenceState} from "./evidence";
import "./evidence.css";
export type IncidentSetting = {label:string;options:readonly string[];description:string};
export type IncidentSettingAction = {tool:"settings";key:string;value:string};
export type IncidentContainmentProps = {
  fields:Readonly<Record<string,IncidentSetting>>;
  settings:Readonly<Record<string,string>>;
  records:readonly EvidenceRecord[];
  evidence:EvidenceState;
  onAction:(action:IncidentSettingAction)=>void;
  pending?:boolean;
};
export function settingGroup(key:string):string {
  if(key==="endpoint")return "Endpoint isolation";
  if(key==="session")return "Session access";
  if(key==="exfil")return "Transfer policy";
  return "Service continuity";
}
/** Describes simulated consequences, not a new evaluation or objective. */
export function settingEffect(key:string,value:string):string {
  if(key==="endpoint")return value==="Isolated"?"Endpoint disconnected from its network.":"Endpoint remains connected.";
  if(key==="session")return value==="Revoked"?"This session no longer grants access.":"This session still grants access.";
  if(key==="exfil")return value==="Deny"?"External transfer policy denies requests.":"External transfer policy allows requests.";
  if(key==="critical")return value==="Isolated"?"Routing disconnected; dispatch scheduling may be disrupted.":"Routing remains connected for dispatch.";
  if(key==="backup")return value==="Deny"?"Institutional backup traffic denied.":"Institutional backup traffic permitted.";
  if(key==="exam")return value==="Running"?"Exam service running.":"Exam service stopped; exams may be disrupted.";
  return "Review the client requirements and verify the configuration.";
}
export function IncidentContainment({fields,settings,records,evidence,onAction,pending=false}:IncidentContainmentProps) {
  const [selected,setSelected]=useState("");
  const [recordId,setRecordId]=useState("");
  const entries=Object.entries(fields);
  const key=entries.some(([k])=>k===selected)?selected:entries[0]?.[0];
  const field=key?fields[key]:undefined;
  const record=records.find(r=>r.id===recordId);
  return <section className="ir-evidence" aria-label="Incident containment">
    <header><h2>Containment console</h2><p>Inspect the affected system, preserve relevant audit records, and consider service dependencies before changing access.</p></header>
    <ToolEducation tool="containment"/>
    <p role="status">{evidence.preserved.length} preserved records. A configuration change requires a new final verification.</p>
    <div className="ir-split">
      <div className="ir-records" aria-label="Systems and policies">{entries.map(([id,f])=><button key={id} type="button" data-guide-key={"containment:"+id} aria-pressed={id===key} onClick={()=>setSelected(id)}>
        <small>{settingGroup(id)}</small><strong>{f.label}</strong><span>{settings[id]??"Unknown"}</span></button>)}</div>
      {field&&key&&<article className="ir-detail" aria-label="Selected system">
        <h3>{field.label}</h3><p>{field.description}</p><p>Current configuration: <strong>{settings[key]??"Unknown"}</strong></p>
        <p>{settingEffect(key,settings[key]??"")}</p>
        <label>{field.label} <select aria-label={field.label} disabled={pending} value={settings[key]??""} onChange={e=>onAction({tool:"settings",key,value:e.target.value})}>{field.options.map(o=><option key={o}>{o}</option>)}</select></label>
        <details><summary>Available actions and effects</summary><ul>{field.options.map(o=><li key={o}>{o}: {settingEffect(key,o)}</li>)}</ul></details>
      </article>}
    </div>
    <section className="ir-detail" aria-label="Audit reference"><h3>Audit reference</h3><p>Compare source records and session identifiers before changing controls. This list does not identify the required evidence.</p>
      <label>Inspect record <select value={recordId} onChange={e=>setRecordId(e.target.value)}><option value="">Select a record</option>{records.map(r=><option key={r.id} value={r.id}>{r.time} · {r.id} · {r.title}</option>)}</select></label>
      {record&&<><RecordInspector record={record}/><p>{evidence.preserved.some(p=>p.id===record.id)?"Snapshot preserved":"Snapshot not preserved"}</p></>}
    </section>
  </section>;
}
