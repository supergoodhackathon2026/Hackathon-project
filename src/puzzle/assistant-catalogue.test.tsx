import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {transition} from "../game";
import {restore} from "../save";
import {inspect} from "../operations/runtime";
import {Staff} from "../Staff";
import {assistantReceipt,availableAssistantTasks,delegationView} from "./delegation";
import {adaptRegisteredSupportingTasks,assistantProfile} from "./assistant-catalogue";
import {delegationFixture} from "./delegation-fixture";

const ids=(p:ReturnType<typeof delegationFixture>,employee:string)=>availableAssistantTasks(p.state,employee).map(t=>t.id);
describe("assistant task catalogue and controlled delegation",()=>{
 it("gates hiring, role and scope; preserves the original identity task receipt",()=>{
  const p=delegationFixture();p.start("nd-014");
  expect(ids(p,"kit")).toEqual([]);expect(delegationView(p.state,"kit").reason).toBe("Not hired");
  expect(assistantProfile("unknown")).toBeUndefined();
  p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});
  p.delegate("dev","review-auth-inventory");
  expect(assistantReceipt(p.state,"dev")?.finding).toBe("3 recorded sign-in events; 3 active sessions. Compare device ownership in the identity desk.");
  expect(ids(p,"kit")).toEqual(["rotate-exposed-credential"]);
  expect(ids(p,"dev")).toEqual([]);
 });
 it("performs one genuine credential action, rejects stale/duplicate commands, leaves money unchanged and requires player verification",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.start("nd-014");
  const ledger=p.state.ledger,balance=p.state.balance;
  const assign=p.command("kit","rotate-exposed-credential","assignAssistantTask");
  const complete=p.command("kit","rotate-exposed-credential","completeAssistantTask");
  expect(transition(p.state,complete)).toBe(p.state);
  p.step(assign);expect(transition(p.state,assign)).toBe(p.state);
  p.op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});
  expect(delegationView(p.state,"kit").stale).toBe(true);
  expect(transition(p.state,complete)).toBe(p.state);
  p.delegate("kit","rotate-exposed-credential");
  expect(p.state.operations!.state.identity!.accounts.find(a=>a.id==="owner")!.credentialExposed).toBe(false);
  expect(inspect(p.state.operations!).objectives.find(o=>o.feedback==="Exposed credential rotated")?.achieved).toBe(true);
  expect(p.state.operations!.state.verified).toBe(false);
  expect(p.state.balance).toBe(balance);expect(p.state.ledger).toEqual(ledger);
  expect(transition(p.state,p.command("kit","review-auth-inventory","assignAssistantTask"))).toBe(p.state);
  expect(transition(p.state,{type:"submit",jobId:"nd-014",attempt:p.state.attempt,revision:p.state.operations!.revision})).toBe(p.state);
  expect(restore(JSON.parse(JSON.stringify(p.campaign)))).toEqual(p.state);
 });
 it("delegates meaningful work in every main assignment with unchanged ledger and truthful findings",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});
  const check=(employee:string,task:string,fragment:string)=>{
   const before=p.state;expect(ids(p,employee)).toContain(task);p.delegate(employee,task);
   expect(assistantReceipt(p.state,employee)?.finding).toContain(fragment);
   expect(p.state.balance).toBe(before.balance);expect(p.state.ledger).toEqual(before.ledger);
   expect(p.state.completed).toEqual(before.completed);expect(p.state.reputation).toBe(before.reputation);
   expect(p.state.result).toEqual(before.result);expect(p.state.assistants.every(w=>w.task===null)).toBe(true);
   expect(ids(p,employee)).toEqual([]);
  };
  p.start("nd-014");check("kit","review-auth-inventory","recorded sign-in events");p.identity();
  p.start("network-021");check("kit","inspect-guest-ap","Inspected");check("dev","review-network-boundary","Configured access port");
  p.setting("vlan","Guest VLAN");p.setting("guest","Deny");p.submit();
  p.start("personal-033");expect(ids(p,"kit")).toEqual([]);check("dev","review-mail-grants","DocSort Demo");p.identity(true);
  p.start("breach-047");check("dev","review-transfer-receipts","not preserved");p.breach();
  p.start("patching-052");check("dev","inspect-desk","Reception PC inspected");
  // The original patch engine permits inspection again; complete via the ordinary actions.
  p.patching();p.start("university-061");check("dev","review-service-policy","exam: Stopped");p.university();
  p.start("ai-073");check("dev","review-dependency-health","Shared scheduler: running");
  expect(p.state.operations!.state.verified).toBe(false);
  expect(transition(p.state,{type:"work",from:0,to:60})).toBe(p.state);
  expect(restore(JSON.parse(JSON.stringify(p.campaign)))).toEqual(p.state);
 });
 it("reserves an assigned task across assistants and rejects unsupported side-operation payloads",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});p.start("nd-014");p.identity();p.start("network-021");
  p.step(p.command("kit","inspect-guest-ap","assignAssistantTask"));
  expect(ids(p,"dev")).not.toContain("inspect-guest-ap");
  expect(transition(p.state,p.command("dev","inspect-guest-ap","assignAssistantTask"))).toBe(p.state);
  const options=adaptRegisteredSupportingTasks(p.state,"dev",[
   {id:"valid",employeeIds:["dev"],label:"Inspect AP",action:{tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}}},
   {id:"invalid",employeeIds:["dev"],label:"Verify",action:{tool:"verify"}},
   {id:"unknown",employeeIds:["dev"],label:"Unknown",action:{tool:"Network map",action:{type:"inspect-device",id:"missing"}}},
   {id:"wrong-skill",employeeIds:["kit"],label:"Inspect AP",action:{tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}}},
  ]);
  expect(options.map(t=>t.id)).toEqual(["valid"]);
 });
 it("fresh recovery attempt permits a new delegation without paid settlement",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"dev"});p.throughJunior();p.start("breach-047");
  p.delegate("dev","review-evidence-index");p.submit();expect(p.state.result?.tier).toBe("Failed");
  const before=p.state.balance,ledger=p.state.ledger;
  p.step({type:"startRecovery",jobId:"breach-047"});expect(delegationView(p.state,"dev").remaining).toBe(1);
  p.delegate("dev","review-transfer-receipts");expect(p.state.balance).toBe(before);expect(p.state.ledger).toEqual(ledger);
  p.breach();expect(p.state.result?.delta).toBe(0);expect(p.state.balance).toBe(before);
  expect(restore(p.campaign)).toEqual(p.state);
 });
 it("leaves historical employee income and presentation under existing versioned rules",()=>{
  const p=delegationFixture(2);p.start("nd-014");p.identity();p.start("network-021");p.network();p.step({type:"hire",employeeId:"kit"});
  expect(p.state.assistants[0].task).not.toBeNull();
  const oldBalance=p.state.balance;
  p.step({type:"work",from:0,to:60});p.step({type:"work",from:60,to:120});
  expect(p.state.balance).toBeGreaterThan(oldBalance);
  expect(restore(p.campaign)).toEqual(p.state);
  const html=renderToStaticMarkup(createElement(Staff,{state:p.state,hire:()=>{}}));
  expect(html).toContain("Employees repeat jobs");expect(html).toContain("on completion");expect(html).not.toContain("No passive income");
  expect(ids(p,"kit")).toEqual([]);
 });
});

describe("actual supporting operations",()=>{
 it("corrects the inspected network segment without completing the assignment; old receipts stay replayable",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});p.start("nd-014");p.identity();p.start("network-021");
  expect(ids(p,"dev")).not.toContain("correct-guest-segment");
  p.delegate("kit","inspect-guest-ap");
  expect(ids(p,"dev")).toContain("correct-guest-segment");
  const ledger=p.state.ledger;
  p.delegate("dev","correct-guest-segment");
  expect(p.state.operations!.state.settings.vlan).toBe("Guest VLAN");
  expect(p.state.operations!.state.settings.guest).toBe("Allow");
  expect(p.state.operations!.state.verified).toBe(false);
  expect(delegationView(p.state,"dev").changedAfterCompletion).toBe(false);
  p.setting("guest","Deny");
  expect(delegationView(p.state,"dev").changedAfterCompletion).toBe(true);
  expect(p.state.ledger).toEqual(ledger);expect(restore(p.campaign)).toEqual(p.state);
 });
 it("rejects a stale app-grant task already performed by the player",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"dev"});p.start("nd-014");p.identity();p.start("network-021");p.network();p.start("personal-033");
  const task="revoke-retired-app";p.step(p.command("dev",task,"assignAssistantTask"));
  const old=p.command("dev",task,"completeAssistantTask");
  p.setting("grant","Revoked");
  expect(transition(p.state,old)).toBe(p.state);
  expect(transition(p.state,p.command("dev",task,"completeAssistantTask"))).toBe(p.state);
  expect(ids(p,"dev")).not.toContain(task);expect(assistantReceipt(p.state,"dev")?.status).toBe("assigned");
  expect(delegationView(p.state,"dev").remaining).toBe(1);
 });
 it("collects real evidence, installs a supported security release, restores exams, and quarantines items without settlement",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"dev"});p.throughJunior();p.start("breach-047");
  const noSettlement=(task:string,check:()=>void)=>{
   const prior=p.state;p.delegate("dev",task);check();
   expect(p.state.ledger).toEqual(prior.ledger);expect(p.state.balance).toBe(prior.balance);
   expect(p.state.completed).toEqual(prior.completed);expect(p.state.reputation).toEqual(prior.reputation);
   expect(p.state.result).toEqual(prior.result);expect(ids(p,"dev")).toEqual([]);
   expect(restore(p.campaign)).toEqual(p.state);
  };
  noSettlement("collect-case-I3",()=>{expect(p.state.operations!.state.evidence.collected).toContain("I3");expect(p.state.operations!.state.evidence.preserved).toHaveLength(0)});
  p.op({tool:"Evidence vault",action:{type:"preserve",id:"I3"}});p.op({tool:"timeline",record:"I3",add:true});p.preserve(["D2"]);p.setting("endpoint","Isolated");p.setting("session","Revoked");p.submit();
  p.start("patching-052");expect(ids(p,"dev")).not.toContain("deploy-approved-desk");p.patch({type:"inspect",device:"desk"});
  noSettlement("deploy-approved-desk",()=>{expect(p.state.simulation!.installed.desk).toBe("stable");expect(p.state.simulation!.verified).not.toContain("desk");expect(p.state.simulation!.mistakes).toBe(0)});
  p.patch({type:"verify",device:"desk"});p.patch({type:"inspect",device:"server"});p.patch({type:"patch",device:"server",patch:"stable"});p.patch({type:"verify",device:"server"});p.patch({type:"inspect",device:"office"});p.patch({type:"verify",device:"office"});p.patch({type:"submit"});
  p.start("university-061");
  noSettlement("restore-exam-service",()=>{expect(p.state.operations!.state.settings.exam).toBe("Running");expect(p.state.operations!.state.verified).toBe(false)});
  p.op({tool:"Network map",action:{type:"inspect-device",id:"staff-pc"}});p.preserve(["U03","U06","U08"]);p.setting("endpoint","Isolated");p.setting("session","Revoked");p.setting("exfil","Deny");p.submit();
  p.start("ai-073");
  noSettlement("quarantine-outbound-items",()=>{expect(p.state.operations!.state.settings.queue).toBe("Quarantined");expect(p.state.operations!.state.system.suspended).toHaveLength(0);expect(p.state.operations!.state.verified).toBe(false)});
  expect(transition(p.state,{type:"submit",jobId:"ai-073",attempt:p.state.attempt,revision:p.state.operations!.revision})).toBe(p.state);
  expect(transition(p.state,{type:"work",from:0,to:60})).toBe(p.state);
 });
 it("does not offer harmful operation or final filing as a delegation task",()=>{
  const p=delegationFixture();p.step({type:"hire",employeeId:"dev"});p.throughJunior();p.start("breach-047");
  for(const task of ["isolate-routing-service","verify","submit","unknown"]){
   expect(transition(p.state,p.command("dev",task,"assignAssistantTask"))).toBe(p.state);
  }
  expect(p.state.balance).toBeGreaterThan(0);expect(p.state.operations!.state.settings.critical).toBe("Connected");
 });
});

it("completes a real retired-grant correction but preserves approved calendar access",()=>{
 const p=delegationFixture();p.step({type:"hire",employeeId:"dev"});p.start("nd-014");p.identity();p.start("network-021");p.network();p.start("personal-033");
 const ledger=p.state.ledger;p.delegate("dev","revoke-retired-app");
 expect(p.state.operations!.state.settings.grant).toBe("Revoked");
 expect(p.state.operations!.state.settings.calendar).toBe("Calendar read");
 expect(p.state.operations!.state.verified).toBe(false);
 expect(p.state.ledger).toEqual(ledger);expect(restore(p.campaign)).toEqual(p.state);
 expect(inspect(p.state.operations!).objectives.find(o=>o.feedback==="Retired app has no grant")?.achieved).toBe(true);
});
it("rejects ambiguous descriptor IDs and unowned or out-of-rank side-support requests",()=>{
 const p=delegationFixture();p.step({type:"hire",employeeId:"kit"});p.start("nd-014");p.identity();p.start("network-021");
 const valid={id:"inspect-guest",employeeIds:["kit","dev"] as const,label:"Inspect guest",action:{tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}} as const};
 expect(adaptRegisteredSupportingTasks(p.state,"dev",[valid])).toEqual([]);
 expect(adaptRegisteredSupportingTasks(p.state,"kit",[valid,valid])).toEqual([]);
 expect(adaptRegisteredSupportingTasks(p.state,"kit",[valid])).toHaveLength(1);
 p.network();p.start("personal-033");
 expect(adaptRegisteredSupportingTasks(p.state,"kit",[valid])).toEqual([]);
});
