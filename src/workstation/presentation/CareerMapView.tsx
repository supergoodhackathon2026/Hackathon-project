import {useEffect,useRef} from "react";
import type {careerMap,JobAvailability} from "../../puzzle/rules";
import type {Career} from "../../jobs";
import "./declutter.css";
export type CareerMapEntry=ReturnType<typeof careerMap>[number];
type Props={entries:readonly CareerMapEntry[];titleFor:(id:string)=>string;onSelect:(id:string)=>void;onRecovery:(id:string)=>void;onResume:()=>void;onReport:(id:string)=>void;onClose:()=>void;busy?:boolean;notice?:string;developer?:boolean};
const ranks:readonly Career[]=["Intern","Junior","Senior Analyst"];
const labels:Record<JobAvailability,string>={locked:"Locked",available:"Available","in-progress":"In progress",completed:"Completed",failed:"Failed","recovery-available":"Recovery available",recovered:"Recovered"};
const sideTitles:Record<string,string>={"side-account-recovery":"Account access recovery","side-basic-connectivity":"Basic connectivity troubleshooting","side-folder-permissions":"Shared-folder permissions","side-service-configuration":"Service configuration troubleshooting","side-network-outage":"Complex network outage","side-app-dependency":"Application dependency failure"};
export const displayMapTitle=(id:string,lookup:(id:string)=>string|undefined)=>lookup(id)??sideTitles[id]??id;
export function CareerMapView({entries,titleFor,onSelect,onRecovery,onResume,onReport,onClose,busy=false,notice,developer=false}:Props){
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;heading.current?.focus();return()=>{if(prior?.isConnected)prior.focus();};},[]);
 const groupTitle=(id:string)=>{const entry=entries.find(e=>e.requirementId===id&&e.kind==="main");return entry?titleFor(entry.id):id;};
 const groups=[...new Set(entries.map(e=>e.requirementId))];
 const credited=groups.filter(id=>entries.some(e=>e.requirementId===id&&e.credit)).length;
 return <section className="nsdc-page nsdc-map" aria-label="Career map"><header className="nsdc-page-header"><div><p className="nsdc-kicker">Career workstation / advancement</p><h1 ref={heading} tabIndex={-1}>Career map</h1><p>{developer?"All thirteen assignments unlocked":credited+" / "+groups.length+" advancement requirements credited"}</p></div><button type="button" onClick={onClose}>Return to previous screen</button></header>
 {!developer&&<progress aria-label="Career map advancement" value={credited} max={Math.max(groups.length,1)}/>}
 <p className="nsdc-explainer">{developer?"Developer Mode: choose, switch or repeat any assignment. No fees or rewards affect the normal campaign.":<><strong>Seven requirements, not thirteen mandatory jobs.</strong> Complete either assignment in a group to advance; you do not need both. Paid attempts cannot be replayed. If the campaign offers recovery, it is unpaid and earns advancement only.</>}</p>{notice&&<p className="nsdc-map-notice" role="status">{notice}</p>}
 {ranks.map(rank=><section className="nsdc-rank" key={rank}><h2>{rank==="Junior"?"Junior Analyst":rank} <small>{groups.filter(id=>entries.some(e=>e.requirementId===id&&e.career===rank&&e.credit)).length} / {groups.filter(id=>entries.some(e=>e.requirementId===id&&e.career===rank)).length} credited</small></h2>{groups.filter(id=>entries.some(e=>e.requirementId===id&&e.career===rank)).map(id=>{
 const group=entries.filter(e=>e.requirementId===id);
 return <section className="nsdc-requirement" key={id} aria-label={groupTitle(id)+" requirement"}><header><h3>{groupTitle(id)}</h3><span>{group.some(e=>e.credit)?"Credit earned":"Credit outstanding"}{group.length>1?" · Equivalent alternatives — one credit total":""}</span></header><div className="nsdc-jobs">{group.map(entry=>{
 const status=entry.registered?labels[entry.status]:"Awaiting integration";
 const missing=entry.requires.filter(required=>!entries.some(e=>e.requirementId===required&&e.credit));
 return <article className="nsdc-job" data-job={entry.id} data-job-status={entry.registered?entry.status:"unregistered"} key={entry.id}>
 <div className="nsdc-job-meta"><small>{entry.kind==="main"?"Main storyline":"Side alternative"}</small><strong className="nsdc-status">{status}</strong></div><h4>{titleFor(entry.id)}</h4>
 {!entry.registered?<p>Not registered in this development build.</p>:entry.status==="locked"?<p>{missing.length?"Requires credit for "+groupTitle(missing[0])+(missing.length>1?" and subsequent prerequisite groups.":"."):"Unavailable in the current campaign state."}</p>:entry.status==="available"&&!entry.canStartPaid?<p>Finish the active assignment before starting another.</p>:null}
 {entry.paid&&<p>{developer?"Latest sandbox report:":"Original paid report:"} {entry.paid.result.tier} · {entry.paid.result.score}/100 · {entry.paid.result.delta.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})} settlement</p>}{entry.canStartRecovery&&<p>Unpaid recovery: no additional settlement. The original failed paid report remains in history.</p>}
 {entry.status==="recovered"&&<p>Advancement recovered; original paid report retained.</p>}
 <div className="nsdc-job-actions">{entry.registered&&entry.canStartPaid&&<button type="button" className="primary" disabled={busy} onClick={()=>onSelect(entry.id)}>Choose assignment</button>}{entry.status==="in-progress"&&entry.registered&&<button type="button" onClick={onResume}>Resume assignment</button>}{entry.registered&&entry.canStartRecovery&&<button type="button" disabled={busy} onClick={()=>onRecovery(entry.id)}>Unpaid recovery</button>}{entry.paid&&entry.registered&&<button type="button" onClick={()=>onReport(entry.id)}>Review paid report</button>}</div></article>;
 })}</div></section>;
 })}</section>)}</section>;
}
