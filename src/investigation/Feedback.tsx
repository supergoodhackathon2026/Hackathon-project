import {money,type State} from "../game";
import type {InvestigationJob} from "../jobs";
import "./experience.css";
export function InvestigationFeedback({state,job,showSettlement=true}:{state:State;job:InvestigationJob;showSettlement?:boolean}){
 const result=state.result;
 if(state.status!=="result"||state.activeJobId!==job.id||!result)return null;
 const failed=result.tier==="Failed";
 return <section className="panel ix-learning" aria-label="Investigation feedback">
 <h2>Learning from your report</h2>
 {showSettlement&&<p>{result.tier} · {result.score}/100 · {money(result.delta)} settlement</p>}
 {failed ? <><p>Your report needs revision. Review the briefing, compare identifiers and times across sources, and make sure your citations directly support the findings. Correct answers and evidence are not revealed here during a failed attempt.</p><p>Purchased hints remain available if you retry.</p></>:
 <><p>Accurate findings help responders choose actions proportionate to the evidence. Compare your submitted conclusions with the authored explanations below.</p>
 {job.questions.map(q=><article className="review" key={q.id}><h3>{q.label}</h3><p>Your finding: {state.answers[q.id]??"Not submitted"}</p><p>{state.answers[q.id]===q.answer?"Supported finding.":"Review this finding."} {q.reason}</p></article>)}
 <p>Supporting citations: {state.pins.filter(id=>job.citations.includes(id)).length}/{job.citations.length}. Evidence makes an investigation reproducible and helps distinguish observed outcomes from assumptions.</p></>}
 </section>
}
