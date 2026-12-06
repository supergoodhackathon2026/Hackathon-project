import { describe, expect, it } from "vitest";
import { initial, transition, campaignComplete, applyTransaction, transitionHistorical, type Action, type State } from "./game";
import { jobs, patching, sixth, seventh, eligibleJobs } from "./jobs";
import { restore, recordAction, migrate, newCampaign } from "./save";
import type { Action as PatchAction } from "./simulations/patching/model";

describe("combined seven-job playtest", () => {
  it("replays all jobs with concurrent assistants, cosmetics, three plaques and one ledger", () => {
    let state = initial();
    let campaign = newCampaign(1);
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
      if(j.kind!=="investigation" || j.career==="Senior Analyst")continue;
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
    expect(campaignComplete(state)).toBe(false);
    expect(state.career).toBe("Senior Analyst");
    expect(state.completed).toEqual(jobs.slice(0,5).map(j=>j.id));
    expect(eligibleJobs(state)).toEqual([sixth]);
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
    let clock=120;
    for(const j of [sixth,seventh]){
      step({type:"start",jobId:j.id});
      step({type:"hint",jobId:j.id,index:0});
      const before=state;
      for(let i=0;i<3;i++){step({type:"work",from:clock,to:clock+60});clock+=60;}
      expect(state.balance).toBeGreaterThan(before.balance);
      for(const k of ["completed","career","reputation","reports","answers","pins","office"] as const)expect(state[k]).toBe(before[k]);
      expect(state.assistants.every(w=>w.task && jobs.slice(0,5).some(j=>j.id===w.task!.jobId))).toBe(true);
      expect(state.assistants[0].task && jobs.slice(0,2).some(j=>j.id===state.assistants[0].task!.jobId)).toBe(true);
      for(const q of j.questions)step({type:"answer",jobId:j.id,id:q.id,value:q.answer});
      for(const id of j.citations)step({type:"pin",jobId:j.id,id,pinned:true});
      reload();
      step({type:"submit",jobId:j.id,attempt:state.attempt});
      expect(campaignComplete(state)).toBe(j.id===seventh.id);
    }
    expect(state.ledger.some(t=>t.id.startsWith("assistant/dev/task/")&&t.amount>=80)).toBe(true);
    expect(state.completed).toEqual(jobs.map(j=>j.id));
    expect(state.office.plaques.map(p=>p.id)).toEqual(["career-intern","career-junior","career-senior analyst"]);
    const finalLedger=state.ledger;
    step({type:"placePlaque",plaqueId:"career-senior analyst",x:50,y:40});
    expect(state.ledger).toBe(finalLedger);
    reload();
    expect(state.office.plaques[2]).toMatchObject({placed:true,x:50,y:40});
    const terminal:State={...state,balance:0};
    for(const a of [{type:"work",from:clock,to:clock+60},{type:"start",jobId:patching.id},{type:"equipCosmetic",cosmeticId:"desk-carbon"},{type:"removePlaque",plaqueId:"career-intern"}] as Action[])expect(transition(terminal,a)).toBe(terminal);
  });
  it("preserves historical five-job assistant payouts and placed plaques across the replay boundary",()=>{
    const events:Action[]=[];
    let state=initial();
    function push(a:Action){events.push(a);state=transitionHistorical(state,a);}
    for(const j of jobs.slice(0,4)){
      if(j.kind!=="investigation")throw Error("Expected investigation");
      push({type:"start",jobId:j.id});
      for(const q of j.questions)push({type:"answer",jobId:j.id,id:q.id,value:q.answer});
      for(const id of j.citations)push({type:"pin",jobId:j.id,id,pinned:true});
      push({type:"submit",jobId:j.id,attempt:state.attempt});
      if(state.completed.length===2){push({type:"hire",employeeId:"kit"});push({type:"hire",employeeId:"dev"});push({type:"buyCosmetic",cosmeticId:"desk-carbon"});}
    }
    push({type:"start",jobId:patching.id});
    const patch=(action:PatchAction)=>push({type:"simulation",jobId:patching.id,attempt:state.attempt,step:state.simulationStep!,action});
    for(const d of patching.config.devices){patch({type:"inspect",device:d.id});if(d.required)patch({type:"patch",device:d.id,patch:d.required});patch({type:"verify",device:d.id});}
    patch({type:"submit"});
    push({type:"placePlaque",plaqueId:"career-junior",x:33,y:55});
    for(let i=0;i<3;i++)push({type:"work",from:i*60,to:(i+1)*60});
    const old={version:2,id:"actual-five-format",events};
    expect(state.balance).toBe(5050-850-120+80+55+150);
    expect(state.ledger.filter(t=>t.id.startsWith("assistant/dev/task/")).map(t=>t.amount)).toEqual([40,55,40,55]);
    const migrated=migrate(old);
    const restored=restore(old);
    expect(restored).toEqual(state);
    expect(restored.career).toBe("Senior Analyst");
    expect(restored.office.plaques[1]).toMatchObject({id:"career-junior",placed:true,x:33,y:55});
    expect(eligibleJobs(restored)).toEqual([sixth]);
    expect(migrated.legacyWorkThrough).toBe(events.length);
    let journal=recordAction(migrated,restored,{type:"work",from:180,to:181});
    expect(journal.events.length).toBe(events.length+1);
    let current=restore(journal);
    expect(current.ledger).toEqual(restored.ledger);
    for(let from=181;from<421;from+=60){
      const action:Action={type:"work",from,to:from+60};
      journal=recordAction(journal,current,action);
      current=transition(current,action);
    }
    expect(restore(journal)).toEqual(current);
    expect(current.ledger.slice(0,restored.ledger.length)).toEqual(restored.ledger);
    expect(current.ledger.some(t=>t.id.startsWith("assistant/dev/task/")&&t.amount>=80)).toBe(true);
    expect(current.completed).toEqual(restored.completed);
    expect(()=>restore({...journal,legacyWorkThrough:-1})).toThrow();
  });
});
