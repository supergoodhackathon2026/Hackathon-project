import {ticketWorkflow,outcomeLabels,type TicketStep,type GuidanceFeedback} from "./workflow";
import "./beginner.css";
import {assignmentCue} from "./assignmentGuidance";

export type TicketGuidanceProps={
 /** Parent supplies an actual observed work context, not an inferred solved objective. */
 context:"record"|"investigate"|"interpret"|"apply"|"verify"|"submit";
 /** Existing contextual-guidance preference. Manual reference remains available. */
 enabled:boolean;
 /** Optional canonical assignment ID; this is educational text, not job registration. */
 jobId?:string;scenarioVersion?:1|2;
 /** Authoritative current check projection, never expected or correct values. */
 checks?:{verified:number;total:number;current:boolean};
 /** Optional accepted/rejected receipt from the parent. No predicted successes. */
 feedback?:GuidanceFeedback;
};
const stepFor={record:1,investigate:2,interpret:3,apply:4,verify:5,submit:6} as const;
const advice:Record<TicketGuidanceProps["context"],string>={
 record:"Read the client's description and requirements in Client Records on Desktop. Note what must keep working.",
 investigate:"Inspect the current configuration and compare it with the client record.",
 interpret:"Compare recognized devices, activity and service requirements. Decide which evidence matters.",
 apply:"Choose a targeted change based on your evidence. Consider who or what it affects.",
 verify:"Run the free checks. Confirm security and the services the client needs.",
 submit:"Review the current results before filing. Unresolved checks may affect the outcome.",
};
export function ticketDirection({context,checks}:Pick<TicketGuidanceProps,"context"|"checks">){
 // A caller may suggest submission only when the actual checks are current and passing.
 const effective=context==="submit"&&(!checks||!checks.current||checks.total===0||checks.verified!==checks.total)?"verify":context;
 return {step:stepFor[effective] as TicketStep,text:advice[effective]};
}
/** Read-only, optional help. Never reads scenario answers or dispatches actions. */
export function TicketGuidance({context,enabled,checks,feedback,jobId,scenarioVersion}:TicketGuidanceProps){
 const direction=ticketDirection({context,checks});
 return <details className="beginner-ticket-guide" aria-label="Ticket workflow help" open={enabled||undefined}>
  <summary>How to work a ticket</summary>
  <p className="beginner-guide-context"><strong>{ticketWorkflow[direction.step-1].title}</strong></p>
  <p>{assignmentCue(jobId,context,scenarioVersion)??direction.text}</p>
  {checks&&checks.total>0&&<p className="beginner-check-count">{checks.verified} of {checks.total} checks verified{checks.current?"":" · Check again before filing"}</p>}
  {feedback&&<p className="beginner-receipt" data-feedback={feedback.kind} role="status"><strong>{outcomeLabels[feedback.kind]}: </strong>{feedback.message}</p>}
  <ol aria-label="Six ticket steps">{ticketWorkflow.map((step,index)=><li key={step.short} aria-current={index+1===direction.step?"step":undefined}>{step.title}</li>)}</ol>
  <p className="beginner-guide-note">Read Client Records, Summary and Original Records and Evidence on Desktop. Use displayed owner notes for clues and Documentation for concepts before making changes. This guide does not identify the solution.</p>
 </details>;
}
