import {describe,it,expect} from "vitest";
import {sideJobFor,sideJobs} from "./index";
import {proposedScenarioVersion,proposedSideVariants} from "./v2-candidates";
import {begin,perform} from "../runtime";
import {validateCatalog} from "../../simulations/system-admin/model";
import {validateTopology} from "../../simulations/network/topology";

describe("unregistered Help Desk scenario proposals",()=>{
 it("preserves all six historical side registrations and stable advancement identities",()=>{
  expect(proposedScenarioVersion).toBe(2);
  expect(sideJobs).toHaveLength(6);
  expect(proposedSideVariants.size).toBe(3);
  for(const [id,v2] of proposedSideVariants){
   const v1=sideJobFor(id)!;
   expect(v2).not.toBe(v1);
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
  }
 });
});
