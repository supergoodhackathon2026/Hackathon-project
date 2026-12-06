import {useEffect,useRef} from "react";
import type {careerMap,JobAvailability} from "../../puzzle/rules";
import type {Career} from "../../jobs";
import "./declutter.css";
export type CareerMapEntry=ReturnType<typeof careerMap>[number];
type Props={entries:readonly CareerMapEntry[];titleFor:(id:string)=>string;onSelect:(id:string)=>void;onRecovery:(id:string)=>void;onResume:()=>void;onReport:(id:string)=>void;onClose:()=>void;busy?:boolean};
const ranks:readonly Career[]=["Intern","Junior","Senior Analyst"];
const labels:Record<JobAvailability,string>={locked:"Locked",available:"Available","in-progress":"In progress",completed:"Completed",failed:"Failed","recovery-available":"Recovery available",recovered:"Recovered"};
const sideTitles:Record<string,string>={"side-account-recovery":"Account access recovery","side-basic-connectivity":"Basic connectivity troubleshooting","side-folder-permissions":"Shared-folder permissions","side-service-configuration":"Service configuration troubleshooting","side-network-outage":"Complex network outage","side-app-dependency":"Application dependency failure"};
export const displayMapTitle=(id:string,lookup:(id:string)=>string|undefined)=>lookup(id)??sideTitles[id]??id;
export function CareerMapView({entries,titleFor,onSelect,onRecovery,onResume,onReport,onClose,busy=false}:Props){
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;heading.current?.focus();return()=>{if(prior?.isConnected)prior.focus();};},[]);
 const groupTitle=(id:string)=>{const entry=entries.find(e=>e.requirementId===id&&e.kind==="main");return entry?titleFor(entry.id):id;};
 const groups=[...new Set(entries.map(e=>e.requirementId))];
 const credited=groups.filter(id=>entries.some(e=>e.requirementId===id&&e.credit)).length;
 return <section className="nsdc-page nsdc-map" aria-label="Career map"><header className="nsdc-page-header"><div><p className="nsdc-kicker">Career workstation / advancement</p><h1 ref={heading} tabIndex={-1}>Career map</h1><p>{credited} / {groups.length} advancement requirements credited</p></div><button type="button" onClick={onClose}>Return to previous screen</button></header>
 <progress aria-label="Career map advancement" value={credited} max={Math.max(groups.length,1)}/>
 <p className="nsdc-explainer">Complete one assignment in each requirement group. Main and side alternatives share one advancement credit. Paid assignments cannot be replayed; recovery is available only when the campaign authorizes it.</p>
 {ranks.map(rank=><section className="nsdc-rank" key={rank}><h2>{rank==="Junior"?"Junior Analyst":rank}</h2>{groups.filter(id=>entries.some(e=>e.requirementId===id&&e.career===rank)).map(id=>{
 const group=entries.filter(e=>e.requirementId===id);
 return <section className="nsdc-requirement" key={id} aria-label={groupTitle(id)+" requirement"}><header><h3>{groupTitle(id)}</h3><span>{group.some(e=>e.credit)?"Credit earned":"Credit outstanding"}{group.length>1?" · Choose either assignment":""}</span></header><div className="nsdc-jobs">{group.map(entry=>{
 const status=entry.registered?labels[entry.status]:"Awaiting integration";
 const missing=entry.requires.filter(required=>!entries.some(e=>e.requirementId===required&&e.credit));
 return <article className="nsdc-job" data-job={entry.id} data-job-status={entry.registered?entry.status:"unregistered"} key={entry.id}>
 <div className="nsdc-job-meta"><small>{entry.kind==="main"?"Main storyline":"Side alternative"}</small><strong className="nsdc-status">{status}</strong></div><h4>{titleFor(entry.id)}</h4>
 {!entry.registered?<p>Not registered in this development build.</p>:entry.status==="locked"?<p>{missing.length?"Requires credit for "+missing.map(groupTitle).join(", ")+".":"Unavailable in the current campaign state."}</p>:entry.status==="available"&&!entry.canStartPaid?<p>Finish the active assignment before starting another.</p>:null}
 {entry.paid&&<p>Paid report: {entry.paid.result.tier} · {entry.paid.result.score}/100</p>}
 {entry.status==="recovered"&&<p>Advancement recovered; original paid report retained.</p>}
 <div className="nsdc-job-actions">{entry.canStartPaid&&<button type="button" className="primary" disabled={busy} onClick={()=>onSelect(entry.id)}>Choose assignment</button>}{entry.status==="in-progress"&&entry.registered&&<button type="button" onClick={onResume}>Resume assignment</button>}{entry.canStartRecovery&&<button type="button" disabled={busy} onClick={()=>onRecovery(entry.id)}>Unpaid recovery</button>}{entry.paid&&entry.registered&&<button type="button" onClick={()=>onReport(entry.id)}>Review paid report</button>}</div></article>;
 })}</div></section>;
 })}</section>)}</section>;
}
