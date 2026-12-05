import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {job} from "../jobs";
import {initial,transition} from "../game";
import {filterEvidence,selectedEvidence} from "./evidence";
import {Tutorial,tutorialSteps} from "./Tutorial";
import {Glossary,glossary} from "./Glossary";
import {InvestigationFeedback} from "./Feedback";
describe("investigation experience",()=>{
 it("combines case-insensitive text search and source filtering without mutating evidence",()=>{
  const original=JSON.stringify(job.records);
  expect(filterEvidence(job.records,"  M.VALE  ","Authentication","oldest").map(r=>r.id)).toEqual(["A3","A4"]);
  expect(filterEvidence(job.records,"m.vale","File access","oldest").every(r=>r.source==="File access")).toBe(true);
  expect(filterEvidence(job.records,"not-a-real-match","All sources","oldest")).toEqual([]);
  expect(JSON.stringify(job.records)).toBe(original);
 });
 it("sorts both ways and selects a visible record or no record",()=>{
  const asc=filterEvidence(job.records,"","All sources","oldest"),desc=filterEvidence(job.records,"","All sources","newest");
  expect(desc.map(r=>r.id)).toEqual([...asc].reverse().map(r=>r.id));
  expect(selectedEvidence(asc,"A3")?.id).toBe("A3");
  expect(selectedEvidence(asc,"missing")).toBe(asc[0]);expect(selectedEvidence([],"A3")).toBeUndefined();
 });
 it("uses generic learning content and no first-case identifiers or final hint",()=>{
  const content=JSON.stringify([tutorialSteps,glossary]).toLowerCase();
  for(const answer of job.questions.map(q=>q.answer))expect(content).not.toContain(answer.toLowerCase());
  expect(renderToStaticMarkup(<Tutorial onDismiss={()=>{}} onComplete={()=>{}}/>)).toContain("Skip tutorial");
  expect(renderToStaticMarkup(<Glossary/>)).toContain("Least privilege");
 });
 it("never displays authored reasons on a failed report, but uses authoritative successful results",()=>{
  const active=transition(initial(),{type:"start",jobId:job.id});
  expect(renderToStaticMarkup(<InvestigationFeedback state={active} job={job}/>)).toBe("");
  const failed={...active,status:"result" as const,result:{score:20,tier:"Failed",delta:-120,reputation:-4}};
  const hidden=renderToStaticMarkup(<InvestigationFeedback state={failed} job={job}/>);
  expect(hidden).toContain("20/100");
  for(const q of job.questions)expect(hidden).not.toContain(q.reason);
  const passed={...failed,result:{score:100,tier:"Exceptional",delta:400,reputation:8},answers:Object.fromEntries(job.questions.map(q=>[q.id,q.answer])),pins:job.citations};
  const shown=renderToStaticMarkup(<InvestigationFeedback state={passed} job={job}/>);
  expect(shown).toContain("100/100");expect(shown).toContain(job.questions[0].reason);
 });
});
