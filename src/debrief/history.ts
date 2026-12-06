import {initial,transition,transitionHistorical,type Action,type Result,type State} from "../game";
import {migrate,campaignMode,campaignScenarioVersion} from "../save";
import {policyForEnvelope} from "../economy/policy";
import {inspect} from "../operations/runtime";
import {scenarioFor,identityConfig} from "../operations/scenarios";
import {sideJobFor} from "../operations/side-jobs";
import {findJob} from "../jobs";
import {reportKey,servicesFromReport,type DebriefHistory,type DebriefAction,type DebriefMistake} from "./model";

type Concern={title:string;detail:string};
type Tracked=Concern & {attempt:number};
const sameResult=(a:Result,b:Result)=>(a.scenarioVersion??1)===(b.scenarioVersion??1)&&a.attemptMode===b.attemptMode&&a.attemptId===b.attemptId&&a.score===b.score&&a.tier===b.tier&&a.delta===b.delta&&a.reputation===b.reputation&&
 JSON.stringify(a.contract??null)===JSON.stringify(b.contract??null)&&JSON.stringify(a.serviceReport??null)===JSON.stringify(b.serviceReport??null);

/** Observations only: never used as completion requirements or a score. */
function concerns(s:State):Map<string,Concern>{
 const out=new Map<string,Concern>(), session=s.operations;
 if(!session)return out;
 const id=session.jobId,p=session.state.settings,identity=session.state.identity;
 const add=(key:string,title:string,detail:string)=>out.set(key,{title,detail});
 if(identity){
  const config=identityConfig(id,session.scenarioVersion);
  for(const account of identity.accounts)if(!account.enabled&&config.accounts.some(a=>a.id===account.id&&a.initial.enabled))
   add("account/"+account.id,"Legitimate account disabled", "An initially enabled account ("+account.id+") was disabled; this can disrupt authorized access.");
  for(const item of identity.sessions)if(!item.active&&config.sessions.some(x=>x.id===item.id&&x.ownerApproved&&x.initialActive))
   add("session/"+item.id,"Trusted session removed", "The verified session "+item.id+" was no longer active.");
 }
 if(id==="network-021"){
  if(p.staff==="Deny")add("staff","Staff traffic denied","The inventory policy blocked staff access.");
  if(p.web==="Deny")add("web","Visitor web traffic denied","The visitor web policy denied required access.");
 }
 if(id==="personal-033"){
  if(p.calendar!=="Calendar read")add("calendar","Calendar grant changed from its required scope","The calendar permission was broader than needed or unavailable.");
  if(p.grant!=="Revoked")add("grant","Retired application permission remained","An obsolete grant was still present.");
 }
 if(id==="breach-047"&&p.critical==="Isolated")add("routing","Routing service isolated","Dispatch routing was disconnected.");
 if(id==="university-061"){
  if(p.backup==="Deny")add("backup","Institutional backup denied","An approved transfer path was blocked.");
  if(p.exam!=="Running")add("exam","Exam service stopped","The required teaching service was not running.");
 }
 if(id==="ai-073"){
  const service=inspect(session).objectives.find(o=>o.feedback==="Approved drafting and indexing available");
  if(service&&!service.achieved)add("dependency","Legitimate processes interrupted","The existing runtime reported that approved drafting and indexing were not both available.");
  if(p.grant!=="Deny")add("delivery","External delivery permission remained","The unrestricted delivery permission was still present.");
  if(p.policy!=="Human review")add("approval","Human review absent","The external delivery policy was not set to human review.");
 }
 if(session.scenarioVersion===2){const side=sideJobFor(id,2);if(side)for(const check of side.checks(session.state))if(check.protected&&!check.passed)add("side/"+check.key,check.label,"Required service or security condition was not satisfied.");}
 const expected=scenarioFor(id,session.scenarioVersion)?.timeline;
 if(expected?.length){
  if(session.state.timeline.some((entry,i)=>entry!==expected[i]))add("timeline","Incorrect chronology entry or order","The constructed sequence diverged from the required chronology. No solution records are disclosed.");
 }
 return out;
}
function verificationConcerns(s:State):Map<string,Concern>{
 const out=new Map<string,Concern>();
 if(!s.operations)return out;
 for(const o of inspect(s.operations).objectives){
  if(o.achieved)continue;
  if(o.feedback==="Incident evidence preserved")out.set("verify/evidence",{title:"Evidence preservation incomplete at verification",detail:"A verification run found that required incident evidence had not been preserved."});
  if(o.feedback==="Chronology matches the linked incident")out.set("verify/chronology",{title:"Chronology incomplete or incorrect at verification",detail:"A verification run found that the reconstructed chronology did not meet the existing requirement."});
 }
 return out;
}
function description(action:Action, before:State, after:State):string|undefined{
 if(action.type==="operate"){
  const op=action.payload;
  switch(op.tool){
   case "Identity desk":{const a=op.action;switch(a.type){
    case "setAccountEnabled":return (a.enabled?"Enabled ":"Disabled ")+a.accountId;
    case "resetCredentials":return "Rotated credentials for "+a.accountId;
    case "revokeSession":return "Revoked session "+a.sessionId;
    case "restoreSession":return "Restored session "+a.sessionId;
    case "setRecovery":return "Changed recovery channel for "+a.accountId+" to "+a.recoveryId;
   }}
   case "Network map":return op.action.type==="clear-selection"?"Cleared network inspection selection":"Inspected "+op.action.id;
   case "Evidence vault":return (op.action.type==="collect"?"Collected ":op.action.type==="preserve"?"Preserved ":"Removed unpreserved ")+op.action.id;
   case "Process manager":return (op.action.type==="suspend"?"Suspended ":"Restored ")+op.action.processId;
   case "settings":return (scenarioFor(before.activeJobId??"",before.scenarioVersion)?.settings[op.key]?.label??op.key)+": "+op.value;
   case "timeline":return (op.add?"Appended ":"Removed ")+op.record+" in incident chronology";
   case "verify":return "Ran service verification";
  }
 }
 if(action.type==="simulation"){
  const a=action.action;
  if(a.type==="patch")return (after.simulation?.mistakes??0)>(before.simulation?.mistakes??0)
   ?"Deployment rejected on "+a.device+" ("+a.patch+")"
   :after.simulation?.installed[a.device]!==before.simulation?.installed[a.device]?"Installed "+a.patch+" on "+a.device:"Deployment request on "+a.device+" did not change the installed version";
  if(a.type==="inspect")return "Inspected "+a.device;
  if(a.type==="verify")return (after.simulation?.verified.includes(a.device)?"Verified ":"Verification did not establish security for ")+a.device;
  return undefined;
 }
 if(action.type==="hint")return "Purchased supervisor hint "+(action.index+1);
 if(action.type==="answer")return "Recorded investigation finding "+action.id;
 if(action.type==="pin")return (action.pinned?"Pinned ":"Unpinned ")+action.id;
 return undefined;
}

/**
 * Replay an already recorded campaign in memory using its own historical boundary.
 * This never dispatches actions, writes storage, or uses replayed amounts as payment.
 * The latest matching filed result is the only report context returned.
 */
export function historyForReport(campaign:unknown,jobId:string,result:Result):DebriefHistory|undefined{
 try{
  const c=migrate(campaign);
  let state=initial(policyForEnvelope(c).version,campaignMode(c),campaignScenarioVersion(c)), latest:DebriefHistory|undefined;
  let actions:DebriefAction[]=[], tracked=new Map<string,Tracked>(), prevented:DebriefMistake[]=[];
  for(let i=0;i<c.events.length;i++){
   const a=c.events[i], before=state;
   const after=i<(c.legacyWorkThrough??0)?transitionHistorical(before,a):transition(before,a);
   if(after===before)return undefined;
   state=after;
   if(after.activeJobId!==jobId)continue;
   if(before.activeJobId!==jobId||((a.type==="start"||a.type==="startRecovery"||a.type==="restartAssignment"||a.type==="acceptContract")&&after.status==="active")){
    actions=[];tracked=new Map();prevented=[];
   }
   if(before.activeJobId===jobId&&before.status==="active"){
    const label=description(a,before,after);
    if(label)actions.push({step:i+1,attempt:before.attempt,description:label});
    const old=concerns(before), now=concerns(after);
    if(a.type==="operate"){
     for(const [key,concern] of now)if(!old.has(key))tracked.set(key,{...concern,attempt:before.attempt});
     if(a.payload.tool==="verify")for(const [key,concern] of verificationConcerns(after))tracked.set(key,{...concern,attempt:before.attempt});
    }
    if(a.type==="simulation"&&(after.simulation?.mistakes??0)>(before.simulation?.mistakes??0))
     prevented.push({title:"Deployment rejected",detail:label??"An unnecessary or incompatible deployment was rejected by the simulation.",status:"prevented",attempt:before.attempt});
   }
   if(before.status==="active"&&after.status==="result"&&after.result){
    // A later result for this same job supersedes an earlier one, even if scores coincide.
    if(!after.puzzle)latest=undefined;
    if(!sameResult(after.result,result))continue;
    const finalConcerns=concerns(after);
    const finalVerification=verificationConcerns(after);
    const mistakes:DebriefMistake[]=[...tracked].map(([key,x])=>({...x,status:finalConcerns.has(key)||finalVerification.has(key)?"unresolved":"recovered"}));
    const definition=findJob(jobId);
    const progress=after.simulation;
    const patch=definition?.kind==="simulation"&&progress?{
     inspected:progress.inspected.length,verified:progress.verified.length,rejected:progress.mistakes,
     installed:Object.entries(progress.installed).map(([device,patch])=>device+": "+patch)
    }:undefined;
    latest={
     jobId,resultKey:reportKey(result),attempt:after.attempt,mode:after.operations?"operations-v1":patch?"patching":"legacy",
     actions:[...actions],mistakes:[...mistakes,...prevented],
     services:servicesFromReport(jobId,result),
     hintCount:after.hints,
     harmCharges:after.ledger.filter(t=>t.id.startsWith(jobId+"/attempt/"+after.attempt+"/harm/")).map(t=>({label:t.label,amount:t.amount})),
     hintCharges:after.ledger.filter(t=>t.id.startsWith(jobId+(after.mode==="developer"?"/sandbox/"+after.attempt:result.attemptMode==="recovery"?"/recovery/"+after.attempt:"")+"/hint/")).map(t=>({label:t.label,amount:t.amount})),
     patch,legacy:!after.operations&&!patch?{findings:Object.keys(after.answers).length,citations:after.pins.length}:undefined
    };
   }
  }
  return latest;
 }catch{return undefined;}
}
