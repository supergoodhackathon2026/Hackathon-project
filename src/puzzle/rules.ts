import type {DelegationReceipt} from "./delegation";
import type {Career} from "../jobs";
import type {Result} from "../game";

export const rulesVersion=2 as const;
export const requirements=[
 {id:"identity",career:"Intern",main:"nd-014",side:"side-account-recovery"},
 {id:"connectivity",career:"Intern",main:"network-021",side:"side-basic-connectivity"},
 {id:"permissions",career:"Junior",main:"personal-033",side:"side-folder-permissions"},
 {id:"incident",career:"Junior",main:"breach-047",side:null},
 {id:"configuration",career:"Junior",main:"patching-052",side:"side-service-configuration"},
 {id:"network-incident",career:"Senior Analyst",main:"university-061",side:"side-network-outage"},
 {id:"dependencies",career:"Senior Analyst",main:"ai-073",side:"side-app-dependency"},
] as const;
export type RequirementId=typeof requirements[number]["id"];
export type SideJobId=NonNullable<typeof requirements[number]["side"]>;
export type AttemptMode="paid"|"recovery";
export type FiledAttempt=Readonly<{jobId:string;attempt:number;mode:AttemptMode;result:Result}>;
export type AdvancementCredit=Readonly<{jobId:string;attempt:number;mode:AttemptMode}>;
export type PuzzleProgress=Readonly<{
 paid:Readonly<Partial<Record<string,FiledAttempt>>>;
 recoveries:Readonly<Partial<Record<number,FiledAttempt>>>;
 credits:Readonly<Partial<Record<RequirementId,AdvancementCredit>>>;
 mode:AttemptMode|null;
 tasks:Readonly<Partial<Record<string,DelegationReceipt>>>;
}>;
export type PuzzleContext={mode?:"campaign"|"developer";balance:number;status:"available"|"active"|"result";activeJobId:string|null;puzzle:PuzzleProgress};
export type JobAvailability="locked"|"available"|"in-progress"|"completed"|"failed"|"recovery-available"|"recovered";
const accepted=(r:Result)=>["Exceptional","Successful","Partial"].includes(r.tier);
export const emptyPuzzle=():PuzzleProgress=>({paid:{},recoveries:{},credits:{},mode:null,tasks:{}});
export const members=(g:typeof requirements[number]):readonly string[]=>g.side?[g.main,g.side]:[g.main];
export const requirementFor=(id:string)=>requirements.find(g=>members(g).includes(id));
export const puzzleComplete=(p:PuzzleProgress)=>requirements.every(g=>!!p.credits[g.id]);
export function puzzleCareer(p:PuzzleProgress):Career{
 if(!requirements.filter(g=>g.career==="Intern").every(g=>p.credits[g.id]))return "Intern";
 if(!requirements.filter(g=>g.career==="Junior").every(g=>p.credits[g.id]))return "Junior";
 return "Senior Analyst";
}
export const creditedMainIds=(p:PuzzleProgress)=>requirements.filter(g=>p.credits[g.id]).map(g=>g.main);
export function unlocked(p:PuzzleProgress,id:string):boolean{
 const group=requirementFor(id);
 return !!group&&requirements.slice(0,requirements.indexOf(group)).every(g=>!!p.credits[g.id]);
}
export const exhausted=(p:PuzzleProgress,id:string):boolean=>{
 const g=requirementFor(id);
 return !!g&&!p.credits[g.id]&&members(g).every(member=>p.paid[member]?.result.tier==="Failed");
};
const open=(c:PuzzleContext)=>c.balance>0&&!puzzleComplete(c.puzzle)&&c.status!=="active";
export function canStartPaid(c:PuzzleContext,id:string):boolean{
 return c.mode==="developer"?!!requirementFor(id)&&(c.status!=="active"||c.activeJobId!==id):open(c)&&unlocked(c.puzzle,id)&&!c.puzzle.paid[id];
}
export function canStartRecovery(c:PuzzleContext,id:string):boolean{
 return c.mode!=="developer"&&open(c)&&unlocked(c.puzzle,id)&&exhausted(c.puzzle,id);
}
/** Called only by the authoritative reducer after validating actual puzzle submission. */
export function filePuzzleResult(p:PuzzleProgress,entry:FiledAttempt):PuzzleProgress{
 const g=requirementFor(entry.jobId);
 if(!g||p.mode!==entry.mode||!Number.isSafeInteger(entry.attempt)||entry.attempt<1||
 !["Exceptional","Successful","Partial","Failed"].includes(entry.result.tier)||
 (entry.mode==="paid"&&p.paid[entry.jobId])||
 (entry.mode==="recovery"&&(!exhausted(p,entry.jobId)||p.recoveries[entry.attempt]||entry.result.delta!==0)))return p;
 const credit=accepted(entry.result)&&!p.credits[g.id]?{...p.credits,[g.id]:{jobId:entry.jobId,attempt:entry.attempt,mode:entry.mode}}:p.credits;
 return {...p,mode:null,credits:credit,paid:entry.mode==="paid"?{...p.paid,[entry.jobId]:entry}:p.paid,
 recoveries:entry.mode==="recovery"?{...p.recoveries,[entry.attempt]:entry}:p.recoveries};
}
/** Read-only metadata; this is not an alternative job definition registry. */
export function careerMap(c:PuzzleContext,registeredIds:readonly string[]){
 return requirements.flatMap(g=>members(g).map(id=>{
  const paid=c.puzzle.paid[id],credit=c.puzzle.credits[g.id],registered=registeredIds.includes(id);
  const recovered=credit?.mode==="recovery"&&credit.jobId===id;
  const active=c.status==="active"&&c.activeJobId===id;
  const recovery=canStartRecovery(c,id);
  const available=canStartPaid(c,id);
  const status:JobAvailability=active?"in-progress":c.mode==="developer"?"available":recovered?"recovered":paid?.result.tier!=="Failed"&&paid?"completed":
   recovery?"recovery-available":paid?"failed":unlocked(c.puzzle,id)&&c.balance>0&&!puzzleComplete(c.puzzle)?"available":"locked";
  return {id,requirementId:g.id,career:g.career,kind:id===g.main?"main" as const:"side" as const,status,registered,
   equivalents:members(g).filter(other=>other!==id),requires:requirements.slice(0,requirements.indexOf(g)).map(x=>x.id),
   paid,credit,activeMode:active?c.puzzle.mode:null,canStartPaid:registered&&available,canStartRecovery:registered&&recovery};
 }));
}
export const knowledgeLevels=(p:PuzzleProgress):readonly Career[]=>["Intern","Junior","Senior Analyst"].slice(0,["Intern","Junior","Senior Analyst"].indexOf(puzzleCareer(p))+1) as Career[];
export function advancementProgress(p:PuzzleProgress){
 const career=puzzleCareer(p),group=requirements.filter(g=>g.career===career);
 return {completed:group.filter(g=>p.credits[g.id]).length,required:group.length,next:career==="Intern"?"Junior" as const:career==="Junior"?"Senior Analyst" as const:null};
}
