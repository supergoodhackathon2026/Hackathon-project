import type {IdentityCue} from "../identity/IdentityDesk";
import {trainingIdentity} from "./scenario";
import {checks,canSubmit,type TrainingState,type TrainingAction,type TrainingTransition} from "./model";
import type {TicketStep,GuidanceFeedback} from "../beginner/workflow";

export type PracticeGuide={app:string|null;instruction:string;cues:IdentityCue[]};
const cue=(target:string,text:string):IdentityCue=>({target,text});
const tool=(view:string)=>cue("view:"+view,"Open "+view.toLowerCase()+".");
const select=(account:string)=>cue("account-select","Select "+account+".");
/** Guide only: a suggested next control never dispatches an action or changes progression. */
function repair(s:TrainingState,accountId:"exhibit"|"booking"):PracticeGuide{
 const account=s.identity.accounts.find(a=>a.id===accountId)!;
 const definition=trainingIdentity.accounts.find(a=>a.id===accountId)!;
 const device=accountId==="exhibit"?"Gallery display G-12":"Booking desk B-03";
 const session=accountId==="exhibit"?"gallery-12":"booking-03";
 const label=definition.label;
 if(!account.enabled)return {app:"identity",instruction:"Enable "+label+" in Accounts. Its service cannot work while disabled.",cues:[cue("account-toggle:"+accountId,"Enable this legitimate account."),select(label),tool("Accounts")]};
 if(account.credentialExposed)return {app:"identity",instruction:"Reset the credentials for "+label+" before reconnecting its device.",cues:[cue("credential-reset:"+accountId,"Rotate the credentials."),select(label),tool("Accounts")]};
 if(!definition.recoveryOptions.some(r=>r.id===account.recoveryId&&r.ownerApproved))return {app:"identity",instruction:"Check "+label+"'s owner notes and choose the approved recovery channel (the way to regain account access).",cues:[cue("recovery:"+accountId,"Review and correct the recovery channel."),select(label),tool("Recovery")]};
 return {app:"identity",instruction:device+" is disconnected. Restore its access in Sessions.",cues:[cue("session-action:"+session,"Restore this legitimate device."),select(label),tool("Sessions")]};
}
export function practiceGuide(s:TrainingState):PracticeGuide{
 const result=(app:string|null,instruction:string,cues:IdentityCue[]=[]):PracticeGuide=>({app,instruction,cues});
 if(s.stage===1)return result(null,"Open the client record on Desktop. Read its clues and business requirements.");
 if(s.stage===2){
  const id=s.seenDenied?"G-104":"G-103";
  return result("identity",s.seenDenied?"Inspect successful sign-in G-104.":s.seenAccepted?"Inspect denied sign-in G-103.":"Open the sign-in log and inspect G-103.",[cue("event:"+id,"Inspect this sign-in."),tool("Authentication logs"),cue("clear-filters","Clear filters if the record is hidden.")]);
 }
 if(s.stage===3)return result("identity","Open G-104's linked session (a device's current access).",[cue("linked:G-104","Open this event's linked session."),cue("inspect-session:loaner-07","Inspect the loaner session."),cue("event:G-104","Open the accepted event."),tool("Authentication logs"),cue("clear-filters","Clear filters if the record is hidden.")]);
 if(s.stage===4)return result("identity","End only the returned loaner's access. Keep both working devices connected.",[cue("session-action:loaner-07","Revoke this session only."),select("Exhibit operations"),tool("Sessions")]);
 const current=checks(s.identity);
 const failed=(id:string)=>!current.find(c=>c.id===id)!.passed;
 const corrective=()=>{
  if(failed("containment"))return result("identity","The returned loaner still has access. Review its session.",[cue("session-action:loaner-07","Revoke the returned loaner."),select("Exhibit operations"),tool("Sessions")]);
  if(failed("exhibit"))return repair(s,"exhibit");
  if(failed("booking"))return repair(s,"booking");
  return null;
 };
 if(s.stage===5){
  const hasFeedback=Object.values(s.confirmations).some(v=>v!=="unverified");
  return (hasFeedback&&corrective())||result("verify","Verify that the loaner is blocked and both services still work.");
 }
 if(s.stage===6){
  if(!s.exerciseStarted){
   const recovery=corrective();
   if(recovery)return recovery;
   if(s.verifiedRevision!==s.revision)return result("verify","Re-run the checks before the recovery exercise.");
   return result("verify","Start the recovery exercise. You will repair a simulated mistake.");
  }
  return corrective()??result("verify","Verify the restored services.");
 }
 if(s.stage===7)return corrective()??result("verify",canSubmit(s)?"All checks passed. Submit the practice report.":"Verify again before submitting.");
 return result(null,"You are ready to use this workflow on real tickets.");
}

/** Keep the seven original reducer stages; display six transferable ticket steps. */
export function ticketStep(s:TrainingState):TicketStep{
 if(s.stage<=4)return s.stage as TicketStep;
 if(s.stage===8||canSubmit(s))return 6;
 // A repair is a return to Apply, not an invented new objective.
 return practiceGuide(s).app==="identity"?4:5;
}
/** Observed receipt only. Harmless reading never becomes a harmful action. */
export function practiceFeedback(before:TrainingState,action:TrainingAction,result:TrainingTransition):GuidanceFeedback{
 const inspection=action.type==="openTicket"||action.type==="inspectEvent"||action.type==="inspectSession";
 if(!result.accepted)return {kind:inspection?"exploration":"rejected",message:result.message};
 if(inspection)return {kind:"inspection",message:result.message};
 if(action.type==="submit")return {kind:"completed",message:result.message};
 if(action.type==="verify")return {kind:checks(result.state.identity).every(c=>c.passed)?"verified":"verification-failed",message:result.message};
 const old=checks(before.identity),next=checks(result.state.identity);
 const lost=old.some(c=>c.id!=="containment"&&c.passed&&!next.find(n=>n.id===c.id)!.passed);
 const restored=next.some(c=>c.id!=="containment"&&c.passed&&!old.find(n=>n.id===c.id)!.passed);
 return {kind:lost?"disruption":restored?"restored":"changed",message:result.message};
}
