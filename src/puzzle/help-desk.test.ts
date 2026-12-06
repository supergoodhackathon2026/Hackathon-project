import {solutions,mistakes} from "../operations/side-jobs/test-fixtures";
import {requirements,members} from "./rules";
import {describe,it,expect} from "vitest";
import {initial,transition,campaignComplete,type Action} from "../game";
import {newCampaign,restore,recordAction,storageKey} from "../save";
import {parseBackup,serializeBackup} from "../saveBackup";
import {helpDeskPolicy,puzzlePolicy,type CampaignMode} from "../economy/policy";
import {economyAdapter} from "../economy/adapter";
import {careerMap} from "../puzzle/rules";
import type {Operation} from "../operations/runtime";

function play(mode:CampaignMode="campaign",scenarioVersion:1|2=1){
 let journal=newCampaign(4,mode,scenarioVersion),state=restore(journal);
 function act(a:Action){const next=transition(state,a);expect(next,JSON.stringify(a)).not.toBe(state);journal=recordAction(journal,state,a);state=next;expect(restore(journal)).toEqual(state);}
 function patch(action:import("../simulations/patching/model").Action){act({type:"simulation",jobId:state.activeJobId!,attempt:state.attempt,step:state.simulationStep!,action});}
 function start(id:string){act({type:"start",jobId:id,experience:"operations-v1"});}
 function op(payload:Operation){act({type:"operate",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision,moduleId:"operations",schemaVersion:1,payload});}
 function file(){op({tool:"verify"});act({type:"submit",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision});}
 function solveIdentity(){op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});file();}
 return {get state(){return state},get journal(){return journal},act,start,op,file,solveIdentity,patch};
}
describe("Help Desk v5 policy and isolated developer reducer",()=>{
 it("preserves historical price snapshots and rejects cross-mode saves",()=>{
  expect(initial(3).balance).toBe(1000);expect(puzzlePolicy.employees.kit.cost).toBe(180);
  expect(initial(4).balance).toBe(200);expect(helpDeskPolicy.employees.kit.cost).toBe(1000);expect(helpDeskPolicy.employees.dev.cost).toBe(2000);
  expect(economyAdapter(helpDeskPolicy).jobs).toHaveLength(13);
  for(const mode of ["campaign","developer"] as const){const c=newCampaign(4,mode);expect(parseBackup(serializeBackup(c),mode).state).toEqual(initial(4,mode));expect(()=>parseBackup(serializeBackup(c),mode==="campaign"?"developer":"campaign")).toThrow("different mode");}
  expect(storageKey("campaign")).not.toBe(storageKey("developer"));
  expect(()=>parseBackup(serializeBackup(newCampaign(3)),"developer")).toThrow("different mode");
  expect(restore({...newCampaign(4),scenarioVersion:2}).scenarioVersion).toBe(2);
  expect(()=>restore({...newCampaign(4),scenarioVersion:3})).toThrow();
 });
 it("charges actual Intern harm once, preserves repairs, and rejects unaffordable hires",()=>{
  const p=play();expect(transition(p.state,{type:"hire",employeeId:"kit"})).toBe(p.state);expect(transition(p.state,{type:"hire",employeeId:"dev"})).toBe(p.state);
  p.start("nd-014");p.op({tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:false}});
  expect(p.state.balance).toBe(185);expect(p.state.ledger.at(-1)?.consequence).toMatchObject({jobId:"nd-014",normalPenalty:15,chargedAmount:15,hypothetical:false});
  p.op({tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:true}});expect(p.state.balance).toBe(185);
  p.act({type:"hint",jobId:"nd-014",revision:p.state.operations!.revision,index:0});expect(p.state.balance).toBe(175);
  p.op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});p.op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});p.op({tool:"Identity desk",action:{type:"restoreSession",sessionId:"owner-laptop"}});p.file();expect(p.state.balance).toBe(475);
 });
 it("uses neutral recovery after both paid failures",()=>{
  const p=play();p.start("nd-014");p.file();expect(p.state.balance).toBe(170);p.start("side-account-recovery");p.file();expect(p.state.balance).toBe(144);
  p.act({type:"startRecovery",jobId:"nd-014"});p.act({type:"hint",jobId:"nd-014",index:0,revision:0});p.file();expect(p.state.balance).toBe(144);
  p.act({type:"startRecovery",jobId:"nd-014"});p.solveIdentity();expect(p.state.balance).toBe(144);expect(p.state.puzzle?.credits.identity?.mode).toBe("recovery");expect(p.state.reports["nd-014"].tier).toBe("Failed");
 });
 it("developer opens every real job, repeats attempts, keeps simulated harm, and charges nothing",()=>{
  const p=play("developer"),normal=play();const untouched=serializeBackup(normal.journal);
  expect(careerMap({...p.state,puzzle:p.state.puzzle!},economyAdapter(helpDeskPolicy).jobs.map(j=>j.id)).filter(x=>x.canStartPaid)).toHaveLength(13);
  p.act({type:"hire",employeeId:"kit"});p.act({type:"hire",employeeId:"dev"});p.act({type:"buyCosmetic",cosmeticId:"desk-white"});
  expect(p.state.balance).toBe(200);expect(p.state.assistants).toHaveLength(2);expect(p.state.office.ownedCosmeticIds).toContain("desk-white");
  p.start("nd-014");p.op({tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:false}});
  expect(p.state.operations?.state.identity?.accounts.find(a=>a.id==="owner")?.enabled).toBe(false);
  expect(p.state.ledger.at(-1)?.consequence).toMatchObject({normalPenalty:15,chargedAmount:0,hypothetical:true});
  const attempt=p.state.attempt;p.act({type:"restartAssignment",jobId:"nd-014",attempt});expect(p.state.attempt).toBe(attempt+1);expect(p.state.operations?.state.identity?.accounts.find(a=>a.id==="owner")?.enabled).toBe(true);
  expect(transition(p.state,{type:"restartAssignment",jobId:"nd-014",attempt})).toBe(p.state);
  p.act({type:"hint",jobId:"nd-014",index:0,revision:0});p.solveIdentity();expect(p.state.result?.delta).toBe(0);p.start("nd-014");p.act({type:"hint",jobId:"nd-014",index:0,revision:0});p.file();expect(p.state.balance).toBe(200);expect(campaignComplete(p.state)).toBe(false);
  p.start("side-app-dependency");expect(p.state.activeJobId).toBe("side-app-dependency");expect(parseBackup(serializeBackup(p.journal),"developer").state).toEqual(p.state);
  expect(serializeBackup(normal.journal)).toBe(untouched);
 });
 it("audits each registered side assignment through real transitions, including security regressions and no refunds",()=>{
  const p=play("developer");
  for(const id of Object.keys(solutions)){
   p.start(id);const beginning=p.state.ledger.length;
   for(const operation of solutions[id])p.op(operation);
   expect(p.state.ledger).toHaveLength(beginning);
   const [bad,repair]=mistakes[id];p.op(bad);const receipt=p.state.ledger.at(-1)!;
   expect(receipt.consequence).toMatchObject({jobId:id,hypothetical:true,chargedAmount:0});
   expect(receipt.consequence!.affected.length).toBeGreaterThan(0);
   const count=p.state.ledger.length;p.op(repair);expect(p.state.ledger).toHaveLength(count);
   p.file();expect(p.state.result?.tier).toBe("Exceptional");
  }
  expect(p.state.balance).toBe(200);
 });
 it("replays all three v2 variants, real delegated collection, repair and hypothetical receipts",()=>{
  const p=play("developer",2);p.act({type:"hire",employeeId:"kit"});p.act({type:"hire",employeeId:"dev"});
  const setting=(key:string,value:string):Operation=>({tool:"settings",key,value});
  const collect=(id:string):Operation=>({tool:"Evidence vault",action:{type:"collect",id}});
  const preserve=(id:string):Operation=>({tool:"Evidence vault",action:{type:"preserve",id}});
  const device=(id:string):Operation=>({tool:"Network map",action:{type:"inspect-device",id}});
  const link=(id:string):Operation=>({tool:"Network map",action:{type:"inspect-link",id}});
  const cases:{id:string;task:string;record:string;ops:Operation[];bad:Operation;repair:Operation;fee:number}[]=[
   {id:"side-basic-connectivity",task:"collect-bench-closeout",record:"MV22",ops:[device("label-station"),link("l4"),setting("link","Enabled")],bad:setting("queue","Stopped"),repair:setting("queue","Running"),fee:15},
   {id:"side-network-outage",task:"collect-provider-bulletin",record:"RV21",ops:[device("primary-router"),device("reserve-router"),link("reserve-core"),collect("RV23"),preserve("RV23"),setting("outbound","Reserve"),setting("returnRoute","Reserve")],bad:setting("returnRoute","Primary"),repair:setting("returnRoute","Reserve"),fee:40},
   {id:"side-app-dependency",task:"collect-service-agreement-v2",record:"LV22",ops:[{tool:"Process manager",action:{type:"restore",processId:"image-index"}},setting("reportGrant","Reports write")],bad:setting("reportGrant","All resources"),repair:setting("reportGrant","Reports write"),fee:40}
  ];
  for(const c of cases){p.start(c.id);
   p.act({type:"assignAssistantTask",jobId:c.id,attempt:p.state.attempt,employeeId:"dev",taskId:c.task,revision:p.state.operations!.revision});
   p.act({type:"completeAssistantTask",jobId:c.id,attempt:p.state.attempt,employeeId:"dev",taskId:c.task,revision:p.state.operations!.revision});
   expect(p.state.operations!.state.evidence.collected).toContain(c.record);p.op(preserve(c.record));for(const op of c.ops)p.op(op);
   const n=p.state.ledger.length;p.op(c.bad);expect(p.state.ledger).toHaveLength(n+1);expect(p.state.ledger.at(-1)?.consequence).toMatchObject({jobId:c.id,normalPenalty:c.fee,chargedAmount:0,hypothetical:true});p.op(c.repair);expect(p.state.ledger).toHaveLength(n+1);
   p.file();expect(p.state.result).toMatchObject({tier:"Exceptional",score:100,delta:0,scenarioVersion:2});expect(parseBackup(serializeBackup(p.journal),"developer").state).toEqual(p.state);
  }expect(p.state.balance).toBe(200);
 });
 it("audits main-job accepted harm, free investigation and financial failure receipts",()=>{
  const p=play("developer");
  const setting=(key:string,value:string):Operation=>({tool:"settings",key,value});
  const test=(id:string,prepare:Operation[],bad:Operation,repair:Operation)=>{
   p.start(id);for(const x of prepare)p.op(x);
   const before=p.state.ledger.length;p.op(bad);expect(p.state.ledger.length).toBe(before+1);
   const receipt=p.state.ledger.at(-1)!;expect(receipt.consequence).toMatchObject({jobId:id,hypothetical:true,chargedAmount:0});
   const count=p.state.ledger.length;
   const stale:Action={type:"operate",jobId:id,attempt:p.state.attempt,revision:p.state.operations!.revision,moduleId:"operations",schemaVersion:1,payload:bad};
   expect(transition(p.state,stale)).toBe(p.state);p.op(repair);expect(p.state.ledger).toHaveLength(count);p.file();
  };
  test("nd-014",[],{tool:"Identity desk",action:{type:"revokeSession",sessionId:"desk"}},{tool:"Identity desk",action:{type:"restoreSession",sessionId:"desk"}});
  test("network-021",[setting("vlan","Guest VLAN"),setting("guest","Deny")],setting("guest","Allow"),setting("guest","Deny"));
  test("personal-033",[setting("mfa","Passkey")],setting("mfa","Password only"),setting("mfa","Passkey"));
  test("breach-047",[{tool:"Evidence vault",action:{type:"collect",id:"I3"}},{tool:"Evidence vault",action:{type:"preserve",id:"I3"}}],setting("critical","Isolated"),setting("critical","Connected"));
  test("university-061",[setting("exam","Running")],setting("backup","Deny"),setting("backup","Allow"));
  test("ai-073",[],{tool:"Process manager",action:{type:"suspend",processId:"core"}},{tool:"Process manager",action:{type:"restore",processId:"core"}});
  p.start("patching-052");p.patch({type:"inspect",device:"desk"});const before=p.state.ledger.length;p.patch({type:"patch",device:"desk",patch:"beta"});
  expect(p.state.ledger).toHaveLength(before+1);expect(p.state.ledger.at(-1)?.consequence).toMatchObject({jobId:"patching-052",normalPenalty:25,chargedAmount:0,hypothetical:true});
  p.patch({type:"patch",device:"desk",patch:"stable"});p.patch({type:"verify",device:"desk"});p.patch({type:"inspect",device:"server"});p.patch({type:"patch",device:"server",patch:"stable"});p.patch({type:"verify",device:"server"});p.patch({type:"inspect",device:"office"});p.patch({type:"verify",device:"office"});p.patch({type:"submit"});expect(p.state.result?.delta).toBe(0);
  expect(p.state.balance).toBe(200);
 });

});
