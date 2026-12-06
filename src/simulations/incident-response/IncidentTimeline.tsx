import {ToolEducation} from "../../education/Education";
import {useEffect,useRef} from "react";
import {useInvestigationView,useInvestigationScroll} from "./InvestigationContext";
import {RecordInspector,recordStatus} from "./EvidenceWorkstation";
import type {EvidenceRecord,EvidenceState} from "./evidence";
import "./evidence.css";

export type TimelineAction = {tool:"timeline";record:string;add:boolean};
/** Minimal remove/reappend suffix using only the existing ABI. Each action needs a fresh revision. */
export function planTimelineReorder(current:readonly string[], desired:readonly string[]):TimelineAction[] {
  if(current.length!==desired.length || new Set(current).size!==current.length || new Set(desired).size!==desired.length || desired.some(id=>!current.includes(id))) throw new Error("Reorder must be a permutation of the current timeline.");
  let prefix=0;
  // Keep the longest desired prefix that is a subsequence of the current order.
  for(const id of current) if(id===desired[prefix]) prefix++;
  const keep=new Set(desired.slice(0,prefix));
  return [...current.filter(id=>!keep.has(id)).map(record=>({tool:"timeline" as const,record,add:false})),...desired.slice(prefix).map(record=>({tool:"timeline" as const,record,add:true}))];
}
export function moveTimelineEvent(current:readonly string[],id:string,delta:-1|1):string[] {
  const next=[...current],index=next.indexOf(id),target=index+delta;
  if(index<0||target<0||target>=next.length)return next;
  [next[index],next[target]]=[next[target],next[index]];
  return next;
}
export type IncidentTimelineProps={
  records:readonly EvidenceRecord[];
  evidence:EvidenceState;
  timeline:readonly string[];
  onAction:(action:TimelineAction)=>void;
  /** RD3 must serialize actions with fresh revisions, stopping on rejection. */
  onReorder?:(desired:readonly string[])=>void;
  pending?:boolean;
};
export function IncidentTimeline({records,evidence,timeline,onAction,onReorder,pending=false}:IncidentTimelineProps){
  const [selected,setSelected]=useInvestigationView("timeline-selected","");
  const [detailExpanded,setDetailExpanded]=useInvestigationView("timeline-detail-open",false);
  const queueScroll=useInvestigationScroll("timeline-queue");
  const root=useRef<HTMLElement>(null),pendingFocus=useRef<string|null>(null);
  const lastOrder=useRef(timeline.join("/"));
  const [orderFeedback,setOrderFeedback]=useInvestigationView("timeline-feedback","");
  useEffect(()=>{const order=timeline.join("/");if(order!==lastOrder.current){lastOrder.current=order;setOrderFeedback("Chronology updated. Run current verification before filing.");}if(pending||!pendingFocus.current)return;const id=pendingFocus.current;pendingFocus.current=null;const surface=root.current;if(!surface||document.activeElement!==document.body&&!surface.contains(document.activeElement))return;const target=Array.from(surface.querySelectorAll<HTMLButtonElement>("button[data-inspect-record]")).find(el=>el.dataset.inspectRecord===id);if(target&&document.activeElement!==target){target.focus({preventScroll:true});target.scrollIntoView({block:"nearest"});}},[timeline,pending,setOrderFeedback]);
  function act(id:string,action:()=>void){setSelected(id);pendingFocus.current=id;action();}
  const available=evidence.preserved.filter(r=>!timeline.includes(r.id));
  const selectedRecord=records.find(r=>r.id===selected&&evidence.preserved.some(p=>p.id===r.id));
  const recordFor=(id:string)=>records.find(r=>r.id===id);
  return <section ref={root} className="ir-evidence ir-timeline" aria-label="Incident timeline">
    <header><h2>Incident timeline</h2><p>Compare timestamps and identifiers. Append preserved records, then arrange them yourself.</p></header>
    <ToolEducation tool="timeline"/>
    <p className="ir-action-feedback" role="status">{orderFeedback||"Build the chronology using preserved records."}</p>
    <div className="ir-split">
      <section aria-label="Preserved record queue"><h3>Preserved records <small>({available.length} not placed)</small></h3>
        {!available.length&&<p>{evidence.preserved.length?"All preserved records are on the timeline. Remove an event to return it here.":"Preserve snapshots in the evidence vault to begin."}</p>}
        <div {...queueScroll} className="ir-records">{available.map(({id})=>{const r=recordFor(id);return <article key={id} className="ir-event">
          <button type="button" data-inspect-record={id} aria-pressed={selected===id} onClick={()=>{setSelected(id);setDetailExpanded(true);}}>{r?.time??"Unknown time"} UTC · {id} · {r?.title??"Missing record"}</button>
          <small>{r?.source??"Unknown source"} · {recordStatus(records,evidence,id)}</small>
          <button type="button" data-guide-key={"timeline-append:"+id} disabled={pending||!r} onClick={()=>act(id,()=>onAction({tool:"timeline",record:id,add:true}))}>Append {id}</button>
        </article>})}</div>
      </section>
      <section aria-label="Reconstructed chronology"><h3>Reconstructed chronology <small>({timeline.length} placed)</small></h3><p className="ir-order-note">Your selected order — not automatically sorted.</p>
        {!timeline.length&&<p>No events added. Select preserved evidence to build a chronology.</p>}
        <ol className="ir-chronology">{timeline.map((id,i)=>{const r=recordFor(id);return <li key={id} className="ir-event" data-selected={selected===id} data-record-id={id}>
          <button type="button" aria-pressed={selected===id} onClick={()=>setSelected(id)}>{r?.time??"Unknown time"} UTC · {id} · {r?.title??"Missing record"}</button>
          <small>{r?.source??"Unknown source"}</small>
          <div className="ir-controls">
            {onReorder&&<><button type="button" disabled={pending||i===0} onClick={()=>act(id,()=>onReorder(moveTimelineEvent(timeline,id,-1)))} data-guide-key={"timeline-earlier:"+id} aria-label={"Move "+id+" earlier"}>↑ Earlier</button>
            <button type="button" disabled={pending||i===timeline.length-1} onClick={()=>act(id,()=>onReorder(moveTimelineEvent(timeline,id,1)))} aria-label={"Move "+id+" later"}>↓ Later</button></>}
            <button type="button" data-guide-key={"timeline-remove:"+id} disabled={pending} onClick={()=>act(id,()=>onAction({tool:"timeline",record:id,add:false}))}>Remove {id}</button>
          </div>
        </li>})}</ol>
        {!onReorder&&timeline.length>1&&<p>To correct the order, remove events and append them again in the intended sequence.</p>}
      </section>
    </div>
    {selectedRecord?<article className="ir-detail" aria-label="Selected timeline record"><details open={detailExpanded} onToggle={e=>setDetailExpanded(e.currentTarget.open)}><summary>Inspect {selectedRecord.id} · {selectedRecord.title}</summary><RecordInspector record={selectedRecord}/><p>{recordStatus(records,evidence,selectedRecord.id)}</p></details></article>:<p>{selected?"The selected record is no longer available in preserved evidence.":"Select a preserved record to inspect its details."}</p>}
  </section>;
}
