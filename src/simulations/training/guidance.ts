import type {IdentityCue} from "../identity/IdentityDesk";
import {trainingIdentity} from "./scenario";
import {checks,canSubmit,type TrainingState} from "./model";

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
 if(!account.enabled)return {app:"identity",instruction:label+" is disabled. Open Accounts, select "+label+", then enable the account.",cues:[cue("account-toggle:"+accountId,"Enable this legitimate account."),select(label),tool("Accounts")]};
 if(account.credentialExposed)return {app:"identity",instruction:label+" has exposed credentials. Rotate its credentials before reconnecting the approved device.",cues:[cue("credential-reset:"+accountId,"Rotate the credentials."),select(label),tool("Accounts")]};
 if(!definition.recoveryOptions.some(r=>r.id===account.recoveryId&&r.ownerApproved))return {app:"identity",instruction:"The recovery channel for "+label+" is not owner-approved. Review the account owner notes and choose the approved recovery channel before restoring the session.",cues:[cue("recovery:"+accountId,"Review and correct the recovery channel."),select(label),tool("Recovery")]};
 return {app:"identity",instruction:label+" is enabled, but "+device+" is disconnected. Open Sessions, select "+label+", and restore the confirmed device.",cues:[cue("session-action:"+session,"Restore this legitimate device."),select(label),tool("Sessions")]};
}
export function practiceGuide(s:TrainingState):PracticeGuide{
 const result=(app:string|null,instruction:string,cues:IdentityCue[]=[]):PracticeGuide=>({app,instruction,cues});
 if(s.stage===1)return result(null,"Open the gallery ticket to read its requirements.");
 if(s.stage===2){
  const id=s.seenDenied?"G-104":"G-103";
  return result("identity",s.seenDenied?"Inspect the accepted loaner sign-in (G-104).":s.seenAccepted?"Inspect the denied loaner sign-in (G-103).":"Compare the two loaner sign-ins. Start with G-103.",[cue("event:"+id,"Inspect this sign-in."),tool("Authentication logs"),cue("clear-filters","Clear filters if the record is hidden.")]);
 }
 if(s.stage===3)return result("identity","Inspect the session associated with G-104. Compare its device and current access.",[cue("linked:G-104","Open this event's linked session."),cue("inspect-session:loaner-07","Inspect the loaner session."),cue("event:G-104","Open the accepted event."),tool("Authentication logs"),cue("clear-filters","Clear filters if the record is hidden.")]);
 if(s.stage===4)return result("identity","End the returned loaner's session without interrupting the gallery or booking desk.",[cue("session-action:loaner-07","Revoke this session only."),select("Exhibit operations"),tool("Sessions")]);
 const current=checks(s.identity);
 const failed=(id:string)=>!current.find(c=>c.id===id)!.passed;
 const corrective=()=>{
  if(failed("containment"))return result("identity","The loaner still has access. Review its session.",[cue("session-action:loaner-07","Revoke the returned loaner."),select("Exhibit operations"),tool("Sessions")]);
  if(failed("exhibit"))return repair(s,"exhibit");
  if(failed("booking"))return repair(s,"booking");
  return null;
 };
 if(s.stage===5){
  const hasFeedback=Object.values(s.confirmations).some(v=>v!=="unverified");
  return (hasFeedback&&corrective())||result("verify","Run the free practice checks. All three must pass to continue.");
 }
 if(s.stage===6){
  if(!s.exerciseStarted){
   const recovery=corrective();
   if(recovery)return recovery;
   if(s.verifiedRevision!==s.revision)return result("verify","Re-run the checks to confirm restored access before starting the recovery exercise.");
   return result("verify","Start the recovery exercise to simulate a service interruption.");
  }
  return corrective()??result("verify","Run a fresh check of the restored services.");
 }
 if(s.stage===7)return corrective()??result("verify",canSubmit(s)?"All checks are current. Submit the practice report.":"Run a fresh verification, then submit the practice report.");
 return result(null,"Training complete. Put these skills to work on a real assignment.");
}
