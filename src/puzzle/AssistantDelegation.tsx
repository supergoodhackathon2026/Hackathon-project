import type {State} from "../game";
import {delegationView,type DelegationAction} from "./delegation";
import {assistantProfile} from "./assistant-catalogue";
import "./assistant-delegation.css";

/** Controlled panel: no local receipt, timer, wallet or dispatch authority. */
export function AssistantDelegation({state,employeeId,delegate}:{state:State;employeeId:string;delegate?:(a:DelegationAction)=>void}){
 const view=delegationView(state,employeeId),profile=assistantProfile(employeeId);
 const {receipt,scope}=view;
 const completed=receipt?.status==="completed";
 const assigned=receipt?.status==="assigned";
 const label=completed?"Completed":view.stale?"Needs reassignment":assigned?"Assigned":view.reason?"Unavailable":"Available";
 const perform=(taskId:string,type:DelegationAction["type"])=>{
  if(!delegate||!scope||!state.activeJobId)return;
  delegate({type,jobId:state.activeJobId,attempt:state.attempt,employeeId,taskId,...scope});
 };
 return <section className="ns-delegate" aria-label="Assistant delegation">
  <p className="ns-delegate-status"><strong>{label}</strong><span>{view.remaining} of 1 delegation opportunities remaining this attempt</span></p>
  {profile&&<p>{profile.level} · {profile.skills.join(" · ")}</p>}
  {view.reason&&<p>{view.reason}.</p>}
  {receipt&&<div className="ns-delegate-receipt"><strong>{completed?"Recorded work result":"Assigned task"}:</strong> {receipt.taskId.replaceAll("-"," ")}
   {completed?<><p>{receipt.finding??"No finding recorded."}</p><small>{view.changedAfterCompletion?"The system has changed since this work was completed. Review the current state. ":"Work recorded when the task completed. "}This is not a live check or final verification.</small></>:<p>{view.stale?"The system changed since assignment. Choose the task again before completing.":"Ready to complete. The assistant will perform the selected work using the current system."}</p>}
  </div>}
  {!completed&&view.tasks.length>0&&<div className="ns-delegate-tasks">{[...view.tasks].sort((a,b)=>Number(a.kind==="read")-Number(b.kind==="read")).map(t=>{
   const current=assigned&&!view.stale&&receipt?.taskId===t.id;
   return <article key={t.id}><h4>{t.label}</h4><small>{t.capability} · {t.kind==="read"?"Investigation only":"Performs actual work"}</small><p>{t.description}</p>
    <details><summary>Task requirements and consequences</summary><p>{t.eligibility}</p><p>{t.completion}</p><p>{t.risk}</p></details>
    <button type="button" disabled={!delegate||!scope} onClick={()=>perform(t.id,current?"completeAssistantTask":"assignAssistantTask")}>{current?"Complete: ":assigned?"Reassign: ":"Assign: "}{t.label}</button>
   </article>;
  })}</div>}
  {!!view.unavailable.length&&!completed&&<details><summary>Unavailable tasks</summary><ul>{view.unavailable.map(t=><li key={t.id}>{t.label} — {t.reason}</li>)}</ul></details>}
  {!delegate&&!view.reason&&<p>Open the current assignment to delegate work.</p>}
  <p className="ns-delegate-note">No income or report settlement. The player must verify and file the assignment.</p>
 </section>;
}
