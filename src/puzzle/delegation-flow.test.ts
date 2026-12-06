import {describe,it,expect} from "vitest";
import {delegationFixture} from "./delegation-fixture";
import {executeDelegatedTask} from "./delegation-flow";
import {assistantReceipt} from "./delegation";
import {transition} from "../game";
import {restore} from "../save";
import type {DelegationAction} from "./delegation";

function fixture(){
 const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});p.start("nd-014");
 const actions:DelegationAction[]=[];
 const dispatch=async(a:DelegationAction)=>{actions.push(a);if(transition(p.state,a)===p.state)return false;p.step(a);return true;};
 const read=()=>({campaignId:p.campaign.id,state:p.state});
 return {p,actions,dispatch,read};
}
describe("explicit confirmed delegation flow",()=>{
 it("performs actual work with one intent and two accepted events, never settlement",async()=>{
  const {p,actions,dispatch,read}=fixture(),before=p.state;
  const a=p.command("kit","rotate-exposed-credential","assignAssistantTask");
  expect(await executeDelegatedTask(a,read,dispatch)).toBe("completed");
  expect(actions.map(x=>x.type)).toEqual(["assignAssistantTask","completeAssistantTask"]);
  expect(assistantReceipt(p.state,"kit")?.status).toBe("completed");
  expect(p.state.operations!.state.identity!.accounts.find(x=>x.id==="owner")!.credentialExposed).toBe(false);
  expect(p.state.operations!.state.verified).toBe(false);
  expect(p.state.balance).toBe(before.balance);expect(p.state.ledger).toEqual(before.ledger);
  expect(restore(p.campaign)).toEqual(p.state);
  expect(await executeDelegatedTask(a,read,dispatch)).toBe("changed");expect(actions).toHaveLength(2);
 });
 it("rejects assignment without dispatching completion",async()=>{
  const {p,read}=fixture();const a=p.command("kit","rotate-exposed-credential","assignAssistantTask");
  const calls:string[]=[];
  expect(await executeDelegatedTask(a,read,async x=>{calls.push(x.type);return false})).toBe("rejected");
  expect(calls).toEqual(["assignAssistantTask"]);expect(assistantReceipt(p.state,"kit")).toBeUndefined();
 });
 it("never completes after another accepted action makes scope stale",async()=>{
  const {p,dispatch,read,actions}=fixture();
  const a=p.command("kit","rotate-exposed-credential","assignAssistantTask");
  expect(await executeDelegatedTask(a,read,async x=>{const ok=await dispatch(x);if(x.type==="assignAssistantTask")p.op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});return ok})).toBe("changed");
  expect(actions).toHaveLength(1);expect(assistantReceipt(p.state,"kit")?.status).toBe("assigned");
  expect(await executeDelegatedTask(p.command("kit","rotate-exposed-credential","assignAssistantTask"),read,dispatch)).toBe("completed");
 });
 it("requires explicit retry after interruption and respects duplicate requests",async()=>{
  const {p,dispatch,read,actions}=fixture();let alive=true;
  const a=p.command("kit","review-auth-inventory","assignAssistantTask");
  expect(await executeDelegatedTask(a,read,async x=>{const ok=await dispatch(x);alive=false;return ok},()=>alive)).toBe("interrupted");
  expect(assistantReceipt(p.state,"kit")?.status).toBe("assigned");expect(actions).toHaveLength(1);
  expect(restore(p.campaign)).toEqual(p.state);
  const both=await Promise.all([executeDelegatedTask(a,read,dispatch),executeDelegatedTask(a,read,dispatch)]);
  expect(both.filter(x=>x==="completed")).toHaveLength(1);
  expect(p.state.assistants.find(x=>x.id==="kit")?.completedTasks).toBe(1);
  expect(assistantReceipt(p.state,"kit")?.finding).toContain("recorded sign-in events");
 });
 it("does not proceed if campaign identity changed between accepted dispatches",async()=>{
  const {p,dispatch,read,actions}=fixture();let changed=false;
  expect(await executeDelegatedTask(p.command("kit","review-auth-inventory","assignAssistantTask"),()=>({...read(),campaignId:changed?"other":p.campaign.id}),async x=>{const ok=await dispatch(x);changed=true;return ok})).toBe("changed");
  expect(actions).toHaveLength(1);
 });
});
