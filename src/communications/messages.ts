import type {State} from "../game";
import {jobs,puzzleJobs,careerRank} from "../jobs";
import {clientCopy,supervisor,supervisorCopy} from "./content";

export type Category="Client"|"Supervisor";
export type Message=Readonly<{id:string;category:Category;sender:string;subject:string;body:string;jobId?:string;assignment?:string;attempt?:number}>;
export type MessageInput=Pick<State,"activeJobId"|"status"|"attempt"|"operations"|"simulationStep"|"answers"|"pins"|"hints"|"ledger"|"completed"|"career"|"puzzle">;
type Tier="Exceptional"|"Successful"|"Partial"|"Failed";
type Receipt={jobId:string;attempt:number;tier:Tier;delta:number};
// These are existing authoritative transaction identifiers and labels, not a new
// report evaluator. Failed attempts remain in the ledger even after a retry.
export function reportReceipts(state:Pick<State,"ledger"|"puzzle">):Receipt[]{
 const result:Receipt[]=[];const seen=new Set<string>();
 for(const t of state.ledger){
  const match=/^([^/]+)\/attempt\/([1-9]\d*)$/.exec(t.id);
  if(!match||seen.has(t.id))continue;
  const j=(state.puzzle?puzzleJobs:jobs).find(j=>j.id===match[1]);if(!j)continue;
  const tier=j.tiers.find(x=>t.label===j.title+" · "+x.name+" report")?.name;
  const attempt=Number(match[2]);
  if(!Number.isSafeInteger(attempt)||!["Exceptional","Successful","Partial","Failed"].includes(tier??""))continue;
  seen.add(t.id);result.push({jobId:j.id,attempt,tier:tier as Tier,delta:t.amount});
 }
 return result;
}
/** Pure read-only projection; input must be the validated paid campaign, never a practice state.
 * No clock, notification events, random IDs, journal writes or simulated messages sent externally.
 */
export function deriveMessages(state:MessageInput):readonly Message[]{
 const messages:Message[]=[];const emitted=new Set<string>();
 const add=(m:Message)=>{if(!emitted.has(m.id)){emitted.add(m.id);messages.push(m)}};
 const client=(jobId:string,key:keyof Omit<typeof clientCopy[string],"sender">,attempt?:number)=>{
  const copy=clientCopy[jobId],job=jobs.find(j=>j.id===jobId);if(!copy||!job)return;
  add({id:"client/"+jobId+"/"+key+(attempt!==undefined?"/"+attempt:""),category:"Client",sender:copy.sender,...copy[key],jobId,assignment:job.title,attempt});
 };
 const note=(key:keyof typeof supervisorCopy,jobId?:string,attempt?:number,perAttempt=false)=>{
  add({id:"supervisor/"+key+(perAttempt?"/"+jobId+"/"+attempt:""),category:"Supervisor",sender:supervisor,...supervisorCopy[key],jobId,assignment:(state.puzzle?puzzleJobs:jobs).find(j=>j.id===jobId)?.title,attempt});
 };
 note("welcome");
 const receipts=reportReceipts(state);
 const first=receipts[0]?.jobId??state.activeJobId;
 if(first&&state.attempt>0&&jobs.some(j=>j.id===first))note("firstAssignment",first);
 const initial=(id:string)=>{client(id,"initial");client(id,"background");client(id,"requirements");client(id,"concern");};
 for(const receipt of receipts){
  initial(receipt.jobId);client(receipt.jobId,"followup");
  const {jobId,attempt,tier}=receipt;
  client(jobId,tier==="Failed"?"failed":tier==="Partial"?"partial":"accepted",attempt);
  if(tier==="Failed")note("failed",jobId,attempt,true);
  if(tier==="Successful"||tier==="Exceptional")note("firstSuccess",jobId,attempt);
  if(tier==="Exceptional")note("exceptional",jobId,attempt,true);
 }
 if(state.activeJobId&&state.attempt>0&&state.status==="active"){
  initial(state.activeJobId);
  // Follow-up becomes available after actual work starts, not merely viewing the inbox.
  const worked=(state.operations?.revision??0)>0||(state.simulationStep??0)>0||Object.keys(state.answers).length>0||state.pins.length>0||state.hints>0;
  if(worked)client(state.activeJobId,"followup");
 }
 if(careerRank(state.career)>=1)note("junior");
 if(careerRank(state.career)>=2)note("senior");
 if(state.puzzle?Object.keys(state.puzzle.credits).length===jobs.length:jobs.every(j=>state.completed.includes(j.id)))note("complete");
 return messages;
}

export type InboxSession=Readonly<{selectedId:string|null;readIds:readonly string[]}>;
export const emptyInbox:InboxSession={selectedId:null,readIds:[]};
export function selectMessage(session:InboxSession,id:string,messages:readonly Message[]):InboxSession{
 if(!messages.some(m=>m.id===id))return session;
 if(session.selectedId===id&&session.readIds.includes(id))return session;
 return {selectedId:id,readIds:session.readIds.includes(id)?session.readIds:[...session.readIds,id]};
}
export function unreadCount(messages:readonly Message[],readIds:readonly string[]){
 const seen=new Set(readIds);return messages.filter(m=>!seen.has(m.id)).length;
}
