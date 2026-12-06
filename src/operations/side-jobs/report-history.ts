import {begin,perform,automaticReport,inspect,type Operation,type Session} from "../runtime";
import type {AutomaticReport} from "../../simulations/contract";
import {sideJobFor,sideHarm} from "./index";
export type SideReportHistory=Readonly<{jobId:string;attempt:number;scenarioVersion?:1|2;operations:readonly Operation[]}>;
/** Read-only explanation of a filed result. Only accept the exact attempt's accepted operations. */
export function sideReportReview(jobId:string,report:AutomaticReport,history?:SideReportHistory,version:1|2=history?.scenarioVersion??1){
 const job=sideJobFor(jobId,version);if(!job)return null;
 const initial=begin(jobId,1,version),checks=job.checks(initial.state);
 const filed=new Map(report.objectives.map(o=>[o.id,o]));
 const corrected=checks.filter(c=>!c.passed&&filed.get(jobId+"/"+c.key)?.achieved).map(c=>c.label);
 const protectedPassing=checks.filter(c=>c.protected&&filed.get(jobId+"/"+c.key)?.achieved).map(c=>c.label);
 let recovered:string[]|null=null;
 if(history&&history.jobId===jobId&&(history.scenarioVersion??1)===version&&Number.isSafeInteger(history.attempt)&&history.attempt>0){
  try{
   let session:Session=begin(jobId,history.attempt,version);const harmed=new Map<string,string>();
   let valid=true;
   for(const op of history.operations){const next=perform(session,op);if(next===session){valid=false;break;}for(const h of sideHarm(session,next,op))harmed.set(h.id,h.label);session=next;}
   if(valid&&inspect(session).readyToSubmit&&JSON.stringify(automaticReport(session))===JSON.stringify(report))recovered=[...harmed].filter(([id])=>filed.get(id)?.achieved).map(([,label])=>label);
  }catch{/* Missing or incompatible historical details remain unavailable. */}
 }
 return {corrected,protectedPassing,recovered};
}
