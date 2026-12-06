import type {State} from "../../game";
import {money} from "../../game";
/** Render only accepted, authoritative transaction receipts. No harm classification
 * or settlement calculations are performed here. Recovery may record $0. */
export function HarmFeedback({state,jobId}:{state:Pick<State,"ledger"|"attempt">;jobId:string}){
 const receipts=state.ledger.filter(t=>t.id.startsWith(jobId+"/attempt/"+state.attempt+"/harm/"));
 if(!receipts.length)return null;
 const latest=receipts[receipts.length-1],total=receipts.reduce((sum,t)=>sum-t.amount,0);
 return <section className="nsdc-harm" aria-label="Harmful change feedback">
 <div role="status" aria-live="polite"><strong>Recorded harmful change · {latest.consequence?.hypothetical?"Normal campaign penalty: "+money(latest.consequence.normalPenalty)+" · No deduction in Developer Mode":latest.amount<0?money(-latest.amount)+" deducted":"No financial deduction"}</strong><p><strong>Recorded consequence:</strong> {latest.consequence?.effect??latest.label}</p>{latest.consequence&&<p>Operation: {latest.consequence.operation}</p>}<p>Check the affected functionality against client requirements, repair the change if appropriate, and verify again. {total>0?"Repair does not refund fees.":""}</p></div>
 <details><summary>Attempt consequences · {receipts.length} recorded · {money(total)} total fees</summary><ul>{receipts.map(t=><li key={t.id}>{t.label} · {t.consequence?.hypothetical?"Normal campaign penalty: "+money(t.consequence.normalPenalty)+" · No deduction in Developer Mode":t.amount<0?money(-t.amount)+" deducted":"No charge"}</li>)}</ul></details>
 </section>;
}
