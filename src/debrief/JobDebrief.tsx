import {lessonsFor} from "./lessons";
import {objectiveLesson,reviewOverview} from "./review";
import {reportKey,reportObjectives,servicesFromReport,scoreExplanation,type DebriefProps} from "./model";
import "./debrief.css";
const currency=(amount:number)=>amount.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const signed=(value:number)=>value>0?"+"+value:value.toString();
const statusText={recovered:"Recovered before submission",unresolved:"Unresolved at submission",prevented:"Rejected by simulation"} as const;

/** Read-only presentation: no dispatch, settlement, storage or navigation callbacks. */
export function JobDebrief({job,result,history:provided}:DebriefProps){
 const history=provided?.jobId===job.id&&provided.resultKey===reportKey(result)?provided:undefined;
 const objectives=reportObjectives(result);
 const services=servicesFromReport(job.id,result);
 const serviceNames=new Set(services.map(s=>s.label));
 const nonService=objectives?.filter(o=>!serviceNames.has(o.feedback));
 const passed=nonService?.filter(o=>o.achieved), unresolved=nonService?.filter(o=>!o.achieved);
 const lessons=lessonsFor(job.id,result.scenarioVersion);
 const failed=result.tier==="Failed";
 const partial=result.tier==="Partial";
 const overview=reviewOverview(job.id,result,history);
 return <article className="ns-debrief" aria-label="Job debrief">
  <header className="ns-db-header"><div><p className="ns-db-kicker">{result.attemptMode==="recovery"?"Filed unpaid recovery":"Filed assignment"} · {job.id.toUpperCase()}</p><h2>{job.title}</h2><p>{job.company}{result.contract&&result.contract.companyName!==job.company?" · Contract partner: "+result.contract.companyName:""}</p></div>
   <div className="ns-db-score"><span>{result.tier}</span><strong>{result.score}<small>/100</small></strong><span>{failed?"Requirements remain open":partial?"Partially successful":"Assignment accepted"}</span></div>
  </header>
  <section className="ns-db-overview" aria-label="Performance review"><h3>{overview.outcome}</h3><p>{overview.problem}</p><dl><div><dt>Security outcome</dt><dd>{overview.security}</dd></div><div><dt>Business continuity</dt><dd>{overview.continuity}</dd></div><div><dt>Recovery history</dt><dd>{overview.recovery}</dd></div></dl><h4>Improve next time</h4><p>{overview.next}</p></section>
  <p className="ns-db-note">{scoreExplanation(result,history?.mode)}</p>
  <section aria-label="Financial outcome" className="ns-db-finance">
   <div><h3>{result.delta<0?"Penalty":result.delta>0?"Payment":"Settlement"}</h3><strong>{currency(result.delta)}</strong><p>{result.hypotheticalPenalty!==undefined?`Developer Mode · normal campaign penalty ${currency(result.hypotheticalPenalty)}; no deduction.`:result.attemptMode==="recovery"?"Unpaid recovery · no additional settlement; advancement only if accepted.":`Filed transaction · ${signed(result.reputation)} reputation outcome`}</p></div>
   <div><h3>Contract terms</h3>{result.contract?<><p>Agreed maximum: {currency(result.contract.maxReward)}</p><p>Reputation at acceptance: {result.contract.reputationAtAcceptance}/100</p></>:<p>No accepted contract terms recorded with this report.</p>}</div>
   <div><h3>Hints</h3>{history?<><p>{history.hintCount} purchased for this assignment (including retained hints across retries).</p>{history.hintCharges.length>0?<p>Recorded hint charges: {history.hintCharges.map(h=>currency(h.amount)).join(", ")}</p>:history.hintCount>0?<p>Charge details unavailable.</p>:<p>No recorded charges.</p>}</>:<p>Purchase history unavailable.</p>}<p>Hint charges are separate from the filed settlement.</p>{history?.harmCharges?.length?<><h4>Recorded harmful-action receipts</h4><ul>{history.harmCharges.map((h,i)=><li key={i}>{h.label} · {currency(h.amount)}</li>)}</ul></>:null}</div>
  </section>
  <section className="ns-db-section"><h3>Security improvements and verification</h3>
   {objectives?<>
    <p>{objectives.filter(o=>o.achieved).length} of {objectives.length} submitted objectives passed. Service checks are listed separately below.</p>
    {passed?.length?<div><h4>Successful checks</h4><ul className="ns-db-checks">{passed.map(o=><li key={o.id}><span data-check="passed">Passed</span><span>{o.feedback}{objectiveLesson(o.feedback)&&<small className="ns-db-description">{objectiveLesson(o.feedback)}</small>}</span><small>{o.earnedPoints} points recorded</small></li>)}</ul></div>:<p>No non-service checks passed.</p>}
    {unresolved?.length?<div><h4>Unresolved checks</h4><ul className="ns-db-checks">{unresolved.map(o=><li key={o.id}><span data-check="unresolved">Unresolved</span><span>{o.feedback}{objectiveLesson(o.feedback)&&<small className="ns-db-description">{objectiveLesson(o.feedback)}</small>}</span><small>{o.earnedPoints} points recorded</small></li>)}</ul></div>:<p>No unresolved non-service checks.</p>}
   </>:history?.patch?<><p>Devices inspected: {history.patch.inspected}. Devices verified: {history.patch.verified}. Rejected deployments: {history.patch.rejected}.</p><p>{history.patch.installed.length?"Recorded installations: "+history.patch.installed.join("; ")+".":"No installations recorded."}</p><p>Individual scored objective details were not stored for this patching report.</p></>:history?.legacy?<p>Recorded submission: {history.legacy.findings} findings and {history.legacy.citations} evidence citations. Individual passed or unresolved objectives were not stored in this historical report.</p>:<p>Objective and action detail unavailable for this filed report.</p>}
  </section>
  <section className="ns-db-section"><h3>Service availability</h3>
   {services.length?<ul className="ns-db-checks">{services.map(s=><li key={s.label}><span data-check={s.status}>{s.status==="passed"?"Passed":"Unresolved"}</span><span>{s.label}<small className="ns-db-description">{s.detail} {objectiveLesson(s.label)}</small></span></li>)}</ul>:<p>Separate service availability checks were not recorded for this report. Do not infer operational availability from score alone.</p>}
  </section>
  <section className="ns-db-section"><h3>Mistakes and recovery</h3>
   {history?history.mistakes.length?<ul className="ns-db-mistakes">{history.mistakes.map((m,i)=><li key={i}><span data-check={m.status==="recovered"?"passed":m.status==="unresolved"?"unresolved":"prevented"}>{statusText[m.status]}</span><strong>{m.title}</strong><p>{m.detail} (Attempt {m.attempt})</p></li>)}</ul>:<p>No supported mistake or recovery events identified in the available journal. This does not prove that every action was correct.</p>:<p>Detailed action history unavailable. The report cannot establish whether a mistake was made or corrected.</p>}
  </section>
  <section className="ns-db-section"><h3>Lessons learned</h3><p>Security principles for this assignment, not claims about actions you took.</p>
   {lessons.length?lessons.map(l=><div className="ns-db-lesson" key={l.title}><h4>{l.title}</h4><p>{l.explanation}</p></div>):<p>No assignment-specific teaching notes available.</p>}
  </section>
  <details className="ns-db-technical"><summary>Technical report and recorded actions</summary>
   {result.serviceReport?.summary&&<><h4>Filed technical summary</h4><p>{result.serviceReport.summary}</p></>}
   {history?.actions.length?<><h4>Accepted journal actions</h4><ol>{history.actions.map(a=><li key={a.step}><small>Journal step {a.step} · Attempt {a.attempt}</small> {a.description}</li>)}</ol></>:<p>No detailed actions available.</p>}
   <p>This is a read-only record. Reviewing the report does not submit or settle the assignment again.</p>
  </details>
 </article>;
}
