import type {Session,Operation} from "../runtime";
import type {Scenario,Setting} from "../scenarios";
import type {IdentityConfig} from "../../simulations/identity/model";
import type {NetworkTopology} from "../../simulations/network/topology";
import type {SystemCatalog} from "../../simulations/system-admin/model";
import type {EvidenceRecord} from "../../simulations/incident-response/evidence";
import type {Career} from "../../jobs";
import type {ClientBriefing} from "../clientBriefings";
import type {Probe} from "../../simulations/network/connectivity";

export type Check = {key:string;label:string;passed:boolean;signature:string;protected:boolean};
export const check=(key:string,label:string,passed:boolean,protectedService:boolean,...values:unknown[]):Check=>({key,label,passed,protected:protectedService,signature:JSON.stringify(values)});
export const setting=(label:string,options:string[],initial:string,description:string):Setting=>({label,options,initial,description});
export const log=(id:string,time:string,source:string,title:string,detail:string):EvidenceRecord=>({id,time,source,title,detail,kind:"log"});
export type AssistantOpportunity={id:string;employeeIds:readonly ("kit"|"dev")[];label:string;action:Operation};
export type SideJob = Scenario & {
 id:string;title:string;company:string;career:Career;group:string;difficulty:string;
 ticket:ClientBriefing;records:EvidenceRecord[];concepts:string[];documentation:readonly {title:string;text:string}[];
 identity?:IdentityConfig;topology?:NetworkTopology;systemCatalog?:SystemCatalog;initialSuspended?:readonly string[];
 checks:(s:Session["state"])=>Check[];
 probes?:(s:Session["state"])=>Probe[];
 assistantTasks:readonly AssistantOpportunity[];
 /** proposals only; RD7 determines actual economy */
 proposedReward:number;proposedHintPrices:readonly number[];
 lessons:readonly string[];
};
export const preserved=(s:Session["state"],id:string)=>s.evidence.preserved.some(r=>r.id===id);
export const inspected=(s:Session["state"],id:string)=>s.network.inspectedDevices.includes(id);
