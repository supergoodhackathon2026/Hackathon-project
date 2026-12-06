import { describe, expect, it } from "vitest";
import { initial, transition, campaignComplete, type Action, type State } from "../game";
import { jobs, job, patching, type JobDefinition, type InvestigationJob } from "../jobs";
import { generateOffers, listOffers, type Offer } from "./contracts";
import { newCampaign, recordAction, restore, type Campaign } from "../save";
import type { Action as PatchAction } from "../simulations/patching/model";

function choice(s: State, j: JobDefinition, companyId = "direct"): Offer {
  const o = generateOffers(s,s.contracts).find(o=>o.jobId===j.id&&o.companyId===companyId);
  if(!o)throw Error("Offer unavailable: "+j.id+"/"+companyId);
  return o;
}
const accept=(o:Offer):Action=>({type:"acceptContract",jobId:o.jobId,offerId:o.id,quotedMaxReward:o.maxReward});
const decline=(o:Offer):Action=>({type:"declineContract",jobId:o.jobId,offerId:o.id});
function journal() {
  let state=initial(), campaign:Campaign={version:2,id:"contract-test",events:[]};
  return {
    get state(){return state;},get campaign(){return campaign;},
    step(a:Action){
      const next=transition(state,a);
      expect(next).not.toBe(state);
      campaign=recordAction(campaign,state,a);
      state=next;
      expect(state.ledger.reduce((sum,t)=>sum+t.amount,0)).toBe(state.balance);
      expect(new Set(state.ledger.map(t=>t.id)).size).toBe(state.ledger.length);
    },
    reject(a:Action){expect(transition(state,a)).toBe(state);expect(recordAction(campaign,state,a)).toBe(campaign);},
    reload(){const old=state;campaign=JSON.parse(JSON.stringify(campaign));state=restore(campaign);expect(state).toEqual(old);},
  };
}
type Journal=ReturnType<typeof journal>;
function finishInvestigation(log:Journal,j:InvestigationJob,wrong=false){
  for(const q of j.questions) {
    const value=wrong?q.options.find(o=>o!==q.answer)!:q.answer;
    if(log.state.answers[q.id]!==value)log.step({type:"answer",jobId:j.id,id:q.id,value});
  }
  for(const id of [...log.state.pins])log.step({type:"pin",jobId:j.id,id,pinned:false});
  const pins=wrong?j.records.filter(r=>!j.citations.includes(r.id)).slice(0,j.citations.length).map(r=>r.id):j.citations;
  for(const id of pins)log.step({type:"pin",jobId:j.id,id,pinned:true});
  const submit:Action={type:"submit",jobId:j.id,attempt:log.state.attempt};
  log.step(submit);log.reject(submit);
}
function patch(log:Journal,action:PatchAction){
  const event:Action={type:"simulation",jobId:patching.id,attempt:log.state.attempt,step:log.state.simulationStep!,action};
  log.step(event);log.reject(event);
}
function finishPatching(log:Journal,mistakes=0){
  if(mistakes){
    patch(log,{type:"inspect",device:"office"});
    for(let i=0;i<mistakes;i++)patch(log,{type:"patch",device:"office",patch:"feature"});
  }
  for(const d of patching.config.devices){
    patch(log,{type:"inspect",device:d.id});
    if(d.required)patch(log,{type:"patch",device:d.id,patch:d.required});
    patch(log,{type:"verify",device:d.id});
  }
  patch(log,{type:"submit"});
}
function completePrerequisites(log:Journal,target:JobDefinition){
  // Follow catalogue order; no assumptions about the total campaign length.
  const required=new Set<string>();
  function visit(j:JobDefinition){for(const id of j.prerequisites){required.add(id);visit(jobs.find(k=>k.id===id)!);}}
  visit(target);
  for(const j of jobs.filter(j=>required.has(j.id))){
    if(log.state.completed.includes(j.id))continue;
    log.step(accept(choice(log.state,j)));
    if(j.kind==="investigation")finishInvestigation(log,j);
    else finishPatching(log);
  }
}
describe("authoritative contract integration",()=>{
  it("accepts and starts atomically, validates quotes, and makes no upfront payment",()=>{
    const log=journal();
    const bid=choice(log.state,job,"fieldstone");
    const locked=listOffers(log.state,log.state.contracts).find(o=>o.companyId==="summit")!;
    log.reject(accept(locked));
    log.reject({...accept(bid),jobId:"unknown"} as Action);
    log.reject({...accept(bid),quotedMaxReward:bid.maxReward+1} as Action);
    log.reject({...accept(bid),offerId:"not-real"} as Action);
    const opening=log.state;
    log.step(accept(bid));
    expect(log.state).toMatchObject({status:"active",activeJobId:job.id,attempt:1,balance:opening.balance,completed:[]});
    expect(log.state.ledger).toBe(opening.ledger);
    expect(log.state.contracts.accepted).toMatchObject({maxReward:420,companyId:"fieldstone",jobId:job.id,initialAttempt:1});
    log.reject(accept(bid));
    log.reject({type:"start",jobId:job.id});
    log.reload();
    const before=log.state.balance;
    finishInvestigation(log,job);
    expect(log.state.balance).toBe(before+420);
    expect(log.state.result).toMatchObject({score:100,delta:420,contract:{maxReward:420,companyId:"fieldstone"}});
    expect(log.state.contracts.accepted).toBeNull();
    expect(log.state.ledger.filter(t=>t.id===job.id+"/attempt/1")).toEqual([expect.objectContaining({amount:420})]);
    log.reject(accept(bid));
    log.reload();
    expect(log.state.reports[job.id].contract?.maxReward).toBe(420);
    expect(restore(newCampaign(1)).contracts).toEqual({accepted:null,declined:[]});
  });
  it("declines optional offers without touching the job and retains direct access at reputation zero",()=>{
    const log=journal();
    const bid=choice(log.state,job,"fieldstone"),direct=choice(log.state,job);
    const before=log.state;
    log.reject(decline(direct));
    log.step(decline(bid));
    expect(log.state.completed).toBe(before.completed);
    expect(log.state.balance).toBe(before.balance);
    expect(log.state.ledger).toBe(before.ledger);
    log.reject(decline(bid));log.reject(accept(bid));
    log.reload();
    expect(log.state.contracts.declined).toEqual([bid.id]);
    log.step(accept(direct));
    finishInvestigation(log,job);
    expect(log.state.result?.delta).toBe(job.maxReward);
    expect(log.state.contracts).toEqual({accepted:null,declined:[]});
  });
  it("preserves the accepted investigation maximum over failure, lower reputation and retries",()=>{
    const log=journal();
    finishLegacyFirst(log);
    const next=jobs.find(j=>j.id==="network-021")!;
    if(next.kind!=="investigation")throw Error("Fixture job missing");
    const bid=choice(log.state,next,"silverline");
    const rep=log.state.reputation;
    log.step(accept(bid));
    const contract=log.state.contracts.accepted;
    const firstAttempt=log.state.attempt;
    finishInvestigation(log,next,true);
    expect(log.state.result?.tier).toBe("Failed");
    expect(log.state.result?.delta).toBe(-Math.round(next.maxReward*next.failureRate));
    expect(log.state.reputation).toBeLessThan(rep);
    expect(log.state.contracts.accepted).toBe(contract);
    expect(log.state.result?.contract).toBe(contract);
    log.reload();
    log.reject(accept(bid));
    log.step({type:"retry",jobId:next.id});
    expect(log.state.attempt).toBe(firstAttempt+1);
    expect(log.state.contracts.accepted?.maxReward).toBe(bid.maxReward);
    log.reject({type:"submit",jobId:next.id,attempt:firstAttempt});
    const before=log.state.balance;
    finishInvestigation(log,next);
    expect(log.state.balance).toBe(before+bid.maxReward);
    expect(log.state.career).not.toBe("Intern");
    expect(log.state.office.plaques.filter(p=>p.id==="career-intern")).toHaveLength(1);
    log.reload();
  });
  it("uses the accepted patching maximum with the original per-deployment penalty and one settlement",()=>{
    const log=journal();
    completePrerequisites(log,patching);
    const bid=choice(log.state,patching,"summit");
    expect(bid.maxReward).toBeGreaterThan(patching.maxReward);
    log.step(accept(bid));
    expect(log.state.simulation).toBeDefined();
    const before=log.state.balance, attempt=log.state.attempt;
    log.step({type:"hint",jobId:patching.id,index:0});
    log.reload();
    finishPatching(log,1);
    expect(log.state.result).toMatchObject({score:90,tier:"Successful",delta:bid.maxReward-patching.config.penalty,contract:{maxReward:bid.maxReward}});
    expect(log.state.balance).toBe(before-patching.hints[0].price+bid.maxReward-patching.config.penalty);
    expect(log.state.ledger.filter(t=>t.id===patching.id+"/attempt/"+attempt)).toHaveLength(1);
    expect(log.state.contracts.accepted).toBeNull();
    log.reload();
  });
  it("retains patching contracts and base failure penalties over failed retries",()=>{
    const log=journal();completePrerequisites(log,patching);
    const bid=choice(log.state,patching,"summit");
    log.step(accept(bid));const before=log.state.balance;
    finishPatching(log,5);
    expect(log.state.result).toMatchObject({score:50,tier:"Failed",delta:-Math.round(patching.maxReward*patching.failureRate)});
    expect(log.state.balance).toBe(before-Math.round(patching.maxReward*patching.failureRate));
    expect(log.state.contracts.accepted?.maxReward).toBe(bid.maxReward);
    log.reload();
    log.step({type:"retry",jobId:patching.id});
    expect(log.state.simulation?.mistakes).toBe(0);
    finishPatching(log);
    expect(log.state.result?.delta).toBe(bid.maxReward);
    expect(log.state.contracts.accepted).toBeNull();
    log.reload();
  });
  it("restores contract, assistants, cosmetic and plaque events together without affecting assistant payouts",()=>{
    const log=journal();
    const target=jobs.find(j=>j.id==="personal-033")!;
    completePrerequisites(log,target);
    log.step({type:"hire",employeeId:"kit"});
    log.step({type:"buyCosmetic",cosmeticId:"desk-carbon"});
    log.step({type:"placePlaque",plaqueId:"career-intern",x:42,y:53});
    const bid=choice(log.state,target,"summit");
    log.step(accept(bid));
    const before=log.state;
    const assignment=before.assistants[0].task!;
    log.step({type:"work",from:0,to:assignment.duration});
    expect(log.state.balance).toBe(before.balance+assignment.reward);
    expect(log.state.contracts).toBe(before.contracts);
    expect(log.state.reputation).toBe(before.reputation);
    expect(log.state.completed).toBe(before.completed);
    expect(log.state.office).toBe(before.office);
    log.reload();
    expect(log.state.office.equipped.desk).toBe("desk-carbon");
    expect(log.state.office.plaques[0]).toMatchObject({x:42,y:53,placed:true});
    expect(log.state.assistants[0].completedTasks).toBe(1);
    expect(log.state.contracts.accepted?.maxReward).toBe(bid.maxReward);
    if(target.kind!=="investigation")throw Error("Invalid fixture");
    finishInvestigation(log,target);
    expect(log.state.result?.delta).toBe(bid.maxReward);
    log.reload();
  });
  it("retains historical v1/v2 base rewards and rejects forged or duplicate journal actions",()=>{
    const log=journal();finishLegacyFirst(log);
    expect(log.state.result?.contract).toBeUndefined();
    expect(log.state.balance).toBe(1400);
    expect(log.state.contracts.accepted).toBeNull();
    const old={version:1,id:"old",events:log.campaign.events.map(({jobId:_,...a})=>a)};
    expect(restore(old)).toEqual(log.state);
    log.reload();
    const next=jobs.find(j=>j.id==="network-021")!;
    const bid=choice(log.state,next,"silverline");
    const action=accept(bid);
    expect(()=>restore({...log.campaign,events:[...log.campaign.events,{...action,quotedMaxReward:1}]})).toThrow();
    log.step(action);
    expect(()=>restore({...log.campaign,events:[...log.campaign.events,action]})).toThrow();
    const terminal={...log.state,balance:0};
    expect(transition(terminal,action)).toBe(terminal);
    const newTerminal={...initial(),balance:0};
    expect(generateOffers(newTerminal,newTerminal.contracts)).toEqual([]);
    expect(transition(newTerminal,accept(choice(initial(),job)))).toBe(newTerminal);
  });
});
function finishLegacyFirst(log:Journal){
  log.step({type:"start",jobId:job.id});
  finishInvestigation(log,job);
}
