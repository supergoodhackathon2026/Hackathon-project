import {describe,it,expect} from "vitest";
import {begin,perform,inspect,type Session,type Operation} from "../../operations/runtime";
import {operationTasks,patchTasks,type GuideTask} from "./developerGuide";
import {job,initialState,act,evaluate} from "../patching/model";
const ids=["nd-014","network-021","personal-033","breach-047","university-061","ai-073","side-account-recovery","side-basic-connectivity","side-folder-permissions","side-service-configuration","side-network-outage","side-app-dependency"];
function operation(t:GuideTask,s:Session):Operation{
 if(t.kind==="setting")return {tool:"settings",key:t.key,value:t.value!};
 if(t.kind==="device"||t.kind==="link")return {tool:"Network map",action:{type:t.kind==="device"?"inspect-device":"inspect-link",id:t.key}};
 if(t.kind==="process")return {tool:"Process manager",action:{type:t.action==="restore"?"restore":"suspend",processId:t.key}};
 if(t.kind==="evidence")return {tool:"Evidence vault",action:{type:t.action==="collect"?"collect":"preserve",id:t.key}};
 if(t.kind==="identity"){
  if(t.key.startsWith("toggle:"))return {tool:"Identity desk",action:{type:"setAccountEnabled",accountId:t.account!,enabled:true}};
  if(t.key.startsWith("reset:"))return {tool:"Identity desk",action:{type:"resetCredentials",accountId:t.account!}};
  if(t.key.startsWith("recovery:"))return {tool:"Identity desk",action:{type:"setRecovery",accountId:t.account!,recoveryId:t.value!}};
  const sessionId=t.key.slice("session:".length);return {tool:"Identity desk",action:{type:s.state.identity!.sessions.find(x=>x.id===sessionId)!.active?"revokeSession":"restoreSession",sessionId}};
 }
 if(t.key.startsWith("timeline-append:"))return {tool:"timeline",record:t.key.slice("timeline-append:".length),add:true};
 if(t.key==="verify")return {tool:"verify"};
 throw Error("Unexpected guide task "+JSON.stringify(t));
}
describe("Developer guide projects accepted state, never creates progress",()=>{
 for(const version of [1,2] as const)for(const id of ids)it(id+" scenario "+version+" reaches current verification",()=>{
  let s=begin(id,1,version);const visited=new Set<string>();
  expect(operationTasks("campaign",s)).toEqual([]);expect(operationTasks(undefined,s)).toEqual([]);
  for(let n=0;n<80;n++){
   const before=JSON.stringify(s),tasks=operationTasks("developer",s,visited);expect(JSON.stringify(s)).toBe(before);
   expect(tasks.length).toBeGreaterThan(0);const t=tasks[0];
   if(t.kind==="identity"&&t.key.startsWith("event:")){visited.add(t.key);continue;}
   if(t.key==="submit"){expect(s.state.verified).toBe(true);expect(inspect(s).objectives.every(o=>o.achieved)).toBe(true);return;}
   const next=perform(s,operation(t,s));expect(next,"task "+JSON.stringify(t)).not.toBe(s);s=next;
  }
  throw Error("Guide did not reach submission: "+id+" "+version);
 });
 it("returns to an actual lost legitimate service and preserves stale verification semantics",()=>{
  let s=begin("nd-014",1,2);const visited=new Set(["event:remote"]);
  for(let i=0;i<10;i++){const t=operationTasks("developer",s,visited)[0];if(t.key==="submit")break;s=perform(s,operation(t,s));}
  expect(operationTasks("developer",s,visited)[0].key).toBe("submit");
  s=perform(s,{tool:"Identity desk",action:{type:"revokeSession",sessionId:"owner-laptop"}});
  expect(s.state.verified).toBe(false);expect(operationTasks("developer",s,visited).map(t=>t.key)).toContain("session:owner-laptop");
 });
 it("uses actual patch inspection, deployment and verification; no ordinary guide",()=>{
  let s=initialState();expect(patchTasks("campaign",job,s)).toEqual([]);
  for(let i=0;i<20;i++){const t=patchTasks("developer",job,s)[0];if(t.key==="patch-submit"){expect(evaluate(job,s).complete).toBe(true);return;}
   if(t.action==="deploy")s=act(job,s,{type:"patch",device:t.key,patch:t.value!});
   else s=act(job,s,{type:t.action==="inspect"?"inspect":"verify",device:t.key});
  }throw Error("Patch guide did not complete");
 });
});
