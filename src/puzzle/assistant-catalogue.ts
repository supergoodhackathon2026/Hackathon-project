import type {State} from "../game";
import {perform,type Operation} from "../operations/runtime";
import type {Action as PatchAction} from "../simulations/patching/model";
import {evidenceFor,automationCatalog,scenarios} from "../operations/scenarios";
import {processStatuses} from "../simulations/system-admin/model";
import {findJob} from "../jobs";

export const capabilityProfiles={
 kit:{level:"Entry-level support",skills:["Authentication records","Basic account maintenance","Device and connectivity inspection"],tradeoff:"Lower cost; introductory assignments only."},
 dev:{level:"Intermediate technician",skills:["Identity and permission review","Network and evidence review","Patch inspection","Advanced dependency and service analysis"],tradeoff:"Broader supporting work, including advanced assignments; not a substitute for player verification."},
} as const;
export type EmployeeId=keyof typeof capabilityProfiles;
export const assistantProfile=(id:string)=>Object.hasOwn(capabilityProfiles,id)?capabilityProfiles[id as EmployeeId]:undefined;
export type TaskDetails={description:string;eligibility:string;completion:string;risk:string};
export type AdditionalTask={id:string;label:string;capability:string}&(
 {kind:"read";finding:(s:State)=>string}|
 {kind:"operate";operation:Operation;finding:(s:State)=>string}|
 {kind:"patch";action:PatchAction;finding:(s:State)=>string}
);
const descriptions:Record<string,TaskDetails>={
 "review-auth-inventory":{description:"Review the sign-in inventory and current active-session count.",eligibility:"Identity desk available; supported career level.",completion:"Record counts from the current fictional identity state.",risk:"Read-only snapshot; a later change may make it outdated."},
 "rotate-exposed-credential":{description:"Perform a single approved rotation of the exposed planner credential.",eligibility:"Kit; Northline assignment; exposed credential on enabled account.",completion:"The ordinary identity action accepts the rotation and exposure is cleared.",risk:"Does not revoke sessions or repair recovery. Player must inspect and verify."},
 "review-network-boundary":{description:"Compare current guest segmentation and service rules.",eligibility:"Active Cedar Grove network assignment.",completion:"Report the current configured selectors, not an executed probe.",risk:"Read-only; configuration is not proof of connectivity."},
 "review-mail-grants":{description:"Compare current mailbox authentication and application scopes.",eligibility:"Dev; active personal mailbox assignment.",completion:"Record the live authentication and grant selectors.",risk:"Read-only; no grant is changed."},
 "review-transfer-receipts":{description:"Review recorded transfer evidence and preservation status.",eligibility:"Dev; active breach or university assignment.",completion:"List actual transfer-related case records and preserved state.",risk:"Does not establish causation or add evidence to the timeline."},
 "review-service-policy":{description:"Inspect configured service and transfer controls.",eligibility:"Dev; active breach or university assignment.",completion:"Record actual service settings with their stable configuration keys.",risk:"Configured status is not a final service verification."},
 "review-patch-inventory":{description:"Compare installed versions against device inspection status.",eligibility:"Dev; active patch rollout.",completion:"Report installed versions and which devices have been inspected.",risk:"No deployment or verification performed."},
 "review-process-inventory":{description:"Review the process inventory and suspension count.",eligibility:"Dev; active automation assignment.",completion:"Record the catalog size and explicit suspension count.",risk:"Does not establish effective dependency status."},
 "review-dependency-health":{description:"Inspect effective process status and dependencies.",eligibility:"Dev; active automation assignment.",completion:"Record actual reducer-derived running, blocked or suspended states.",risk:"Read-only forecast of modeled service availability, not final verification."},
 "review-delivery-policy":{description:"Inspect current outbound grant, approval and queue configuration.",eligibility:"Dev; active automation assignment.",completion:"Record the current settings without changing them.",risk:"Policy selectors alone do not prove an operation succeeded or failed."},
 "review-evidence-index":{description:"Review original incident inventory and preserved record count.",eligibility:"Dev; active breach or campus assignment.",completion:"Record counts from the case and current evidence notebook.",risk:"Does not preserve or verify any evidence."},
};
export function taskDetails(id:string):TaskDetails{
 return descriptions[id]??(id.startsWith("inspect-")?{description:"Perform one supported inspection using the existing simulation tool.",eligibility:"Applicable device or link has not been inspected; assistant has required skill.",completion:"The ordinary inspection is accepted and its result recorded.",risk:"Inspection may require rechecking the final verification; no remediation is performed."}:{description:"Review the selected supporting task.",eligibility:"Authoritative eligibility required.",completion:"Accepted simulation action or recorded finding.",risk:"Player verification and submission remain required."});
}
/** Additional IDs only. Existing preview task IDs and finding strings remain immutable. */
export function additionalTasks(s:State,employeeId:string):AdditionalTask[]{
 const id=s.activeJobId,session=s.operations,job=findJob(id??""),out:AdditionalTask[]=[];
 if(!id||!job||!assistantProfile(employeeId))return out;
 const read=(id:string,label:string,capability:string,finding:(s:State)=>string)=>out.push({id,label,capability,kind:"read",finding});
 if(id==="nd-014"&&employeeId==="kit"&&session?.state.identity?.accounts.some(a=>a.id==="owner"&&a.enabled&&a.credentialExposed)){
  out.push({id:"rotate-exposed-credential",label:"Rotate exposed planner credential",capability:"Basic account maintenance",kind:"operate",
   operation:{tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}},
   finding:state=>"Planner credential exposure: "+(state.operations!.state.identity!.accounts.find(a=>a.id==="owner")!.credentialExposed?"still exposed":"cleared")+". Existing sessions and recovery remain separate checks."});
 }
 if(id==="network-021"&&session)read("review-network-boundary","Review network boundary configuration","Connectivity review",state=>{
  const p=state.operations!.state.settings;return "Configured access port: "+p.vlan+"; guest inventory: "+p.guest+"; staff inventory: "+p.staff+"; public web: "+p.web+". Use connectivity diagnostics to check effective reachability.";
 });
 if(employeeId!=="dev")return out;
 if(id==="personal-033"&&session)read("review-mail-grants","Review mailbox and app scopes","Permission review",state=>{
  const p=state.operations!.state.settings;return "Mailbox authentication: "+p.mfa+"; DocSort Demo: "+p.grant+"; Calendar Desk: "+p.calendar+". Compare each with the client-approved workload.";
 });
 if(session&&(id==="breach-047"||id==="university-061")){
  read("review-transfer-receipts","Review transfer-related evidence","Evidence review",state=>{
   const records=evidenceFor(id).filter(r=>/transfer|export|receipt/i.test(r.title));
   const preserved=new Set(state.operations!.state.evidence.preserved.map(r=>r.id));
   return records.map(r=>r.id+" "+r.time+" "+r.title+" ("+(preserved.has(r.id)?"preserved":"not preserved")+")").join("; ")||"No transfer-titled records in the available inventory.";
  });
  read("review-service-policy","Review configured service controls","Service review",state=>Object.entries(state.operations!.state.settings).map(([k,v])=>k+": "+v).join("; ")+". Configuration snapshot only.");
 }
 if(id==="patching-052"&&job.kind==="simulation"&&s.simulation)read("review-patch-inventory","Compare fleet versions","Patch inspection",state=>job.config.devices.map(d=>d.name+": "+(d.patches.find(p=>p.id===state.simulation!.installed[d.id])?.version??d.version)+" ("+(state.simulation!.inspected.includes(d.id)?"inspected":"not inspected")+")").join("; ")+". No deployment or verification performed.");
 if(id==="ai-073"&&session){
  read("review-dependency-health","Review effective dependency status","Advanced service analysis",state=>{
   const statuses=processStatuses(automationCatalog,state.operations!.state.system);
   return automationCatalog.processes.map(p=>p.name+": "+statuses[p.id]+(p.requires.length?" (requires "+p.requires.map(k=>automationCatalog.processes.find(d=>d.id===k)?.name??k).join(", ")+")":"")).join("; ")+". Modeled status at completion only.";
  });
  read("review-delivery-policy","Review outbound configuration","Advanced policy review",state=>{const p=state.operations!.state.settings;return "External grant: "+p.grant+"; delivery policy: "+p.policy+"; queue: "+p.queue+". No outbound action executed.";});
 }
 return out;
}

/** Structural adapter for RD4's published AssistantOpportunity shape.
 * RD7 must supply the registered active job's authored opportunities, never arbitrary UI payloads.
 * Only supporting collection/inspection is accepted; do not offer verify, submit or config changes.
 */
export type SupportingOpportunity=Readonly<{id:string;employeeIds:readonly ("kit"|"dev")[];label:string;action:Operation}>;
export function adaptRegisteredSupportingTasks(s:State,employeeId:string,opportunities:readonly SupportingOpportunity[]):AdditionalTask[]{
 const session=s.operations,id=s.activeJobId;
 if(!id||!session||session.jobId!==id||!Object.hasOwn(scenarios,id)||!findJob(id)||!assistantProfile(employeeId))return [];
 const tasks:AdditionalTask[]=[];
 for(const opportunity of opportunities){
  if(!opportunity.employeeIds.some(e=>e===employeeId))continue;
  const op=opportunity.action;
  if(op.tool==="Evidence vault"&&op.action.type==="collect"){
   const recordId=op.action.id,record=evidenceFor(id).find(r=>r.id===recordId);
   if(!record||session.state.evidence.collected.includes(recordId)||perform(session,op)===session)continue;
   tasks.push({id:opportunity.id,label:opportunity.label,capability:"Evidence collection",kind:"operate",operation:op,
    finding:state=>state.operations!.state.evidence.collected.includes(recordId)?"Collected "+record.id+" · "+record.title+" ("+record.time+"). Preservation and interpretation remain with the player.":"Collection not present in resulting state."});
  }else if(op.tool==="Network map"&&(op.action.type==="inspect-device"||op.action.type==="inspect-link")){
   const target=op.action.id,isDevice=op.action.type==="inspect-device";
   const inspected=isDevice?session.state.network.inspectedDevices:session.state.network.inspectedLinks;
   if(inspected.includes(target)||perform(session,op)===session)continue;
   tasks.push({id:opportunity.id,label:opportunity.label,capability:"Network inspection",kind:"operate",operation:op,
    finding:state=>(isDevice?state.operations!.state.network.inspectedDevices:state.operations!.state.network.inspectedLinks).includes(target)?"Inspection accepted for "+target+". Review the current topology and verify the service.":"Inspection not present in resulting state."});
  }
 }
 return tasks;
}
