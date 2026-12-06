import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {Staff} from "../Staff";
import {initial,transition} from "../game";
import {restore} from "../save";
import {delegationFixture} from "./delegation-fixture";
import {availableAssistantTasks,assistantReceipt} from "./delegation";
import {sideJobs} from "../operations/side-jobs";
import {solutions} from "../operations/side-jobs/test-fixtures";
import {activeTimeStatistics,describeActiveTime,activeTimeFromJournal} from "../practice/active-time";
import {CampaignStatisticsView} from "../practice/CampaignStatisticsView";
import {campaignStatistics} from "../practice/statistics";

describe("controlled Help Desk assistance and statistics",()=>{
 it("shows explicit task entry, selection, assignment guidance and no obsolete earnings promise",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.start("nd-014");
  const markup=renderToStaticMarkup(createElement(Staff,{state:p.state,hire:()=>{},delegate:()=>{},compact:true}));
  for(const label of ["Request Assistance","Assign tasks","Kit Rowan · Assign task","Choose task","Select an eligible task","rotate-exposed-credential"])expect(markup).toContain(label);
  expect(markup).not.toMatch(/no passive (income|earnings)/i);
  const dashboard=renderToStaticMarkup(createElement(Staff,{state:p.state,hire:()=>{}}));
  expect(dashboard).toContain("Resume the active job to assign or complete assistant work.");
 });
 it("consumes controlled effective quotes, fails closed without developer projection and preserves historical pricing",()=>{
  const p=initial(3);
  const blocked=renderToStaticMarkup(createElement(Staff,{state:p,hire:()=>{},hireOptions:[{employeeId:"kit",cost:1000,canHire:false,reason:"Insufficient funds"},{employeeId:"dev",cost:2000,canHire:false,reason:"Insufficient funds"}]}));
  expect(blocked).toContain("$1,000 once");expect(blocked).toContain("$2,000 once");expect(blocked).toContain("Insufficient funds");
  expect(blocked).toMatch(/<button disabled=""[^>]*>Hire Kit Rowan/);
  const sandbox=renderToStaticMarkup(createElement(Staff,{state:p,hire:()=>{},mode:"developer",hireOptions:[{employeeId:"kit",cost:0,canHire:true},{employeeId:"dev",cost:0,canHire:true}]}));
  expect(sandbox.match(/Free in Developer Mode/g)).toHaveLength(2);expect(sandbox).not.toContain("Insufficient funds");
  const missing=renderToStaticMarkup(createElement(Staff,{state:p,hire:()=>{},mode:"developer"}));
  expect(missing).toContain("Hiring price unavailable");expect(missing).toMatch(/<button disabled=""[^>]*>Hire Dev Park/);
  expect(renderToStaticMarkup(createElement(Staff,{state:p,hire:()=>{}}))).toContain("$180 once");
 });
 it("displays complete, prospective, zero and unavailable time without using assistant clocks",()=>{
  expect(describeActiveTime(3661000,"complete").value).toBe("1h 1m 1s");
  expect(describeActiveTime(0,"complete").value).toBe("0h 0m 0s");
  expect(describeActiveTime(62000,"prospective").note).toContain("Earlier time is unknown");
  expect(activeTimeStatistics({activeTimeMs:-1,coverage:"complete"}).activeCampaignTime).toBeNull();
  expect(activeTimeStatistics({activeTimeMs:1.5,coverage:"complete"}).activeCampaignTime).toBeNull();
  expect(activeTimeStatistics().activeCampaignTime).toBeNull();
  const s=campaignStatistics({...initial(),workTime:3600});
  expect(s.activeCampaignTime).toBeNull();
  const html=renderToStaticMarkup(createElement(CampaignStatisticsView,{statistics:{...s,...activeTimeStatistics({activeTimeMs:3723000,coverage:"prospective"})},eligibleIds:[],onPractice:()=>{}}));
  expect(html).toContain("1h 2m 3s");expect(html).toContain("Earlier time is unknown.");
 });
 it("executes one registered task for all six side assignments, retaining actual records and journal",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});
  function solve(id:string){
   p.start(id);const side=sideJobs.find(j=>j.id===id)!;
   const employee=side.career==="Intern"?"kit":"dev";
   const descriptor=side.assistantTasks.find(t=>t.employeeIds.some(e=>e===employee))!;
   const before=p.state;expect(availableAssistantTasks(before,employee).map(t=>t.id)).toContain(descriptor.id);
   p.delegate(employee,descriptor.id);
   expect(assistantReceipt(p.state,employee)?.status).toBe("completed");
   expect(p.state.balance).toBe(before.balance);expect(p.state.ledger).toEqual(before.ledger);
   expect(p.state.operations!.state.verified).toBe(false);
   const op=descriptor.action;
   if(op.tool==="Evidence vault")expect(p.state.operations!.state.evidence.collected).toContain(op.action.id);
   else if(op.tool==="Network map"&&op.action.type==="inspect-device")expect(p.state.operations!.state.network.inspectedDevices).toContain(op.action.id);
   else if(op.tool==="Network map"&&op.action.type==="inspect-link")expect(p.state.operations!.state.network.inspectedLinks).toContain(op.action.id);
   else throw Error("Unexpected authored task type");
   expect(availableAssistantTasks(p.state,employee)).toHaveLength(0);
   for(const action of solutions[id]){
    if(JSON.stringify(action)===JSON.stringify(op))continue;
    p.op(action);
   }
   p.submit();expect(p.state.result?.tier).toBe("Exceptional");expect(restore(p.campaign)).toEqual(p.state);
  }
  solve("side-account-recovery");solve("side-basic-connectivity");solve("side-folder-permissions");
  p.start("breach-047");p.breach();solve("side-service-configuration");solve("side-network-outage");solve("side-app-dependency");
 });
 it("rejects stale or unsupported work without changing any ledger or receipt",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.start("nd-014");
  p.step(p.command("kit","rotate-exposed-credential","assignAssistantTask"));
  const stale=p.command("kit","rotate-exposed-credential","completeAssistantTask");
  p.op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});
  expect(transition(p.state,stale)).toBe(p.state);
  expect(transition(p.state,p.command("kit","submit","assignAssistantTask"))).toBe(p.state);
  expect(assistantReceipt(p.state,"kit")?.status).toBe("assigned");
 });
});

it("uses the authoritative persisted clock and never the legacy work clock",()=>{
 const p=delegationFixture(), historical={...p.campaign,activeTimeMs:3723999};
 const s=campaignStatistics(p.state,historical);
 expect(s.activeCampaignTime).toBe(3723);expect(s.activeCampaignTimeCoverage).toBe("prospective");
 expect(activeTimeFromJournal({version:5,mode:"campaign",activeTimeMs:0})).toEqual({activeTimeMs:0,coverage:"complete"});
 expect(activeTimeFromJournal({version:5,mode:"developer",activeTimeMs:6000})).toBeNull();
 expect(activeTimeFromJournal({version:5,mode:"campaign"})).toBeNull();
 expect(activeTimeFromJournal({version:4,activeTimeMs:Infinity})).toBeNull();
});
