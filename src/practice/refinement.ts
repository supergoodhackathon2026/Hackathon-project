import { findJob,findCampaignJob, careers, type Career, type JobDefinition } from '../jobs';
import { eligiblePracticeJobs, type PracticeSession } from './model';
import type { State } from '../game';
import { objectiveVerification, automaticReport } from '../operations/runtime';
import { clientBriefings } from '../operations/clientBriefings';
import type { HistoryEntry } from './statistics';
import type { ToolId } from '../education/content';

export function practiceGroups(state:Pick<State,'balance'|'completed'>) {
  const eligible=eligiblePracticeJobs(state);
  return careers.map(c=>({career:c.name,jobs:eligible.filter(j=>j.career===c.name)})).filter(g=>g.jobs.length);
}
export function practiceDescription(job:JobDefinition) {
  return clientBriefings[job.id]?.briefing??job.briefing;
}
export type HistoryFilter = {jobId:string;career:Career|'All';outcome:string};
export function filterHistory(history:readonly HistoryEntry[],filter:HistoryFilter) {
  return [...history].reverse().filter(e=>(filter.jobId==='All'||e.jobId===filter.jobId)&&(filter.career==='All'||findCampaignJob(e.jobId,2)?.career===filter.career)&&(filter.outcome==='All'||e.outcome===filter.outcome));
}
const references:Readonly<Record<string,readonly ToolId[]>>={
 'nd-014':['auth-logs','identity'],
 'network-021':['topology','firewall','diagnostics'],
 'personal-033':['identity','permissions'],
 'breach-047':['evidence','timeline','containment'],
 'patching-052':['patching'],
 'university-061':['topology','evidence','timeline','containment','diagnostics'],
 'ai-073':['processes','permissions','automation'],
};
export function practiceReferences(state:Pick<State,'balance'|'completed'>,jobId:string):readonly ToolId[] {
  return eligiblePracticeJobs(state).some(j=>j.id===jobId)?references[jobId]??[]:[];
}
/** Presentation adapter only; scores and outcomes are supplied by the existing practice report.
 * The same authoritative verification selector supplies the live status of each check.
 */
export function practiceFeedback(p:PracticeSession) {
  if(p.kind==='operations'){
    const checks=objectiveVerification(p.session);
    const verified=checks.filter(c=>c.status==='verified').length;
    const report=p.report?automaticReport(p.session):null;
    return {verified,total:checks.length,finalCurrent:p.session.state.verified,
      checks, strengths:report?.strengths??[], improvements:report?.improvements??[], rejectedDeployments:null};
  }
  const j=findJob(p.jobId);
  const devices=j?.kind==='simulation'?j.config.devices:[];
  const checks=devices.map(d=>({id:d.id,title:d.name+' security verification',status:p.progress.verified.includes(d.id)?'verified' as const:'unverified' as const}));
  return {verified:checks.filter(c=>c.status==='verified').length,total:checks.length,
    finalCurrent:!!p.report,checks,strengths:p.report?.objectives.filter(o=>o.achieved).map(o=>o.feedback)??[],
    improvements:p.report?.objectives.filter(o=>!o.achieved).map(o=>o.feedback)??[],rejectedDeployments:p.progress.mistakes};
}
