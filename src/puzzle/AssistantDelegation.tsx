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
   {completed?<><p>{receipt.finding??"No finding recorded."}</p><small>Snapshot of completed work at attempt {receipt.attempt}, {receipt.revision!==undefined?"revision "+receipt.revision:"step "+receipt.step}. This is not a live check or final verification.</small></>:<p>{view.stale?"The configuration changed since assignment. Reassign against the current state before completing.":"Assigned against the current simulation scope. Complete when ready."}</p>}
  </div>}
  {!completed&&view.tasks.length>0&&<div className="ns-delegate-tasks">{view.tasks.map(t=>{
   const current=assigned&&!view.stale&&receipt?.taskId===t.id;
   return <article key={t.id}><h4>{t.label}</h4><small>{t.capability} · {t.kind==="read"?"Read-only finding":"Validated simulation action"}</small><p>{t.description}</p>
    <details><summary>Task requirements and consequences</summary><p>{t.eligibility}</p><p>{t.completion}</p><p>{t.risk}</p></details>
    <button type="button" disabled={!delegate||!scope} onClick={()=>perform(t.id,current?"completeAssistantTask":"assignAssistantTask")}>{current?"Complete: ":assigned?"Reassign: ":"Assign: "}{t.label}</button>
   </article>;
  })}</div>}
  {!!view.unavailable.length&&!completed&&<details><summary>Unavailable tasks</summary><ul>{view.unavailable.map(t=><li key={t.id}>{t.label} — {t.reason}</li>)}</ul></details>}
  {!delegate&&!view.reason&&<p>Open the current assignment to delegate work.</p>}
  <p className="ns-delegate-note">No income or report settlement. The player must verify and file the assignment.</p>
 </section>;
}
