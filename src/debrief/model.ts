import type {Result} from "../game";
import type {ObjectiveResult} from "../simulations/contract";

export type DebriefAction = {step:number;attempt:number;description:string};
export type DebriefMistake = {title:string;detail:string;status:"recovered"|"unresolved"|"prevented";attempt:number};
export type DebriefService = {label:string;status:"passed"|"unresolved";detail:string};
export type DebriefHistory = Readonly<{
 jobId:string;resultKey:string;attempt:number;mode:"operations-v1"|"patching"|"legacy";
 actions:readonly DebriefAction[];
 mistakes:readonly DebriefMistake[];
 services:readonly DebriefService[];
 hintCount:number;hintCharges:readonly {label:string;amount:number}[];
 harmCharges?:readonly {label:string;amount:number}[];
 patch?:{inspected:number;verified:number;installed:readonly string[];rejected:number};
 legacy?:{findings:number;citations:number};
}>;
export type DebriefProps = {
 job:{id:string;title:string;company:string};
 result:Result;
 /** Optional read-only report-specific data. Never supply current state from another job. */
 history?:DebriefHistory;
};
/** The report owns all achieved flags and earned points. No local evaluation. */
export function reportObjectives(result:Result):readonly ObjectiveResult[]|undefined {
 return result.serviceReport?.objectives;
}
const serviceLabels:Readonly<Record<string,readonly string[]>>={
 "nd-014":["Verified devices retain access"],
 "network-021":["Staff inventory probe delivered","Visitor web probe delivered"],
 "personal-033":["Verified devices retain access","Approved calendar sync works"],
 "breach-047":["Dispatch routing remains available"],
 "university-061":["Institutional backup available","Exams available"],
 "ai-073":["Approved drafting and indexing available"]
};
export function servicesFromReport(jobId:string,result:Result):DebriefService[]{
 const revisedServices:Readonly<Record<string,readonly string[]>>={"side-basic-connectivity":["Label workstation can print","Packing desk can print"],"side-network-outage":["Remote appointment request and reply complete","Central reception remains available"],"side-app-dependency":["Collections lookup remains available","Image index available with read access","Condition report generation restored","Access audit remains available"]};
 const labels=(result.scenarioVersion===2?revisedServices[jobId]:undefined)??serviceLabels[jobId]??[];
 return (reportObjectives(result)??[]).filter(o=>labels.includes(o.feedback)).map(o=>({
  label:o.feedback,status:o.achieved?"passed":"unresolved",
  detail:o.achieved?"The submitted service check passed.":"The submitted service check was unresolved; availability was not confirmed."
 }));
}
/** Prefer the filed result over any intermediate or current check state. */
export function scoreExplanation(result:Result,mode?:DebriefHistory["mode"]):string {
 if(result.serviceReport)return result.tier==="Failed"
  ?"One or more mandatory service checks remained unresolved. The existing runtime caps a failed operations report at 59; the filed score is shown above."
  :"The existing runtime evaluated the submitted service checks. All mandatory checks must pass for an accepted operations report.";
 if(mode==="patching")return "The patching simulation scores verified secure devices and recorded rejected deployments. The filed score and settlement are shown without recalculation.";
 if(mode==="legacy")return "Historical investigations scored submitted findings and evidence citations under the original assignment rules.";
 return "The filed score is authoritative. Detailed scoring evidence is unavailable for this report.";
}

/** Bind optional history to the exact filed result, not merely its job ID. */
export const reportKey=(r:Result):string=>JSON.stringify([r.score,r.tier,r.delta,r.reputation,r.contract??null,r.serviceReport??null,...(r.attemptMode?[r.attemptMode,r.attemptId]:[]),...(r.scenarioVersion===2?[2]:[])]);
