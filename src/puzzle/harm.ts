import {sideJobFor,sideHarm} from "../operations/side-jobs";
import {inspect,type Session,type Operation} from "../operations/runtime";
import {identityConfig} from "../operations/scenarios";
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
 if(sideJobFor(before.jobId))return sideHarm(before,after,operation).map(h=>h.label);
 const afterChecks=new Map(inspect(after).objectives.map(o=>[o.id,o.achieved]));
 const affected=inspect(before).objectives.filter(o=>legitimateServiceChecks.has(o.feedback)&&o.achieved&&afterChecks.get(o.id)===false).map(o=>o.feedback);
 if(operation.tool==="Identity desk"&&before.state.identity&&after.state.identity){
  // Account disabling is an actual availability loss even if a device was already disconnected.
  const config=identityConfig(before.jobId);
  for(const a of before.state.identity.accounts){
   if(a.enabled&&after.state.identity.accounts.some(n=>n.id===a.id&&!n.enabled)&&config.sessions.some(x=>x.accountId===a.id&&x.ownerApproved))
    affected.push("Required account disabled: "+a.id);
  }
 }
 return [...new Set(affected)];
}
