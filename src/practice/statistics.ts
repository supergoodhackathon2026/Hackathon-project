import { initial, transition, transitionHistorical, type State, type Result } from '../game';
import { jobs,puzzleJobs, type Career } from '../jobs';
import { migrate, type Campaign ,campaignMode} from '../save';
import { policyForEnvelope } from '../economy/policy';
import { promotionProgress } from '../operations/orientation';

export type PromotionEntry = {from:Career;to:Career;jobId:string;attempt:number};
export type HistoryEntry = {jobId:string;attempt:number;title:string;outcome:string;payment:number;score:number|null;report:Result|null};
const jobIds=new Set(puzzleJobs.map(j=>j.id));
const settlement=/^([^/]+)\/(?:attempt|recovery)\/(\d+)$/;
const hint=/^([^/]+)\/hint\/\d+$/;
const task=/^assistant\/[^/]+\/task\/\d+$/;
const knownSettlement=(id:string)=>{const m=settlement.exec(id);return m&&jobIds.has(m[1])?m:null;};
export function campaignStatistics(state:State,journal?:Campaign|null) {
  const ledger=state.ledger;
  const settlements=ledger.filter(t=>knownSettlement(t.id));
  const fallback:HistoryEntry[]=settlements.map(t=>{
    const m=knownSettlement(t.id)!;
    const job=puzzleJobs.find(j=>j.id===m[1])!;
    const last=settlements.filter(x=>knownSettlement(x.id)![1]===job.id).at(-1)?.id===t.id;
    const report=state.puzzle?(t.id.includes('/recovery/')?state.puzzle.recoveries[Number(m[2])]?.result:state.puzzle.paid[job.id]?.result)??null:last?state.reports[job.id]??null:null;
    const outcome=t.label.endsWith(' · Failed report')?'Failed':t.label.match(/ · (Exceptional|Successful|Partial) report$/)?.[1]??'Unavailable';
    return {jobId:job.id,attempt:Number(m[2]),title:job.title,outcome,payment:t.amount,score:report?.score??null,report};
  });
  // Reconstruct every accepted historical submission from the authoritative journal,
  // including attempts overwritten in the latest-report map. Never mutate supplied state.
  let history=fallback, replayAvailable=false;
  let promotions:PromotionEntry[]|null=null;
  if(journal)try{
    const c=migrate(journal);
    let current=initial(policyForEnvelope(c).version,campaignMode(c));
    const entries:HistoryEntry[]=[];
    const rankChanges:PromotionEntry[]=[];
    for(let i=0;i<c.events.length;i++){
      const action=c.events[i];
      const next=i<(c.legacyWorkThrough??0)?transitionHistorical(current,action):transition(current,action);
      if(next===current)throw Error('Unaccepted journal event');
      for(const t of next.ledger.slice(current.ledger.length)){
        const m=knownSettlement(t.id);
        if(!m)continue;
        const job=puzzleJobs.find(j=>j.id===m[1])!;
        const report=next.puzzle?next.result:next.reports[job.id];
        if(!report)throw Error('Missing settlement report');
        entries.push({jobId:job.id,attempt:Number(m[2]),title:job.title,outcome:report.tier,payment:t.amount,score:report.score,report});
        if(next.career!==current.career)rankChanges.push({from:current.career,to:next.career,jobId:job.id,attempt:Number(m[2])});
      }
      current=next;
    }
    if(JSON.stringify(current)!==JSON.stringify(state))throw Error('Journal and state differ');
    history=entries;promotions=rankChanges;replayAvailable=true;
  }catch{/* Ledger-only fallback; unavailable history is explicitly labeled. */}
  const sum=(items:typeof ledger)=>items.reduce((n,t)=>n+t.amount,0);
  const scores=history.map(h=>h.score);
  const successful=history.filter(h=>['Exceptional','Successful','Partial'].includes(h.outcome)).length;
  const failed=history.filter(h=>h.outcome==='Failed').length;
  return {
    jobsCompleted:state.puzzle?Object.keys(state.puzzle.credits).length:jobs.filter(j=>state.completed.includes(j.id)).length, totalJobs:jobs.length,
    puzzleRules:!!state.puzzle,
    attempts:state.attempt, successful:successful+failed===history.length?successful:null,
    failed:successful+failed===history.length?failed:null,
    averagePerformance:scores.length&&scores.every(x=>x!==null)?scores.reduce<number>((n,x)=>n+(x??0),0)/scores.length:null,
    hintsPurchased:ledger.filter(t=>{const m=hint.exec(t.id);return !!m&&jobIds.has(m[1]);}).length,
    jobIncome:sum(settlements.filter(t=>t.amount>0)),
    jobPenalties:-sum([...settlements.filter(t=>t.amount<0),...ledger.filter(t=>t.id.includes('/harm/')&&t.amount<0)]),
    assistantIncome:sum(ledger.filter(t=>task.test(t.id)&&t.amount>0)),
    spending:-sum(ledger.filter(t=>t.amount<0)),
    cosmeticPurchases:ledger.filter(t=>t.id.startsWith('cosmetic/')).length,
    balance:state.balance,career:state.career,careerProgress:promotionProgress(state),
    activeCampaignTime:state.mode==="developer"||journal?.activeTimeMs===undefined?null:Math.floor(journal.activeTimeMs/1000),assistantWorkTime:state.workTime,
    history,replayAvailable,promotions,
  };
}
export type CampaignStatistics=ReturnType<typeof campaignStatistics>;
