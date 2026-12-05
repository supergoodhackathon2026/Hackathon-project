import {describe,it,expect} from "vitest";
import {initial,transition,type Action} from "../game";
import {restore,newCampaign} from "../save";
import {begin,inspect,perform,type Operation} from "./runtime";
import {scenarios} from "./scenarios";
import {job,jobs} from "../jobs";

const jobId=job.id;
const started:Action={type:"start",jobId,experience:"operations-v1"};
const fresh=transition(initial(),started);
function command(revision:number,payload:Operation):Action{
  return {type:"operate",jobId,attempt:1,revision,moduleId:"operations",schemaVersion:1,payload};
}
describe("live operations contract",()=>{
  it("rejects stale scope, unknown tools and direct questionnaire actions",()=>{
    const valid=command(0,{tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
    const next=transition(fresh,valid);
    expect(next.operations?.revision).toBe(1);
    for(const change of [{revision:1},{jobId:"ai-073"},{attempt:2},{schemaVersion:2},{moduleId:"external"},
      {payload:{tool:"Process manager",action:{type:"suspend",processId:"core"}}}]){
      expect(transition(fresh,{...valid,...change} as Action)).toBe(fresh);
    }
    expect(transition(next,valid)).toBe(next);
    expect(transition(fresh,{type:"answer",jobId,id:"account",value:"m.vale",revision:0})).toBe(fresh);
    expect(transition(fresh,{type:"submit",jobId,revision:0,attempt:1})).toBe(fresh);
  });
  it("keeps verification free, invalidates it after changes and settles a verified report once",()=>{
    const events:Action[]=[started,command(0,{tool:"verify"}),command(1,{tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}})];
    let state=restore({...newCampaign(1),events});
    expect(state.operations?.state.verified).toBe(false);
    expect(state.ledger).toEqual(initial().ledger);
    const actions:Operation[]=[
      {tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}},
      {tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}},{tool:"verify"}];
    for(const op of actions){const a=command(state.operations!.revision,op);events.push(a);state=transition(state,a);}
    expect(inspect(state.operations!).score).toBe(100);
    expect(transition(state,command(state.operations!.revision,{tool:"verify"}))).toBe(state);
    const submit:Action={type:"submit",jobId,attempt:1,revision:state.operations!.revision};
    const paid=transition(state,submit);
    expect(paid.balance).toBe(1400);expect(paid.completed).toEqual([jobId]);
    expect(transition(paid,submit)).toBe(paid);
    expect(restore({...newCampaign(1),events:[...events,submit]})).toEqual(paid);
  });
  it("restores active old reports as reports and rejects attempts to buy beyond the procedure",()=>{
    expect(restore({version:2,id:"old",events:[{type:"start",jobId}]}).operations).toBeUndefined();
    let state=fresh;
    for(const [index] of scenarios[jobId].hints.entries()){
      const a:Action={type:"hint",jobId,revision:0,index};
      const after=transition(state,a);expect(transition(after,a)).toBe(after);state=after;
    }
    expect(transition(state,{type:"hint",jobId,revision:0,index:3})).toBe(state);
    expect(state.completed).toEqual([]);
  });
  it("registers each investigation with three procedural hints and evaluates actual service state",()=>{
    for(const j of jobs.filter(j=>j.kind==="investigation")){
      const s=begin(j.id,1);expect(scenarios[j.id].hints).toHaveLength(3);
      expect(inspect(s).score).toBeLessThan(100);
      expect(inspect(s).objectives.length).toBeGreaterThan(2);
      expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    }
    const s=begin("network-021",1);
    const deny=perform(s,{tool:"settings",key:"guest",value:"Deny"});
    expect(inspect(deny).objectives.find(o=>o.feedback==="Guest inventory probe blocked")?.achieved).toBe(false);
    const split=perform(deny,{tool:"settings",key:"vlan",value:"Guest VLAN"});
    expect(inspect(split).objectives.find(o=>o.feedback==="Guest inventory probe blocked")?.achieved).toBe(true);
  });
});
