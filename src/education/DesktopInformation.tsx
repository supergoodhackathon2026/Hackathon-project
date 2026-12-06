import {useId,useRef,useEffect,type ReactNode} from "react";
import {useReadingState} from "./reading-session";
import {clientRecordFor,type ClientRecord} from "./clientRecords";
import {changeExpansion,expandedFor,type RecordExpansion,type ExpansionAction,type OriginalRecord,type OwnerNote} from "./desktop-records";
import "./desktop-information.css";
export type DesktopInformationProps={
 jobId:string;title?:string;record?:ClientRecord;scenarioVersion?:1|2;records:readonly OriginalRecord[];ownerNotes?:readonly OwnerNote[];
 /** Use validated assignment/attempt identity from the parent, not navigation state. */
 scope:string;resumeReading?:boolean;returnTool?:{label:string;onReturn:()=>void};expansion?:RecordExpansion;onExpansionChange?:(next:RecordExpansion)=>void;children?:ReactNode;
};
/** No operation or dispatch prop: reading cannot collect evidence, verify or award credit. */
export function DesktopInformation({jobId,title,record,scenarioVersion=1,records,ownerNotes=[],scope,resumeReading=true,returnTool,expansion,onExpansionChange,children}:DesktopInformationProps){
 const data=record??clientRecordFor(jobId,{},scenarioVersion);
 const [local,setLocal]=useReadingState<RecordExpansion>("desktop-expansion/"+scope,{scope,ids:[]});
 const state=expansion??local,openIds=expandedFor(state,scope,records);
 const required=ownerNotes.filter(n=>n.required),optional=ownerNotes.filter(n=>!n.required);
 const listId=useId();
 const root=useRef<HTMLDivElement>(null);
 const [anchor,setAnchor]=useReadingState<{id:string;offset:number}|null>("desktop-anchor/"+scope,null);
 const surfaceFor=(target:HTMLElement)=>{for(let el=target.parentElement;el;el=el.parentElement){if(el.scrollHeight>el.clientHeight+1&&/(auto|scroll)/.test(getComputedStyle(el).overflowY))return el;}return document.scrollingElement as HTMLElement|null;};
 const rememberAnchor=(id:string,target:HTMLElement)=>{const surface=surfaceFor(target);if(surface)setAnchor({id,offset:target.getBoundingClientRect().top-surface.getBoundingClientRect().top});};
 // Restore the last explicitly read record, not the incidental scroll to the navigation button.
 useEffect(()=>{if(!resumeReading||!anchor||!openIds.includes(anchor.id))return;
 const frame=requestAnimationFrame(()=>{const target=Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-original-record]")??[]).find(el=>el.dataset.originalRecord===anchor.id);if(!target)return;const surface=surfaceFor(target);if(!surface)return;const offset=Math.max(0,Math.min(anchor.offset,Math.max(0,surface.clientHeight-target.offsetHeight)));surface.scrollTop+=target.getBoundingClientRect().top-surface.getBoundingClientRect().top-offset;target.focus({preventScroll:true});});
 return ()=>cancelAnimationFrame(frame);
 },[scope]);
 function jumpTo(id:string){const target=document.getElementById(id);target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"});}
 const change=(action:ExpansionAction)=>{
  const next=changeExpansion(state,scope,records,action);
  if(action.type==="none"||(action.type==="toggle"&&!action.open&&anchor?.id===action.id))setAnchor(null);
  if(expansion===undefined)setLocal(next);
  onExpansionChange?.(next);
 };
 return <div ref={root} className="hd-client-information" data-job={jobId}>
  <nav className="hd-reading-nav" aria-label="Jump to client information"><button type="button" onClick={()=>jumpTo("client-records")}>Client Records</button><button type="button" onClick={()=>jumpTo("client-summary")}>Summary</button><button type="button" onClick={()=>jumpTo("original-records")}>Original Records and Evidence</button></nav>
  <section id="client-records" tabIndex={-1} aria-labelledby="client-records-heading">
   <header><small>CLIENT RECORD / {jobId.toUpperCase()}</small><h2 id="client-records-heading">Client Records</h2>{title&&<p>{title}</p>}</header>
   {data?<><h3>Reported problem</h3><p>{data.problem}</p><h3>Client background</h3><p>{data.background}</p>
   <h3>Known circumstances</h3><ul>{data.circumstances.map(t=><li key={t}>{t}</li>)}</ul>
   <h3>Relevant observations</h3><ul>{data.observations.map(t=><li key={t}>{t}</li>)}</ul></>:<p>Client record not yet supplied for this assignment. Refer to the authorized briefing.</p>}
   {ownerNotes.length>0&&<section aria-label="Account owner notes"><h3>Account owner notes</h3>{required.map(n=><div key={n.id} className="hd-owner-note"><strong>{n.label}</strong><p>{n.text}</p></div>)}{optional.length>0&&<details><summary>Additional owner notes</summary>{optional.map(n=><div key={n.id}><strong>{n.label}</strong><p>{n.text}</p></div>)}</details>}</section>}
  </section>
  <section id="client-summary" tabIndex={-1} aria-labelledby="client-summary-heading"><h2 id="client-summary-heading">Summary</h2>
   {data&&<><h3>General assignment goal</h3><p>{data.goal}</p><h3>Business requirements</h3><ul>{data.requirements.map(t=><li key={t}>{t}</li>)}</ul><h3>Services that must remain available</h3><ul>{data.services.map(t=><li key={t}>{t}</li>)}</ul></>}
   {children}
  </section>
  <section id="original-records" tabIndex={-1} aria-labelledby="original-records-heading"><h2 id="original-records-heading">Original Records and Evidence</h2>
   <p>Read-only source records. To collect or preserve evidence, use the Evidence vault when available. Reading records does not complete investigation checks.</p>
   {records.length>0?<><div className="hd-record-actions"><button type="button" aria-controls={listId} disabled={openIds.length===records.length} onClick={()=>change({type:"all"})}>Expand All</button><button type="button" aria-controls={listId} disabled={!openIds.length} onClick={()=>change({type:"none"})}>Collapse All</button>{returnTool&&<button type="button" onClick={returnTool.onReturn}>Return to {returnTool.label}</button>}<span role="status">{openIds.length} of {records.length} records expanded</span></div>
   <div id={listId} className="hd-record-list">{records.map((r,i)=><section className="hd-original" key={r.id}>
    <h3><button type="button" data-original-record={r.id} onFocus={e=>rememberAnchor(r.id,e.currentTarget)} aria-expanded={openIds.includes(r.id)} aria-controls={listId+"-"+i} onClick={()=>change({type:"toggle",id:r.id,open:!openIds.includes(r.id)})}>{r.time?r.time+" · ":""}{r.title}<small>{r.source} · {r.kind}</small></button></h3>
    <div id={listId+"-"+i} hidden={!openIds.includes(r.id)} className="hd-original-body">{r.path&&<p><strong>File path:</strong> {r.path}</p>}{r.metadata&&<dl>{Object.entries(r.metadata).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}<p>{r.detail}</p></div>
   </section>)}</div></>:<p>No separate original records for this assignment. Inspect the available tools for current system information.</p>}
  </section>
 </div>
}
