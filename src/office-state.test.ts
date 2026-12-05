import { describe, expect, it } from "vitest";
import { initial, job, jobs, transition, type Action, type State } from "./game";
import { getCosmetic, DEFAULT_EQUIPPED } from "./office";
import { awardCompletedPlaques, initialOffice } from "./office-state";
import { newCampaign, recordAction, restore } from "./save";
import type { JobDefinition, InvestigationJob } from "./jobs";

const buy: Action = {type:"buyCosmetic",cosmeticId:"desk-carbon"};
const equip: Action = {type:"equipCosmetic",cosmeticId:"desk-oak"};
const hire: Action = {type:"hire",employeeId:"kit"};
const internJobs = jobs.filter((j): j is InvestigationJob => j.kind==="investigation" && j.career==="Intern");
function solve(j: InvestigationJob, attempt: number): Action[] {
  return [{type:"start",jobId:j.id},
    ...j.questions.map(q=>({type:"answer" as const,jobId:j.id,id:q.id,value:q.answer})),
    ...j.citations.map(id=>({type:"pin" as const,jobId:j.id,id,pinned:true})),
    {type:"submit",jobId:j.id,attempt}];
}
const promotion = internJobs.slice(0,2).flatMap((j,i)=>solve(j,i+1));
const play = (events: Action[], state=initial())=>events.reduce(transition,state);
const plaqueId="career-intern";
const place=(x:number,y:number):Action=>({type:"placePlaque",plaqueId,x,y});
const remove:Action={type:"removePlaque",plaqueId};

describe("authoritative office",()=>{
  it("starts with only the six equipped defaults and no sample ownership or plaques",()=>{
    const state=initial();
    expect(state.office.ownedCosmeticIds).toEqual(Object.values(DEFAULT_EQUIPPED));
    expect(state.office.equipped).toEqual(DEFAULT_EQUIPPED);
    expect(state.office.plaques).toEqual([]);
    expect(state.balance).toBe(1000);
    expect(state.ledger).toHaveLength(1);
  });
  it("charges once, equips on purchase, and supports free re-equipping",()=>{
    const fresh=initial();
    const bought=transition(fresh,buy);
    expect(bought.balance).toBe(880);
    expect(bought.office.ownedCosmeticIds).toContain("desk-carbon");
    expect(bought.office.equipped.desk).toBe("desk-carbon");
    expect(getCosmetic("desk",bought.office.equipped.desk).swatch).not.toBe(getCosmetic("desk",fresh.office.equipped.desk).swatch);
    expect(bought.ledger.at(-1)).toMatchObject({id:"cosmetic/desk-carbon",amount:-120});
    expect(transition(bought,buy)).toBe(bought);
    const equipped=transition(bought,equip);
    expect(equipped.office.equipped.desk).toBe("desk-oak");
    expect(equipped.balance).toBe(880);
    expect(equipped.ledger).toBe(bought.ledger);
    expect(transition(equipped,buy)).toBe(equipped);
    expect(transition(equipped,{type:"equipCosmetic",cosmeticId:"desk-carbon"}).office.equipped.desk).toBe("desk-carbon");
  });
  it("rejects unknown, unowned, insufficient-funds and bankrupt actions",()=>{
    const fresh=initial();
    const poor={...fresh,balance:119};
    expect(transition(poor,buy)).toBe(poor);
    expect(transition(fresh,{type:"buyCosmetic",cosmeticId:"invalid"})).toBe(fresh);
    expect(transition(fresh,{type:"equipCosmetic",cosmeticId:"desk-carbon"})).toBe(fresh);
    expect(transition(fresh,{type:"buyCosmetic",cosmeticId:"desk-oak"})).toBe(fresh);
    const exact=transition({...fresh,balance:120},buy);
    expect(exact.balance).toBe(0);
    expect(transition(exact,equip)).toBe(exact);
    expect(transition(exact,{type:"start",jobId:job.id})).toBe(exact);
  });
  it("does not alter investigations, scoring, eligibility, or assistant timing",()=>{
    const plain=play([...promotion,hire]);
    const decorated=play([buy,...promotion,hire]);
    for(const key of ["career","completed","reports","reputation","result","answers","pins","attempt","status","hints","assistants","workTime"] as const)
      expect(decorated[key]).toEqual(plain[key]);
    expect(decorated.balance).toBe(plain.balance-120);
    const work:Action={type:"work",from:0,to:60};
    const normal=transition(plain,work);
    const styled=transition(decorated,work);
    expect(styled.assistants).toEqual(normal.assistants);
    expect(styled.balance-decorated.balance).toBe(normal.balance-plain.balance);
    expect(styled.office).toBe(decorated.office);
    expect(styled.office.plaques.map(p=>p.id)).toEqual([plaqueId]);
  });
  it("preserves an active report and paid hints while customizing",()=>{
    const s=play([{type:"start",jobId:job.id},{type:"hint",jobId:job.id,index:0},
      {type:"answer",jobId:job.id,id:job.questions[0].id,value:job.questions[0].answer},
      {type:"pin",jobId:job.id,id:job.citations[0],pinned:true}]);
    const changed=transition(s,buy);
    for(const key of ["activeJobId","status","answers","pins","hints","attempt"] as const)
      expect(changed[key]).toBe(s[key]);
    expect(changed.balance).toBe(s.balance-120);
  });
  it("awards exactly one Intern plaque on promotion and cannot be triggered by the UI",()=>{
    const first=play(solve(internJobs[0],1));
    expect(first.office.plaques).toEqual([]);
    expect(transition(first,place(10,20))).toBe(first);
    expect(transition(first,remove)).toBe(first);
    const done=play(promotion);
    expect(done.career).toBe("Junior");
    expect(done.office.plaques).toEqual([{id:plaqueId,level:1,title:"Intern completion",completedAt:internJobs[1].date,placed:false,x:8,y:12}]);
    expect(transition(done,promotion.at(-1)!)).toBe(done);
    expect(awardCompletedPlaques(done.office,done.completed,internJobs[1].date)).toBe(done.office);
    expect(awardCompletedPlaques(initialOffice(),[job.id,job.id],job.date).plaques).toEqual([]);
  });
  it("supports future career-level awards without rewarding unimplemented levels",()=>{
    const juniorA:JobDefinition={...job,id:"future-a",career:"Junior"};
    const juniorB:JobDefinition={...job,id:"future-b",career:"Junior"};
    const juniorC:JobDefinition={...job,id:"future-c",career:"Junior"};
    const catalog=[...internJobs,juniorA,juniorB,juniorC];
    const promoted=play(promotion);
    const one=awardCompletedPlaques(promoted.office,[...promoted.completed,juniorA.id],juniorA.date,catalog);
    expect(one).toBe(promoted.office);
    expect(awardCompletedPlaques(one,[...promoted.completed,juniorA.id,juniorB.id],juniorB.date,catalog)).toBe(one);
    const finished=awardCompletedPlaques(one,[...promoted.completed,juniorA.id,juniorB.id,juniorC.id],juniorC.date,catalog);
    expect(finished.plaques.map(p=>p.id)).toEqual([plaqueId,"career-junior"]);
    expect(awardCompletedPlaques(finished,[...promoted.completed,juniorA.id,juniorB.id,juniorC.id],juniorC.date,catalog)).toBe(finished);
  });
  it("validates ownership, clamps placement, moves, removes, and re-places without charges",()=>{
    const done=play(promotion);
    expect(transition(done,{type:"placePlaque",plaqueId:"unknown",x:1,y:1})).toBe(done);
    expect(transition(done,place(NaN,0))).toBe(done);
    expect(transition(done,place(0,Infinity))).toBe(done);
    const placed=transition(done,place(100,-30));
    expect(placed.office.plaques[0]).toMatchObject({placed:true,x:86,y:0});
    const moved=transition(placed,place(44.5,60));
    expect(moved.office.plaques[0]).toMatchObject({placed:true,x:44.5,y:60});
    expect(transition(moved,place(44.5,60))).toBe(moved);
    const removed=transition(moved,remove);
    expect(removed.office.plaques[0]).toMatchObject({id:plaqueId,placed:false,x:44.5,y:60});
    expect(transition(removed,remove)).toBe(removed);
    const restored=transition(removed,place(44.5,60));
    expect(restored.office.plaques).toEqual(moved.office.plaques);
    expect(restored.balance).toBe(done.balance);
    expect(restored.ledger).toBe(done.ledger);
  });
  it("restores old v1 and v2 journals and new office, assistant and report events together",()=>{
    const legacy={version:1,id:"old",events:solve(job,1).map(({jobId:_,...a})=>a)};
    const first=restore(legacy);
    expect(first.office).toEqual(initialOffice());
    expect(first.balance).toBe(1400);
    const old={version:2,id:"old-v2",events:[...promotion,hire,{type:"work" as const,from:0,to:20}]};
    const oldState=restore(old);
    expect(oldState.office.plaques.map(p=>p.id)).toEqual([plaqueId]);
    expect(oldState.assistants[0].task).not.toBeNull();
    let campaign={...newCampaign(1),events:[] as Action[]};
    let state=initial();
    const events:Action[]=[buy,...promotion,hire,{type:"work",from:0,to:20},place(22,33),equip,{type:"work",from:20,to:60},remove,place(45,55)];
    for(const a of events){
      campaign=recordAction(campaign,state,a);
      state=transition(state,a);
    }
    expect(restore(JSON.parse(JSON.stringify(campaign)))).toEqual(state);
    expect(state.office.equipped.desk).toBe("desk-oak");
    expect(state.office.plaques[0]).toMatchObject({placed:true,x:45,y:55});
    expect(state.assistants[0].completedTasks).toBe(1);
    expect(new Set(state.ledger.map(t=>t.id)).size).toBe(state.ledger.length);
    expect(state.ledger.reduce((sum,t)=>sum+t.amount,0)).toBe(state.balance);
    expect(()=>restore({...campaign,events:[...campaign.events,buy]})).toThrow();
    expect(restore(newCampaign(1))).toEqual(initial());
  });
});
