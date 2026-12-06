import {describe,it,expect} from "vitest";
import {newCampaign,recordAction,restore} from "../save";
import {assistantScope,assistantReceipt,type DelegationAction} from "./delegation";
import {executeAssistantAssignment} from "./execute-assistant";
import type {Action} from "../game";
describe("atomic manual assistant assignment",()=>{
 function setup(){
  let journal=newCampaign(4,"developer",2);
  for(const action of [{type:"hire",employeeId:"kit"},{type:"start",jobId:"nd-014",experience:"operations-v1"}] as Action[])journal=recordAction(journal,restore(journal),action);
  const state=restore(journal);
  const action:DelegationAction={type:"assignAssistantTask",jobId:"nd-014",attempt:state.attempt,employeeId:"kit",taskId:"rotate-exposed-credential",...assistantScope(state)!};
  return {journal,state,action};
 }
 it("commits two historical events atomically and prevents duplicate replay",()=>{
  const {journal,state,action}=setup(),next=executeAssistantAssignment(journal,state,action),after=restore(next);
  expect(next.events.slice(-2).map(a=>a.type)).toEqual(["assignAssistantTask","completeAssistantTask"]);
  expect(assistantReceipt(after,"kit")?.status).toBe("completed");
  expect(assistantReceipt(after,"kit")?.finding).toBeTruthy();
  expect(after.operations?.state.identity?.accounts.find(a=>a.id==="owner")?.credentialExposed).toBe(false);
  expect(after.assistants[0].completedTasks).toBe(1);expect(after.balance).toBe(state.balance);
  expect(executeAssistantAssignment(next,after,action)).toBe(next);
  expect(executeAssistantAssignment(journal,state,{...action,revision:999})).toBe(journal);
 });
 it("can complete an existing historical reservation without assigning twice",()=>{
  const {journal,state,action}=setup(),reserved=recordAction(journal,state,action),current=restore(reserved);
  const next=executeAssistantAssignment(reserved,current,{...action,type:"completeAssistantTask"});
  expect(next.events.length).toBe(reserved.events.length+1);
  expect(assistantReceipt(restore(next),"kit")?.status).toBe("completed");
 });
});
