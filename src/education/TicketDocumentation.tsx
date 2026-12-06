import {useId,useRef,useState,type ReactNode} from "react";
import {introductions,type ToolId} from "./content";
import {clientRecordFor,type ClientRecord} from "./clientRecords";
import {TicketGuidance,type TicketGuidanceProps} from "../simulations/beginner/TicketGuidance";
import {KnowledgeLibrary,useEducation} from "./Education";
import "./ticket-documentation.css";

export const toolMap:Readonly<Record<string,readonly ToolId[]>>={
 "Identity desk":["auth-logs","identity"],"Network map":["topology","diagnostics"],"Firewall console":["firewall","diagnostics"],
 "Application grants":["permissions"],"Evidence vault":["evidence"],"Response console":["containment","timeline"],
 "Process manager":["processes"],"Policy console":["automation","permissions"],"Security patching":["patching"],"Configuration console":[]
};
export function ClientRecordPanel({jobId,title,record,children}:{jobId:string;title?:string;record?:ClientRecord;children?:ReactNode}){
 const data=record??clientRecordFor(jobId),heading=useId();
 const panel=useRef<HTMLElement>(null);
 function expandAll(open:boolean){panel.current?.querySelectorAll("details").forEach(d=>{d.open=open;});}
 return <section ref={panel} className="edu-ticket" aria-labelledby={heading}>
 <header><small>CLIENT RECORD / {jobId.toUpperCase()}</small><h2 id={heading}>Client Records{title?" · "+title:""}</h2>{children&&<div className="hd-record-actions"><button type="button" onClick={()=>expandAll(true)}>Expand All</button><button type="button" onClick={()=>expandAll(false)}>Collapse All</button></div>}</header>
 {data?<><div className="edu-ticket-goal"><h3>Summary</h3><strong>General assignment goal</strong><p>{data.goal}</p></div>
 <div className="edu-ticket-grid"><section><h3>Reported problem</h3><p>{data.problem}</p></section><section><h3>Client background</h3><p>{data.background}</p></section>
 {([["Known circumstances",data.circumstances],["Relevant observations",data.observations],["Business requirements",data.requirements],["Services that must remain available",data.services]] as const).map(([label,items])=><section key={label}><h3>{label}</h3><ul>{items.map(item=><li key={item}>{item}</li>)}</ul></section>)}</div></>:<p>Client record not yet supplied for this assignment. Consult its authorized briefing and evidence.</p>}
 {children&&<details className="edu-ticket-evidence"><summary>Original Records and Evidence</summary>{children}</details>}
 </section>
}
export function TicketDocumentation({application,onClientRecords,showLibrary=true,context="investigate",checks,jobId,feedback}:{application?:string|null;onClientRecords?:()=>void;showLibrary?:boolean;context?:TicketGuidanceProps["context"];checks?:TicketGuidanceProps["checks"];jobId?:string;feedback?:TicketGuidanceProps["feedback"]}){
 const [library,setLibrary]=useState(false);
 const {preferences}=useEducation();
 const opener=useRef<HTMLButtonElement>(null);
 const tools=application?toolMap[application]??[]:[];
 return <section className="edu-ticket-doc" aria-label="Ticket documentation">
 <TicketGuidance context={context} enabled={preferences.enabled} checks={checks} jobId={jobId} feedback={feedback}/>{onClientRecords&&<button type="button" onClick={onClientRecords}>Read Client Records</button>}
 {tools.length>0&&<details><summary>Documentation for this tool</summary>{tools.map(id=>{const t=introductions[id];return <section key={id}><h3>{t.title}</h3><p>{t.purpose} {t.information}</p><p><strong>Controls:</strong> {t.controls}</p><p><strong>Consequences:</strong> {t.consequences}</p></section>})}</details>}
 {application==="Configuration console"&&<details><summary>Documentation for this tool</summary><h3>Configuration console</h3><p>Read the current setting and its description. Compare it with the client record, select a justified change and review the feedback. Choices can affect access or service operation; verify again after changing settings.</p></details>}
 {showLibrary&&<><button ref={opener} type="button" aria-expanded={library} onClick={()=>setLibrary(v=>!v)}>{library?"Close reference":"Browse relevant documentation"}</button>{library&&<KnowledgeLibrary startRelevant onClose={()=>{setLibrary(false);opener.current?.focus()}}/>}</>}
 </section>
}
