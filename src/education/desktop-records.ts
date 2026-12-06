import type {IdentityConfig} from "../simulations/identity/model";
import type {EvidenceRecord} from "../simulations/incident-response/evidence";
import type {JobConfig} from "../simulations/patching/model";
export type OwnerNote=Readonly<{id:string;label:string;text:string;required:boolean}>;
export type OriginalRecord=Readonly<{id:string;title:string;kind:string;source:string;time?:string;detail:string;path?:string;metadata?:Readonly<Record<string,string>>}>;
/** Explicit scenario/account associations, not inferred from answers, selected tool or state.
 * Both accounts are needed to distinguish legitimate access from reported exposure. */
export const requiredOwnerNotes:Readonly<Record<string,readonly string[]>>={
 "nd-014":["owner","support"],"personal-033":["owner","support"],"side-account-recovery":["clerk","supervisor"],
 "network-021":[],"breach-047":[],"patching-052":[],"university-061":[],"ai-073":[],
 "side-basic-connectivity":[],"side-folder-permissions":[],"side-service-configuration":[],"side-network-outage":[],"side-app-dependency":[]
};
export function isRequiredOwnerNote(jobId:string,accountId:string){return (requiredOwnerNotes[jobId]??[]).includes(accountId)}
export function ownerNotesFor(jobId:string,identity?:IdentityConfig):readonly OwnerNote[]{
 return (identity?.accounts??[]).map(a=>({id:a.id,label:a.label,text:a.notes,required:isRequiredOwnerNote(jobId,a.id)}));
}
/** Preserve original ordering and content. No collected/preserved state or action callback.
 * Account notes and authentication events are already visible client-facing information.
 * Never serialize initial flags, approval booleans, expected settings or hints. */
export function originalRecordsFor(records:readonly EvidenceRecord[],identity?:IdentityConfig):readonly OriginalRecord[]{
 const originals=records.map(r=>({...r,id:"evidence/"+r.id,kind:r.kind==="file"?"File":"Event log",metadata:{"Record ID":r.id,...r.metadata}}));
 return [...originals,...(identity?.logs??[]).map(log=>({id:"identity/"+log.id,title:"Authentication log · "+log.device,kind:"Authentication event",source:"Identity desk",time:log.time,detail:log.detail,metadata:{"Record ID":log.id,Account:identity!.accounts.find(a=>a.id===log.accountId)?.label??log.accountId,Device:log.device,Outcome:log.outcome,Session:log.sessionId??"No session"}}))];
}
/** Initial inventory is already visible in the maintenance tool. Advisories/release
 * details remain behind actual inspection, preserving the original puzzle workflow. */
export function patchInventoryRecords(config:JobConfig):readonly OriginalRecord[]{
 return config.devices.map(d=>({id:"inventory/"+d.id,title:d.name,kind:"Inventory record",source:"Device inventory",detail:"Software: "+d.software+". Original version: "+d.version+". Inspect this device in Security patching for its advisory and releases."}));
}
export type RecordExpansion=Readonly<{scope:string;ids:readonly string[]}>;
export function expandedFor(state:RecordExpansion,scope:string,records:readonly OriginalRecord[]):readonly string[]{
 return state.scope===scope?records.filter(r=>state.ids.includes(r.id)).map(r=>r.id):[];
}
export type ExpansionAction={type:"all"|"none"}|{type:"toggle";id:string;open:boolean};
export function changeExpansion(state:RecordExpansion,scope:string,records:readonly OriginalRecord[],action:ExpansionAction):RecordExpansion{
 const ids=new Set(expandedFor(state,scope,records));
 if(action.type==="all")return {scope,ids:records.map(r=>r.id)};
 if(action.type==="none")return {scope,ids:[]};
 if(action.type==="toggle"&&records.some(r=>r.id===action.id)){if(action.open)ids.add(action.id);else ids.delete(action.id)}
 return {scope,ids:records.filter(r=>ids.has(r.id)).map(r=>r.id)};
}
