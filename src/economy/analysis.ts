// Analytical test harness, NOT a runtime economy or persistence engine.
import { careerFor, careerRank } from "../jobs";
import { DEFAULT_EQUIPPED } from "../office";
import { generateOffers, initialContracts, calculateReward, type ContractContext } from "../contracts/contracts";
import { economyAdapter } from "./adapter";
import type { EconomyPolicy } from "./policy";

export type Scenario = {
 minutes:20|30|40; premium?:boolean; hints?:"ordinary"|"all"; failures?:Readonly<Record<number,number>>;
 hires?:readonly {afterJobs:number;id:"kit"|"dev"}[];
 cosmetics?:readonly {afterJobs:number;id:string}[];
 // Time allocation for each job, including any failed attempts: fixed analytical assumption.
};
type Worker={id:"kit"|"dev";completed:number;earned:number;hiredAt:number;firstAssignedAt?:number;breakEvenAt?:number;task?:{end:number;reward:number}};
export function simulate(policy:EconomyPolicy,scenario:Scenario){
 const a=economyAdapter(policy), completed:string[]=[], workers:Worker[]=[];
 const owned=new Set<string>(Object.values(DEFAULT_EQUIPPED));
 let balance=a.startingBalance, reputation=0, now=0, workSeconds=0, earned=0, income=0, hintSpend=0, failedSpend=0, hireSpend=0, cosmeticSpend=0, skipped=0, attempt=0;
 let stopped=false;
 const history:{afterJobs:number;balance:number;income:number;career:string;workerTasks:number[]}[]=[];
 function spend(amount:number):boolean {
  if(balance<=0||amount>balance)return false;
  balance-=amount;if(balance===0)stopped=true;return true;
 }
 function assign(w:Worker,at:number){
  const e=a.employees.find(e=>e.id===w.id)!;
  const options=a.jobs.filter(j=>completed.includes(j.id)&&careerRank(j.career)<careerRank(careerFor(completed))&&careerRank(j.career)<=e.maxJobRank);
  if(!options.length){w.task=undefined;return;}
  const j=options[w.completed%options.length],terms=a.assignmentTerms(w.id,j);
  w.firstAssignedAt??=at;
  w.task={end:at+terms.duration,reward:terms.reward};
 }
 function advance(to:number){
  // Equivalent to accepted active work-clock intervals, with no time when all
  // workers are idle. Each assignment freezes reward/duration at dispatch.
  if(stopped)return;
  if(workers.some(w=>w.task))workSeconds+=to-now;
  for(const w of workers)while(w.task&&w.task.end<=to){
   const end=w.task.end;
   balance+=w.task.reward;income+=w.task.reward;w.earned+=w.task.reward;w.completed++;
   if(w.earned>=policy.employees[w.id].cost)w.breakEvenAt??=end;
   assign(w,end);
  }
  now=to;
 }
 function shop(afterJobs:number){
  for(const h of scenario.hires??[])if(h.afterJobs===afterJobs&&!stopped){
   const employee=a.employees.find(e=>e.id===h.id)!;
   if(workers.some(w=>w.id===h.id)||!spend(employee.cost)){skipped++;continue;}
   hireSpend+=employee.cost;const w:Worker={id:h.id,completed:0,earned:0,hiredAt:now};workers.push(w);if(!stopped)assign(w,now);
  }
  for(const c of scenario.cosmetics??[])if(c.afterJobs===afterJobs&&!stopped){
   const item=a.cosmetics.find(x=>x.id===c.id);if(!item)throw Error("Unknown cosmetic");
   if(owned.has(c.id)||!spend(item.price)){skipped++;continue;}
   owned.add(c.id);cosmeticSpend+=item.price;
  }
 }
 function snapshot(){history.push({afterJobs:completed.length,balance,income,career:careerFor(completed),workerTasks:workers.map(w=>w.completed)})}
 shop(0);snapshot();
 const weights=[2,3,3,4,3,5,5];let cumulative=0;
 for(const [i,j] of a.jobs.entries()){
  if(stopped)break;
  const context:ContractContext={career:careerFor(completed),reputation,balance,completed,status:"available",result:null,activeJobId:null,attempt};
  const offers=generateOffers(context,initialContracts(),a.jobs,a.companies).filter(o=>o.jobId===j.id);
  const selected=scenario.premium?offers.reduce((best,o)=>o.maxReward>best.maxReward?o:best):undefined;
  const accepted=selected?{termsVersion:1 as const,offerId:selected.id,jobId:j.id,companyId:selected.companyId,companyName:selected.companyName,maxReward:selected.maxReward,reputationAtAcceptance:reputation,initialAttempt:attempt+1}:null;
  const start=now;cumulative+=weights[i];const end=Math.round(scenario.minutes*60*cumulative/25);
  // Spend procedural hints once, at job start, even if retries are needed.
  const count=scenario.hints==="all"?(j.kind==="simulation"?4:3):scenario.hints==="ordinary"?(i===2||i===5?2:1):0;
  for(let h=0;h<count&&!stopped;h++){
   const amount=a.hintPrice(j.id,h,j.kind==="investigation");
   if(!spend(amount)){skipped++;break;}hintSpend+=amount;
  }
  const failures=scenario.failures?.[i]??0;
  for(let f=0;f<failures&&!stopped;f++){
   advance(start+Math.floor((end-start)*(f+1)/(failures+1)));
   const amount=Math.min(balance,-calculateReward(j,accepted,0,"Failed"));
   spend(amount);failedSpend+=amount;reputation=Math.max(0,reputation-4);attempt++;
  }
  if(stopped)break;
  advance(end);
  const payout=calculateReward(j,accepted,100,"Exceptional",j.kind==="simulation"?{kind:"patching",mistakes:0,penalty:j.config.penalty}:undefined);
  earned+=payout;balance+=payout;attempt++;completed.push(j.id);reputation=Math.min(100,reputation+8);
  for(const w of workers)if(!w.task)assign(w,now);
  shop(completed.length);snapshot();
 }
 return {balance,earned,income,hintSpend,failedSpend,hireSpend,cosmeticSpend,skipped,workSeconds,completed:completed.length,bankrupt:stopped,owned:owned.size,history,workers:workers.map(({task,...w})=>({...w,net:w.earned-policy.employees[w.id].cost}))};
}
export const scenarios:Readonly<Record<string,Omit<Scenario,"minutes">>>={
 perfect:{},
 ordinary:{hints:"ordinary"},
 failures:{hints:"ordinary",failures:{1:2,3:1}},
 earlyKit:{hires:[{afterJobs:0,id:"kit"}]},
 both:{hires:[{afterJobs:0,id:"kit"},{afterJobs:2,id:"dev"}]},
 lateDev:{hires:[{afterJobs:5,id:"dev"}]},
 cosmetics:{cosmetics:[{afterJobs:0,id:"decor-books"},{afterJobs:1,id:"decor-lamp"},{afterJobs:2,id:"wall-sage"},{afterJobs:3,id:"monitor-ultrawide"},{afterJobs:5,id:"chair-leather"},{afterJobs:7,id:"desk-white"}]},
 premium:{premium:true},
 premiumBoth:{premium:true,hires:[{afterJobs:0,id:"kit"},{afterJobs:2,id:"dev"}],hints:"ordinary"}
};
