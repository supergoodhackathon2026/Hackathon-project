import type { State } from "../game";
import { careerRank, jobs,puzzleJobs, careers } from "../jobs";
import { COSMETIC_CATALOGUE } from "../office";
import {requirements} from "../puzzle/rules";
import { employees } from "../assistants";

export type Achievement = Readonly<{id:string;name:string;description:string;group:"Practice"|"Career"|"Specialization"|"Workspace";art:"report"|"independent"|"precision"|"rank"|"network"|"incident"|"patch"|"campus"|"admin"|"hire"|"office"|"complete";current:number;target:number;unlocked:boolean}>;
type Evidence = Pick<State,"completed"|"reports"|"ledger"|"career"|"assistants"|"office"|"puzzle">;
/** Recognition is a read-only projection of a validated restored campaign.
 * No achievement IDs, unlock timestamps, rewards, or notification events are saved. */
export function deriveAchievements(state:Evidence): readonly Achievement[] {
 const completed=(state.puzzle?puzzleJobs:jobs).filter(j=>state.completed.includes(j.id));
 const accepted=completed.filter(j=>state.reports[j.id] && state.reports[j.id].tier!=="Failed");
 const paid=accepted.filter(j=>state.reports[j.id].delta>0 && state.ledger.some(t=>t.id.startsWith(j.id+"/attempt/")&&t.amount>0));
 // The existing ledger retains purchased hints for the whole job, across retries.
 const independent=paid.some(j=>!state.ledger.some(t=>t.id.startsWith(j.id+"/hint/")));
 const best=Math.max(0,...accepted.map(j=>state.reports[j.id].score));
 const rank=careerRank(state.career);
 const hires=employees.some(e=>state.assistants.some(a=>a.id===e.id)&&state.ledger.some(t=>t.id==="assistant/hire/"+e.id&&t.amount<0));
 const upgrade=COSMETIC_CATALOGUE.some(c=>state.office.ownedCosmeticIds.includes(c.id)&&state.ledger.some(t=>t.id==="cosmetic/"+c.id&&t.amount<0));
 const bool=(b:boolean)=>Number(b);
 const has=(id:string)=>bool(completed.some(j=>j.id===id)||!!state.puzzle&&Object.values(state.puzzle.recoveries).some(r=>r?.jobId===id&&r.result.tier!=="Failed"));
 const levelCount=(career:State["career"])=>state.puzzle?requirements.filter(g=>g.career===career&&state.puzzle?.credits[g.id]).length:completed.filter(j=>j.career===career).length;
 const juniorTarget=careers[0].completedRequired,seniorTarget=careers[1].completedRequired;
 const item=(id:Achievement["id"],name:string,description:string,group:Achievement["group"],art:Achievement["art"],current:number,target=1):Achievement=>({id,name,description,group,art,current:Math.min(target,Math.max(0,current)),target,unlocked:current>=target});
 return [
  item("first-assignment","First Assignment","File an accepted assignment with a positive paid settlement.","Practice","report",bool(paid.length>0)),
  item("independent-analyst","Independent Analyst","Complete a paid assignment without purchasing any hints for that assignment, including earlier attempts.","Practice","independent",bool(independent)),
  item("precision-work","Precision Work","Earn a score of 100/100 on a completed assignment.","Practice","precision",best,100),
  item("junior-analyst","Junior Analyst","Earn the Junior promotion.","Career","rank",rank>=1?juniorTarget:Math.min(juniorTarget-1,levelCount("Intern")),juniorTarget),
  item("senior-analyst","Senior Analyst","Earn the Senior Analyst promotion.","Career","rank",rank>=2?seniorTarget:Math.min(seniorTarget-1,levelCount("Junior")),seniorTarget),
  item("network-defender","Network Defender","Complete Guest network exposure.","Specialization","network",has("network-021")),
  item("incident-responder","Incident Responder","Complete Customer data breach.","Specialization","incident",has("breach-047")),
  item("patch-specialist","Patch Specialist","Complete Security update rollout.","Specialization","patch",has("patching-052")),
  item("campus-protector","Campus Protector","Complete Campus network incident.","Specialization","campus",has("university-061")),
  item("security-administrator","Security Administrator","Complete Rogue automation incident.","Specialization","admin",has("ai-073")),
  item("first-hire","First Hire","Hire your first assistant through the existing staff system.","Workspace","hire",bool(hires)),
  item("office-upgrade","Office Upgrade","Purchase one office cosmetic through the existing catalogue.","Workspace","office",bool(upgrade)),
  item("career-complete","Career Complete",state.puzzle?"Earn all seven advancement credits.":"Complete all seven campaign assignments.","Career","complete",state.puzzle?Object.keys(state.puzzle.credits).length:completed.length,jobs.length),
 ];
}
export type RecognitionCursor=Readonly<{campaignId:string|null;seen:readonly string[]}>;
/** Seed historical campaigns quietly, including when the active campaign changes.
 * Retain seen IDs for the lifetime of this mounted session, even after state rollback. */
export function recognitionDelta(previous:RecognitionCursor,campaignId:string|null,earned:readonly string[]){
 if(previous.campaignId!==campaignId)return {cursor:{campaignId,seen:[...earned]},fresh:[] as string[]};
 const seen=new Set(previous.seen),fresh=earned.filter(id=>!seen.has(id));
 return {cursor:{campaignId,seen:[...new Set([...previous.seen,...earned])]},fresh};
}

/** Explicit sandbox-only display preview, not an earning or persistence rule.
 * Do not use for ordinary recognition notifications, reports, or rewards. */
export function achievementPreview(achievements:readonly Achievement[],developer:boolean):readonly Achievement[]{
 return developer?achievements.map(a=>({...a,current:a.target,unlocked:true})):achievements;
}
