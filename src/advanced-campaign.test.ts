import {describe,it,expect} from "vitest";
import {initial,transition,campaignComplete,evaluate,type Action,type State} from "./game";
import {jobs,patching,sixth,seventh,careerFor,careerRank,eligibleJobs,validateJobs,type InvestigationJob} from "./jobs";
import {restore} from "./save";
import type {Action as PatchAction} from "./simulations/patching/model";

const play=(events:Action[],s=initial())=>events.reduce(transition,s);
const solve=(j:InvestigationJob,attempt:number):Action[]=>[
 {type:"start",jobId:j.id},
 ...j.questions.map(q=>({type:"answer" as const,jobId:j.id,id:q.id,value:q.answer})),
 ...j.citations.map(id=>({type:"pin" as const,jobId:j.id,id,pinned:true})),
 {type:"submit",jobId:j.id,attempt},
];
const earlier=jobs.slice(0,4).flatMap((j,i)=>{if(j.kind!=="investigation")throw Error("Unexpected job");return solve(j,i+1)});
function fiveJobEvents(){
 const events:Action[]=[...earlier,{type:"start",jobId:patching.id}];
 let s=play(events);
 const send=(a:PatchAction)=>{const event:Action={type:"simulation",jobId:patching.id,attempt:s.attempt,step:s.simulationStep!,action:a};events.push(event);s=transition(s,event)};
 for(const d of patching.config.devices){send({type:"inspect",device:d.id});if(d.required)send({type:"patch",device:d.id,patch:d.required});send({type:"verify",device:d.id})}
 send({type:"submit"});return events;
}
const ids=(s:State)=>eligibleJobs(s).map(j=>j.id);
describe("advanced campaign",()=>{
 it("preserves existing five jobs, promotes after three unique Junior jobs and ends only after seven",()=>{
  expect(jobs.map(j=>j.id)).toEqual(["nd-014","network-021","personal-033","breach-047","patching-052","university-061","ai-073"]);
  const four=play(earlier);
  expect(four).toMatchObject({career:"Junior",balance:3850});
  expect(ids(four)).toEqual([patching.id]);
  expect(transition(four,{type:"start",jobId:sixth.id})).toBe(four);
  const five=play(fiveJobEvents());
  expect(five).toMatchObject({career:"Senior Analyst",balance:5050,attempt:5,completed:jobs.slice(0,5).map(j=>j.id)});
  expect(campaignComplete(five)).toBe(false);
  expect(ids(five)).toEqual([sixth.id]);
  expect(transition(five,{type:"start",jobId:seventh.id})).toBe(five);
  const six=play(solve(sixth,6),five);
  expect(six.balance).toBe(6650);expect(ids(six)).toEqual([seventh.id]);expect(campaignComplete(six)).toBe(false);
  const seven=play(solve(seventh,7),six);
  expect(seven.balance).toBe(8750);expect(seven.completed).toEqual(jobs.map(j=>j.id));expect(campaignComplete(seven)).toBe(true);expect(ids(seven)).toEqual([]);
  expect(transition(seven,{type:"submit",jobId:seventh.id,attempt:7})).toBe(seven);
  expect(seven.ledger.reduce((n,t)=>n+t.amount,0)).toBe(seven.balance);
 });
 it("uses unique primary completions, not reputation or unknown assistant jobs",()=>{
  const four=play(earlier);
  expect(careerFor([...four.completed,four.completed[2],four.completed[3],"assistant-task"])).toBe("Junior");
  expect(careerRank("Senior Analyst")).toBe(2);
  const five=play(fiveJobEvents());
  expect(ids({...five,career:"Junior",reputation:100})).not.toContain(sixth.id);
  expect(ids({...five,balance:0})).toEqual([]);
  expect(transition({...five,balance:0},{type:"start",jobId:sixth.id}).balance).toBe(0);
 });
 it("validates advanced content and progressively higher prices",()=>{
  expect(validateJobs(jobs)).toEqual(jobs);
  for(const [i,j] of [sixth,seventh].entries()){
   const prev=i===0?patching:sixth;
   expect(j.maxReward).toBeGreaterThan(prev.maxReward);
   expect(j.hints).toHaveLength(4);
   j.hints.forEach((h,k)=>expect(h.price).toBeGreaterThan(prev.hints[k].price));
   const final=j.hints.at(-1)!.text.toLowerCase();
   for(const v of [...j.questions.map(q=>q.answer),...j.citations])expect(final).toContain(v.toLowerCase());
   expect(j.records.length).toBeGreaterThanOrEqual(12);
   expect(j.questions).toHaveLength(6);
   expect(j.citations).toHaveLength(3);
   expect(evaluate(Object.fromEntries(j.questions.map(q=>[q.id,q.answer])),j.citations,j)).toMatchObject({score:100,tier:"Exceptional",delta:j.maxReward});
   expect(evaluate({},[],j)).toMatchObject({score:0,tier:"Failed",delta:-Math.round(j.maxReward*j.failureRate)});
  }
  expect(sixth.records.find(r=>r.id==="U07")?.detail).toContain("access blocked");
  expect(seventh.records.find(r=>r.id==="A09")?.detail).toContain("zero rows changed");
 });
 it("charges advanced hints once and preserves active saves, including historical five-job saves",()=>{
  const old=fiveJobEvents();const five=restore({version:2,id:"historical-five",events:old});
  expect(five).toEqual(play(old));expect(five.career).toBe("Senior Analyst");
  const sixActions=solve(sixth,6);
  const historical={version:2,id:"advanced",events:[...old,sixActions[0]]};
  let s=restore(historical);
  const log=[...historical.events];
  for(const [index,h] of sixth.hints.entries()){
   const a:Action={type:"hint",jobId:sixth.id,index};const next=transition(s,a);
   expect(next.balance).toBe(s.balance-h.price);expect(transition(next,a)).toBe(next);s=next;log.push(a);
  }
  expect(s.status).toBe("active");expect(s.completed).toEqual(five.completed);expect(s.result).toBeNull();
  log.push(sixActions[1]);s=transition(s,sixActions[1]);
  expect(restore(JSON.parse(JSON.stringify({...historical,events:log})))).toEqual(s);
  expect(()=>restore({...historical,events:[...log,{type:"hint",jobId:sixth.id,index:0}]})).toThrow();
  const done=play(sixActions.slice(2),s);expect(done.balance).toBe(6650-830);expect(ids(done)).toEqual([seventh.id]);
  const full=[...old,...sixActions,...solve(seventh,7)];
  expect(restore({version:2,id:"complete",events:full})).toEqual(play(full));
 });
});
