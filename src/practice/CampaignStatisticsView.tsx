import { useState } from 'react';
import { careers, findCampaignJob, type Career } from '../jobs';
import { filterHistory } from './refinement';
import { money } from '../game';
import type { CampaignStatistics } from './statistics';
import { describeActiveTime } from './active-time';

export function CampaignStatisticsView({statistics:s,eligibleIds,onPractice,onReviewReport}:{statistics:CampaignStatistics;eligibleIds:readonly string[];onPractice:(jobId:string)=>void;onReviewReport?:(jobId:string,attempt?:number)=>void}) {
  const [jobId,setJobId]=useState('All');
  const [career,setCareer]=useState<Career|'All'>('All');
  const [outcome,setOutcome]=useState('All');
  const filtered=filterHistory(s.history,{jobId,career,outcome});
  const recordedJobs=[...new Map(s.history.map(e=>[e.jobId,e.title])).entries()];
  const outcomes=[...new Set(s.history.map(e=>e.outcome))];
  const number=(v:number|null)=>v===null?'Unavailable':String(v);
  const score=(v:number|null)=>v===null?'Unavailable':v.toFixed(1)+'/100';
  const activeTime=describeActiveTime(s.activeCampaignTime===null?null:s.activeCampaignTime*1000,s.activeCampaignTimeCoverage);
  const metrics=[
    [s.puzzleRules?'Advancement credits':'Jobs completed',s.jobsCompleted+'/'+s.totalJobs],['Attempts started',number(s.attempts)],
    ['Successful submissions',number(s.successful)],['Failed submissions',number(s.failed)],
    ['Average submission score',score(s.averagePerformance)],['Hints purchased',number(s.hintsPurchased)],
    ['Job income',money(s.jobIncome)],...(s.puzzleRules?[]:[['Assistant income',money(s.assistantIncome)]]),
    ['Total spending and penalties',money(s.spending)],['Job penalties (included above)',money(s.jobPenalties)],
    ['Cosmetic purchases',number(s.cosmeticPurchases)],['Current balance',money(s.balance)],
    ['Active campaign time',activeTime.value],...(s.puzzleRules?[]:[['Recorded assistant work time',s.assistantWorkTime+' seconds']]),
  ];
  return <section className="ns-practice-panel" aria-label="Campaign statistics">
    <h2>Campaign statistics</h2><p>Player submissions and financial activity recorded in this campaign. Practice activity is excluded.</p>
    <div className="ns-practice-metrics">{metrics.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong>{label==='Active campaign time'&&<small>{activeTime.note}</small>}</div>)}</div>
    <h3>Career progress · {s.career}</h3>
    <p>{s.careerProgress.completed}/{s.careerProgress.required} assignments at this rank · {s.careerProgress.next?'Next rank: '+s.careerProgress.next:'Final rank'}</p>
    <progress aria-label="Career progress" value={s.careerProgress.completed} max={s.careerProgress.required}/>
    <section className="ns-practice-promotions" aria-label="Promotion history"><h3>Promotions</h3>{s.promotions===null?<p>Promotion history unavailable without matching journal replay.</p>:s.promotions.length?<ol>{s.promotions.map(p=><li key={p.attempt}><strong>{p.from} → {p.to}</strong><span>After {findCampaignJob(p.jobId,s.puzzleRules?2:undefined)?.title??p.jobId} · attempt {p.attempt}</span></li>)}</ol>:<p>No promotions recorded yet.</p>}</section>
    <details><summary>How statistics are calculated</summary>
      <p>Attempts count actual starts and retries. Submissions are settled player attempts; successful includes accepted Partial, Successful and Exceptional outcomes. Average includes failed scores, but only when every submitted score is available. No submissions means no average.</p>
      <p>Income is positive settlement or assistant-task ledger entries; spending includes all negative entries, including job penalties. Hint and cosmetic counts use ledger purchases, not clicks. Opening balance is not income. Active campaign time is the measured foreground normal campaign activity supplied by the campaign controller. Time before tracking began is not estimated. Legacy assistant work time is a separate clock, not total play time.</p>
      <p>{s.replayAvailable?'Historical scores reconstructed through the existing validated journal replay.':'Journal reconstruction unavailable: the ledger and latest reports are shown; older overwritten scores are unavailable.'}</p>
    </details>
    <h3>Career history</h3>
    {!!s.history.length&&<div className="ns-practice-filters" aria-label="Filter career history">
      <label>Assignment <select aria-label="Assignment" value={jobId} onChange={e=>setJobId(e.target.value)}><option value="All">All assignments</option>{recordedJobs.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
      <label>Career level <select aria-label="Career level" value={career} onChange={e=>setCareer(e.target.value as Career|'All')}><option value="All">All levels</option>{careers.map(c=><option key={c.name}>{c.name}</option>)}</select></label>
      <label>Result <select aria-label="Result" value={outcome} onChange={e=>setOutcome(e.target.value)}><option value="All">All results</option>{outcomes.map(o=><option key={o}>{o}</option>)}</select></label>
      <button type="button" onClick={()=>{setJobId('All');setCareer('All');setOutcome('All');}}>Clear history filters</button>
    </div>}
    <p aria-live="polite">{filtered.length} of {s.history.length} filed attempts shown · newest attempt first</p>
    {!s.history.length?<p>No filed assignments yet.</p>:!filtered.length?<p>No attempts match these filters.</p>:<div className="ns-practice-table"><table><thead><tr><th scope="col">Assignment</th><th scope="col">Career level</th><th scope="col">Attempt</th><th scope="col">Outcome</th><th scope="col">Score</th><th scope="col">Payment / penalty</th><th scope="col">Review</th></tr></thead><tbody>
    {filtered.map(entry=><tr key={entry.jobId+'/'+entry.attempt}><th scope="row">{entry.title}</th><td>{findCampaignJob(entry.jobId,s.puzzleRules?2:undefined)?.career??'Unavailable'}</td><td>{entry.attempt}{entry.report?.attemptMode==='recovery'?' · Recovery':entry.report?.attemptMode==='paid'?' · Paid':''}</td><td><span data-outcome={entry.outcome} className="ns-practice-outcome">{entry.outcome}</span></td><td>{entry.score===null?'Unavailable':entry.score+'/100'}</td><td>{money(entry.payment)}</td><td>
      {entry.report?<details><summary>Review recorded report</summary><p>{entry.report.tier} · {entry.report.score}/100 · {money(entry.report.delta)}</p>{entry.report.contract&&<p>Client: {entry.report.contract.companyName}</p>}{entry.report.serviceReport&&<><p>{entry.report.serviceReport.summary}</p><ul>{entry.report.serviceReport.objectives.map(o=><li key={o.id}>{o.achieved?'Passed':'Unresolved'} · {o.feedback}</li>)}</ul></>}</details>:<p>Report detail unavailable</p>}
      {onReviewReport&&entry.report&&(s.puzzleRules||s.history.filter(e=>e.jobId===entry.jobId).at(-1)?.attempt===entry.attempt)&&<button type="button" onClick={()=>onReviewReport(entry.jobId,s.puzzleRules?entry.attempt:undefined)}>Open educational report</button>}
      {eligibleIds.includes(entry.jobId)&&<button type="button" onClick={()=>onPractice(entry.jobId)}>Practice {entry.title}</button>}
    </td></tr>)}</tbody></table></div>}
  </section>;
}
