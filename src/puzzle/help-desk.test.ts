import {describe,it,expect} from "vitest";
import {initial,transition,campaignComplete,type Action} from "../game";
import {newCampaign,restore,recordAction,storageKey} from "../save";
import {parseBackup,serializeBackup} from "../saveBackup";
import {helpDeskPolicy,puzzlePolicy,type CampaignMode} from "../economy/policy";
import {economyAdapter} from "../economy/adapter";
import {careerMap} from "../puzzle/rules";
import type {Operation} from "../operations/runtime";

function play(mode:CampaignMode="campaign"){
 let journal=newCampaign(4,mode),state=restore(journal);
 function act(a:Action){const next=transition(state,a);expect(next,JSON.stringify(a)).not.toBe(state);journal=recordAction(journal,state,a);state=next;expect(restore(journal)).toEqual(state);}
 function start(id:string){act({type:"start",jobId:id,experience:"operations-v1"});}
 function op(payload:Operation){act({type:"operate",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision,moduleId:"operations",schemaVersion:1,payload});}
 function file(){op({tool:"verify"});act({type:"submit",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision});}
 function solveIdentity(){op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});file();}
 return {get state(){return state},get journal(){return journal},act,start,op,file,solveIdentity};
}
describe("Help Desk v5 policy and isolated developer reducer",()=>{
 it("preserves historical price snapshots and rejects cross-mode saves",()=>{
  expect(initial(3).balance).toBe(1000);expect(puzzlePolicy.employees.kit.cost).toBe(180);
  expect(initial(4).balance).toBe(200);expect(helpDeskPolicy.employees.kit.cost).toBe(1000);expect(helpDeskPolicy.employees.dev.cost).toBe(2000);
  expect(economyAdapter(helpDeskPolicy).jobs).toHaveLength(13);
  for(const mode of ["campaign","developer"] as const){const c=newCampaign(4,mode);expect(parseBackup(serializeBackup(c),mode).state).toEqual(initial(4,mode));expect(()=>parseBackup(serializeBackup(c),mode==="campaign"?"developer":"campaign")).toThrow("different mode");}
  expect(storageKey("campaign")).not.toBe(storageKey("developer"));
  expect(()=>parseBackup(serializeBackup(newCampaign(3)),"developer")).toThrow("different mode");
  expect(()=>restore({...newCampaign(4),scenarioVersion:2})).toThrow();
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
});
