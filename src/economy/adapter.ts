import { jobs,puzzleJobs, careerRank, type CampaignJobDefinition,type JobDefinition } from "../jobs";
import { COSMETIC_CATALOGUE } from "../office";
import { employees } from "../assistants";
import { companies, validateCompanies } from "../contracts/contracts";
import { pricesFor, priceOfHint, type EconomyPolicy } from "./policy";

function required<T>(values:Readonly<Record<string,T>>,id:string):T {
 if(!Object.prototype.hasOwnProperty.call(values,id))throw Error("Missing economy entry: "+id);
 return values[id];
}
// Keep gameplay content, objectives, tiers and identifiers intact. The historical
// four-hint catalogue is distinct from the three-hint live operations workflow.
export function jobCatalogue(policy:EconomyPolicy,source:readonly CampaignJobDefinition[]=policy.version===3?puzzleJobs:jobs):CampaignJobDefinition[] {
 return source.map(j=>{
  const p=pricesFor(policy,j.id);
  const hintPrices=j.kind==="operations"?p.operationsHints!:p.hints;
  if(j.hints.length!==hintPrices.length)throw Error("Hint catalogue mismatch: "+j.id);
  const base={maxReward:p.reward,partialRate:p.partialRate,failureRate:p.failureRate,hints:j.hints.map((h,i)=>({...h,price:hintPrices[i]}))};
  if(j.kind==="simulation"){
   if(p.patchPenalty===undefined||j.config.hints.length!==p.hints.length)throw Error("Missing patch policy");
   return {...j,...base,config:{...j.config,reward:p.reward,penalty:p.patchPenalty,hints:j.config.hints.map((h,i)=>({...h,cost:p.hints[i]}))}};
  }
  return {...j,...base};
 });
}
export const cosmeticCatalogue=(policy:EconomyPolicy)=>COSMETIC_CATALOGUE.map(c=>({...c,price:required(policy.cosmetics,c.id)}));
export const employeeCatalogue=(policy:EconomyPolicy)=>employees.map(e=>({...e,...required(policy.employees,e.id)}));
export const companyCatalogue=(policy:EconomyPolicy)=>validateCompanies(companies.map(c=>({...c,...required(policy.companies,c.id)})));
export const hintPrice=priceOfHint;
export function assignmentTerms(policy:EconomyPolicy,employeeId:string,j:CampaignJobDefinition){
 const employee=required(policy.employees,employeeId);
 const rank=careerRank(j.career);
 if(rank<0)throw Error("Invalid assignment career");
 return {duration:Math.ceil(employee.seconds*(1+rank)*(policy.difficultyFactors[j.difficulty]??1)),
 reward:Math.round(pricesFor(policy,j.id).reward*policy.assistantRewardFraction)};
}
// Use the same bound data for UI quotation and the authoritative reducer.
// No new ledger, side effects, transaction dispatch or persistence here.
export function economyAdapter(policy:EconomyPolicy){
 const catalogue=jobCatalogue(policy);
 return {policy,startingBalance:policy.startingBalance,jobs:catalogue,
  findJob:(id:string|null)=>catalogue.find(j=>j.id===id),
  cosmetics:cosmeticCatalogue(policy),employees:employeeCatalogue(policy),companies:companyCatalogue(policy),
  hintPrice:(id:string,index:number,operations:boolean)=>priceOfHint(policy,id,index,operations),
  assignmentTerms:(id:string,j:CampaignJobDefinition)=>assignmentTerms(policy,id,j)};
}
