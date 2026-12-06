import { initial, type Action, type State } from '../game';
import { jobs, findJob } from '../jobs';
import { begin, perform, inspect, automaticReport, type Session } from '../operations/runtime';
import { scenarios } from '../operations/scenarios';
import { act as patchAct, evaluate as patchEvaluate, initialState as patchInitial, type Action as PatchAction, type Progress } from '../simulations/patching/model';
import type { AutomaticReport } from '../simulations/contract';

export type PracticeReport = { score:number; outcome:string; summary:string; objectives:readonly {id:string;achieved:boolean;feedback:string}[] };
export type PracticeSession = { jobId:string; attempt:number; report:PracticeReport|null } & (
  {kind:'operations';session:Session} | {kind:'patching';progress:Progress}
);
export function eligiblePracticeJobs(state:Pick<State,'completed'|'balance'|'puzzle'>) {
  // Bankruptcy remains a terminal campaign route; victory with a positive balance is allowed.
  return state.puzzle||state.balance<=0?[]:jobs.filter(j=>state.completed.includes(j.id)&&(j.kind==='simulation'||Object.hasOwn(scenarios,j.id)));
}
export function startPractice(state:Pick<State,'completed'|'balance'|'puzzle'>,jobId:string,attempt:number):PracticeSession|null {
  const job=eligiblePracticeJobs(state).find(j=>j.id===jobId);
  if(!job||!Number.isSafeInteger(attempt)||attempt<1)return null;
  const base={jobId,attempt,report:null};
  return job.kind==='simulation'?{...base,kind:'patching',progress:patchInitial()}:{...base,kind:'operations',session:begin(jobId,attempt)};
}
/** Never invoke campaign transition, settlement, journal, clock or hint purchase. */
export function practiceOperation(p:PracticeSession,a:Action):PracticeSession {
  if(p.kind!=='operations'||p.report||!a||a.jobId!==p.jobId||a.revision!==p.session.revision)return p;
  if(a.type==='operate'){
    if(a.attempt!==p.attempt||a.moduleId!=='operations'||a.schemaVersion!==1)return p;
    const next=perform(p.session,a.payload);
    return next===p.session?p:{...p,session:next};
  }
  if(a.type!=='submit'||a.attempt!==p.attempt||!p.session.state.verified)return p;
  const result=inspect(p.session),report:AutomaticReport=automaticReport(p.session);
  const ok=result.objectives.every(o=>o.achieved);
  return {...p,report:{score:ok?result.score:Math.min(59,result.score),outcome:ok?'Exceptional':'Failed',summary:report.summary,objectives:report.objectives}};
}
export function practicePatch(p:PracticeSession,a:PatchAction):PracticeSession {
  if(p.kind!=='patching'||p.report||!a||!['inspect','verify','patch','submit'].includes(a.type))return p;
  const job=findJob(p.jobId);
  if(job?.kind!=='simulation')return p;
  if(a.type!=='submit'&&(!('device' in a)||!job.config.devices.some(d=>d.id===a.device)))return p;
  if(a.type==='patch'&&typeof a.patch!=='string')return p;
  const progress=patchAct(job.config,p.progress,a);
  if(progress===p.progress)return p;
  if(!progress.submitted)return {...p,progress};
  const result=patchEvaluate(job.config,progress);
  const tier=job.tiers.find(t=>result.score>=t.minimum)!;
  return {...p,progress,report:{score:result.score,outcome:tier.name,summary:result.secured+'/'+result.total+' devices verified; '+progress.mistakes+' rejected deployments.',objectives:job.config.devices.map(d=>({id:d.id,achieved:progress.verified.includes(d.id),feedback:d.name+' security verification'}))}};
}
/** Read-only shape required by existing OperationsDesk; no live campaign references. */
export function practiceDeskState(p:PracticeSession):State {
  const blank=initial();
  return {...blank,activeJobId:p.jobId,attempt:p.attempt,status:p.report?'result':'active',operations:p.kind==='operations'?p.session:undefined,simulation:p.kind==='patching'?p.progress:undefined};
}
