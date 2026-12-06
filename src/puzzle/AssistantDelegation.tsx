import {useEffect,useId,useRef,useState} from "react";
import type {State} from "../game";
import {delegationView,type DelegationAction} from "./delegation";
import {assistantProfile} from "./assistant-catalogue";
import "./assistant-delegation.css";
import {executeDelegatedTask,mainReceiptTitles,type ReadDelegationSnapshot,type ConfirmedDelegate} from "./delegation-flow";
import {employeeById} from "../assistants";
import {sideJobFor} from "../operations/side-jobs";

/** Local task selection only; actual assignments/results come from the accepted receipt. */
export function AssistantDelegation({state,employeeId,delegate,confirmedDelegate,readCurrent}:{state:State;employeeId:string;delegate?:(a:DelegationAction)=>void;confirmedDelegate?:ConfirmedDelegate;readCurrent?:ReadDelegationSnapshot}){
 const single=!!confirmedDelegate&&!!readCurrent;
 const enabled=!!delegate||single;
 const running=useRef(false),mounted=useRef(true);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const name=employeeById(employeeId)?.name??"Assistant";
 const view=delegationView(state,employeeId),profile=assistantProfile(employeeId);
 const {receipt,scope}=view;
 const recordedLabel=receipt?sideJobFor(receipt.jobId,state.scenarioVersion)?.assistantTasks.find(t=>t.id===receipt.taskId)?.label??view.tasks.find(t=>t.id===receipt.taskId)?.label??mainReceiptTitles[receipt.taskId]??receipt.taskId.replaceAll("-"," "):"";
 const completed=receipt?.status==="completed";
 const assigned=receipt?.status==="assigned";
 const label=completed?"Completed":view.stale?"Needs reassignment":assigned?"Assigned":view.reason?"Unavailable":enabled?"Available":"Resume assignment";
 const tasks=[...view.tasks].sort((a,b)=>Number(a.kind==="read")-Number(b.kind==="read"));
 const [choice,setChoice]=useState<{attempt:number;jobId:string|null;taskId:string}|null>(null);
 const picker=useId();
 const chosen=choice?.attempt===state.attempt&&choice.jobId===state.activeJobId?choice.taskId:receipt?.taskId??(tasks.length===1?tasks[0].id:"");
 const task=tasks.find(t=>t.id===chosen);
 const current=assigned&&!view.stale&&receipt?.taskId===task?.id;
 const perform=async()=>{
  if(!enabled||!scope||!state.activeJobId||!task||running.current)return;
  const action:DelegationAction={type:current?"completeAssistantTask":"assignAssistantTask",jobId:state.activeJobId,attempt:state.attempt,employeeId,taskId:task.id,...scope};
  if(!confirmedDelegate||!readCurrent){delegate?.(action);return;}
  running.current=true;setBusy(true);setNotice("");
  try{
   const outcome=await executeDelegatedTask(action,readCurrent,confirmedDelegate,()=>mounted.current);
   if(mounted.current&&outcome!=="completed")setNotice(outcome==="rejected"?"Work was not accepted. Review the current task and try again.":"The assignment changed. Review the current task before trying again.");
  }catch{if(mounted.current)setNotice("Work could not be confirmed. Review the current task before trying again.");}
  finally{running.current=false;if(mounted.current)setBusy(false);}
 };
 return <section className="ns-delegate" aria-label="Assistant delegation">
  <p className="ns-delegate-status"><strong>{label}</strong><span>{view.remaining} of 1 delegation opportunities remaining this attempt</span></p>
  {profile&&<p>{profile.level} · {profile.skills.join(" · ")}</p>}
  {view.reason&&<p>{view.reason}.</p>}
  {!enabled&&state.status==="active"&&!completed&&<p>Resume the open job, then open Request Assistance to assign a task.</p>}
  {receipt&&<div className="ns-delegate-receipt" aria-live="polite"><strong>{completed?"Recorded work result":"Assigned task"}:</strong> {recordedLabel}
   {completed?<><p><strong>{name} completed the assigned work.</strong></p><p>{receipt.finding??"No finding recorded."}</p><p>No assistance opportunities remain for this assistant in this attempt.</p><small>{view.changedAfterCompletion?"The system has changed since this work was completed. Review the current state. ":"Work recorded when the task completed. "}This is not a live check or final verification.</small></>:<p>{view.stale?"The system changed since assignment. Choose the task again before completing.":"Ready to perform the selected work using the current system."}</p>}
  </div>}
  {!completed&&tasks.length>0&&<div className="ns-delegate-tasks">
    <label htmlFor={picker}>Choose task</label>
    <select id={picker} value={task?.id??""} disabled={!enabled||!scope||busy} onChange={e=>setChoice({attempt:state.attempt,jobId:state.activeJobId,taskId:e.target.value})}>
      <option value="">Select an eligible task</option>{tasks.map(t=><option key={t.id} value={t.id}>{t.label} · {t.kind==="read"?"Investigation":"Actual work"}</option>)}
    </select>
    {task?<article><h4>{task.label}</h4><small>{task.capability} · {task.kind==="read"?"Investigation only":"Performs actual work"}</small><p>{task.description}</p>
      <details><summary>Task requirements and consequences</summary><p>{task.eligibility}</p><p>{task.completion}</p><p>{task.risk}</p></details>
      <button type="button" disabled={!enabled||!scope||busy} onClick={perform}>{busy?"Performing work…":(single?(current?"Perform assigned task: ":assigned?"Reassign and perform: ":"Assign and perform: "):(current?"Complete: ":assigned?"Reassign: ":"Assign: "))+task.label}</button>
      {current&&!single&&<small className="ns-delegate-note"> Select Complete to apply the work and receive the actual result.</small>}
    </article>:<p>Select a task to see its details and assign it.</p>}
  </div>}
  {notice&&<p role="status">{notice}</p>}
  {!!view.unavailable.length&&!completed&&<details><summary>Unavailable tasks</summary><ul>{view.unavailable.map(t=><li key={t.id}>{t.label} — {t.reason}</li>)}</ul></details>}
  <p className="ns-delegate-note">You remain responsible for checking the work, verifying the system and filing the report.</p>
 </section>;
}
