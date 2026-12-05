import {initial,transition,transitionHistorical,type Action,type State,type Result} from "../game";
import {job,findJob} from "../jobs";
import {restore,type Campaign} from "../save";
import type {Operation} from "../operations/runtime";
import type {Action as PatchAction} from "../simulations/patching/model";
import type {IdentityAction} from "../simulations/identity/model";
import {historyForReport} from "./history";
import type {DebriefProps} from "./model";

// Test data generated through accepted game actions, not handcrafted score or settlement values.
export function campaignExamples(){
 let state=initial(2);
 let campaign:Campaign={version:3,economyVersion:2,experience:"operations-v1",id:"rd4-example",events:[],legacyWorkThrough:0};
 const failedReports:{jobId:string;result:Result;campaign:Campaign}[]=[];
 function dispatch(a:Action){
  const next=transition(state,a);
  if(next===state)throw Error("Fixture action not accepted: "+JSON.stringify(a));
  state=next;campaign={...campaign,events:[...campaign.events,a]};
 }
 const start=(jobId:string)=>dispatch({type:"start",jobId,experience:"operations-v1"});
 const op=(payload:Operation)=>dispatch({type:"operate",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision,moduleId:"operations",schemaVersion:1,payload});
 const identity=(action:IdentityAction)=>op({tool:"Identity desk",action});
 const setting=(key:string,value:string)=>op({tool:"settings",key,value});
 const verify=()=>op({tool:"verify"});
 const submit=()=>dispatch({type:"submit",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision});
 const file=()=>{verify();submit();if(state.result?.tier==="Failed")throw Error("Fixture failed unexpectedly: "+state.activeJobId);};
 const hint=()=>dispatch({type:"hint",jobId:state.activeJobId!,revision:state.operations!.revision,index:state.hints});
 const preserve=(ids:string[])=>{for(const id of ids){op({tool:"Evidence vault",action:{type:"collect",id}});op({tool:"Evidence vault",action:{type:"preserve",id}});}};
 const append=(id:string,add=true)=>op({tool:"timeline",record:id,add});
 const patch=(action:PatchAction)=>dispatch({type:"simulation",jobId:state.activeJobId!,attempt:state.attempt,step:state.simulationStep??0,action});

 start("nd-014");hint();identity({type:"setAccountEnabled",accountId:"owner",enabled:false});verify();submit();
 failedReports.push({jobId:"nd-014",result:state.result!,campaign});
 dispatch({type:"retry",jobId:"nd-014"});identity({type:"setAccountEnabled",accountId:"owner",enabled:true});identity({type:"resetCredentials",accountId:"owner"});identity({type:"setRecovery",accountId:"owner",recoveryId:"backup"});identity({type:"restoreSession",sessionId:"owner-laptop"});file();
 start("network-021");op({tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}});setting("vlan","Guest VLAN");setting("guest","Deny");setting("staff","Deny");verify();setting("staff","Allow");file();
 start("personal-033");identity({type:"revokeSession",sessionId:"tablet"});identity({type:"setRecovery",accountId:"owner",recoveryId:"backup"});setting("mfa","Passkey");setting("grant","Revoked");setting("calendar","Full mailbox");setting("calendar","Calendar read");file();
 start("breach-047");verify();preserve(["I3","D2"]);append("D2");append("D2",false);append("I3");append("D2");setting("endpoint","Isolated");setting("session","Revoked");setting("critical","Isolated");setting("critical","Connected");file();
 start("patching-052");patch({type:"inspect",device:"desk"});patch({type:"patch",device:"desk",patch:"beta"});patch({type:"patch",device:"desk",patch:"stable"});patch({type:"verify",device:"desk"});patch({type:"inspect",device:"server"});patch({type:"patch",device:"server",patch:"stable"});patch({type:"verify",device:"server"});patch({type:"inspect",device:"office"});patch({type:"verify",device:"office"});patch({type:"submit"});
 start("university-061");op({tool:"Network map",action:{type:"inspect-device",id:"staff-pc"}});preserve(["U03","U06","U08"]);for(const id of ["U03","U06","U08"])append(id);setting("endpoint","Isolated");setting("session","Revoked");setting("exfil","Deny");setting("backup","Deny");setting("backup","Allow");setting("exam","Running");file();
 start("ai-073");op({tool:"Process manager",action:{type:"suspend",processId:"core"}});op({tool:"Process manager",action:{type:"restore",processId:"core"}});op({tool:"Process manager",action:{type:"suspend",processId:"send"}});setting("grant","Deny");setting("policy","Human review");setting("queue","Quarantined");file();
 return {state,campaign,failedReports};
}
export function historicalExample(){
 let state=initial(),events:Action[]=[];
 function dispatch(a:Action){const next=transitionHistorical(state,a);if(next===state)throw Error("Historical fixture action rejected");state=next;events.push(a);}
 dispatch({type:"start",jobId:job.id});
 for(const q of job.questions)dispatch({type:"answer",jobId:job.id,id:q.id,value:q.id==="file"?q.options.find(v=>v!==q.answer)!:q.answer});
 dispatch({type:"pin",jobId:job.id,id:job.citations[0],pinned:true});
 dispatch({type:"pin",jobId:job.id,id:job.records.find(r=>!job.citations.includes(r.id))!.id,pinned:true});
 dispatch({type:"submit",jobId:job.id,attempt:state.attempt});
 const campaign:Campaign={version:2,id:"rd4-legacy-example",events,legacyWorkThrough:events.length};
 return {state,campaign};
}
function props(jobId:string,result:Result,campaign:Campaign):DebriefProps{
 const definition=findJob(jobId)!;
 return {job:definition,result,history:historyForReport(campaign,jobId,result)};
}
export function exampleJournals(){
 const {campaign,failedReports}=campaignExamples(),legacy=historicalExample();
 return {campaign,failed:failedReports.map(r=>({jobId:r.jobId,campaign:r.campaign})),legacy:legacy.campaign};
}
export function exampleReports(journals=exampleJournals()):{label:string;props:DebriefProps}[]{
 const state=restore(journals.campaign),legacy=restore(journals.legacy);
 return [...Object.entries(state.reports).map(([id,result])=>({label:id,props:props(id,result,journals.campaign)})),
  ...journals.failed.map(r=>({label:"failed-"+r.jobId,props:props(r.jobId,restore(r.campaign).result!,r.campaign)})),
  {label:"historical-partial",props:props(job.id,legacy.result!,journals.legacy)},
  {label:"missing-history",props:{job,result:legacy.result!}}];
}
