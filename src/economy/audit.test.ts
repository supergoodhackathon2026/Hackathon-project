import {describe,it,expect} from "vitest";
import {initial,transition,type Action} from "../game";
import {restore} from "../save";
import {jobs} from "../jobs";
import {historicalPolicy,revisedPolicy,policyForEnvelope} from "./policy";
import {generateOffers,initialContracts} from "../contracts/contracts";
import {economyAdapter} from "./adapter";
import {simulate,scenarios} from "./analysis";
import type {Action as PatchAction} from "../simulations/patching/model";

describe("economic audit",()=>{
 it("matches actual historical active work journal, including mid-task promotion and legacy replay",()=>{
  for(const minutes of [20,30,40] as const){
   let state=initial();const events:Action[]=[];
   function send(event:Action){const next=transition(state,event);expect(next).not.toBe(state);events.push(event);state=next;}
   send({type:"hire",employeeId:"kit"});
   const weights=[2,3,3,4,3,5,5];let cumulative=0,elapsed=0;
   for(const [i,j] of jobs.entries()){
    send({type:"start",jobId:j.id});
    cumulative+=weights[i];const end=Math.round(minutes*60*cumulative/25);
    if(state.assistants.some(w=>w.task)){
     let remaining=end-elapsed;while(remaining>0){const step=Math.min(60,remaining);send({type:"work",from:state.workTime,to:state.workTime+step});remaining-=step;}
    }
    elapsed=end;
    if(j.kind==="investigation"){
     for(const q of j.questions)send({type:"answer",jobId:j.id,id:q.id,value:q.answer});
     for(const id of j.citations)send({type:"pin",jobId:j.id,id,pinned:true});
     send({type:"submit",jobId:j.id,attempt:state.attempt});
    }else{
     const perform=(action:PatchAction)=>send({type:"simulation",jobId:j.id,attempt:state.attempt,step:state.simulationStep!,action});
     for(const d of j.config.devices){perform({type:"inspect",device:d.id});if(d.required)perform({type:"patch",device:d.id,patch:d.required});perform({type:"verify",device:d.id});}
     perform({type:"submit"});
    }
    if(i===1)send({type:"hire",employeeId:"dev"});
   }
   const expected=simulate(historicalPolicy,{minutes,...scenarios.both});
   expect(state.balance).toBe(expected.balance);
   expect(state.workTime).toBe(expected.workSeconds);
   expect(state.ledger.filter(t=>/^assistant\/[^/]+\/task\//.test(t.id)).reduce((sum,t)=>sum+t.amount,0)).toBe(expected.income);
   expect(restore({version:2,id:"historical-audit",legacyWorkThrough:0,events})).toEqual(state);
  }
 });
 it("preserves historical purchase, hire, accepted quote and hint journal",()=>{
  let state=initial();const events:Action[]=[];
  const send=(event:Action)=>{const next=transition(state,event);expect(next).not.toBe(state);state=next;events.push(event);};
  send({type:"buyCosmetic",cosmeticId:"desk-carbon"});
  send({type:"hire",employeeId:"kit"});
  const a=economyAdapter(historicalPolicy);
  const quote=generateOffers(state,initialContracts(),a.jobs,a.companies).find(o=>o.companyId==="fieldstone")!;
  send({type:"acceptContract",jobId:quote.jobId,offerId:quote.id,quotedMaxReward:quote.maxReward,experience:"operations-v1"});
  expect(state.contracts.accepted?.maxReward).toBe(420);
  send({type:"hint",jobId:quote.jobId,index:0,revision:state.operations!.revision});
  expect(state.balance).toBe(605);
  const envelope={version:2,id:"historical-mixed",experience:"operations-v1",legacyWorkThrough:0,events};
  expect(policyForEnvelope(envelope)).toBe(historicalPolicy);
  const restored=restore(JSON.parse(JSON.stringify(envelope)));
  expect(restored).toEqual(state);expect(restored.office.ownedCosmeticIds).toContain("desk-carbon");expect(restored.hints).toBe(1);
  expect(restored.assistants[0].task).toBeNull();
  expect(restored.ledger.map(t=>t.amount)).toEqual([1000,-120,-250,-25]);
 });
 it("prints the reproducible 20/30/40-minute comparison",()=>{
  for(const minutes of [20,30,40] as const){
   for(const [name,scenario] of Object.entries(scenarios)){
    const o=simulate(historicalPolicy,{minutes,...scenario}),n=simulate(revisedPolicy,{minutes,...scenario});
    console.log("ECONOMY_AUDIT",JSON.stringify({minutes,name,oldBalance:o.balance,newBalance:n.balance,oldJobIncome:o.earned,newJobIncome:n.earned,oldAssistantIncome:o.income,newAssistantIncome:n.income,oldHints:o.hintSpend,newHints:n.hintSpend,oldFailures:o.failedSpend,newFailures:n.failedSpend,oldHires:o.hireSpend,newHires:n.hireSpend,oldCosmetics:o.cosmeticSpend,newCosmetics:n.cosmeticSpend,oldSkipped:o.skipped,newSkipped:n.skipped,oldCompleted:o.completed,newCompleted:n.completed,oldWorkers:o.workers,newWorkers:n.workers}));
   }
  }
 });
});
