import {describe,it,expect} from "vitest";
import {initial,transition,type Action} from "../game";
import {restore,newCampaign} from "../save";
import {begin,inspect,perform,objectiveVerification,type Operation,type Session} from "./runtime";
import {scenarios} from "./scenarios";
import {job,jobs} from "../jobs";

const jobId=job.id;
const started:Action={type:"start",jobId,experience:"operations-v1"};
const fresh=transition(initial(),started);
function command(revision:number,payload:Operation):Extract<Action,{type:"operate"}>{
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

const status=(s:Session,title:string)=>objectiveVerification(s).find(o=>o.title===title)?.status;
const setting=(key:string,value:string):Operation=>({tool:"settings",key,value});
const verify:Operation={tool:"verify"};
function apply(s:Session,...ops:Operation[]):Session {
  return ops.reduce((current,op)=>{
    const next=perform(current,op);expect(next).not.toBe(current);return next;
  },s);
}

describe("persistent objective feedback",()=>{
  it("does not display unverified successes; retains unrelated successes and invalidates changed relevant values",()=>{
    let s=begin("nd-014",1);
    const managed="Verified devices retain access", rotated="Exposed credential rotated", recovery="Owner controls account recovery";
    expect(objectiveVerification(s).every(o=>o.status==="unverified")).toBe(true);
    s=apply(s,{tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
    expect(status(s,rotated)).toBe("unverified");
    s=apply(s,verify);
    expect(status(s,rotated)).toBe("verified");
    expect(status(s,managed)).toBe("verified");
    expect(status(s,recovery)).toBe("attention");
    s=apply(s,{tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});
    expect(status(s,rotated)).toBe("verified");expect(status(s,managed)).toBe("verified");
    expect(status(s,recovery)).not.toBe("verified");
    expect(inspect(s).readyToSubmit).toBe(false);
    s=apply(s,verify);
    expect(status(s,recovery)).toBe("verified");
    expect(status(s,rotated)).toBe("verified");
    // Another rotation still satisfies the predicate but the actual credential changed.
    s=apply(s,{tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
    expect(inspect(s).objectives.find(o=>o.feedback===rotated)?.achieved).toBe(true);
    expect(status(s,rotated)).toBe("invalidated");expect(status(s,recovery)).toBe("verified");
    s=apply(s,{tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:false}});
    expect(status(s,managed)).toBe("invalidated");expect(status(s,recovery)).toBe("invalidated");
    s=apply(s,{tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:true}},
      {tool:"Identity desk",action:{type:"restoreSession",sessionId:"owner-laptop"}});
    expect(status(s,managed)).toBe("invalidated");expect(status(s,recovery)).toBe("invalidated");
    expect(status(s,"Unrecognized device has no access")).not.toBe("verified");
    s=apply(s,verify);
    expect(objectiveVerification(s).every(o=>o.status==="verified")).toBe(true);
    expect(perform(s,verify)).toBe(s);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  it("retains network checks through unrelated inspections and changes; requires recheck of restored staff access",()=>{
    let s=apply(begin("network-021",1),verify);
    const staff="Staff inventory probe delivered", web="Visitor web probe delivered", guest="Guest inventory probe blocked";
    expect(status(s,staff)).toBe("verified");
    s=apply(s,{tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}},setting("vlan","Guest VLAN"),setting("guest","Deny"));
    expect(status(s,staff)).toBe("verified");expect(status(s,web)).toBe("verified");
    expect(status(s,guest)).not.toBe("verified");
    s=apply(s,verify,setting("staff","Deny"));
    expect(status(s,staff)).toBe("invalidated");expect(status(s,guest)).toBe("verified");
    s=apply(s,setting("staff","Allow"));
    expect(status(s,staff)).toBe("invalidated");
    s=apply(s,verify);
    expect(objectiveVerification(s).every(o=>o.status==="verified")).toBe(true);
    s=apply(s,{tool:"Network map",action:{type:"inspect-device",id:"staff-pc"}});
    expect(objectiveVerification(s).every(o=>o.status==="verified")).toBe(true);
    expect(inspect(s).readyToSubmit).toBe(false);
  });

  it("requires re-verification of a changed but still strong MFA method without clearing calendar access",()=>{
    let s=apply(begin("personal-033",1),setting("mfa","Passkey"),verify);
    const mfa="Mailbox requires strong authentication",calendar="Approved calendar sync works";
    expect(status(s,mfa)).toBe("verified");expect(status(s,calendar)).toBe("verified");
    s=apply(s,setting("mfa","Authenticator"));
    expect(status(s,mfa)).toBe("invalidated");expect(status(s,calendar)).toBe("verified");
    expect(inspect(s).objectives.find(o=>o.feedback===mfa)?.achieved).toBe(true);
    s=apply(s,verify,setting("calendar","Revoked"),setting("calendar","Calendar read"));
    expect(status(s,calendar)).toBe("invalidated");expect(status(s,mfa)).toBe("verified");
    s=apply(s,verify);expect(status(s,calendar)).toBe("verified");
  });

  for(const [id,kept,field,off,on] of [
    ["breach-047","Dispatch routing remains available","critical","Isolated","Connected"],
    ["university-061","Institutional backup available","backup","Deny","Allow"],
  ] as const)it("keeps unrelated "+id+" checks while evidence, timeline and containment change",()=>{
    let s=apply(begin(id,1),verify);
    expect(status(s,kept)).toBe("verified");
    for(const record of scenarios[id].timeline){
      s=apply(s,{tool:"Evidence vault",action:{type:"collect",id:record}},{tool:"Evidence vault",action:{type:"preserve",id:record}},{tool:"timeline",record,add:true});
      expect(status(s,kept)).toBe("verified");
    }
    s=apply(s,setting("endpoint","Isolated"),verify);
    const timeline="Chronology matches the linked incident",preserved="Incident evidence preserved";
    expect(status(s,timeline)).toBe("verified");expect(status(s,preserved)).toBe("verified");
    const record=scenarios[id].timeline.at(-1)!;
    s=apply(s,{tool:"timeline",record,add:false},setting(field,off));
    expect(status(s,kept)).toBe("invalidated");expect(status(s,timeline)).toBe("invalidated");expect(status(s,preserved)).toBe("verified");
    s=apply(s,{tool:"timeline",record,add:true},setting(field,on));
    expect(status(s,timeline)).toBe("invalidated");expect(status(s,kept)).toBe("invalidated");
    s=apply(s,verify);expect(status(s,timeline)).toBe("verified");expect(status(s,kept)).toBe("verified");
  });

  it("tracks process dependency checks separately from policy changes in the AI job",()=>{
    const drafts="Approved drafting and indexing available",policy="Human approval required";
    let s=apply(begin("ai-073",1),setting("policy","Human review"),verify);
    expect(status(s,drafts)).toBe("verified");expect(status(s,policy)).toBe("verified");
    s=apply(s,{tool:"Process manager",action:{type:"suspend",processId:"send"}},setting("grant","Deny"));
    expect(status(s,drafts)).toBe("verified");expect(status(s,policy)).toBe("verified");
    s=apply(s,verify,{tool:"Process manager",action:{type:"suspend",processId:"core"}});
    expect(status(s,drafts)).toBe("invalidated");expect(status(s,policy)).toBe("verified");
    s=apply(s,{tool:"Process manager",action:{type:"restore",processId:"core"}});
    expect(status(s,drafts)).toBe("invalidated");
    s=apply(s,verify);expect(status(s,drafts)).toBe("verified");
  });

  it("replays historical operations actions at their original revisions; rejects stale/invalid operations and resets retry feedback",()=>{
    let state=fresh;
    const events:Action[]=[started];
    function step(a:Action){const next=transition(state,a);expect(next).not.toBe(state);events.push(a);state=next;}
    function op(payload:Operation){step({...command(state.operations!.revision,payload),attempt:state.attempt});}
    op({tool:"verify"});
    const old=state;
    expect(transition(state,command(0,{tool:"verify"}))).toBe(old);
    expect(transition(state,command(1,{tool:"Identity desk",action:{type:"restoreSession",sessionId:"tablet"}}))).toBe(old);
    op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
    expect(status(state.operations!,"Verified devices retain access")).toBe("verified");
    expect(transition(state,{type:"submit",jobId,attempt:1,revision:state.operations!.revision})).toBe(state);
    expect(state.ledger).toEqual(initial().ledger);
    expect(restore({version:2,id:"historical-operations",experience:"operations-v1",events})).toEqual(state);
    op(verify);
    step({type:"submit",jobId,attempt:1,revision:state.operations!.revision});
    expect(state.result?.tier).toBe("Failed");
    step({type:"retry",jobId});
    expect(objectiveVerification(state.operations!).every(o=>o.status==="unverified")).toBe(true);
    expect(state.operations!.state.verified).toBe(false);
    op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});
    op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});
    op(verify);
    expect(objectiveVerification(state.operations!).every(o=>o.status==="verified")).toBe(true);
    const submit:Action={type:"submit",jobId,attempt:2,revision:state.operations!.revision};
    step(submit);expect(transition(state,submit)).toBe(state);
    expect(state.ledger.filter(t=>t.id===jobId+"/attempt/2")).toHaveLength(1);
    expect(state.balance).toBe(1280);
    expect(restore({version:2,id:"historical-operations",experience:"operations-v1",events})).toEqual(state);
  });
});
