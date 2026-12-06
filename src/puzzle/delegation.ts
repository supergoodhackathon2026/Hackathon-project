import {sideJobFor} from "../operations/side-jobs";
import type {State,Action} from "../game";
import type {Operation} from "../operations/runtime";
import type {Action as PatchAction} from "../simulations/patching/model";
import {identityConfig,evidenceFor,topologyFor,automationCatalog} from "../operations/scenarios";
import {findCampaignJob} from "../jobs";
import {additionalTasks,operationalTasks,adaptRegisteredSupportingTasks,taskDetails,assistantProfile} from "./assistant-catalogue";

/** RD5 may extend this catalogue with validated scenario-specific descriptors.
 * RD7 owns action acceptance and the journal-derived receipt below. */
type Scope={jobId:string;attempt:number;employeeId:string;taskId:string;revision?:number;step?:number};
export type DelegationAction=Scope&{type:"assignAssistantTask"|"completeAssistantTask"};
export type DelegationReceipt=Readonly<Scope&{status:"assigned"|"completed";finding?:string}>;
type Task={id:string;label:string;capability:string}&(
 {kind:"read";finding:(s:State)=>string}|
 {kind:"operate";operation:Operation;finding:(s:State)=>string}|
 {kind:"patch";action:PatchAction;finding:(s:State)=>string}
);
export const assistantScope=(s:State)=>s.operations?{revision:s.operations.revision}:s.simulation?{step:s.simulationStep}:null;
const sameScope=(a:Scope,b:Scope)=>a.jobId===b.jobId&&a.attempt===b.attempt&&a.revision===b.revision&&a.step===b.step;
const receiptKey=(jobId:string,attempt:number,employeeId:string)=>jobId+"/"+attempt+"/"+employeeId;
export function assistantReceipt(s:State,employeeId:string){
 return s.activeJobId?s.puzzle?.tasks[receiptKey(s.activeJobId,s.attempt,employeeId)]:undefined;
}
function catalogue(s:State,employeeId:string):Task[]{
 if(!s.puzzle||s.status!=="active"||s.balance<=0||!s.activeJobId||!s.assistants.some(a=>a.id===employeeId))return [];
 const id=s.activeJobId,session=s.operations,job=findCampaignJob(id,s.rulesVersion);
 if(!job||!["kit","dev"].includes(employeeId)||employeeId==="kit"&&job.career!=="Intern")return [];
 const side=sideJobFor(id,s.scenarioVersion);
 if(side)return adaptRegisteredSupportingTasks(s,employeeId,side.assistantTasks,side.records);
 const tasks:Task[]=[];
 if(session?.state.identity){
  tasks.push({id:"review-auth-inventory",label:"Review authentication inventory",capability:"Identity support",kind:"read",
    finding:state=>identityConfig(id,s.scenarioVersion).logs.length+" recorded sign-in events; "+state.operations!.state.identity!.sessions.filter(x=>x.active).length+" active sessions. Compare device ownership in the identity desk."});
 }
 if(session&&(id==="network-021"||id==="university-061")){
  const topology=topologyFor(id,s.scenarioVersion),device=id==="network-021"?"guest-ap":"staff-pc";
  const item=topology.devices.find(x=>x.id===device);
  if(item&&!session.state.network.inspectedDevices.includes(device))
   tasks.push({id:"inspect-"+device,label:"Inspect "+item.label,capability:"Network inspection",kind:"operate",
    operation:{tool:"Network map",action:{type:"inspect-device",id:device}},
    finding:state=>state.operations!.state.network.inspectedDevices.includes(device)?"Inspected "+item.label+" in the simulated network inventory.":"Inspection unavailable."});
  const link=topology.links.find(x=>x.id==="guest-uplink");
  if(link&&!session.state.network.inspectedLinks.includes(link.id))
   tasks.push({id:"inspect-"+link.id,label:"Inspect "+link.label,capability:"Network inspection",kind:"operate",
    operation:{tool:"Network map",action:{type:"inspect-link",id:link.id}},finding:()=> "Inspected "+link.label+" in the simulated topology."});
 }
 if(employeeId==="dev"&&session&&(id==="breach-047"||id==="university-061")){
  tasks.push({id:"review-evidence-index",label:"Review evidence inventory",capability:"Evidence review",kind:"read",
   finding:state=>evidenceFor(id,s.scenarioVersion).length+" case records; "+state.operations!.state.evidence.preserved.length+" preserved. Review the client-required chronology."});
 }
 if(employeeId==="dev"&&session&&id==="ai-073"){
  tasks.push({id:"review-process-inventory",label:"Review process inventory",capability:"Service review",kind:"read",
   finding:state=>automationCatalog.processes.length+" modeled processes; "+state.operations!.state.system.suspended.length+" explicitly suspended. Review dependencies before modifying services."});
 }
 if(employeeId==="dev"&&s.simulation&&job.kind==="simulation"){
  for(const d of job.config.devices.filter(x=>!s.simulation!.inspected.includes(x.id)))
   tasks.push({id:"inspect-"+d.id,label:"Inspect "+d.name,capability:"Patch inspection",kind:"patch",action:{type:"inspect",device:d.id},
    finding:state=>state.simulation!.inspected.includes(d.id)?d.name+" inspected. Its installed software and advisory are available in the patch console.":"Inspection unavailable."});
 }
 return [...tasks,...additionalTasks(s,employeeId),...operationalTasks(s,employeeId)];
}
function taskOptions(s:State,employeeId:string){
 const current=assistantScope(s),id=s.activeJobId,p=s.puzzle;if(!current||!id||!p)return [];
 if(assistantReceipt(s,employeeId)?.status==="completed")return [];
 const reserved=Object.values(p.tasks).filter((t):t is DelegationReceipt=>!!t&&t.jobId===id&&t.attempt===s.attempt&&t.employeeId!==employeeId&&
 (t.status==="completed"||sameScope(t,{jobId:id,attempt:s.attempt,employeeId,taskId:t.taskId,...current})));
 return catalogue(s,employeeId).filter(t=>!reserved.some(x=>x.taskId===t.id));
}
export function availableAssistantTasks(s:State,employeeId:string){
 return taskOptions(s,employeeId).map(({id,label,capability,kind})=>({id,label,capability,kind,...taskDetails(id)}));
}
/** Read-only presentation of the existing receipt/eligibility rules. */
export function delegationView(s:State,employeeId:string){
 const scope=assistantScope(s),receipt=assistantReceipt(s,employeeId);
 const tasks=availableAssistantTasks(s,employeeId);
 const job=findCampaignJob(s.activeJobId??"",s.rulesVersion);
 const stale=receipt?.status==="assigned"&&(!scope||!sameScope(receipt,{jobId:s.activeJobId!,attempt:s.attempt,employeeId,taskId:receipt.taskId,...scope}));
 // Receipt scope records the pre-action position. Accepted operations advance one
 // step; read-only findings do not. Do not mislabel the operation itself as stale.
 const changedAfterCompletion=receipt?.status==="completed"&&!!scope&&
  ((scope.revision!==undefined&&receipt.revision!==undefined&&scope.revision>receipt.revision+(receipt.taskId.startsWith("review-")?0:1))||
   (scope.step!==undefined&&receipt.step!==undefined&&scope.step>receipt.step+(receipt.taskId.startsWith("review-")?0:1)));
 const reason=!s.puzzle?"Historical assistant rules":s.balance<=0?"Campaign ended":!s.assistants.some(a=>a.id===employeeId)?"Not hired":s.status!=="active"||!s.activeJobId?"Open an active assignment":!scope?"No supported simulation session":!assistantProfile(employeeId)?"Unsupported employee":receipt?.status==="completed"?"Delegation used for this attempt":employeeId==="kit"&&job?.career!=="Intern"?"Kit supports introductory assignments only":!tasks.length?"No eligible tasks remain: supporting tasks may already be performed or reserved":null;
 return {scope,receipt,tasks,stale:!!stale,changedAfterCompletion:!!changedAfterCompletion,reason,remaining:receipt?.status==="completed"?0:1,
  unavailable:catalogue(s,employeeId).filter(t=>!tasks.some(option=>option.id===t.id)).map(t=>({id:t.id,label:t.label,reason:receipt?.status==="completed"?"Delegation already used":"Reserved or completed by another assistant"}))};
}
/** Only the existing campaign transition is allowed to execute a task operation.
 * No financial receipt, direct objective mutation, verification or submission. */
export function transitionDelegation(s:State,a:DelegationAction,dispatch:(a:Action)=>State):State{
 const current=assistantScope(s),p=s.puzzle;
 if(!p||!current||s.status!=="active"||s.balance<=0||a.jobId!==s.activeJobId||a.attempt!==s.attempt||
 a.revision!==current.revision||a.step!==current.step)return s;
 const task=taskOptions(s,a.employeeId).find(t=>t.id===a.taskId);if(!task)return s;
 const key=receiptKey(a.jobId,a.attempt,a.employeeId),old=p.tasks[key];
 const scope:Scope={jobId:a.jobId,attempt:a.attempt,employeeId:a.employeeId,taskId:a.taskId,...current};
 if(a.type==="assignAssistantTask"){
  if(old?.status==="completed"||(old?.taskId===a.taskId&&sameScope(old,scope)))return s;
  return {...s,puzzle:{...p,tasks:{...p.tasks,[key]:{...scope,status:"assigned"}}}};
 }
 if(old?.status!=="assigned"||old.taskId!==a.taskId||!sameScope(old,scope))return s;
 let next=s;
 if(task.kind==="operate")next=dispatch({type:"operate",jobId:a.jobId,attempt:a.attempt,revision:a.revision!,moduleId:"operations",schemaVersion:1,payload:task.operation});
 if(task.kind==="patch")next=dispatch({type:"simulation",jobId:a.jobId,attempt:a.attempt,step:a.step!,action:task.action});
 if(task.kind!=="read"&&next===s)return s;
 if(!next.puzzle||next.status!=="active"||next.attempt!==s.attempt||next.balance!==s.balance)return s;
 return {...next,assistants:next.assistants.map(w=>w.id===a.employeeId?{...w,completedTasks:w.completedTasks+1}:w),
 puzzle:{...next.puzzle,tasks:{...next.puzzle.tasks,[key]:{...scope,status:"completed",finding:task.finding(next)}}}};
}
