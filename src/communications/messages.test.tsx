import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {initial,transition,type Action,type State} from "../game";
import {jobs} from "../jobs";
import {restore} from "../save";
import {deriveAchievements} from "../recognition/achievements";
import {clientCopy,guidance} from "./content";
import {deriveMessages,reportReceipts,emptyInbox,selectMessage,unreadCount} from "./messages";
import {WorkplaceInbox} from "./Inbox";
import type {Action as PatchAction} from "../simulations/patching/model";
const ids=(s:State)=>deriveMessages(s).map(m=>m.id);
describe("workplace correspondence",()=>{
 it("authors eight distinct messages for each of the seven existing assignments and five general responses",()=>{
  expect(Object.keys(clientCopy)).toEqual(jobs.map(j=>j.id));
  const authored=Object.values(clientCopy).flatMap(({sender,...copy})=>Object.values(copy));
  expect(authored).toHaveLength(56);expect(new Set(authored.map(c=>c.subject)).size).toBe(56);
  expect(new Set(authored.map(c=>c.body)).size).toBe(56);expect(guidance).toHaveLength(5);
  expect(JSON.stringify({clientCopy,guidance})).not.toMatch(/C-77|HV-29|G-41|U03|U06|U08|Guest VLAN|R-16/);
 });
 it("does not anticipate jobs, reports or promotions; all seven sets are reconstructed from actual settlement",()=>{
  let s=initial();const events:Action[]=[];
  const send=(a:Action)=>{const next=transition(s,a);expect(next).not.toBe(s);events.push(a);s=next;};
  expect(ids(s)).toEqual(["supervisor/welcome"]);
  for(const [i,j] of jobs.entries()){
   send({type:"start",jobId:j.id});
   const started=ids(s);expect(started).toContain("client/"+j.id+"/initial");expect(started).toContain("client/"+j.id+"/background");expect(started).toContain("client/"+j.id+"/requirements");expect(started).toContain("client/"+j.id+"/concern");
   expect(started).not.toContain("client/"+j.id+"/followup");
   expect(started).not.toContain("client/"+j.id+"/accepted/"+s.attempt);
   if(i<6)expect(started).not.toContain("client/"+jobs[i+1].id+"/initial");
   if(j.kind==="investigation"){
    for(const q of j.questions)send({type:"answer",jobId:j.id,id:q.id,value:q.answer});
    for(const id of j.citations)send({type:"pin",jobId:j.id,id,pinned:true});
    expect(ids(s)).toContain("client/"+j.id+"/followup");
    send({type:"submit",jobId:j.id,attempt:s.attempt});
   }else{
    const perform=(action:PatchAction)=>send({type:"simulation",jobId:j.id,attempt:s.attempt,step:s.simulationStep!,action});
    for(const d of j.config.devices){perform({type:"inspect",device:d.id});if(d.required)perform({type:"patch",device:d.id,patch:d.required});perform({type:"verify",device:d.id});}
    expect(ids(s)).toContain("client/"+j.id+"/followup");perform({type:"submit"});
   }
   expect(s.result?.tier).toBe("Exceptional");
   const messages=deriveMessages(s);expect(messages.some(m=>m.id==="client/"+j.id+"/accepted/"+s.attempt)).toBe(true);
   expect(ids(s)).toContain("supervisor/firstSuccess");expect(ids(s)).toContain("supervisor/exceptional/"+j.id+"/"+s.attempt);
   expect(ids(s).includes("supervisor/junior")).toBe(i>=1);
   expect(ids(s).includes("supervisor/senior")).toBe(i>=4);
   expect(ids(s).includes("supervisor/complete")).toBe(i===6);
   const snapshot=structuredClone(s);
   expect(deriveMessages(s)).toEqual(messages);expect(s).toEqual(snapshot);
   expect(new Set(ids(s)).size).toBe(messages.length);
   const restored=restore({version:2,id:"messages-audit",legacyWorkThrough:0,events});
   expect(deriveMessages(restored)).toEqual(messages);
  }
  expect(reportReceipts(s)).toHaveLength(7);expect(deriveAchievements(s).find(a=>a.id==="career-complete")?.unlocked).toBe(true);
  expect(ids(s)).toHaveLength(7*6+7+6);
 });
 it("uses actual failed report receipts, retains history across retry and ignores unrelated transactions",()=>{
  let s=initial(2);const events:Action[]=[];
  function send(a:Action){const next=transition(s,a);expect(next).not.toBe(s);events.push(a);s=next;}
  send({type:"start",jobId:jobs[0].id});const jobId=jobs[0].id;
  const verify=()=>send({type:"operate",jobId,attempt:s.attempt,revision:s.operations!.revision,moduleId:"operations",schemaVersion:1,payload:{tool:"verify"}});
  verify();send({type:"submit",jobId,attempt:s.attempt,revision:s.operations!.revision});
  expect(s.result?.tier).toBe("Failed");expect(ids(s)).toContain("client/"+jobId+"/failed/1");expect(ids(s)).toContain("supervisor/failed/"+jobId+"/1");
  expect(ids(s)).not.toContain("supervisor/firstSuccess");expect(ids(s)).not.toContain("supervisor/junior");
  send({type:"retry",jobId});verify();send({type:"submit",jobId,attempt:s.attempt,revision:s.operations!.revision});
  expect(reportReceipts(s).map(r=>r.attempt)).toEqual([1,2]);
  expect(ids(s)).toContain("client/"+jobId+"/failed/1");expect(ids(s)).toContain("client/"+jobId+"/failed/2");
  const historical=restore({version:3,id:"failed",experience:"operations-v1",economyVersion:2,legacyWorkThrough:0,events});expect(deriveMessages(historical)).toEqual(deriveMessages(s));
  const unrelated={...s,ledger:[...s.ledger,{id:"assistant/kit/task/5",label:"Assistant income",amount:99},{id:jobId+"/hint/1",label:"Hint",amount:-20},s.ledger.at(-1)!]};
  expect(deriveMessages(unrelated)).toEqual(deriveMessages(s));
 });
 it("uses controlled session read state, rejects unknown IDs and never touches the campaign",()=>{
  const s=initial(),before=structuredClone(s),messages=deriveMessages(s);
  expect(unreadCount(messages,emptyInbox.readIds)).toBe(1);
  const read=selectMessage(emptyInbox,messages[0].id,messages);
  expect(read).toEqual({selectedId:messages[0].id,readIds:[messages[0].id]});
  expect(unreadCount(messages,read.readIds)).toBe(0);expect(selectMessage(read,messages[0].id,messages)).toBe(read);
  expect(selectMessage(read,"unknown",messages)).toBe(read);expect(s).toEqual(before);
  const html=renderToStaticMarkup(<WorkplaceInbox messages={messages} session={read} onSelect={()=>{}}/>);
  expect(html).toContain("Welcome to the operations desk");expect(html).toContain("Read");expect(html).toContain("Fictional, locally authored messages");
 });
});
