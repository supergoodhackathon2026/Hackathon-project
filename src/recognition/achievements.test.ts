import {describe,it,expect} from "vitest";
import {deriveAchievements,projectAchievements,recognitionDelta} from "./achievements";
import {initial,transition,job,type Action,type State} from "../game";
import {restore,migrate} from "../save";
import {jobs,careerFor} from "../jobs";
const ids=(s:State)=>deriveAchievements(s).filter(a=>a.unlocked).map(a=>a.id);
const draft=(hint=false):Action[]=>[{type:"start"},...(hint?[{type:"hint" as const,index:0}]:[]),...job.questions.map(q=>({type:"answer" as const,id:q.id,value:q.answer})),...job.citations.map(id=>({type:"pin" as const,id,pinned:true})),{type:"submit",attempt:1}];
describe("read-only achievements",()=>{
 it("projects existing definitions as complete in sandbox without changing ordinary evidence",()=>{
  const normal=initial(4),sandbox=initial(4,"developer"),before=structuredClone(sandbox);
  const projected=projectAchievements(sandbox),ordinary=deriveAchievements(normal);
  expect(projected).toHaveLength(13);expect(projected.every(a=>a.unlocked&&a.current===a.target)).toBe(true);
  expect(projected.map(({id,name,description,art})=>({id,name,description,art}))).toEqual(ordinary.map(({id,name,description,art})=>({id,name,description,art})));
  expect(projectAchievements(normal)).toEqual(ordinary);expect(sandbox).toEqual(before);expect(deriveAchievements(sandbox).some(a=>!a.unlocked)).toBe(true);
 });
 it("starts with thirteen distinct locked achievements; default equipment isn't a purchase",()=>{
  const s=initial(2),a=deriveAchievements(s);expect(a).toHaveLength(13);expect(new Set(a.map(x=>x.id)).size).toBe(13);expect(ids(s)).toEqual([]);expect(a.every(x=>x.current===0&&x.target>0)).toBe(true);
 });
 it("uses actual historical settlement, hint ledger and perfect report; never mutates state",()=>{
  const journal={version:1,id:"old",events:draft()};const s=restore(journal),before=structuredClone(s);
  expect(ids(s)).toEqual(["first-assignment","independent-analyst","precision-work"]);
  expect(s).toEqual(before);expect(restore(migrate(journal))).toEqual(s);
  expect(ids(restore({version:1,id:"hint",events:draft(true)}))).toEqual(["first-assignment","precision-work"]);
 });
 it("does not recognize active answers, failed reports, hint purchases or assistant income as completed work",()=>{
  const active=draft(true).slice(0,-1).reduce(transition,initial());
  expect(ids(active)).toEqual([]);
  expect(ids({...active,reports:{[job.id]:{score:100,tier:"Failed",delta:-1,reputation:0}},ledger:[...active.ledger,{id:"assistant/kit/task/1",label:"Work",amount:50}]})).toEqual([]);
 });
 it("recognizes real hire and purchase exactly once, without adding rewards",()=>{
  const initialState=initial(2),bought=transition(initialState,{type:"buyCosmetic",cosmeticId:"desk-carbon"}),hired=transition(initialState,{type:"hire",employeeId:"kit"});
  expect(ids(bought)).toEqual(["office-upgrade"]);expect(bought.balance).toBe(450);
  expect(ids(hired)).toEqual(["first-hire"]);expect(hired.balance).toBe(500);
  expect(ids(transition(bought,{type:"equipCosmetic",cosmeticId:"desk-oak"}))).toEqual(["office-upgrade"]);
  const snapshots=[structuredClone(bought),structuredClone(hired)];deriveAchievements(bought);deriveAchievements(hired);expect([bought,hired]).toEqual(snapshots);
 });
 it("reports real career thresholds, distinct specialization completion and complete campaign progress",()=>{
  const build=(count:number)=>{const completed=jobs.slice(0,count).map(j=>j.id);return {...initial(),completed,career:careerFor(completed)}};
  expect(deriveAchievements(build(1)).find(x=>x.id==="junior-analyst")).toMatchObject({current:1,target:2,unlocked:false});
  expect(ids(build(2))).toContain("junior-analyst");expect(ids(build(2))).toContain("network-defender");
  expect(deriveAchievements(build(4)).find(x=>x.id==="senior-analyst")).toMatchObject({current:2,target:3,unlocked:false});
  expect(ids(build(5))).toContain("senior-analyst");expect(ids(build(5))).toContain("patch-specialist");
  expect(deriveAchievements(build(7)).find(x=>x.id==="career-complete")).toMatchObject({current:7,target:7,unlocked:true});
  expect(ids(build(7))).toEqual(expect.arrayContaining(["incident-responder","campus-protector","security-administrator"]));
 });
 it("seeds reloads/imports silently and deduplicates earned IDs across repeated updates and rollback",()=>{
  const first={campaignId:"a",seen:["first"]};let d=recognitionDelta(first,"a",["first","second"]);expect(d.fresh).toEqual(["second"]);
  d=recognitionDelta(d.cursor,"a",["first","second"]);expect(d.fresh).toEqual([]);
  d=recognitionDelta(d.cursor,"a",["first"]);expect(d.fresh).toEqual([]);
  d=recognitionDelta(d.cursor,"a",["first","second"]);expect(d.fresh).toEqual([]);
  d=recognitionDelta(d.cursor,"b",["first","third"]);expect(d.fresh).toEqual([]);
  expect(recognitionDelta(d.cursor,"b",["first","third","fourth"]).fresh).toEqual(["fourth"]);
 });
});


describe("sandbox recognition presentation",()=>{
 it("keeps ordinary projection identical and completes all existing definitions in sandbox",()=>{
  const ordinary=initial(4),sandbox=initial(4,"developer");
  expect(projectAchievements(ordinary)).toEqual(deriveAchievements(ordinary));
  expect(projectAchievements(sandbox).map(a=>a.id)).toEqual(deriveAchievements(ordinary).map(a=>a.id));
  expect(projectAchievements(sandbox).every(a=>a.unlocked&&a.current===a.target)).toBe(true);
  expect(deriveAchievements(ordinary).every(a=>!a.unlocked)).toBe(true);
 });
});
