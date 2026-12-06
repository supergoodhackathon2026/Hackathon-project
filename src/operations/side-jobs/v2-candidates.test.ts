import {describe,it,expect} from "vitest";
import {sideJobFor,sideJobs,sideHarm} from "./index";
import {proposedScenarioVersion,proposedSideVariants} from "./v2-candidates";
import {begin,perform,inspect,objectiveVerification} from "../runtime";
import {validateCatalog} from "../../simulations/system-admin/model";
import {validateTopology} from "../../simulations/network/topology";

describe("version-aware Help Desk scenarios",()=>{
 it("preserves all six historical side registrations and stable advancement identities",()=>{
  expect(proposedScenarioVersion).toBe(2);
  expect(sideJobs).toHaveLength(6);
  expect(proposedSideVariants.size).toBe(3);
  for(const [id,v2] of proposedSideVariants){
   const v1=sideJobFor(id)!;
   expect(v2).not.toBe(v1);
   expect(sideJobFor(id,2)).toBe(v2);
   expect([v2.id,v2.group,v2.career,v2.company,v2.proposedReward]).toEqual([v1.id,v1.group,v1.career,v1.company,v1.proposedReward]);
   expect(v2.records.every(record=>!v1.records.some(old=>old.id===record.id))).toBe(true);
   expect(Object.keys(v2.settings)).not.toEqual(Object.keys(v1.settings));
   expect(v2.assistantTasks.every(task=>!v1.assistantTasks.some(old=>old.id===task.id))).toBe(true);
   if(v2.topology)expect(validateTopology(v2.topology)).toBe(v2.topology);
   if(v2.systemCatalog)expect(validateCatalog(v2.systemCatalog)).toBe(true);
  }
 });
 it("keeps original operations and rejects new records and settings on historical sessions",()=>{
  const cases=[["side-basic-connectivity","MP2","MV22","port","Office","link","Enabled"],["side-network-outage","RC2","RV21","archive","Allow","outbound","Reserve"],["side-app-dependency","LM2","LV22","catalogue","Catalogue read","reportGrant","Reports write"]];
  for(const [id,oldRecord,newRecord,oldKey,oldValue,newKey,newValue] of cases){
   const initial=begin(id,1);
   expect(perform(initial,{tool:"Evidence vault",action:{type:"collect",id:newRecord}})).toBe(initial);
   expect(perform(initial,{tool:"settings",key:newKey,value:newValue})).toBe(initial);
   expect(perform(initial,{tool:"Evidence vault",action:{type:"collect",id:oldRecord}})).not.toBe(initial);
   expect(perform(initial,{tool:"settings",key:oldKey,value:oldValue})).not.toBe(initial);
   const next=begin(id,1,2);
   expect(next.scenarioVersion).toBe(2);
   expect(perform(next,{tool:"Evidence vault",action:{type:"collect",id:oldRecord}})).toBe(next);
   expect(perform(next,{tool:"settings",key:oldKey,value:oldValue})).toBe(next);
   expect(perform(next,{tool:"Evidence vault",action:{type:"collect",id:newRecord}})).not.toBe(next);
   expect(perform(next,{tool:"settings",key:newKey,value:newValue})).not.toBe(next);
  }
 });
});

it("distinguishes non-destructive evidence handling from protected service loss",()=>{
 for(const job of sideJobs){
  const id=job.records[0].id,start=begin(job.id,1);
  const collected=perform(start,{tool:"Evidence vault",action:{type:"collect",id}});
  const remove={tool:"Evidence vault",action:{type:"remove",id}} as const;
  const removed=perform(collected,remove);
  expect(removed.state.evidence.collected).not.toContain(id);
  expect(sideHarm(collected,removed,remove)).toEqual([]);
  const preserved=perform(collected,{tool:"Evidence vault",action:{type:"preserve",id}});
  expect(perform(preserved,remove)).toBe(preserved);
  expect(preserved.state.evidence.preserved[0].id).toBe(id);
  expect(inspect(preserved).readyToSubmit).toBe(false);
 }
 const s=begin("breach-047",1);
 const verified=perform(s,{tool:"verify"});
 const interrupted=perform(verified,{tool:"settings",key:"critical",value:"Isolated"});
 expect(inspect(interrupted).readyToSubmit).toBe(false);
 expect(objectiveVerification(interrupted).find(o=>o.title==="Dispatch routing remains available")?.status).toBe("invalidated");
});
