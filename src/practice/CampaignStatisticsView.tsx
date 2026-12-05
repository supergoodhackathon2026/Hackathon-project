import { money } from '../game';
import type { CampaignStatistics } from './statistics';

export function CampaignStatisticsView({statistics:s,eligibleIds,onPractice}:{statistics:CampaignStatistics;eligibleIds:readonly string[];onPractice:(jobId:string)=>void}) {
  const number=(v:number|null)=>v===null?'Unavailable':String(v);
  const score=(v:number|null)=>v===null?'Unavailable':v.toFixed(1)+'/100';
  const metrics=[
    ['Jobs completed',s.jobsCompleted+'/'+s.totalJobs],['Attempts started',number(s.attempts)],
    ['Successful submissions',number(s.successful)],['Failed submissions',number(s.failed)],
    ['Average submission score',score(s.averagePerformance)],['Hints purchased',number(s.hintsPurchased)],
    ['Job income',money(s.jobIncome)],['Assistant income',money(s.assistantIncome)],
    ['Total spending and penalties',money(s.spending)],['Job penalties (included above)',money(s.jobPenalties)],
    ['Cosmetic purchases',number(s.cosmeticPurchases)],['Current balance',money(s.balance)],
    ['Active campaign time','Unavailable'],['Recorded assistant work time',s.assistantWorkTime+' seconds'],
  ];
  return <section className="ns-practice-panel" aria-label="Campaign statistics">
    <h2>Campaign statistics</h2><p>Player submissions and financial activity recorded in this campaign. Practice activity is excluded.</p>
    <div className="ns-practice-metrics">{metrics.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <h3>Career progress · {s.career}</h3>
    <p>{s.careerProgress.completed}/{s.careerProgress.required} assignments at this rank · {s.careerProgress.next?'Next rank: '+s.careerProgress.next:'Final rank'}</p>
    <progress aria-label="Career progress" value={s.careerProgress.completed} max={s.careerProgress.required}/>
    <details><summary>How statistics are calculated</summary>
      <p>Attempts count actual starts and retries. Submissions are settled player attempts; successful includes accepted Partial, Successful and Exceptional outcomes. Average includes failed scores, but only when every submitted score is available. No submissions means no average.</p>
      <p>Income is positive settlement or assistant-task ledger entries; spending includes all negative entries, including job penalties. Hint and cosmetic counts use ledger purchases, not clicks. Opening balance is not income. Assistant work time is only the clock recorded while assigned assistants work, not total play time.</p>
      <p>{s.replayAvailable?'Historical scores reconstructed through the existing validated journal replay.':'Journal reconstruction unavailable: the ledger and latest reports are shown; older overwritten scores are unavailable.'}</p>
    </details>
    <h3>Career history</h3>
    {!s.history.length?<p>No filed assignments yet.</p>:<div className="ns-practice-table"><table><thead><tr><th scope="col">Assignment</th><th scope="col">Attempt</th><th scope="col">Outcome</th><th scope="col">Score</th><th scope="col">Payment / penalty</th><th scope="col">Review</th></tr></thead><tbody>
    {[...s.history].reverse().map(entry=><tr key={entry.jobId+'/'+entry.attempt}><th scope="row">{entry.title}</th><td>{entry.attempt}</td><td>{entry.outcome}</td><td>{entry.score===null?'Unavailable':entry.score+'/100'}</td><td>{money(entry.payment)}</td><td>
      {entry.report?<details><summary>Review recorded report</summary><p>{entry.report.tier} · {entry.report.score}/100 · {money(entry.report.delta)}</p>{entry.report.contract&&<p>Client: {entry.report.contract.companyName}</p>}{entry.report.serviceReport&&<><p>{entry.report.serviceReport.summary}</p><ul>{entry.report.serviceReport.objectives.map(o=><li key={o.id}>{o.achieved?'Passed':'Unresolved'} · {o.feedback}</li>)}</ul></>}</details>:<p>Report detail unavailable</p>}
      {eligibleIds.includes(entry.jobId)&&<button type="button" onClick={()=>onPractice(entry.jobId)}>Practice {entry.title}</button>}
    </td></tr>)}</tbody></table></div>}
  </section>;
}
