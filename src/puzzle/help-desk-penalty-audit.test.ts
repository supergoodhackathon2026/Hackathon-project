import {describe,it,expect} from "vitest";
import {delegationFixture} from "./delegation-fixture";
import {transition} from "../game";
import {restore} from "../save";
import {operationHarm,harmCost} from "./harm";
import {begin,perform,inspect,type Operation} from "../operations/runtime";
import {solutions} from "../operations/side-jobs/test-fixtures";
import {sideJobFor} from "../operations/side-jobs";
import {processStatuses} from "../simulations/system-admin/model";
import {automationCatalog} from "../operations/scenarios";

describe("Help Desk penalty audit — existing authoritative effects",()=>{
 it("suspending the shared scheduler interrupts two legitimate services; restoration does not refund",()=>{
  const p=delegationFixture();p.throughJunior();p.start("breach-047");p.breach();p.start("patching-052");p.patching();p.start("university-061");p.university();p.start("ai-073");
  const before=p.state,operation:Operation={tool:"Process manager",action:{type:"suspend",processId:"core"}};
  p.op(operation);const after=p.state;
  expect(operationHarm(before.operations!,after.operations!,operation)).toContain("Approved drafting and indexing available");
  expect(processStatuses(automationCatalog,after.operations!.state.system)).toMatchObject({core:"suspended",draft:"blocked",index:"blocked"});
  expect(after.balance).toBe(before.balance-harmCost["Senior Analyst"]);
  expect(after.ledger.slice(before.ledger.length)).toHaveLength(1);
  const rejected=transition(after,{type:"operate",jobId:"ai-073",attempt:before.attempt,revision:before.operations!.revision,moduleId:"operations",schemaVersion:1,payload:operation});
  expect(rejected).toBe(after);
  p.op({tool:"Process manager",action:{type:"restore",processId:"core"}});
  expect(p.state.balance).toBe(after.balance);expect(restore(p.campaign)).toEqual(p.state);
 });
 it("incompatible deployment leaves installed release unchanged, counts mistake and charges only existing authoritative harm",()=>{
  const p=delegationFixture();p.throughJunior();p.start("breach-047");p.breach();p.start("patching-052");
  p.patch({type:"inspect",device:"desk"});const before=p.state;
  p.patch({type:"patch",device:"desk",patch:"beta"});
  expect(p.state.simulation!.installed).toEqual(before.simulation!.installed);
  expect(p.state.simulation!.mistakes).toBe(before.simulation!.mistakes+1);
  expect(p.state.balance).toBe(before.balance-harmCost.Junior);
  expect(p.state.ledger.slice(before.ledger.length)).toHaveLength(1);
  p.patch({type:"patch",device:"desk",patch:"stable"});
  expect(p.state.balance).toBe(before.balance-harmCost.Junior);
  expect(p.state.simulation!.verified).not.toContain("desk");
 });
 it("identifies actual protected security and service regressions, not preexisting defects or rejected no-ops",()=>{
  const cases:{id:string;action:Operation;effect:string}[]=[
   {id:"side-folder-permissions",action:{tool:"settings",key:"finance",value:"Read"},effect:"Finance archive remains restricted"},
   {id:"side-service-configuration",action:{tool:"settings",key:"binding",value:"All interfaces"},effect:"Private listener retained"},
   {id:"side-service-configuration",action:{tool:"Process manager",action:{type:"suspend",processId:"storage"}},effect:"Orders accepted"},
   {id:"side-app-dependency",action:{tool:"Process manager",action:{type:"suspend",processId:"broker"}},effect:"Internal catalogue available"},
  ];
  for(const c of cases){
   let s=begin(c.id,1);
   // Bring the scenario to the approved operational configuration using real actions.
   for(const op of solutions[c.id])s=perform(s,op);
   expect(inspect(s).objectives.every(o=>o.achieved)).toBe(true);
   const after=perform(s,c.action);expect(after).not.toBe(s);
   expect(operationHarm(s,after,c.action)).toContain(c.effect);
   expect(operationHarm(after,perform(after,c.action),c.action)).toEqual([]);
   expect(sideJobFor(c.id)).toBeDefined();
  }
 });
});
