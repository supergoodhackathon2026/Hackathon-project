import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {identityConfig} from "../../operations/scenarios";
import {begin,perform,inspect,type Operation} from "../../operations/runtime";
import {operationHarm} from "../../puzzle/harm";
import {newCampaign,restore,recordAction} from "../../save";
import {transition,type Action} from "../../game";
import {initialIdentity,applyIdentity} from "./model";
import {sessionSummary,SessionSummary} from "./SessionSummary";
import {IdentityDesk} from "./IdentityDesk";

const identityOp=(action:Parameters<typeof applyIdentity>[2]):Operation=>({tool:"Identity desk",action});
describe("Help Desk identity consistency",()=>{
 it("recognizes a legitimate 1/1 support session without claiming it is suspicious",()=>{
  const config=identityConfig("nd-014"),state=initialIdentity(config);
  const support=sessionSummary(config,state,"support");
  expect(support).toEqual({total:1,active:1,recognizedActive:1,suspiciousActive:0,unclassifiedActive:0,inactive:0});
  const owner=sessionSummary(config,state,"owner");
  expect(owner).toMatchObject({total:2,active:2,recognizedActive:1,suspiciousActive:1,inactive:0});
  expect(sessionSummary(config,state)).toMatchObject({total:3,active:3,recognizedActive:2,suspiciousActive:1});
  const html=renderToStaticMarkup(<SessionSummary summary={support} scope="Support"/>);
  expect(html).toContain("1 / 1");expect(html).toContain("No suspicious active sessions.");
  expect(html).toContain("not a complete account security assessment");
  const desk=renderToStaticMarkup(<IdentityDesk config={config} state={state} onAction={()=>{}}/>);
  expect(desk).toContain('data-suspicious="1"');expect(desk).toContain("Suspicious active sessions found.");
  expect(config.logs.filter(l=>l.outcome==="denied").every(l=>!l.sessionId)).toBe(true);
 });
 it("keeps legitimate access active and historical events intact after accepted suspicious revocation",()=>{
  const config=identityConfig("nd-014"),initial=initialIdentity(config);
  const revoked=applyIdentity(config,initial,{type:"revokeSession",sessionId:"tablet"});
  expect(revoked.accepted).toBe(true);
  expect(sessionSummary(config,revoked.state)).toMatchObject({total:3,active:2,recognizedActive:2,suspiciousActive:0,inactive:1});
  expect(sessionSummary(config,revoked.state,"owner")).toMatchObject({total:2,active:1,recognizedActive:1,suspiciousActive:0,inactive:1});
  expect(config.logs.some(l=>l.sessionId==="tablet"&&l.outcome==="allowed")).toBe(true);
  expect(applyIdentity(config,revoked.state,{type:"restoreSession",sessionId:"tablet"}).accepted).toBe(false);
  expect(sessionSummary(config,initial).suspiciousActive).toBe(1);
 });
 it("distinguishes the disabled legitimate recovery account from suspicious access",()=>{
  const config=identityConfig("side-account-recovery");let state=initialIdentity(config);
  expect(sessionSummary(config,state,"clerk")).toMatchObject({active:0,total:1,inactive:1,suspiciousActive:0});
  expect(sessionSummary(config,state,"supervisor")).toMatchObject({active:1,total:1,recognizedActive:1,suspiciousActive:0});
  const denied=applyIdentity(config,state,{type:"restoreSession",sessionId:"clerk-terminal"});expect(denied.accepted).toBe(false);
  for(const action of [{type:"setAccountEnabled",accountId:"clerk",enabled:true},{type:"setRecovery",accountId:"clerk",recoveryId:"verified"},{type:"restoreSession",sessionId:"clerk-terminal"}] as const){const next=applyIdentity(config,state,action);expect(next.accepted).toBe(true);state=next.state;}
  expect(sessionSummary(config,state)).toMatchObject({total:2,active:2,recognizedActive:2,suspiciousActive:0});
 });
 it("uses authoritative accepted operations and original ledger to audit harm, rejection, repair and no refund",()=>{
  let campaign=newCampaign(3),state=restore(campaign);
  function commit(action:Action){const next=transition(state,action);expect(next).not.toBe(state);campaign=recordAction(campaign,state,action);state=next;expect(restore(campaign)).toEqual(state);}
  commit({type:"start",jobId:"nd-014",experience:"operations-v1"});
  const op=(payload:Operation)=>({type:"operate",jobId:"nd-014",attempt:state.attempt,revision:state.operations!.revision,moduleId:"operations",schemaVersion:1,payload} as const);
  const initialBalance=state.balance;
  commit(op(identityOp({type:"revokeSession",sessionId:"tablet"})));
  expect(state.balance).toBe(initialBalance);
  const harmful=op(identityOp({type:"revokeSession",sessionId:"owner-laptop"}));commit(harmful);
  expect(state.balance).toBe(initialBalance-15);
  expect(transition(state,harmful)).toBe(state);
  const rejected=op(identityOp({type:"restoreSession",sessionId:"owner-laptop"}));expect(transition(state,rejected)).toBe(state);
  commit(op(identityOp({type:"resetCredentials",accountId:"owner"})));
  commit(op(identityOp({type:"setRecovery",accountId:"owner",recoveryId:"backup"})));
  commit(op(identityOp({type:"restoreSession",sessionId:"owner-laptop"})));
  expect(state.balance).toBe(initialBalance-15);
  expect(state.ledger.filter(t=>t.id.includes("/harm/"))).toHaveLength(1);
  expect(sessionSummary(identityConfig("nd-014"),state.operations!.state.identity!)).toMatchObject({active:2,recognizedActive:2,suspiciousActive:0});
  commit(op(identityOp({type:"setAccountEnabled",accountId:"support",enabled:false})));
  expect(state.balance).toBe(initialBalance-30);
 });
 it("exposes actual permission and MFA effects for RD7 without changing historical harm policy",()=>{
  const initial=begin("personal-033",1);
  const permission:Operation={tool:"settings",key:"calendar",value:"Revoked"},revoked=perform(initial,permission);
  expect(revoked).not.toBe(initial);expect(operationHarm(initial,revoked,permission)).toContain("Approved calendar sync works");
  const strong=perform(initial,{tool:"settings",key:"mfa",value:"Passkey"});
  expect(strong.state.identity?.accounts[0].mfa).toBe("passkey");
  const weaken:Operation={tool:"settings",key:"mfa",value:"Password only"},weak=perform(strong,weaken);
  expect(weak.state.identity?.accounts[0].mfa).toBe("off");
  expect(inspect(strong).objectives.find(o=>o.feedback==="Mailbox requires strong authentication")?.achieved).toBe(true);
  expect(inspect(weak).objectives.find(o=>o.feedback==="Mailbox requires strong authentication")?.achieved).toBe(false);
  // Historical v4 availability-only projection does not charge increased exposure here.
  // RD7 must decide the new scenario/economy consequence; do not mutate this reducer.
  expect(operationHarm(strong,weak,weaken)).toEqual([]);
  const credential=identityOp({type:"resetCredentials",accountId:"owner"}),rotated=perform(initial,credential);
  expect(rotated.state.identity?.accounts[0].credentialVersion).toBe(1);
  expect(rotated.state.identity?.sessions).toEqual(initial.state.identity?.sessions);
  expect(operationHarm(initial,rotated,credential)).toEqual([]);
  const invalid=identityOp({type:"resetCredentials",accountId:"unknown"});
  expect(perform(initial,invalid)).toBe(initial);
 });
});
