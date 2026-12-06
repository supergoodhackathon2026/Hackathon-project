import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {campaignExamples,historicalExample,exampleReports} from "./examples";
import {historyForReport} from "./history";
import {JobDebrief} from "./JobDebrief";
import {lessonsFor} from "./lessons";
import {reviewOverview,objectiveLesson} from "./review";
import {restore} from "../save";
import {jobs} from "../jobs";
describe("educational debrief using actual filed results",()=>{
 it("renders every job, including recovery, with exact saved score and settlement",()=>{
  const examples=exampleReports();
  expect(jobs).toHaveLength(7);
  for(const job of jobs){
   const row=examples.find(e=>e.label===job.id)!;
   expect(row.props.history?.jobId).toBe(job.id);
   expect(lessonsFor(job.id).length).toBeGreaterThan(1);
   const before=JSON.stringify(row.props), html=renderToStaticMarkup(createElement(JobDebrief,row.props));
   expect(html).toContain(row.props.result.tier);
   expect(html).toContain(row.props.result.delta.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}));
   expect(html).toContain("Lessons learned");
   expect(JSON.stringify(row.props)).toBe(before);
  }
 });
 it("distinguishes recovered from unresolved across retries and retains actual hint charge",()=>{
  const {state,campaign,failedReports}=campaignExamples();
  const failed=failedReports[0], f=historyForReport(failed.campaign,failed.jobId,failed.result)!;
  expect(f.mistakes.some(m=>m.title==="Legitimate account disabled"&&m.status==="unresolved")).toBe(true);
  const good=historyForReport(campaign,"nd-014",state.reports["nd-014"])!;
  expect(good.mistakes.some(m=>m.title==="Legitimate account disabled"&&m.status==="recovered")).toBe(true);
  expect(good.hintCount).toBe(1);expect(good.hintCharges.map(h=>h.amount)).toEqual([-20]);
  const network=historyForReport(campaign,"network-021",state.reports["network-021"])!;
  expect(network.mistakes.some(m=>m.title==="Staff traffic denied"&&m.status==="recovered")).toBe(true);
  const breach=historyForReport(campaign,"breach-047",state.reports["breach-047"])!;
  expect(breach.mistakes.some(m=>m.title.includes("Incorrect chronology")&&m.status==="recovered")).toBe(true);
  expect(breach.mistakes.some(m=>m.title.includes("Evidence preservation incomplete")&&m.status==="recovered")).toBe(true);
  const patch=historyForReport(campaign,"patching-052",state.reports["patching-052"])!;
  expect(patch.patch?.rejected).toBe(1);
  expect(patch.mistakes.some(m=>m.status==="prevented")).toBe(true);
  const ai=historyForReport(campaign,"ai-073",state.reports["ai-073"])!;
  expect(ai.mistakes.some(m=>m.title==="Legitimate processes interrupted"&&m.status==="recovered")).toBe(true);
  expect(historyForReport(campaign,"nd-014",failed.result)).toBeUndefined();
 });
 it("supports legacy partial outcomes and returns unavailable for missing or mismatched journal",()=>{
  const {state,campaign}=historicalExample();
  expect(state.result?.tier).toBe("Partial");
  const h=historyForReport(campaign,"nd-014",state.result!)!;
  expect(h.mode).toBe("legacy");expect(h.legacy).toEqual({findings:4,citations:2});
  expect(historyForReport(null,"nd-014",state.result!)).toBeUndefined();
  expect(historyForReport(campaign,"nd-014",{...state.result!,delta:99999})).toBeUndefined();
  const html=renderToStaticMarkup(createElement(JobDebrief,{job:jobs[0],result:state.result!}));
  expect(html).toContain("Detailed action history unavailable");
  expect(html).toContain("Separate service availability checks were not recorded");
 });
 it("reloading and viewing filed reports leaves saved outcomes and ledger unchanged",()=>{
  const {state,campaign}=campaignExamples(), saved=JSON.stringify(campaign), reloaded=restore(JSON.parse(saved));
  const before=JSON.stringify(reloaded);
  expect(reloaded.reports).toEqual(state.reports);expect(reloaded.ledger).toEqual(state.ledger);
  for(const [id,result] of Object.entries(reloaded.reports)){
   const history=historyForReport(JSON.parse(saved),id,result);
   expect(history).toBeDefined();
   renderToStaticMarkup(createElement(JobDebrief,{job:jobs.find(j=>j.id===id)!,result,history}));
  }
  expect(JSON.stringify(reloaded)).toBe(before);expect(JSON.stringify(campaign)).toBe(saved);
 });
});

describe("deterministic educational performance feedback",()=>{
 it("provides case context, next steps and objective-specific explanations for every assignment",()=>{
  for(const {label,props} of exampleReports()){
   const review=reviewOverview(props.job.id,props.result,props.history);
   expect(review.problem).not.toContain("unavailable");
   expect(review.next.length).toBeGreaterThan(45);
   for(const objective of props.result.serviceReport?.objectives??[])expect(objectiveLesson(objective.feedback),label+" "+objective.feedback).toBeTruthy();
   expect(renderToStaticMarkup(createElement(JobDebrief,props))).toContain("Improve next time");
  }
 });
 it("distinguishes filed success, business disruption, partial history and unavailable evidence",()=>{
  const rows=exampleReports();
  const failure=rows.find(r=>r.label==="failed-nd-014")!.props;
  const failed=reviewOverview(failure.job.id,failure.result,failure.history);
  expect(failed.outcome).toBe("Unresolved assignment");
  expect(failed.continuity).toContain("not fully confirmed");
  expect(failed.next).toContain("Address unresolved");
  const success=rows.find(r=>r.label==="network-021")!.props;
  const excellent=reviewOverview(success.job.id,success.result,success.history);
  expect(excellent.outcome).toBe("Excellent filed outcome");
  expect(excellent.recovery).toContain("1 recovered");
  expect(excellent.continuity).toContain("passed at filing");
  const partial=rows.find(r=>r.label==="historical-partial")!.props;
  expect(reviewOverview(partial.job.id,partial.result,partial.history).outcome).toBe("Partial remediation");
  const missing=rows.find(r=>r.label==="missing-history")!.props;
  expect(reviewOverview(missing.job.id,missing.result).recovery).toContain("unavailable");
  // Even same-job history from a different filed result must be rejected.
  const current=rows.find(r=>r.label==="nd-014")!.props;
  const html=renderToStaticMarkup(createElement(JobDebrief,{...failure,history:current.history}));
  expect(html).toContain("Detailed action history unavailable");
  expect(html).not.toContain("Recovered before submission");
 });
});
