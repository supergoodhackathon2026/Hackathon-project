import {accountRecovery} from "./account-recovery";
import {basicConnectivity} from "./basic-connectivity";
import {folderPermissions} from "./folder-permissions";
import {serviceConfiguration} from "./service-configuration";
import {networkOutage} from "./network-outage";
import {appDependency} from "./app-dependency";
import type {SideJob} from "./types";
import {proposedSideVariants} from "./v2-candidates";
export type ScenarioVersion=1|2;
import type {Session,Operation} from "../runtime";
import {validateCatalog} from "../../simulations/system-admin/model";

export const sideJobs:readonly SideJob[]=[accountRecovery,basicConnectivity,folderPermissions,serviceConfiguration,networkOutage,appDependency];
const byId:ReadonlyMap<string,SideJob>=new Map(sideJobs.map(j=>[j.id,j]));
export const sideJobFor=(id:string,version:ScenarioVersion=1):SideJob|undefined=>version===2?proposedSideVariants.get(id)??byId.get(id):byId.get(id);
export const sideScenarios:Record<string,SideJob>=Object.fromEntries(sideJobs.map(j=>[j.id,j]));
export function validateSideDefinitions(){
 if(byId.size!==sideJobs.length)throw Error("Duplicate side job");
 for(const j of [...sideJobs,...proposedSideVariants.values()]){
  if(new Set(j.records.map(r=>r.id)).size!==j.records.length||j.hints.length!==j.proposedHintPrices.length||!j.records.length||!j.documentation.length)throw Error("Invalid side job "+j.id);
  if(j.systemCatalog&&(!validateCatalog(j.systemCatalog)||!j.initialSuspended?.every(id=>j.systemCatalog!.processes.some(p=>p.id===id))))throw Error("Invalid side job process catalog "+j.id);
  for(const [key,f] of Object.entries(j.settings))if(!f.options.includes(f.initial)||new Set(f.options).size!==f.options.length)throw Error("Invalid setting "+key);
  if(new Set(j.assistantTasks.map(t=>t.id)).size!==j.assistantTasks.length)throw Error("Duplicate assistant task");
  if(j.career!=="Intern"&&j.assistantTasks.some(t=>t.employeeIds.includes("kit")))throw Error("Kit supports Intern assignments only");
  for(const t of j.assistantTasks){const op=t.action;if(op.tool==="Evidence vault"&&op.action.type==="collect"){const id=op.action.id;if(j.records.some(r=>r.id===id))continue;}if(op.tool==="Network map"&&op.action.type==="inspect-device"){const id=op.action.id;if(j.topology?.devices.some(d=>d.id===id))continue;}if(op.tool==="Network map"&&op.action.type==="inspect-link"){const id=op.action.id;if(j.topology?.links.some(l=>l.id===id))continue;}throw Error("Invalid supporting operation "+t.id);}
 }
}
/** Accepted transitions only. RD7 applies at most one authoritative charge, never this module. */
export function sideHarm(before:Session,after:Session,op:Operation):readonly {id:string;label:string}[]{
 if(before===after||before.jobId!==after.jobId||before.attempt!==after.attempt||after.revision!==before.revision+1||before.scenarioVersion!==after.scenarioVersion)return [];
 if(op.tool!=="settings"&&op.tool!=="Identity desk"&&op.tool!=="Process manager")return [];
 const j=sideJobFor(before.jobId,before.scenarioVersion);if(!j)return [];
 const old=new Map(j.checks(before.state).map(c=>[c.key,c]));
 return j.checks(after.state).filter(c=>c.protected&&!c.passed&&old.get(c.key)?.passed).map(c=>({id:j.id+"/"+c.key,label:c.label}));
}
/** Pure task lookup; RD7/RD5 must revalidate capability, scope, receipt uniqueness and operation acceptance. */
export function sideAssistantAction(jobId:string,employeeId:string,taskId:string,version:ScenarioVersion=1):Operation|undefined{
 return sideJobFor(jobId,version)?.assistantTasks.find(t=>t.id===taskId&&t.employeeIds.some(id=>id===employeeId))?.action;
}
validateSideDefinitions();
export type {SideJob,Check,AssistantOpportunity} from "./types";
