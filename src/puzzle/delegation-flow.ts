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

/** Static task labels describe recorded work, never infer a successful outcome from current state. */
export const mainReceiptTitles:Readonly<Record<string,string>>={
 "review-auth-inventory":"Review authentication inventory",
 "rotate-exposed-credential":"Rotate exposed planner credential",
 "review-network-boundary":"Review network boundary configuration",
 "review-mail-grants":"Review mailbox and app scopes",
 "review-evidence-index":"Review evidence inventory",
 "review-transfer-receipts":"Review transfer-related evidence",
 "review-service-policy":"Review configured service controls",
 "review-patch-inventory":"Compare fleet versions",
 "review-process-inventory":"Review process inventory",
 "review-dependency-health":"Review effective dependency status",
 "review-delivery-policy":"Review outbound configuration",
 "correct-guest-segment":"Correct inspected wireless segment",
 "revoke-retired-app":"Remove retired application grant",
 "restore-exam-service":"Restore examination service",
 "quarantine-outbound-items":"Quarantine pending outbound items",
};
