import {describe,it,expect} from "vitest";
import {initial,transition,campaignComplete,type Action,type State} from "./game";
import {jobs,patching} from "./jobs";
import {restore} from "./save";
import type {Action as PatchAction} from "./simulations/patching/model";
const events:Action[]=[];
for(const j of jobs){if(j.kind!=="investigation"||j.career==="Senior Analyst")continue;events.push({type:"start",jobId:j.id},...j.questions.map(q=>({type:"answer" as const,jobId:j.id,id:q.id,value:q.answer})),...j.citations.map(id=>({type:"pin" as const,jobId:j.id,id,pinned:true})),{type:"submit",jobId:j.id,attempt:jobs.indexOf(j)+1});}
const before=()=>events.reduce(transition,initial());
const start:Action={type:"start",jobId:patching.id};
const active=()=>transition(before(),start);
const action=(s:State,a:PatchAction):Action=>({type:"simulation",jobId:patching.id,attempt:s.attempt,step:s.simulationStep!,action:a});
function solve(s:State,log:Action[]=[]){for(const d of patching.config.devices){const actions:PatchAction[]=[{type:"inspect",device:d.id},...(d.required?[{type:"patch" as const,device:d.id,patch:d.required}]:[]),{type:"verify",device:d.id}];for(const a of actions){const event=action(s,a);log.push(event);s=transition(s,event)}}const submit=action(s,{type:"submit"});log.push(submit);return transition(s,submit)}
describe("campaign patching",()=>{
it("gates availability and completes the five original jobs",()=>{expect(transition(initial(),start)).toEqual(initial());expect(campaignComplete(before())).toBe(false);const log:Action[]=[];const done=solve(active(),log);expect(done.result).toMatchObject({score:100,delta:1200});expect(campaignComplete(done)).toBe(false);expect(done.career).toBe("Senior Analyst");expect(done.balance).toBe(5050);expect(transition(done,log.at(-1)!)).toBe(done);expect(restore({version:2,id:"test",events:[...events,start,...log]})).toEqual(done)});
it("charges hints once and restores device progress",()=>{const s=active();const hint:Action={type:"hint",jobId:patching.id,index:0};const paid=transition(s,hint);expect(paid.balance).toBe(s.balance-80);expect(transition(paid,hint)).toBe(paid);const inspect=action(paid,{type:"inspect",device:"desk"});const next=transition(paid,inspect);expect(restore({version:2,id:"test",events:[...events,start,hint,inspect]})).toEqual(next);expect(transition(next,inspect)).toBe(next);expect(()=>restore({version:2,id:"test",events:[...events,start,hint,inspect,inspect]})).toThrow()});
it("penalizes unnecessary patches and blocks bankruptcy",()=>{let s=active();s=transition(s,action(s,{type:"inspect",device:"office"}));s=transition(s,action(s,{type:"patch",device:"office",patch:"feature"}));expect(s.simulation?.mistakes).toBe(1);const done=solve(s);expect(done.result).toMatchObject({score:90,delta:1080});const broke={...s,balance:80};const terminal=transition(broke,{type:"hint",jobId:patching.id,index:0});expect(terminal.balance).toBe(0);expect(transition(terminal,action(terminal,{type:"submit"}))).toBe(terminal)});
});
