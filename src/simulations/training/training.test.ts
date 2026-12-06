import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {trainingIdentity,trainingTicket} from "./scenario";
import {newTraining,transitionTraining,trainingObjectives,canSubmit,restorePractice,type TrainingAction,type TrainingState} from "./model";
import {TrainingWorkspace} from "./TrainingWorkspace";
import {practiceGuide,practiceFeedback,ticketStep} from "./guidance";
import {ticketWorkflow} from "../beginner/workflow";
import {TicketGuidance,ticketDirection} from "../beginner/TicketGuidance";
import {validateIdentityConfig} from "../identity/model";
import {readGuidePreference,TrainingEntry,TrainingEntryContext} from "./TrainingRoute";

const open:TrainingAction={type:"openTicket",id:trainingTicket.id};
const denied:TrainingAction={type:"inspectEvent",id:"G-103"};
const allowed:TrainingAction={type:"inspectEvent",id:"G-104"};
const session:TrainingAction={type:"inspectSession",id:"loaner-07"};
const revoke:TrainingAction={type:"identity",action:{type:"revokeSession",sessionId:"loaner-07"}};
const verify:TrainingAction={type:"verify"};
const fault:TrainingAction={type:"startRecoveryExercise"};
const enable:TrainingAction={type:"identity",action:{type:"setAccountEnabled",accountId:"booking",enabled:true}};
const restore:TrainingAction={type:"identity",action:{type:"restoreSession",sessionId:"booking-03"}};
const submit:TrainingAction={type:"submit"};
const path=[open,denied,allowed,session,revoke,verify,fault,enable,restore,verify,submit];
function step(s:TrainingState,a:TrainingAction){const r=transitionTraining(s,a);expect(r.accepted).toBe(true);expect(r.state).not.toBe(s);return r.state;}
function reject(s:TrainingState,a:TrainingAction){const r=transitionTraining(s,a);expect(r.accepted).toBe(false);expect(r.state).toBe(s);expect(r.message.length).toBeGreaterThan(0);}
function through(n:number){return path.slice(0,n).reduce(step,newTraining());}

describe("isolated interactive training",()=>{
 it("uses original valid evidence and has no campaign state",()=>{
  expect(validateIdentityConfig(trainingIdentity)).toBe(trainingIdentity);
  expect(trainingTicket.id).not.toBe("nd-014");
  expect(trainingIdentity.logs.find(l=>l.id==="G-103")?.sessionId).toBeUndefined();
  const state=newTraining();expect(state.stage).toBe(1);
  expect(Object.keys(state)).not.toEqual(expect.arrayContaining(["balance","career","reputation","assistants","completed","office"]));
  expect(trainingObjectives(state).every(o=>o.verificationStatus==="unverified")).toBe(true);
 });
 it("requires the ticket, both event inspections and the actual linked session",()=>{
  let s=newTraining();reject(s,allowed);reject(s,revoke);reject(s,verify);reject(s,submit);
  reject(s,{type:"openTicket",id:"nd-014"});s=step(s,open);expect(s.stage).toBe(2);
  reject(s,{type:"inspectEvent",id:"G-101"});reject(s,session);s=step(s,allowed);expect(s.stage).toBe(2);
  reject(s,allowed);s=step(s,denied);expect(s.stage).toBe(3);reject(s,{type:"inspectSession",id:"gallery-12"});
  s=step(s,session);expect(s.stage).toBe(4);reject(s,{type:"identity",action:{type:"restoreSession",sessionId:"missing"}});
  s=step(s,revoke);expect(s.stage).toBe(5);expect(s.confirmations.containment).toBe("unverified");reject(s,revoke);
 });
 it("advances only after a real passing verification and repairs the deliberately introduced interruption",()=>{
  let s=through(5);reject(s,submit);s=step(s,verify);expect(s.stage).toBe(6);
  expect(s.confirmations).toEqual({containment:"verified",exhibit:"verified",booking:"verified"});reject(s,verify);reject(s,submit);
  s=step(s,fault);expect(s.exerciseStarted).toBe(true);expect(s.confirmations).toEqual({containment:"verified",exhibit:"verified",booking:"invalidated"});
  reject(s,fault);reject(s,restore);reject(s,submit);
  s=step(s,enable);expect(s.stage).toBe(6);expect(s.confirmations.booking).toBe("invalidated");
  s=step(s,restore);expect(s.stage).toBe(7);expect(s.confirmations.booking).toBe("invalidated");expect(canSubmit(s)).toBe(false);
  s=step(s,verify);expect(canSubmit(s)).toBe(true);
  s=step(s,submit);expect(s.stage).toBe(8);reject(s,submit);reject(s,verify);
 });
 it("permits recoverable wrong changes but never advances on rejection or files stale checks",()=>{
  let s=through(4);
  const disable:TrainingAction={type:"identity",action:{type:"setAccountEnabled",accountId:"exhibit",enabled:false}};
  s=step(s,disable);expect(s.stage).toBe(5);
  s=step(s,verify);expect(s.stage).toBe(5);expect(s.confirmations.exhibit).toBe("attention");expect(s.confirmations.containment).toBe("verified");
  reject(s,{type:"identity",action:{type:"restoreSession",sessionId:"loaner-07"}});
  s=step(s,{type:"identity",action:{type:"setAccountEnabled",accountId:"exhibit",enabled:true}});
  s=step(s,{type:"identity",action:{type:"restoreSession",sessionId:"gallery-12"}});
  expect(s.confirmations.containment).toBe("verified");s=step(s,verify);expect(s.stage).toBe(6);
  s=step(s,fault);s=step(s,enable);s=step(s,restore);s=step(s,verify);
  expect(canSubmit(s)).toBe(true);
  s=step(s,{type:"identity",action:{type:"revokeSession",sessionId:"gallery-12"}});
  expect(s.confirmations.containment).toBe("verified");expect(s.confirmations.exhibit).toBe("invalidated");reject(s,submit);
  s=step(s,{type:"identity",action:{type:"restoreSession",sessionId:"gallery-12"}});
  expect(s.confirmations.exhibit).toBe("invalidated");reject(s,submit);s=step(s,verify);s=step(s,submit);expect(s.stage).toBe(8);
 });
 it("guides actual recovery prerequisites, without solving or changing the stage",()=>{
  let s=through(4);
  const wrong=transitionTraining(s,{type:"identity",action:{type:"setAccountEnabled",accountId:"exhibit",enabled:false}});
  expect(wrong.accepted).toBe(true);expect(wrong.message).toContain("Service interruption: gallery display");s=wrong.state;
  expect(s.stage).toBe(5);expect(practiceGuide(s).app).toBe("verify");
  s=step(s,verify);expect(practiceGuide(s).cues[0].target).toBe("account-toggle:exhibit");
  const blocked=transitionTraining(s,{type:"identity",action:{type:"restoreSession",sessionId:"gallery-12"}});
  expect(blocked.state).toBe(s);expect(blocked.message).toContain("disabled");
  s=step(s,{type:"identity",action:{type:"setAccountEnabled",accountId:"exhibit",enabled:true}});
  s=step(s,{type:"identity",action:{type:"setRecovery",accountId:"exhibit",recoveryId:"old-vendor"}});
  expect(practiceGuide(s).cues[0].target).toBe("recovery:exhibit");
  reject(s,{type:"identity",action:{type:"restoreSession",sessionId:"gallery-12"}});
  s=step(s,{type:"identity",action:{type:"setRecovery",accountId:"exhibit",recoveryId:"coordinator"}});
  expect(practiceGuide(s).cues[0].target).toBe("session-action:gallery-12");
  s=step(s,{type:"identity",action:{type:"restoreSession",sessionId:"gallery-12"}});
  expect(s.stage).toBe(5);expect(practiceGuide(s).app).toBe("verify");expect(s.confirmations.containment).toBe("verified");
  s=step(s,verify);expect(s.stage).toBe(6);
  s=step(s,{type:"identity",action:{type:"setAccountEnabled",accountId:"booking",enabled:false}});
  expect(practiceGuide(s).cues[0].target).toBe("account-toggle:booking");reject(s,fault);
  s=step(s,enable);expect(practiceGuide(s).cues[0].target).toBe("session-action:booking-03");
  s=step(s,restore);expect(s.stage).toBe(6);expect(practiceGuide(s).instruction).toContain("Re-run");
  s=step(s,verify);expect(practiceGuide(s).instruction).toContain("Start the recovery exercise");
  s=step(s,fault);s=step(s,enable);s=step(s,restore);s=step(s,verify);
  expect(canSubmit(s)).toBe(true);
  s=step(s,{type:"identity",action:{type:"revokeSession",sessionId:"booking-03"}});
  expect(practiceGuide(s).app).toBe("identity");expect(practiceGuide(s).cues[0].target).toBe("session-action:booking-03");
  reject(s,submit);s=step(s,restore);expect(practiceGuide(s).app).toBe("verify");expect(canSubmit(s)).toBe(false);
  s=step(s,verify);expect(canSubmit(s)).toBe(true);expect(practiceGuide(s).instruction).toContain("Submit");
 });
 it("explains unrelated and repeated inspection without advancing",()=>{
  let s=step(newTraining(),open);
  const other=transitionTraining(s,{type:"inspectEvent",id:"G-101"});expect(other.state).toBe(s);expect(other.message).toContain("different device");
  s=step(s,allowed);expect(s.message).toContain("session was issued");expect(practiceGuide(s).cues[0].target).toBe("event:G-103");
  const repeated=transitionTraining(s,allowed);expect(repeated.state).toBe(s);expect(repeated.message).toContain("Already reviewed");
  s=step(s,denied);const wrongSession=transitionTraining(s,{type:"inspectSession",id:"gallery-12"});expect(wrongSession.state).toBe(s);expect(wrongSession.message).toContain("another device");
  s=step(s,session);expect(s.stage).toBe(4);
 });
 it("replays isolated practice progress, rejects fabricated steps and restarts independently",()=>{
  for(let i=0;i<=path.length;i++){
   const saved={version:1,events:path.slice(0,i)};
   const restored=restorePractice(JSON.parse(JSON.stringify(saved)));
   expect(restored?.state).toEqual(through(i));
  }
  for(const value of [null,{version:2,events:[]},{version:1,events:[submit]},{version:1,events:[open,open]},{version:1,events:[null]},{version:1,events:[{type:"work",from:0,to:300}]}])expect(restorePractice(value)).toBeNull();
  expect(newTraining()).toEqual(through(0));expect(through(path.length).stage).toBe(8);
 });
 it("keeps old skip preference and renders actual controls rather than Next",()=>{
  expect(readGuidePreference("dismissed").mode).toBe("dismissed");
  expect(readGuidePreference("step:4").mode).toBe("offer");
  const html=renderToStaticMarkup(createElement(TrainingEntryContext.Provider,{value:()=>{}},createElement(TrainingEntry)));
  expect(html).toContain("Start tutorial");expect(html).toContain("Skip tutorial");
  const props={onAction:()=>{throw Error("Unexpected dispatch");},onExit:()=>{},onRestart:()=>{}};
  const initial=renderToStaticMarkup(createElement(TrainingWorkspace,{...props,state:newTraining()}));
  expect(initial).toContain(trainingTicket.title);expect(initial).toContain("Skip training");expect(initial).not.toContain("Next step");
  const report=renderToStaticMarkup(createElement(TrainingWorkspace,{...props,state:through(path.length)}));
  expect(report).toContain("Practice report accepted");expect(report).toContain("No payment");expect(report).toContain("Skills you practiced");
  const withNavigation=renderToStaticMarkup(createElement(TrainingWorkspace,{...props,state:through(path.length),onBeginCareer:()=>{},onReturnToMenu:()=>{}}));
  expect(withNavigation).toContain("Begin career");expect(withNavigation).toContain("Return to menu");expect(withNavigation).not.toContain("Return to game");
 });
});

describe("beginner ticket workflow",()=>{
 it("maps accepted training events to six steps and distinguishes actual outcomes",()=>{
  expect(ticketWorkflow.map(x=>x.short)).toEqual(["Read","Investigate","Interpret","Apply","Verify","Submit"]);
  let s=newTraining();expect(ticketStep(s)).toBe(1);
  s=step(s,open);expect(ticketStep(s)).toBe(2);
  const other:TrainingAction={type:"inspectEvent",id:"G-101"};
  expect(practiceFeedback(s,other,transitionTraining(s,other)).kind).toBe("exploration");
  s=step(s,denied);s=step(s,allowed);expect(ticketStep(s)).toBe(3);
  s=step(s,session);expect(ticketStep(s)).toBe(4);
  const disable:TrainingAction={type:"identity",action:{type:"revokeSession",sessionId:"gallery-12"}};
  const lost=transitionTraining(s,disable);expect(practiceFeedback(s,disable,lost).kind).toBe("disruption");s=lost.state;
  s=step(s,revoke);expect(ticketStep(s)).toBe(5);
  const r=transitionTraining(s,verify);expect(practiceFeedback(s,verify,r).kind).toBe("verification-failed");s=r.state;
  expect(ticketStep(s)).toBe(4);
  const a:TrainingAction={type:"identity",action:{type:"restoreSession",sessionId:"gallery-12"}};
  const restore=transitionTraining(s,a);expect(practiceFeedback(s,a,restore).kind).toBe("restored");s=restore.state;
  expect(ticketStep(s)).toBe(5);
  s=step(s,verify);s=step(s,fault);expect(ticketStep(s)).toBe(4);
  s=step(s,enable);s=step(s,{type:"identity",action:{type:"restoreSession",sessionId:"booking-03"}});expect(ticketStep(s)).toBe(5);
  s=step(s,verify);expect(ticketStep(s)).toBe(6);s=step(s,submit);expect(ticketStep(s)).toBe(6);
 });
 it("offers optional case-neutral guidance based only on supplied context and check counts",()=>{
  const counts={verified:2,total:3,current:true};
  expect(ticketDirection({context:"submit",checks:counts}).step).toBe(5);
  expect(ticketDirection({context:"submit",checks:{verified:3,total:3,current:false}}).step).toBe(5);
  expect(ticketDirection({context:"submit",checks:{verified:3,total:3,current:true}}).step).toBe(6);
  for(const context of ["record","investigate","interpret","apply","verify","submit"] as const){
   const html=renderToStaticMarkup(createElement(TicketGuidance,{context,enabled:false,checks:counts}));
   expect(html).toContain("How to work a ticket");expect(html).not.toMatch(/<details[^>]* open=/);
   for(const name of ["G-104","loaner-07","Northline","DocSort","Tablet browser"])expect(html).not.toContain(name);
  }
  expect(renderToStaticMarkup(createElement(TicketGuidance,{context:"record",enabled:true}))).toContain("open=");
 });
});
