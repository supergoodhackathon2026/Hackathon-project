import {solutions} from "../operations/side-jobs/test-fixtures";
import {sideJobFor} from "../operations/side-jobs";
import {availableAssistantTasks,assistantReceipt} from "./delegation";
import {describe,it,expect} from "vitest";
import {transition,initial,campaignComplete,type Action,type State} from "../game";
import {newCampaign,restore,recordAction} from "../save";
import {parseBackup,serializeBackup} from "../saveBackup";
import {historyForReport} from "../debrief/history";
import {generateOffers,initialContracts} from "../contracts/contracts";
import {economyAdapter} from "../economy/adapter";
import {puzzlePolicy,historicalPolicy,revisedPolicy} from "../economy/policy";
import {careerMap,canStartRecovery,canStartPaid,requirements,members} from "./rules";
import type {Operation} from "../operations/runtime";
import type {Action as PatchAction} from "../simulations/patching/model";

function play(version:1|2|3=3){
 let c=newCampaign(version),s=restore(c);
 function step(a:Action){const n=transition(s,a);expect(n,"rejected: "+JSON.stringify(a)).not.toBe(s);c=recordAction(c,s,a);s=n;expect(restore(c)).toEqual(s)}
 function op(payload:Operation){step({type:"operate",jobId:s.activeJobId!,attempt:s.attempt,revision:s.operations!.revision,moduleId:"operations",schemaVersion:1,payload})}
 function patch(action:PatchAction){step({type:"simulation",jobId:s.activeJobId!,attempt:s.attempt,step:s.simulationStep!,action})}
 function start(id:string){step({type:"start",jobId:id,experience:"operations-v1"})}
 function setting(key:string,value:string){op({tool:"settings",key,value})}
 function submit(){op({tool:"verify"});step({type:"submit",jobId:s.activeJobId!,attempt:s.attempt,revision:s.operations!.revision})}
 function preserve(ids:string[]){for(const id of ids){op({tool:"Evidence vault",action:{type:"collect",id}});op({tool:"Evidence vault",action:{type:"preserve",id}});op({tool:"timeline",record:id,add:true})}}
 function identity(personal=false){op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});if(personal){setting("mfa","Passkey");setting("grant","Revoked")}submit()}
 function network(){op({tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}});setting("vlan","Guest VLAN");setting("guest","Deny");submit()}
 function throughJunior(){start("nd-014");identity();start("network-021");network();start("personal-033");identity(true)}
 return {get state(){return s},get campaign(){return c},step,op,patch,start,setting,submit,preserve,identity,network,throughJunior};
}
describe("authoritative puzzle campaign journal",()=>{
 it("preserves previous rules and explicitly versions new campaign exports",()=>{
  expect(newCampaign()).toMatchObject({version:3,economyVersion:2});
  const c=newCampaign(3);expect(c).toMatchObject({version:4,rulesVersion:2,economyVersion:3,experience:"operations-v1",legacyWorkThrough:0});
  expect(parseBackup(serializeBackup(c)).state).toEqual(initial(3));
  expect(()=>restore({...c,rulesVersion:1})).toThrow();
  expect(()=>restore({...c,version:3})).toThrow();
  expect(()=>restore({...c,legacyWorkThrough:1})).toThrow();
  expect(restore(newCampaign(2))).toEqual(initial(2));
  expect(initial(1).puzzle).toBeUndefined();expect(initial(2).puzzle).toBeUndefined();
  expect(historicalPolicy.assistantRewardFraction).toBe(.10);expect(revisedPolicy.assistantRewardFraction).toBe(.11);
  expect(puzzlePolicy.assistantRewardFraction).toBe(0);
 });
 it("charges only accepted harmful transitions, does not refund repair, and rejects stale duplicate actions",()=>{
  const p=play();p.start("nd-014");const before=p.state;
  const a:Action={type:"operate",jobId:"nd-014",attempt:p.state.attempt,revision:p.state.operations!.revision,moduleId:"operations",schemaVersion:1,payload:{tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:false}}};
  p.step(a);expect(p.state.balance).toBe(before.balance-15);expect(transition(p.state,a)).toBe(p.state);
  p.op({tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"owner",enabled:true}});
  p.op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
  p.op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});
  p.op({tool:"Identity desk",action:{type:"restoreSession",sessionId:"owner-laptop"}});
  expect(p.state.balance).toBe(985);
  p.submit();expect(p.state.result?.tier).toBe("Exceptional");expect(p.state.balance).toBe(1285);
  expect(p.state.ledger.filter(t=>t.id.includes("/harm/"))).toHaveLength(1);
  expect(transition(p.state,{type:"start",jobId:"nd-014"})).toBe(p.state);
  expect(parseBackup(serializeBackup(p.campaign)).state).toEqual(p.state);
 });
 it("exhausts paid attempts permanently, even a failed accepted contract, and waits for all equivalents",()=>{
  const p=play();const adapter=economyAdapter(puzzlePolicy);
  const offer=generateOffers(p.state,initialContracts(),adapter.jobs,adapter.companies).find(o=>o.jobId==="nd-014"&&o.direct)!;
  p.step({type:"acceptContract",jobId:"nd-014",offerId:offer.id,quotedMaxReward:offer.maxReward});
  p.submit();expect(p.state.result?.tier).toBe("Failed");expect(p.state.balance).toBe(955);expect(p.state.contracts.accepted).toBeNull();
  expect(transition(p.state,{type:"retry",jobId:"nd-014"})).toBe(p.state);
  expect(transition(p.state,{type:"start",jobId:"nd-014"})).toBe(p.state);
  expect(transition(p.state,{type:"startRecovery",jobId:"nd-014"})).toBe(p.state);
  expect(transition(p.state,{type:"start",jobId:"network-021"})).toBe(p.state);
  expect(canStartPaid({...p.state,puzzle:p.state.puzzle!},"side-account-recovery")).toBe(true);
  expect(p.state.reports["nd-014"].attemptMode).toBe("paid");
 });
 it("recovers an exhausted singleton using fresh real puzzle attempts, with no additional settlement or penalty",()=>{
  const p=play();p.throughJunior();p.start("breach-047");p.submit();
  const paid=p.state.reports["breach-047"],balance=p.state.balance;
  expect(paid.tier).toBe("Failed");expect(canStartRecovery({...p.state,puzzle:p.state.puzzle!},"breach-047")).toBe(true);
  p.step({type:"startRecovery",jobId:"breach-047"});p.setting("critical","Isolated");p.submit();
  expect(p.state.result?.tier).toBe("Failed");expect(p.state.result?.delta).toBe(0);expect(p.state.balance).toBe(balance);
  p.step({type:"startRecovery",jobId:"breach-047"});p.preserve(["I3","D2"]);p.setting("endpoint","Isolated");p.setting("session","Revoked");p.submit();
  expect(p.state.result?.tier).toBe("Exceptional");expect(p.state.result?.delta).toBe(0);
  expect(p.state.balance).toBe(balance);expect(p.state.reports["breach-047"]).toEqual(paid);
  expect(p.state.puzzle?.credits.incident?.mode).toBe("recovery");expect(Object.keys(p.state.puzzle!.recoveries)).toHaveLength(2);
  expect(transition(p.state,{type:"startRecovery",jobId:"breach-047"})).toBe(p.state);
  expect(transition(p.state,{type:"start",jobId:"breach-047"})).toBe(p.state);
  expect(parseBackup(serializeBackup(p.campaign)).state).toEqual(p.state);
 });
 it("runs all seven existing puzzles in order with one settlement per assignment and no passive income",()=>{
  const p=play();p.throughJunior();p.start("breach-047");p.preserve(["I3","D2"]);p.setting("endpoint","Isolated");p.setting("session","Revoked");p.submit();
  p.start("patching-052");
  p.patch({type:"inspect",device:"desk"});p.patch({type:"patch",device:"desk",patch:"beta"});const afterMistake=p.state.balance;
  p.patch({type:"patch",device:"desk",patch:"stable"});p.patch({type:"verify",device:"desk"});
  p.patch({type:"inspect",device:"server"});p.patch({type:"patch",device:"server",patch:"stable"});p.patch({type:"verify",device:"server"});
  p.patch({type:"inspect",device:"office"});p.patch({type:"verify",device:"office"});p.patch({type:"submit"});
  expect(p.state.result?.tier).toBe("Successful");expect(p.state.result?.delta).toBe(950);expect(p.state.balance).toBe(afterMistake+950);
  expect(p.state.career).toBe("Senior Analyst");p.step({type:"hire",employeeId:"kit"});expect(p.state.assistants[0].task).toBeNull();
  expect(transition(p.state,{type:"work",from:0,to:60})).toBe(p.state);
  p.start("university-061");p.op({tool:"Network map",action:{type:"inspect-device",id:"staff-pc"}});p.preserve(["U03","U06","U08"]);p.setting("endpoint","Isolated");p.setting("session","Revoked");p.setting("exfil","Deny");p.setting("exam","Running");p.submit();
  p.start("ai-073");p.op({tool:"Process manager",action:{type:"suspend",processId:"send"}});p.setting("grant","Deny");p.setting("policy","Human review");p.setting("queue","Quarantined");p.submit();
  expect(campaignComplete(p.state)).toBe(true);expect(p.state.completed).toHaveLength(7);expect(p.state.office.plaques).toHaveLength(3);
  expect(p.state.ledger.filter(t=>t.id.split("/").length===3&&t.id.split("/")[1]==="attempt")).toHaveLength(7);
  expect(p.state.balance).toBe(6920-25-180);expect(p.state.workTime).toBe(0);
 });
 it("delegates a deterministic finding once without income, rejects stale and duplicate receipts, and replays the task",()=>{
  const p=play();p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});p.start("nd-014");
  expect(availableAssistantTasks(p.state,"kit").map(t=>t.id)).toContain("review-auth-inventory");
  const scope={jobId:"nd-014",attempt:p.state.attempt,revision:p.state.operations!.revision,employeeId:"kit",taskId:"review-auth-inventory"};
  expect(transition(p.state,{type:"completeAssistantTask",...scope})).toBe(p.state);
  p.step({type:"assignAssistantTask",...scope});expect(availableAssistantTasks(p.state,"dev")).toHaveLength(0);
  p.op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
  expect(transition(p.state,{type:"completeAssistantTask",...scope})).toBe(p.state);
  const fresh={...scope,revision:p.state.operations!.revision};p.step({type:"assignAssistantTask",...fresh});
  const ledger=p.state.ledger,balance=p.state.balance;
  p.step({type:"completeAssistantTask",...fresh});
  expect(assistantReceipt(p.state,"kit")).toMatchObject({status:"completed"});
  expect(assistantReceipt(p.state,"kit")?.finding).toContain("recorded sign-in events");
  expect(p.state.assistants.find(w=>w.id==="kit")?.completedTasks).toBe(1);
  expect(p.state.balance).toBe(balance);expect(p.state.ledger).toEqual(ledger);
  expect(transition(p.state,{type:"completeAssistantTask",...fresh})).toBe(p.state);
  expect(availableAssistantTasks(p.state,"kit")).toHaveLength(0);expect(availableAssistantTasks(p.state,"dev")).toHaveLength(0);
  expect(parseBackup(serializeBackup(p.campaign)).state).toEqual(p.state);
 });
 it("delegated inspection uses the actual operation and never bypasses final verification",()=>{
  const p=play();p.step({type:"hire",employeeId:"kit"});p.start("nd-014");p.identity();p.start("network-021");
  const task=availableAssistantTasks(p.state,"kit").find(t=>t.id==="inspect-guest-ap")!;
  expect(task.kind).toBe("operate");
  const scope={jobId:"network-021",attempt:p.state.attempt,revision:p.state.operations!.revision,employeeId:"kit",taskId:task.id};
  p.step({type:"assignAssistantTask",...scope});
  const ledger=p.state.ledger;
  p.step({type:"completeAssistantTask",...scope});
  expect(p.state.operations!.state.network.inspectedDevices).toContain("guest-ap");
  expect(p.state.operations!.revision).toBe(scope.revision+1);expect(p.state.operations!.state.verified).toBe(false);
  expect(p.state.ledger).toEqual(ledger);expect(p.state.assistants[0].task).toBeNull();
  expect(transition(p.state,{type:"submit",jobId:scope.jobId,attempt:scope.attempt,revision:p.state.operations!.revision})).toBe(p.state);
  p.setting("vlan","Guest VLAN");p.setting("guest","Deny");p.submit();expect(p.state.result?.tier).toBe("Exceptional");
  expect(parseBackup(serializeBackup(p.campaign)).state).toEqual(p.state);
 });

 it("registers only v4 side jobs and completes all six through the canonical journal with real assistant actions, harm charges and recovery",()=>{
  const p=play(),adapter=economyAdapter(puzzlePolicy);
  expect(adapter.jobs).toHaveLength(13);expect(economyAdapter(revisedPolicy).jobs).toHaveLength(7);
  expect(transition(initial(2),{type:"start",jobId:"side-account-recovery",experience:"operations-v1"})).toEqual(initial(2));
  p.step({type:"hire",employeeId:"kit"});
  p.step({type:"hire",employeeId:"dev"});
  p.start("nd-014");p.submit();
  p.start("side-account-recovery");
  p.submit();
  expect(p.state.reports["nd-014"].tier).toBe("Failed");
  expect(p.state.reports["side-account-recovery"].tier).toBe("Failed");
  expect(canStartRecovery({...p.state,puzzle:p.state.puzzle!},"side-account-recovery")).toBe(true);
  const recoveryBalance=p.state.balance;
  p.step({type:"startRecovery",jobId:"side-account-recovery"});
  p.step({type:"hint",jobId:"side-account-recovery",revision:p.state.operations!.revision,index:0});
  p.submit();expect(p.state.balance).toBe(recoveryBalance);
  p.step({type:"startRecovery",jobId:"side-account-recovery"});
  const completeSide=(id:string)=>{
   const s=p.state;const task=availableAssistantTasks(s,"dev").find(t=>t.id===sideJobFor(id)!.assistantTasks[0].id);
   if(task){const scope={jobId:id,attempt:s.attempt,revision:s.operations!.revision,employeeId:"dev",taskId:task.id};
    p.step({type:"assignAssistantTask",...scope});p.step({type:"completeAssistantTask",...scope});
   }
   for(const payload of solutions[id]){const s=p.state;const a:Action={type:"operate",jobId:id,attempt:s.attempt,revision:s.operations!.revision,moduleId:"operations",schemaVersion:1,payload};if(transition(s,a)!==s)p.step(a)}
   p.submit();expect(p.state.result?.tier).toBe("Exceptional");
  };
  completeSide("side-account-recovery");expect(p.state.balance).toBe(recoveryBalance);expect(p.state.reports["side-account-recovery"].tier).toBe("Failed");
  for(const id of ["side-basic-connectivity","side-folder-permissions"]){p.start(id);completeSide(id);}
  p.start("breach-047");p.preserve(["I3","D2"]);p.setting("endpoint","Isolated");p.setting("session","Revoked");p.submit();
  for(const id of ["side-service-configuration","side-network-outage","side-app-dependency"]){p.start(id);completeSide(id);}
  expect(campaignComplete(p.state)).toBe(true);
  expect(Object.keys(p.state.puzzle!.credits)).toHaveLength(7);
  expect(Object.keys(p.state.puzzle!.recoveries)).toHaveLength(2);
  expect(parseBackup(serializeBackup(p.campaign)).state).toEqual(p.state);
 });

});
