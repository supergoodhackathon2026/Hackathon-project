import { describe, expect, it } from "vitest";
import { initial, transition, campaignComplete, applyTransaction, type Action, type State } from "./game";
import { jobs, patching } from "./jobs";
import { restore, recordAction } from "./save";
import type { Action as PatchAction } from "./simulations/patching/model";

describe("combined five-job playtest", () => {
  it("replays all jobs with concurrent assistants, cosmetics, two plaques and one ledger", () => {
    let state = initial();
    let campaign = {version: 2 as const, id:"combined-five", events: [] as Action[]};
    function step(a:Action) {
      const next=transition(state,a);
      expect(next).not.toBe(state);
      campaign=recordAction(campaign,state,a);
      state=next;
      expect(state.ledger.reduce((sum,t)=>sum+t.amount,0)).toBe(state.balance);
      expect(new Set(state.ledger.map(t=>t.id)).size).toBe(state.ledger.length);
    }
    function reload() {
      const old=state;
      campaign=JSON.parse(JSON.stringify(campaign));
      state=restore(campaign);
      expect(state).toEqual(old);
    }
    function patch(a:PatchAction) {
      step({type:"simulation",jobId:patching.id,attempt:state.attempt,step:state.simulationStep!,action:a});
    }
    for(const j of jobs){
      if(j.kind!=="investigation")continue;
      step({type:"start",jobId:j.id});
      for(const q of j.questions)step({type:"answer",jobId:j.id,id:q.id,value:q.answer});
      for(const id of j.citations)step({type:"pin",jobId:j.id,id,pinned:true});
      if(j.id==="personal-033"){
        const before=state;
        step({type:"work",from:0,to:60});
        expect(state.balance).toBe(before.balance+80);
        for(const k of ["completed","reports","career","reputation","answers","pins","office"] as const)expect(state[k]).toBe(before[k]);
      }
      step({type:"submit",jobId:j.id,attempt:state.attempt});
      if(state.completed.length===2){
        expect(state.office.plaques.map(p=>p.id)).toEqual(["career-intern"]);
        step({type:"hire",employeeId:"kit"});
        step({type:"hire",employeeId:"dev"});
        step({type:"buyCosmetic",cosmeticId:"desk-carbon"});
        const ledger=state.ledger;
        step({type:"placePlaque",plaqueId:"career-intern",x:42,y:53});
        expect(state.ledger).toBe(ledger);
        reload();
      }
    }
    expect(campaignComplete(state)).toBe(false);
    expect(state.office.plaques.map(p=>p.id)).toEqual(["career-intern"]);
    step({type:"start",jobId:patching.id});
    step({type:"hint",jobId:patching.id,index:0});
    patch({type:"inspect",device:"desk"});
    patch({type:"patch",device:"desk",patch:"stable"});
    const active=state;
    step({type:"work",from:60,to:120});
    expect(state.balance).toBe(active.balance+55);
    for(const k of ["completed","career","reputation","reports","simulation","simulationStep","office"] as const)expect(state[k]).toBe(active[k]);
    const beforeEquip=state;
    step({type:"equipCosmetic",cosmeticId:"desk-oak"});
    expect(state.simulation).toBe(beforeEquip.simulation);
    expect(state.ledger).toBe(beforeEquip.ledger);
    reload();
    expect(state.assistants.map(w=>w.completedTasks)).toEqual([1,2]);
    expect(state.office.plaques[0]).toMatchObject({placed:true,x:42,y:53});
    expect(state.office.equipped.desk).toBe("desk-oak");
    expect(state.simulation).toMatchObject({installed:{desk:"stable"},hints:1});
    patch({type:"verify",device:"desk"});
    for(const d of patching.config.devices.slice(1)){
      patch({type:"inspect",device:d.id});
      if(d.required)patch({type:"patch",device:d.id,patch:d.required});
      patch({type:"verify",device:d.id});
    }
    patch({type:"submit"});
    expect(campaignComplete(state)).toBe(true);
    expect(state.completed).toEqual(jobs.map(j=>j.id));
    expect(state.office.plaques.map(p=>p.id)).toEqual(["career-intern","career-junior"]);
    expect(state.result).toMatchObject({score:100,delta:1200});
    expect(transition(state,campaign.events.at(-1)!)).toBe(state);
    expect(transition(state,{type:"buyCosmetic",cosmeticId:"desk-carbon"})).toBe(state);
    expect(transition(state,{type:"hire",employeeId:"kit"})).toBe(state);
    expect(applyTransaction(state,state.ledger.at(-1)!)).toBe(state);
    const ledger=state.ledger;
    step({type:"placePlaque",plaqueId:"career-junior",x:65,y:30});
    expect(state.ledger).toBe(ledger);
    reload();
    expect(state.office.plaques[1]).toMatchObject({placed:true,x:65,y:30});
    const terminal:State={...state,balance:0};
    for(const a of [{type:"work",from:120,to:180},{type:"start",jobId:patching.id},{type:"equipCosmetic",cosmeticId:"desk-carbon"},{type:"removePlaque",plaqueId:"career-intern"}] as Action[])expect(transition(terminal,a)).toBe(terminal);
  });
});
