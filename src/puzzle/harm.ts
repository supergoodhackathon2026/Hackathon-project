import {sideJobFor,sideHarm} from "../operations/side-jobs";
import {inspect,type Session,type Operation} from "../operations/runtime";
import {identityConfig,scenarioFor,systemCatalogFor} from "../operations/scenarios";
import {processStatuses} from "../simulations/system-admin/model";
import type {Career} from "../jobs";
/** A single receipt per accepted harmful transition, even if multiple services are affected. */
export const harmCost:Readonly<Record<Career,number>>=Object.freeze({"Intern":15,"Junior":25,"Senior Analyst":40});
const legitimateServiceChecks=new Set([
 "Verified devices retain access","Owner controls account recovery","Approved calendar sync works",
 "Staff inventory probe delivered","Visitor web probe delivered","Dispatch routing remains available",
 "Institutional backup available","Exams available","Approved drafting and indexing available",
]);
export function operationHarm(before:Session,after:Session,operation:Operation):string[]{
 if(before===after||before.jobId!==after.jobId||after.revision!==before.revision+1||
  operation.tool==="verify"||operation.tool==="Network map"||operation.tool==="Evidence vault"||operation.tool==="timeline")return [];
 if(sideJobFor(before.jobId,before.scenarioVersion))return sideHarm(before,after,operation).map(h=>h.label);
 const afterChecks=new Map(inspect(after).objectives.map(o=>[o.id,o.achieved]));
 const affected=inspect(before).objectives.filter(o=>legitimateServiceChecks.has(o.feedback)&&o.achieved&&afterChecks.get(o.id)===false).map(o=>o.feedback);
 if(operation.tool==="Identity desk"&&before.state.identity&&after.state.identity){
  // Account disabling is an actual availability loss even if a device was already disconnected.
  const config=identityConfig(before.jobId,before.scenarioVersion);
  for(const a of before.state.identity.accounts){
   if(a.enabled&&after.state.identity.accounts.some(n=>n.id===a.id&&!n.enabled)&&config.sessions.some(x=>x.accountId===a.id&&x.ownerApproved))
    affected.push("Required account disabled: "+a.id);
  }
 }
 return [...new Set(affected)];
}

/** Economy v4 only. Loss of previously satisfied authored security/service
 * objectives is actionable; evidence reading and timeline reconstruction are not.
 * The historical detector above is intentionally immutable for v4 save replay. */
const securityChecks=new Set([
 "Unrecognized device has no access","Exposed credential rotated","Mailbox requires strong authentication",
 "Retired app has no grant","Guests use a separate segment","Guest inventory probe blocked",
 "Compromised endpoint isolated","Unauthorized session revoked","External transfer blocked",
 "Unsafe outbound process suspended","External delivery permission removed","Human approval required","Unapproved queue contained"
]);
export function describeOperation(session:Session,op:Operation):string{
 if(op.tool==="settings")return (scenarioFor(session.jobId,session.scenarioVersion).settings[op.key]?.label??op.key)+": "+session.state.settings[op.key]+" → "+op.value;
 if(op.tool==="Identity desk"){const a=op.action,c=identityConfig(session.jobId,session.scenarioVersion);
  if("accountId" in a)return a.type+" · "+(c.accounts.find(x=>x.id===a.accountId)?.label??a.accountId);
  return a.type+" · "+(c.sessions.find(x=>x.id===a.sessionId)?.device??a.sessionId);
 }
 if(op.tool==="Process manager")return op.action.type+" · "+(systemCatalogFor(session.jobId,session.scenarioVersion).processes.find(x=>x.id===op.action.processId)?.name??op.action.processId);
 return op.tool;
}
export function helpDeskHarm(before:Session,after:Session,op:Operation):string[]{
 if(before===after||before.jobId!==after.jobId||before.attempt!==after.attempt||after.revision!==before.revision+1||
  !["settings","Identity desk","Process manager"].includes(op.tool))return [];
 const affected:string[]=[];
 const id=before.jobId;
 if(before.state.identity&&after.state.identity){
  const config=identityConfig(id,before.scenarioVersion),old=before.state.identity,next=after.state.identity;
  for(const a of config.accounts){
   const x=old.accounts.find(n=>n.id===a.id)!,y=next.accounts.find(n=>n.id===a.id)!;
   if(x.enabled&&!y.enabled&&config.sessions.some(n=>n.accountId===a.id&&n.ownerApproved))affected.push(a.label+": account disabled; authorized access interrupted.");
   if(a.recoveryOptions.some(r=>r.id===x.recoveryId&&r.ownerApproved)&&!a.recoveryOptions.some(r=>r.id===y.recoveryId&&r.ownerApproved))affected.push(a.label+": recovery changed to an unapproved destination.");
   if(x.mfa!=="off"&&y.mfa==="off")affected.push(a.label+": strong authentication disabled.");
  }
  for(const d of config.sessions){
   const x=old.sessions.find(n=>n.id===d.id)!,y=next.sessions.find(n=>n.id===d.id)!;
   if(d.ownerApproved&&x.active&&!y.active)affected.push(d.device+": authorized session interrupted.");
   if(!d.ownerApproved&&!x.active&&y.active)affected.push(d.device+": unauthorized session reopened.");
  }
 }
 const side=sideJobFor(id,before.scenarioVersion),old=new Map(inspect(before).objectives.map(o=>[o.id,o.achieved]));
 if(side){
  const prior=new Map(side.checks(before.state).map(c=>[c.key,c.passed]));
  for(const check of side.checks(after.state))if(check.protected&&!check.passed&&prior.get(check.key))
   affected.push(check.label+": required condition no longer satisfied.");
 }else{
  for(const check of inspect(after).objectives)if(!check.achieved&&old.get(check.id)&&(legitimateServiceChecks.has(check.feedback)||securityChecks.has(check.feedback)))
   affected.push(check.feedback+": required condition no longer satisfied.");
 }
 if(op.tool==="settings"&&id==="personal-033"&&op.key==="calendar"&&before.state.settings.calendar!=="Full mailbox"&&after.state.settings.calendar==="Full mailbox")
  affected.push("Calendar Desk: excessive mailbox access granted.");
 if(op.tool==="Process manager"){
  const catalog=systemCatalogFor(id,before.scenarioVersion),prior=processStatuses(catalog,before.state.system),next=processStatuses(catalog,after.state.system);
  // Only named dependencies actually lost; do not infer service outage from a process name.
  if(affected.length)for(const p of catalog.processes)if(prior[p.id]==="running"&&next[p.id]!=="running")affected.push(p.name+": changed from running to "+next[p.id]+".");
 }
 return [...new Set(affected)];
}
