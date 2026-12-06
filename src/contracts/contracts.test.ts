import { describe, expect, it } from "vitest";
import { initial, transition, evaluate, campaignComplete, type State, type Action } from "../game";
import { jobs, type InvestigationJob, type JobDefinition } from "../jobs";
import type { Action as PatchAction } from "../simulations/patching/model";
import {
  afterReport, calculateReward, canSelectJob, companies, generateOffers, initialContracts, isBound,
  listOffers, restoreContracts, serializeContracts, settlementForReport, transitionContracts, validateCompanies,
  type ContractState, type Offer, type ContractAction,
} from "./contracts";

const investigations = jobs.filter((j): j is InvestigationJob => j.kind === "investigation");
const [first,second,third,fourth] = investigations;
const fresh = initialContracts;
function accept(offer: Offer): ContractAction {
  return {type:"acceptContract",jobId:offer.jobId,offerId:offer.id,quotedMaxReward:offer.maxReward};
}
function decline(offer: Offer): ContractAction {
  return {type:"declineContract",jobId:offer.jobId,offerId:offer.id};
}
function report(j: InvestigationJob, attempt: number, correct = true): Action[] {
  return [
    ...j.questions.map(q=>({type:"answer" as const,jobId:j.id,id:q.id,value:correct?q.answer:q.options.find(o=>o!==q.answer)!})),
    ...(correct?j.citations:j.records.filter(r=>!j.citations.includes(r.id)).slice(0,j.citations.length).map(r=>r.id))
      .map(id=>({type:"pin" as const,jobId:j.id,id,pinned:true})),
    {type:"submit",jobId:j.id,attempt},
  ];
}
function play(j: InvestigationJob, state: State): State {
  const active=transition(state,{type:"start",jobId:j.id});
  return report(j,active.attempt).reduce(transition,active);
}
const promoted = () => play(second,play(first,initial()));
function startContract(state: State, contracts: ContractState, offer: Offer) {
  const next=transitionContracts(contracts,state,accept(offer));
  const active=transition({...state,contracts},accept(offer));
  expect(next).not.toBe(contracts);
  expect(active.status).toBe("active");
  expect(active.contracts).toEqual(next);
  expect(next.accepted && isBound(next.accepted,active)).toBe(true);
  return {state:active,contracts:next};
}

describe("company contract offers",()=>{
  it("generates deterministic competing bids for unlocked jobs only",()=>{
    const context=initial();
    const a=generateOffers(context,fresh()),b=generateOffers(context,fresh());
    expect(a).toEqual(b);
    expect(a.map(o=>o.jobId)).toEqual([first.id,first.id]);
    expect(a.map(o=>o.companyId)).toEqual(["direct","fieldstone"]);
    expect(a.map(o=>o.maxReward)).toEqual([400,420]);
    expect(new Set(a.map(o=>o.id)).size).toBe(a.length);
    expect(listOffers(context,fresh()).find(o=>o.companyId==="silverline")).toMatchObject({eligible:false,minimumReputation:5});
    expect(listOffers(context,fresh()).find(o=>o.companyId==="summit")).toMatchObject({eligible:false,minimumCareer:"Junior"});
  });
  it("raises existing bids and unlocks more companies with reputation",()=>{
    const low={...initial(),reputation:0}, high={...initial(),reputation:10};
    const lowOffers=generateOffers(low,fresh()),highOffers=generateOffers(high,fresh());
    expect(highOffers.length).toBeGreaterThan(lowOffers.length);
    expect(highOffers.find(o=>o.companyId==="fieldstone")!.maxReward).toBe(428);
    expect(highOffers.find(o=>o.companyId==="silverline")!.maxReward).toBe(472);
    expect(highOffers.find(o=>o.direct)!.maxReward).toBe(first.maxReward);
    const junior=promoted();
    const offers=generateOffers(junior,fresh());
    expect(offers.map(o=>o.companyId)).toEqual(["direct","fieldstone","silverline","summit"]);
    expect(offers.every(o=>o.jobId===third.id)).toBe(true);
    expect(offers.at(-1)?.maxReward).toBe(1051);
    expect(generateOffers({...junior,reputation:100},fresh()).at(-1)!.maxReward).toBeGreaterThan(offers.at(-1)!.maxReward);
  });
  it("rejects invalid careers, missing prerequisites, completed or unknown jobs and terminal state",()=>{
    const s={...initial(),reputation:100};
    expect(canSelectJob(s,"unknown")).toBe(false);
    expect(canSelectJob(s,second.id)).toBe(false);
    expect(canSelectJob(s,third.id)).toBe(false);
    expect(canSelectJob({...s,career:"Junior"},third.id)).toBe(false);
    expect(canSelectJob({...promoted(),career:"Intern"},third.id)).toBe(false);
    expect(canSelectJob(promoted(),first.id)).toBe(false);
    expect(canSelectJob(promoted(),fourth.id)).toBe(false);
    expect(generateOffers({...s,balance:0},fresh())).toEqual([]);
    expect(generateOffers({...s,reputation:101},fresh())).toEqual([]);
    expect(generateOffers({...s,career:"Unknown" as State["career"]},fresh())).toEqual([]);
    expect(generateOffers(transition(s,{type:"start",jobId:first.id}),fresh())).toEqual([]);
    const active=transition(s,{type:"start",jobId:first.id});
    const failed=report(first,active.attempt,false).reduce(transition,active);
    expect(failed.result?.tier).toBe("Failed");
    expect(generateOffers(failed,fresh())).toEqual([]);
  });
  it("validates configurable terms and supports new jobs through the supplied catalogue",()=>{
    expect(validateCompanies(companies)).toEqual(companies);
    expect(()=>validateCompanies([companies[0],companies[0]])).toThrow();
    expect(()=>validateCompanies([{...companies[0],id:"direct"}])).toThrow();
    expect(()=>validateCompanies([{...companies[0],minimumReputation:-1}])).toThrow();
    expect(()=>validateCompanies([{...companies[0],baseBps:9000}])).toThrow();
    expect(()=>validateCompanies([{...companies[0],bonusBpsPerReputation:99999}])).toThrow();
    const extra={...third,id:"future-patch",prerequisites:[second.id],maxReward:900};
    const s=promoted();
    const offers=generateOffers(s,fresh(),[...jobs,extra]);
    expect(offers.filter(o=>o.jobId===extra.id)).toHaveLength(4);
    expect(offers.find(o=>o.jobId===extra.id&&o.direct)?.maxReward).toBe(900);
    expect(generateOffers(s,fresh(),[extra],[])).toHaveLength(1);
  });
  it("accepts only current eligible matching quotes and leaves the economy untouched",()=>{
    const s=initial(), c=fresh();
    const offer=generateOffers(s,c)[1];
    const locked=listOffers(s,c).find(o=>o.companyId==="silverline")!;
    expect(transitionContracts(c,s,accept(locked))).toBe(c);
    expect(transitionContracts(c,s,{...accept(offer),jobId:"unknown"} as ContractAction)).toBe(c);
    expect(transitionContracts(c,s,{...accept(offer),jobId:second.id} as ContractAction)).toBe(c);
    expect(transitionContracts(c,s,{...accept(offer),offerId:"fake"} as ContractAction)).toBe(c);
    expect(transitionContracts(c,{...s,reputation:10},accept(offer))).toBe(c);
    const selected=transitionContracts(c,s,accept(offer));
    expect(selected.accepted).toMatchObject({jobId:first.id,maxReward:420,reputationAtAcceptance:0,initialAttempt:1});
    expect(s.balance).toBe(1000);
    expect(s.ledger).toHaveLength(1);
    expect(s.completed).toEqual([]);
    expect(transitionContracts(selected,s,accept(offer))).toBe(selected);
    expect(generateOffers(s,selected)).toEqual([]);
  });
  it("declines optional offers idempotently and retains the direct campaign route",()=>{
    const s={...initial(),reputation:10}, c=fresh();
    const offers=generateOffers(s,c);
    const direct=offers.find(o=>o.direct)!;
    const optional=offers.filter(o=>!o.direct);
    expect(transitionContracts(c,s,decline(direct))).toBe(c);
    let declined=c;
    for(const offer of optional) {
      declined=transitionContracts(declined,s,decline(offer));
      expect(transitionContracts(declined,s,decline(offer))).toBe(declined);
      expect(transitionContracts(declined,s,accept(offer))).toBe(declined);
    }
    expect(generateOffers(s,declined)).toEqual([direct]);
    expect(transitionContracts(declined,s,accept(direct)).accepted?.maxReward).toBe(first.maxReward);
    expect(s.completed).toEqual([]);
    expect(s.balance).toBe(1000);
  });
  it("permits the entire campaign even at zero reputation after every optional bid is declined",()=>{
    let s=initial(), c=fresh();
    for(const j of jobs) {
      s={...s,reputation:0};
      const offers=generateOffers(s,c).filter(o=>o.jobId===j.id);
      for(const o of offers.filter(o=>!o.direct)) c=transitionContracts(c,s,decline(o));
      const direct=generateOffers(s,c).find(o=>o.jobId===j.id&&o.direct)!;
      const started=startContract(s,c,direct);
      s=started.state;c=started.contracts;
      const reward=settlementForReport(c,s,j,s.attempt,100,"Exceptional");
      expect(reward).toBe(j.maxReward);
      let completed: State;
      if(j.kind==="investigation") completed=report(j,s.attempt).reduce(transition,s);
      else {
        completed=s;
        function act(action:PatchAction) {
          completed=transition(completed,{type:"simulation",jobId:j.id,attempt:completed.attempt,step:completed.simulationStep!,action});
        }
        for(const d of j.config.devices) {
          act({type:"inspect",device:d.id});
          if(d.required)act({type:"patch",device:d.id,patch:d.required});
          act({type:"verify",device:d.id});
        }
        act({type:"submit"});
      }
      c=afterReport(c,s,completed,j.id,s.attempt);
      s=completed;
      expect(c.accepted).toBeNull();
      expect(c.declined).toEqual([]);
    }
    expect(campaignComplete(s)).toBe(true);
    expect(s.balance).toBe(1000+jobs.reduce((sum,j)=>sum+j.maxReward,0));
    expect(generateOffers(s,c)).toEqual([]);
  });
});

describe("accepted terms and settlement integration",()=>{
  it("freezes an accepted maximum through reputation changes and failed retries",()=>{
    const s={...initial(),reputation:10};
    const offer=generateOffers(s,fresh()).find(o=>o.companyId==="silverline")!;
    const started=startContract(s,fresh(),offer);
    const active={...started.state,reputation:100};
    const accepted=started.contracts.accepted!;
    expect(calculateReward(first,accepted,100,"Exceptional")).toBe(472);
    expect(calculateReward(first,accepted,85,"Successful")).toBe(401);
    expect(calculateReward(first,accepted,70,"Partial")).toBe(165);
    expect(calculateReward(first,accepted,0,"Failed")).toBe(-120);
    expect(settlementForReport(started.contracts,active,first,active.attempt,0,"Failed")).toBe(-120);
    const failed=report(first,active.attempt,false).reduce(transition,active);
    expect(afterReport(started.contracts,active,failed,first.id,active.attempt)).toBe(started.contracts);
    const retry=transition(failed,{type:"retry",jobId:first.id});
    expect(isBound(accepted,retry)).toBe(true);
    expect(settlementForReport(started.contracts,retry,first,retry.attempt,100,"Exceptional")).toBe(472);
    expect(settlementForReport(started.contracts,retry,first,active.attempt,100,"Exceptional")).toBeNull();
  });
  it("rejects settlement on wrong job, completed state, duplicate attempt, or bankruptcy",()=>{
    const s=initial(), offer=generateOffers(s,fresh())[1], started=startContract(s,fresh(),offer);
    const {state:active,contracts:c}=started;
    expect(settlementForReport(c,active,second,active.attempt,100,"Exceptional")).toBeNull();
    expect(settlementForReport(c,active,first,99,100,"Exceptional")).toBeNull();
    expect(settlementForReport(c,{...active,balance:0},first,active.attempt,100,"Exceptional")).toBeNull();
    expect(settlementForReport(c,{...active,completed:[first.id]},first,active.attempt,100,"Exceptional")).toBeNull();
    expect(settlementForReport(c,active,first,active.attempt,100,"Exceptional")).toBe(420);
    const done=report(first,active.attempt).reduce(transition,active);
    expect(done.ledger.filter(t=>t.id===first.id+"/attempt/"+active.attempt)).toHaveLength(1);
    expect(done.result?.delta).toBe(420);
    expect(settlementForReport(c,done,first,active.attempt,100,"Exceptional")).toBeNull();
    const cleared=afterReport(c,active,done,first.id,active.attempt);
    expect(cleared.accepted).toBeNull();
    expect(afterReport(cleared,done,done,first.id,active.attempt)).toBe(cleared);
    expect(transition(done,{type:"submit",jobId:first.id,attempt:active.attempt})).toBe(done);
    expect(generateOffers(done,cleared).every(o=>o.jobId!==first.id)).toBe(true);
  });
  it("matches original payout rules for uncontracted historical reports and rejects invalid scores",()=>{
    for(const j of investigations) {
      for(const score of [0,59,60,79,80,94,95,100]) {
        const tier=j.tiers.find(t=>score>=t.minimum)!.name;
        const expected=Math.round(j.maxReward*(tier==="Failed"?-j.failureRate:tier==="Partial"?j.partialRate:score/100));
        expect(calculateReward(j,null,score,tier)).toBe(expected);
      }
      expect(calculateReward(j,null,100,"Exceptional")).toBe(evaluate(Object.fromEntries(j.questions.map(q=>[q.id,q.answer])),j.citations,j).delta);
    }
    expect(()=>calculateReward(first,null,101,"Exceptional")).toThrow();
    expect(()=>calculateReward(first,null,85,"Failed")).toThrow();
  });
  it("round-trips a declined and accepted snapshot without recalculating at current reputation",()=>{
    const s={...initial(),reputation:10}, c=fresh();
    const offers=generateOffers(s,c);
    const declined=transitionContracts(c,s,decline(offers.find(o=>o.companyId==="fieldstone")!));
    expect(restoreContracts(JSON.parse(JSON.stringify(serializeContracts(declined))),s)).toEqual(declined);
    const started=startContract(s,declined,offers.find(o=>o.companyId==="silverline")!);
    const changed={...started.state,reputation:80};
    const serialized=JSON.parse(JSON.stringify(serializeContracts(started.contracts)));
    const restored=restoreContracts(serialized,changed);
    expect(restored).toEqual(started.contracts);
    expect(restored.accepted?.maxReward).toBe(472);
    expect(restored).not.toBe(started.contracts);
    expect(settlementForReport(restored,changed,first,changed.attempt,100,"Exceptional")).toBe(472);
  });
  it("rejects unsupported, forged, stale, invalid or duplicate snapshot records",()=>{
    const s=initial(), started=startContract(s,fresh(),generateOffers(s,fresh())[1]);
    const saved=serializeContracts(started.contracts), ctx=started.state;
    expect(()=>restoreContracts({...saved,version:99},ctx)).toThrow();
    expect(()=>restoreContracts(saved,s)).toThrow();
    for(const patch of [{maxReward:99999},{jobId:"unknown"},{offerId:"fake"},{companyId:"fake"},{initialAttempt:99},{reputationAtAcceptance:999},{termsVersion:99}]) {
      expect(()=>restoreContracts({...saved,state:{...saved.state,accepted:{...saved.state.accepted,...patch}}},ctx)).toThrow();
    }
    expect(()=>restoreContracts({...saved,state:{accepted:null,declined:["unknown/fieldstone"]}},ctx)).toThrow();
    expect(()=>restoreContracts({...saved,state:{accepted:null,declined:[first.id+"/fieldstone",first.id+"/fieldstone"]}},ctx)).toThrow();
    expect(()=>restoreContracts({...saved,state:{accepted:saved.state.accepted,declined:[saved.state.accepted!.offerId]}},ctx)).toThrow();
    expect(restoreContracts(serializeContracts(fresh()),s)).toEqual(fresh());
  });
});
