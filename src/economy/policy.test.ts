import {describe,it,expect} from "vitest";
import {jobs,validateJobs,careerFor} from "../jobs";
import {COSMETIC_CATALOGUE,DEFAULT_EQUIPPED} from "../office";
import {employees,rewardFraction} from "../assistants";
import {companies,calculateReward,generateOffers,initialContracts,transitionContracts,type ContractContext} from "../contracts/contracts";
import {scenarios as operations} from "../operations/scenarios";
import {historicalPolicy as old,revisedPolicy as next,policyForEnvelope,policyFor,priceOfHint,jobIds} from "./policy";
import {economyAdapter,assignmentTerms} from "./adapter";
import {simulate,scenarios} from "./analysis";

describe("versioned economy",()=>{
 it("matches every baseline price and terms exactly, including three-step live hints",()=>{
  const a=economyAdapter(old);
  expect(a.jobs).toEqual(jobs);expect(a.cosmetics).toEqual(COSMETIC_CATALOGUE);
  expect(a.employees).toEqual(employees);expect(a.companies).toEqual(companies);
  expect(old.assistantRewardFraction).toBe(rewardFraction);
  for(const j of jobs)if(operations[j.id])expect(operations[j.id].hints.map((_,i)=>priceOfHint(old,j.id,i,true))).toEqual(j.hints.slice(0,3).map(h=>h.price));
  expect(policyForEnvelope({version:1})).toBe(old);expect(policyForEnvelope({version:2})).toBe(old);
  expect(policyForEnvelope({version:2,economyVersion:1})).toBe(old);
  expect(policyForEnvelope({version:3,economyVersion:2})).toBe(next);
  for(const e of [{version:2,economyVersion:2},{version:3},{version:3,economyVersion:99},null])expect(()=>policyForEnvelope(e)).toThrow();
  expect(()=>policyFor(99)).toThrow();expect(Object.isFrozen(next.jobs["nd-014"].hints)).toBe(true);
 });
 it("retains IDs, objectives, progression and validates the revised catalogue",()=>{
  const a=economyAdapter(next);expect(validateJobs(a.jobs)).toEqual(a.jobs);
  expect(a.jobs.map(j=>j.id)).toEqual(jobIds);
  expect(a.jobs.map(j=>j.career)).toEqual(jobs.map(j=>j.career));
  expect(careerFor(jobIds.slice(0,2),a.jobs)).toBe("Junior");
  expect(careerFor(jobIds.slice(0,5),a.jobs)).toBe("Senior Analyst");
  expect(a.cosmetics.map(c=>c.id)).toEqual(COSMETIC_CATALOGUE.map(c=>c.id));
  expect(a.employees.map(e=>e.maxJobRank)).toEqual(employees.map(e=>e.maxJobRank));
  expect(a.companies.map(c=>[c.minimumCareer,c.minimumReputation])).toEqual(companies.map(c=>[c.minimumCareer,c.minimumReputation]));
  for(const [i,j] of a.jobs.entries()){
   if(i)expect(j.maxReward).toBeGreaterThan(a.jobs[i-1].maxReward);
   const p=next.jobs[j.id as typeof jobIds[number]];
   for(const list of [p.hints,p.operationsHints??p.hints]){
    expect(list.at(-1)!).toBeGreaterThanOrEqual(list[0]*4);
    expect(list.every((v,k)=>k===0||v>list[k-1])).toBe(true);
   }
   expect(calculateReward(j,null,60,"Partial")).toBe(Math.round(j.maxReward*.35));
   expect(calculateReward(j,null,0,"Failed")).toBe(Math.round(-j.maxReward*.30));
  }
 });
 it("uses actual accepted terms and never recomputes a premium from later reputation",()=>{
  const a=economyAdapter(next);
  const c:ContractContext={career:"Intern",reputation:0,balance:1000,completed:[],status:"available",result:null,activeJobId:null,attempt:0};
  const offer=generateOffers(c,initialContracts(),a.jobs,a.companies).find(o=>o.companyId==="fieldstone")!;
  expect(offer.maxReward).toBe(308);
  const accepted=transitionContracts(initialContracts(),c,{type:"acceptContract",jobId:offer.jobId,offerId:offer.id,quotedMaxReward:offer.maxReward},a.jobs,a.companies).accepted!;
  expect(calculateReward(a.jobs[0],accepted,100,"Exceptional")).toBe(308);
  expect(calculateReward(a.jobs[0],accepted,0,"Failed")).toBe(-90);
  expect(transitionContracts(initialContracts(),c,{type:"acceptContract",jobId:offer.jobId,offerId:offer.id,quotedMaxReward:420},a.jobs,a.companies).accepted).toBeNull();
  expect(assignmentTerms(old,"kit",jobs[1])).toEqual({duration:75,reward:55});
  expect(assignmentTerms(next,"dev",jobs[4])).toEqual({duration:90,reward:105});
 });
 it("makes early spending matter and keeps useful upgrades accessible",()=>{
  const defaults=new Set<string>(Object.values(DEFAULT_EQUIPPED));
  const cost=(p:typeof old)=>Object.entries(p.cosmetics).filter(([id])=>!defaults.has(id)).reduce((n,[,price])=>n+price,0);
  expect(cost(old)).toBe(1365);expect(cost(next)).toBe(11050);
  const perfect=simulate(next,{minutes:30});
  expect(perfect.completed).toBe(7);expect(perfect.balance).toBe(6920);
  expect(perfect.history[3].balance).toBeLessThan(cost(next));
  expect(perfect.history[2].balance).toBeLessThan(next.cosmetics["monitor-ultrawide"]);
  expect(next.cosmetics["decor-books"]).toBeLessThan(next.startingBalance);
  const buy=simulate(next,{minutes:30,...scenarios.cosmetics});
  expect(buy.owned).toBeGreaterThan(6);expect(buy.completed).toBe(7);
 });
 it("uses active time only after eligible assignments, with meaningful but bounded returns",()=>{
  for(const minutes of [20,30,40] as const){
   const a=simulate(next,{minutes,...scenarios.earlyKit}),b=simulate(next,{minutes,...scenarios.both}),before=simulate(old,{minutes,...scenarios.both});
   expect(a.history[0].income).toBe(0);expect(a.history[1].income).toBe(0);expect(a.history[2].income).toBe(0);
   expect(a.workSeconds).toBe(minutes*60*.8);expect(b.income).toBeLessThan(b.earned*.5);
   expect(b.income).toBeLessThan(before.income);expect(a.completed).toBe(7);expect(b.completed).toBe(7);
   expect(simulate(next,{minutes,...scenarios.both})).toEqual(b);
  }
  expect(simulate(next,{minutes:40,...scenarios.earlyKit}).income).toBeGreaterThan(next.employees.kit.cost);
 });
 it("supports ordinary hints and recoverable failures; bankruptcy terminates the model",()=>{
  const ordinary=simulate(next,{minutes:30,...scenarios.ordinary}),failed=simulate(next,{minutes:30,...scenarios.failures});
  expect(ordinary.completed).toBe(7);expect(ordinary.hintSpend).toBeGreaterThan(0);
  expect(failed.completed).toBe(7);expect(failed.failedSpend).toBe(492);
  const bankrupt=simulate(next,{minutes:20,failures:{0:20}});
  expect(bankrupt.bankrupt).toBe(true);expect(bankrupt.balance).toBe(0);expect(bankrupt.completed).toBe(0);
  for(const minutes of [20,30,40] as const)for(const scenario of Object.values(scenarios)){
   const v=simulate(next,{minutes,...scenario});
   expect(v.balance).toBe(next.startingBalance+v.earned+v.income-v.hintSpend-v.failedSpend-v.hireSpend-v.cosmeticSpend);
  }
 });
 it("preserves optional bidding while limiting premium inflation",()=>{
  const a=simulate(old,{minutes:30,premium:true}),b=simulate(next,{minutes:30,premium:true});
  expect(b.earned).toBeGreaterThan(simulate(next,{minutes:30}).earned);
  expect(b.earned/simulate(next,{minutes:30}).earned).toBeLessThan(a.earned/simulate(old,{minutes:30}).earned);
 });
});
