import {useId,useRef,type ReactNode} from "react";
import {useReadingState} from "./reading-session";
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
 return <section className="edu-ticket" aria-labelledby={heading}>
 <header><small>CLIENT RECORD / {jobId.toUpperCase()}</small><h2 id={heading}>Client record{title?" · "+title:""}</h2></header>
 {data?<><div className="edu-ticket-goal"><h3>General assignment goal</h3><p>{data.goal}</p></div>
 <div className="edu-ticket-grid"><section><h3>Reported problem</h3><p>{data.problem}</p></section><section><h3>Client background</h3><p>{data.background}</p></section>
 {([["Known circumstances",data.circumstances],["Relevant observations",data.observations],["Business requirements",data.requirements],["Services that must remain available",data.services]] as const).map(([label,items])=><section key={label}><h3>{label}</h3><ul>{items.map(item=><li key={item}>{item}</li>)}</ul></section>)}</div></>:<p>Client record not yet supplied for this assignment. Consult its authorized briefing and evidence.</p>}
 {children&&<details className="edu-ticket-evidence"><summary>Original records and evidence</summary>{children}</details>}
 </section>
}
export function TicketDocumentation({application,onClientRecords,showLibrary=true,context="investigate",checks,jobId,feedback,scenarioVersion=1}:{application?:string|null;onClientRecords?:()=>void;showLibrary?:boolean;context?:TicketGuidanceProps["context"];checks?:TicketGuidanceProps["checks"];jobId?:string;scenarioVersion?:1|2;feedback?:TicketGuidanceProps["feedback"]}){
 const [library,setLibrary]=useReadingState("ticket-library-open",false);
 const [toolSections,setToolSections]=useReadingState<Record<string,boolean>>("ticket-tool-sections",{});
 const toolKey=application??"desktop",toolOpen=!!toolSections[toolKey];
 const setToolOpen=(open:boolean)=>setToolSections(old=>old[toolKey]===open?old:{...old,[toolKey]:open});
 const {preferences}=useEducation();
 const opener=useRef<HTMLButtonElement>(null);
 const tools=application?toolMap[application]??[]:[];
 return <section className="edu-ticket-doc" aria-label="Ticket documentation">
 <TicketGuidance context={context} enabled={preferences.enabled} checks={checks} jobId={jobId} scenarioVersion={scenarioVersion} feedback={feedback}/>{onClientRecords&&<button type="button" data-guide-key="read-record" onClick={onClientRecords}>Read Client Records</button>}
 {tools.length>0&&<details open={toolOpen} onToggle={e=>setToolOpen(e.currentTarget.open)}><summary>Documentation for this tool</summary>{tools.map(id=>{const t=introductions[id];return <section key={id}><h3>{t.title}</h3><p>{t.purpose} {t.information}</p><p><strong>Controls:</strong> {t.controls}</p><p><strong>Consequences:</strong> {t.consequences}</p></section>})}</details>}
 {application==="Configuration console"&&<details open={toolOpen} onToggle={e=>setToolOpen(e.currentTarget.open)}><summary>Documentation for this tool</summary><h3>Configuration console</h3><p>Read the current setting and its description. Compare it with the client record, select a justified change and review the feedback. Choices can affect access or service operation; verify again after changing settings.</p></details>}
 {showLibrary&&<><button ref={opener} type="button" aria-expanded={library} onClick={()=>setLibrary(v=>!v)}>{library?"Close reference":"Browse relevant documentation"}</button>{library&&<KnowledgeLibrary readingKey="ticket" startRelevant onClose={()=>{setLibrary(false);opener.current?.focus()}}/>}</>}
 </section>
}
