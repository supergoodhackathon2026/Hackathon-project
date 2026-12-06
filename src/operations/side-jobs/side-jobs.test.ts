import {describe,it,expect} from "vitest";
import {begin,perform,inspect,automaticReport,objectiveVerification,type Operation} from "../runtime";
import {sideJobs,sideJobFor,sideHarm,sideAssistantAction} from "./index";
import {sideReportReview} from "./report-history";
import {validateEvidenceState} from "../../simulations/incident-response/evidence";
import {solutions,mistakes} from "./test-fixtures";
const setting=(key:string,value:string):Operation=>({tool:"settings",key,value});
const evidence=(id:string):Operation[]=>[{tool:"Evidence vault",action:{type:"collect",id}},{tool:"Evidence vault",action:{type:"preserve",id}}];
const device=(id:string):Operation=>({tool:"Network map",action:{type:"inspect-device",id}});
const link=(id:string):Operation=>({tool:"Network map",action:{type:"inspect-link",id}});
const proc=(processId:string,type:"restore"|"suspend"):Operation=>({tool:"Process manager",action:{type,processId}});

describe("side operations: shared reducer only",()=>{
 it("keeps stable distinct contract identities and rank pairs",()=>{
  expect(sideJobs.map(j=>j.id)).toEqual(Object.keys(solutions));
  expect(new Set(sideJobs.map(j=>j.company)).size).toBe(6);
  expect(sideJobs.map(j=>j.career)).toEqual(["Intern","Intern","Junior","Junior","Senior Analyst","Senior Analyst"]);
 });
 for(const j of sideJobs)it(j.id+" accepts evidence, remediation, mistakes, recovery and deterministic replay",()=>{
  const initial=begin(j.id,1);expect(inspect(initial).score).toBeLessThan(100);expect(inspect(initial).readyToSubmit).toBe(false);
  let s=initial;const journal:Operation[]=[];
  function act(op:Operation){const next=perform(s,op);expect(next).not.toBe(s);expect(next.revision).toBe(s.revision+1);journal.push(op);s=next;}
  for(const op of solutions[j.id]){const before=s;act(op);expect(sideHarm(before,s,op)).toEqual([]);}
  expect(validateEvidenceState(s.state.evidence,j.records)).toBe(true);
  expect(inspect(s).score).toBe(100);act({tool:"verify"});expect(objectiveVerification(s).every(c=>c.status==="verified")).toBe(true);expect(inspect(s).readyToSubmit).toBe(true);
  const [bad,repair]=mistakes[j.id];let before=s;act(bad);expect(sideHarm(before,s,bad).length).toBeGreaterThan(0);expect(inspect(s).score).toBeLessThan(100);expect(inspect(s).readyToSubmit).toBe(false);
  expect(objectiveVerification(s).some(c=>c.status==="invalidated")).toBe(true);
  expect(perform(s,bad)).toBe(s);expect(sideHarm(s,s,bad)).toEqual([]);
  act({tool:"verify"});expect(automaticReport(s).improvements.length).toBeGreaterThan(0);
  before=s;act(repair);expect(sideHarm(before,s,repair)).toEqual([]);act({tool:"verify"});
  expect(inspect(s).score).toBe(100);expect(automaticReport(s).improvements).toEqual([]);
  expect(JSON.parse(JSON.stringify(journal)).reduce((a:ReturnType<typeof begin>,op:Operation)=>perform(a,op),begin(j.id,1))).toEqual(s);
  expect(perform(s,setting("unknown","bad"))).toBe(s);
  const review=sideReportReview(j.id,automaticReport(s),{jobId:j.id,attempt:1,operations:journal})!;
  expect(review.corrected.length).toBeGreaterThan(0);expect(review.protectedPassing.length).toBeGreaterThan(0);expect(review.recovered?.length).toBeGreaterThan(0);
  expect(sideReportReview(j.id,automaticReport(s),{jobId:j.id,attempt:1,operations:[]})?.recovered).toBeNull();
  const fresh=begin(j.id,99);expect(fresh.state).toEqual(initial.state);expect(fresh.attempt).toBe(99);expect(fresh.revision).toBe(0);
  const recovered=[...solutions[j.id],{tool:"verify"} as Operation].reduce(perform,fresh);expect(inspect(recovered).score).toBe(100);expect(recovered.attempt).toBe(99);
 });
 for(const j of sideJobs)it(j.id+" assistant tasks are real harmless operations and not submission",()=>{
  if(j.career!=="Intern")for(const t of j.assistantTasks)expect(sideAssistantAction(j.id,"kit",t.id)).toBeUndefined();
  for(const t of j.assistantTasks){
   const s=begin(j.id,2),op=sideAssistantAction(j.id,t.employeeIds[0],t.id)!;expect(op).toEqual(t.action);
   const next=perform(s,op);expect(next).not.toBe(s);expect(sideHarm(s,next,op)).toEqual([]);expect(next.state.verified).toBe(false);expect(inspect(next).score).toBeLessThan(100);
   expect(perform(next,op)).toBe(next);expect(sideAssistantAction(j.id,"unknown",t.id)).toBeUndefined();
  }
 });
 it("preserves original operations fixtures and excludes the incident from side equivalents",()=>{
  expect(sideJobFor("breach-047")).toBeUndefined();expect(begin("nd-014",1).state.identity?.accounts[0].id).toBe("owner");
 });
 it("detects retired public export reopening even before other services recover",()=>{
  const s=begin("side-app-dependency",1),op=proc("broker","restore"),next=perform(s,op);
  expect(sideHarm(s,next,op).map(x=>x.id)).toContain("side-app-dependency/export-boundary");
 });
});
