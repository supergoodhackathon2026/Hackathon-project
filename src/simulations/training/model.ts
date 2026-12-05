import {applyIdentity,initialIdentity,type IdentityAction,type IdentityState} from "../identity/model";
import {trainingIdentity,trainingTicket} from "./scenario";

export type Stage=1|2|3|4|5|6|7|8;
export type CheckId="containment"|"exhibit"|"booking";
export type Confirmation="unverified"|"verified"|"attention"|"invalidated";
export type TrainingState={
 stage:Stage;identity:IdentityState;seenDenied:boolean;seenAccepted:boolean;
 exerciseStarted:boolean;confirmations:Record<CheckId,Confirmation>;
 revision:number;verifiedRevision:number|null;message:string;
};
export type TrainingAction=
 |{type:"openTicket";id:string}
 |{type:"inspectEvent";id:string}
 |{type:"inspectSession";id:string}
 |{type:"identity";action:IdentityAction}
 |{type:"verify"}
 |{type:"startRecoveryExercise"}
 |{type:"submit"};
export type TrainingTransition={state:TrainingState;accepted:boolean;message:string};

export function newTraining():TrainingState{
 return {stage:1,identity:initialIdentity(trainingIdentity),seenDenied:false,seenAccepted:false,exerciseStarted:false,
 confirmations:{containment:"unverified",exhibit:"unverified",booking:"unverified"},revision:0,verifiedRevision:null,
 message:"Open the practice ticket to begin. No campaign changes are made."};
}
export function checks(identity:IdentityState){
 const active=(id:string)=>identity.sessions.some(s=>s.id===id&&s.active);
 const account=(id:string)=>identity.accounts.find(a=>a.id===id)!;
 const exhibit=account("exhibit"),booking=account("booking");
 return [
  {id:"containment" as const,title:"Retired loaner has no access",passed:!active("loaner-07"),signature:JSON.stringify([active("loaner-07")])},
  {id:"exhibit" as const,title:"Gallery display access available",passed:exhibit.enabled&&active("gallery-12"),signature:JSON.stringify([exhibit.enabled,active("gallery-12")])},
  {id:"booking" as const,title:"Booking desk access available",passed:booking.enabled&&active("booking-03"),signature:JSON.stringify([booking.enabled,active("booking-03")])},
 ];
}
export function trainingObjectives(state:TrainingState){
 return checks(state.identity).map(o=>({id:o.id,title:o.title,achieved:state.confirmations[o.id]==="verified",verificationStatus:state.confirmations[o.id]}));
}
export function canSubmit(state:TrainingState){
 return state.stage===7&&state.exerciseStarted&&state.verifiedRevision===state.revision&&checks(state.identity).every(c=>c.passed&&state.confirmations[c.id]==="verified");
}
function changeIdentity(state:TrainingState,identity:IdentityState,message:string):TrainingState{
 const prior=checks(state.identity),next=checks(identity),confirmations={...state.confirmations};
 for(const c of next)if(confirmations[c.id]==="verified"&&(!c.passed||prior.find(p=>p.id===c.id)!.signature!==c.signature))confirmations[c.id]="invalidated";
 return {...state,identity,confirmations,revision:state.revision+1,verifiedRevision:null,message};
}
export function transitionTraining(state:TrainingState,action:TrainingAction):TrainingTransition {
 const reject=(message:string):TrainingTransition=>({state,accepted:false,message});
 const accept=(next:TrainingState,message:string):TrainingTransition=>({state:{...next,message},accepted:true,message});
 if(!action||typeof action!=="object"||state.stage===8)return reject("This practice report is complete. Replay to start a new exercise.");
 switch(action.type){
 case "openTicket":
  if(action.id!==trainingTicket.id)return reject("Choose the gallery practice ticket.");
  if(state.stage!==1)return reject("Ticket reviewed. Continue with the current practice stage.");
  return accept({...state,stage:2},"Ticket opened. Compare the two loaner authentication events.");
 case "inspectEvent":{
  if(state.stage!==2)return reject("Event inspected. Reading logs does not change access.");
  if(action.id!=="G-103"&&action.id!=="G-104")return reject("That is a different device. Compare the two loaner sign-ins from the client ticket.");
  const seenDenied=state.seenDenied||action.id==="G-103",seenAccepted=state.seenAccepted||action.id==="G-104";
  if(seenDenied===state.seenDenied&&seenAccepted===state.seenAccepted)return reject("Already reviewed. Inspect the other loaner sign-in.");
  return accept({...state,seenDenied,seenAccepted,stage:seenDenied&&seenAccepted?3:2},seenDenied&&seenAccepted?"Both events reviewed. Only the accepted sign-in issued a session.":action.id==="G-103"?"Denied sign-in reviewed. No session was issued.":"Accepted sign-in reviewed. A session was issued.");
 }
 case "inspectSession":
  if(state.stage!==3)return reject("Session inspected. Reading session details does not change access.");
  if(action.id!=="loaner-07")return reject("This session belongs to another device. Compare its ID with the accepted loaner event.");
  return accept({...state,stage:4},"The returned loaner still has a session. Revoke only that session; preserve legitimate access.");
 case "identity":{
  if(state.stage<4)return reject("Finish inspecting the evidence before making practice security changes.");
  const applied=applyIdentity(trainingIdentity,state.identity,action.action);
  if(!applied.accepted)return reject(applied.message);
  let next=changeIdentity(state,applied.state,applied.message);
  if(state.stage===4&&checks(next.identity)[0].passed)next={...next,stage:5};
  if(state.stage===6&&state.exerciseStarted&&checks(next.identity).every(c=>c.passed))next={...next,stage:7};
  const lost=checks(state.identity).filter(c=>c.passed&&!checks(next.identity).find(n=>n.id===c.id)!.passed&&c.id!=="containment");
  const regained=checks(next.identity).filter(c=>c.passed&&!checks(state.identity).find(p=>p.id===c.id)!.passed);
  const impact=lost.length?" Service interruption: "+lost.map(c=>c.id==="exhibit"?"gallery display":"booking desk").join(", ")+".":regained.some(c=>c.id!=="containment")?" Legitimate access restored.":"";
  return accept(next,applied.message+impact);
 }
 case "verify":{
  if(state.stage<5)return reject("Contain the returned loaner before the first practice verification.");
  const results=checks(state.identity);
  if(state.verifiedRevision===state.revision)return reject("Checks are still current. Verification is free.");
  const confirmations={...state.confirmations};
  for(const check of results)confirmations[check.id]=check.passed?"verified":"attention";
  return accept({...state,confirmations,verifiedRevision:state.revision,stage:state.stage===5&&results.every(c=>c.passed)?6:state.stage},
   results.every(c=>c.passed)?"All three checks passed. Unchanged successes stay verified.":"Verified "+results.filter(c=>c.passed).length+" of "+results.length+" checks. Review the unresolved service checks below.");
 }
 case "startRecoveryExercise":{
  if(state.stage!==6||state.exerciseStarted)return reject("Complete the first successful verification before starting the recovery exercise.");
  const applied=applyIdentity(trainingIdentity,state.identity,{type:"setAccountEnabled",accountId:"booking",enabled:false});
  if(!applied.accepted)return reject("The booking desk is already disabled. Restore its access, then start the exercise.");
  return accept({...changeIdentity(state,applied.state,applied.message),exerciseStarted:true},"Maintenance disabled the booking account and ended its session. Restore legitimate access; unrelated confirmations are retained.");
 }
 case "submit":
  if(!canSubmit(state))return reject("Practice report not filed. Restore all required access and run a current verification.");
  return accept({...state,stage:8},"Practice report accepted. No campaign reward, reputation or career progress was awarded.");
 default:return reject("Unknown practice action.");
 }
}

// Store only a bounded, independently replayed practice journal, never campaign state.
export const practiceKey="night-shift.identity.practice.v1";
export type PracticeJournal={version:1;events:TrainingAction[]};
export function restorePractice(value:unknown):{journal:PracticeJournal;state:TrainingState}|null{
 if(!value||typeof value!=="object")return null;
 const raw=value as Partial<PracticeJournal>;
 if(raw.version!==1||!Array.isArray(raw.events)||raw.events.length>1000)return null;
 let state=newTraining();
 const events:TrainingAction[]=[];
 try{for(const event of raw.events){const result=transitionTraining(state,event);if(!result.accepted)return null;state=result.state;events.push(event);}}catch{return null;}
 return {journal:{version:1,events},state};
}
export function loadPractice(){
 try{const raw=typeof window==="undefined"?null:window.sessionStorage.getItem(practiceKey);return raw?restorePractice(JSON.parse(raw)):null;}catch{return null;}
}
