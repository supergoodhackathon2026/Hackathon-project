import type {State} from "../game";
import {assistantReceipt,assistantScope,availableAssistantTasks,type DelegationAction,type DelegationReceipt} from "./delegation";

export type DelegationSnapshot={campaignId:string;state:State};
export type ReadDelegationSnapshot=()=>DelegationSnapshot|null;
export type ConfirmedDelegate=(action:DelegationAction)=>Promise<boolean>;
export type DelegationOutcome="completed"|"rejected"|"changed"|"interrupted";

function matches(s:State,a:DelegationAction){
 const scope=assistantScope(s);
 return s.status==="active"&&s.activeJobId===a.jobId&&s.attempt===a.attempt&&!!scope&&scope.revision===a.revision&&scope.step===a.step;
}
function receiptMatches(receipt:DelegationReceipt|undefined,a:DelegationAction,status:DelegationReceipt["status"]){
 return receipt?.status===status&&receipt.jobId===a.jobId&&receipt.attempt===a.attempt&&receipt.employeeId===a.employeeId&&receipt.taskId===a.taskId&&receipt.revision===a.revision&&receipt.step===a.step;
}
/** Explicit click only. Never auto-resumes on render or reload. The controller owns
 * both dispatches and persistence; this adapter never creates a receipt or action result. */
export async function executeDelegatedTask(action:DelegationAction,read:ReadDelegationSnapshot,dispatch:ConfirmedDelegate,alive:()=>boolean=()=>true):Promise<DelegationOutcome>{
 const start=read();
 if(!alive()||!start||!matches(start.state,action)||!availableAssistantTasks(start.state,action.employeeId).some(t=>t.id===action.taskId))return "changed";
 const current=assistantReceipt(start.state,action.employeeId);
 const assigned={...action,type:"assignAssistantTask" as const};
 const complete={...action,type:"completeAssistantTask" as const};
 if(!receiptMatches(current,action,"assigned")){
  if(!await dispatch(assigned))return "rejected";
 }
 if(!alive())return "interrupted";
 const accepted=read();
 if(!accepted||accepted.campaignId!==start.campaignId||!matches(accepted.state,action)||!receiptMatches(assistantReceipt(accepted.state,action.employeeId),action,"assigned"))return "changed";
 if(!await dispatch(complete))return "rejected";
 const final=read();
 if(!final||final.campaignId!==start.campaignId||!receiptMatches(assistantReceipt(final.state,action.employeeId),action,"completed"))return "changed";
 return "completed";
}
