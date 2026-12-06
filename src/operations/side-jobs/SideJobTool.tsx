import {useState} from "react";
import {IdentityDesk,type IdentityInteractionMemory} from "../../simulations/identity/IdentityDesk";
import {NetworkTopologyView} from "../../simulations/network/NetworkTopologyView";
import {EvidenceWorkstation} from "../../simulations/incident-response";
import {SystemAdminWorkspace} from "../../simulations/system-admin/SystemAdminWorkspace";
import {inspect,objectiveVerification,type Session,type Operation} from "../runtime";
import type {AutomaticReport} from "../../simulations/contract";
import {sideJobFor} from "./index";
import {sideReportReview,type SideReportHistory} from "./report-history";
import "./side-jobs.css";

export type SideToolProps={session:Session;applicationId:string;onAction:(op:Operation)=>void;disabled?:boolean;identityInteraction?:IdentityInteractionMemory};
export function SideJobTool({session,applicationId,onAction,disabled=false,identityInteraction}:SideToolProps){
 const j=sideJobFor(session.jobId,session.scenarioVersion),s=session.state;
 if(!j)return null;
 const action=(op:Operation)=>{if(!disabled)onAction(op);};
 if(applicationId==="Client records")return <section className="side-tool"><h2>{j.company}</h2><p>{j.ticket.briefing}</p><h3>Requirements</h3><ul>{j.ticket.requirements.map(r=><li key={r}>{r}</li>)}</ul><h3>Constraints</h3><ul>{j.ticket.constraints.map(r=><li key={r}>{r}</li>)}</ul><h3>How to investigate</h3><p>Read the records below, review the starred general documentation, and inspect the available tools: {j.tools.join(", ")}. Collect and preserve relevant records, correct the configuration, then verify the result.</p><h3>Client records</h3>{j.records.map(r=><details key={r.id}><summary>{r.time} · {r.source} · {r.title}</summary><p>{r.detail}</p></details>)}</section>;
 if(applicationId==="Documentation")return <section className="side-tool"><h2>Relevant documentation</h2><p>General references for this assignment; no answer key.</p>{j.documentation.map(d=><details key={d.title}><summary>★ {d.title}</summary><p>{d.text}</p></details>)}</section>;
 if(applicationId==="Identity desk"&&j.identity&&s.identity)return <IdentityDesk interactionMemory={identityInteraction} config={j.identity} state={s.identity} feedback={s.message} disabled={disabled} onAction={a=>action({tool:"Identity desk",action:a})}/>;
 if(applicationId==="Network map"&&j.topology)return <NetworkTopologyView topology={j.topology} state={s.network} traffic={j.probes?.(s)} effectiveZones={j.id==="side-basic-connectivity"&&Object.hasOwn(s.settings,"port")?{reception:s.settings.port==="Office"?"business":"guest"}:undefined} isolatedDevices={j.id==="side-network-outage"&&s.settings.uplink==="Isolated"?["diagnostics"]:[]} deviceStatus={j.topology.id==="maple-label-workshop-v2"?{"label-station":s.settings.link==="Enabled"?"Wired link enabled":"Wired link disabled"}:j.topology.id==="ridgeway-failover-v2"?{"primary-router":"Primary circuit unavailable","reserve-router":"Reserve circuit available","remote-desk":"Outbound: "+s.settings.outbound,"core-gateway":"Return route: "+s.settings.returnRoute}:undefined} onAction={a=>action({tool:"Network map",action:a})}/>;
 if(applicationId==="Evidence vault")return <EvidenceWorkstation records={j.records} state={s.evidence} disabled={disabled} onAction={a=>action({tool:"Evidence vault",action:a})}/>;
 if(applicationId==="Process manager"&&j.systemCatalog)return <SystemAdminWorkspace catalog={j.systemCatalog} state={s.system} onAction={a=>action({tool:"Process manager",action:a})}/>;
 if(applicationId==="Configuration console")return <section className="side-tool"><h2>Configuration console</h2><p>Compare actual settings with the client requirements. Changes affect only the simulated system.</p><div className="side-fields">{Object.entries(j.settings).map(([key,f])=><label key={key}>{f.label}<select aria-label={f.label} disabled={disabled} value={s.settings[key]} onChange={e=>action({tool:"settings",key,value:e.target.value})}>{f.options.map(v=><option key={v}>{v}</option>)}</select><small>{f.description}</small></label>)}</div><p role="status">{s.message}</p></section>;
 if(applicationId==="Verify & file"){
  const result=inspect(session),status=objectiveVerification(session);
  return <section className="side-tool"><h2>Verify configuration</h2><p>Run checks after investigating and making changes. A new change requires a current final verification.</p><button disabled={disabled||s.verified} onClick={()=>action({tool:"verify"})}>Verify configuration</button><ul>{status.map(o=><li key={o.id} data-verification={o.status}>{o.status==="verified"?"Verified successfully":o.status==="attention"?"Needs attention":o.status==="invalidated"?"Recheck required":"Not yet verified"} · {o.title}</li>)}</ul>{s.verified&&<p role="status">{result.objectives.every(o=>o.achieved)?"All checks passed. Ready for filing.":"Some required checks failed. Review and correct the configuration."}</p>}<p>Filing and any settlement are provided by the campaign controller.</p></section>;
 }
 return null;
}
export function SideJobReport({jobId,report,history,scenarioVersion=history?.scenarioVersion??1}:{jobId:string;report:AutomaticReport;history?:SideReportHistory;scenarioVersion?:1|2}){
 const j=sideJobFor(jobId,scenarioVersion),[expanded,setExpanded]=useState(false);
 if(!j)return null;
 const review=sideReportReview(jobId,report,history,scenarioVersion)!;
 const passed=report.objectives.filter(o=>o.achieved),unresolved=report.objectives.filter(o=>!o.achieved);
 return <section className="side-tool" aria-label="Side assignment debrief"><h2>{j.title} — debrief</h2><p>{j.company} · {j.ticket.briefing}</p><p>{passed.length} of {report.objectives.length} submitted checks passed.</p><h3>Corrected starting problems</h3>{review.corrected.length?<ul>{review.corrected.map(label=><li key={label}>{label}</li>)}</ul>:<p>No starting problem is confirmed corrected in this filed report.</p>}<h3>Protected services and security checks at filing</h3>{review.protectedPassing.length?<ul>{review.protectedPassing.map(label=><li key={label}>{label}</li>)}</ul>:<p>No protected conditions confirmed.</p>}<h3>Mistake recovery</h3>{review.recovered===null?<p>Detailed accepted action history unavailable.</p>:review.recovered.length?<ul>{review.recovered.map(label=><li key={label}>Recovered before filing: {label}</li>)}</ul>:<p>No recovered harmful changes recorded in this attempt.</p>}<details><summary>All successful checks</summary>{passed.length?<ul>{passed.map(o=><li key={o.id}>{o.feedback}</li>)}</ul>:<p>No passing checks recorded.</p>}</details><h3>Unresolved requirements</h3>{unresolved.length?<ul>{unresolved.map(o=><li key={o.id}>{o.feedback}</li>)}</ul>:<p>All filed checks passed.</p>}<h3>Lessons learned</h3><ul>{j.lessons.map(l=><li key={l}>{l}</li>)}</ul><button aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>Technical report</button>{expanded&&<p>{report.summary||"No additional technical summary recorded."}</p>}</section>;
}
