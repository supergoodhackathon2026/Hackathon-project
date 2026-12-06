import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {TicketGuidance,ticketDirection} from "./TicketGuidance";
import {assignmentCue} from "./assignmentGuidance";
import {ticketWorkflow} from "./workflow";
import {Patching} from "../patching/Patching";
import {act,initialState,job} from "../patching/model";
import {TicketDocumentation} from "../../education/TicketDocumentation";
import {mainClientRecords,sideClientRecords} from "../../education/clientRecords";

describe("RD8 contextual assignment guidance",()=>{
 it("covers seven main and six side IDs with distinct investigation cues",()=>{
  const ids=[...Object.keys(mainClientRecords),...Object.keys(sideClientRecords)];
  expect(ids).toHaveLength(13);
  const cues=ids.map(id=>assignmentCue(id,"investigate"));
  expect(cues.every(cue=>typeof cue==="string"&&cue.length>30)).toBe(true);
  expect(new Set(cues).size).toBe(13);
  for(const id of ids)expect(assignmentCue(id,"interpret")).toBe(assignmentCue(id,"investigate"));
 });
 it("does not override record, application, verification, or submission guidance",()=>{
  for(const id of [...Object.keys(mainClientRecords),...Object.keys(sideClientRecords)])
   for(const context of ["record","apply","verify","submit"] as const)expect(assignmentCue(id,context)).toBeUndefined();
  for(const id of [undefined,"unknown","__proto__","constructor"])expect(assignmentCue(id,"investigate")).toBeUndefined();
 });
 it("requires current passing nonempty checks before suggesting submission",()=>{
  for(const checks of [undefined,{verified:0,total:0,current:true},{verified:1,total:2,current:true},{verified:2,total:2,current:false}]){
   expect(ticketDirection({context:"submit",checks}).step).toBe(5);
   const html=renderToStaticMarkup(<TicketGuidance jobId="nd-014" enabled context="submit" checks={checks}/>);
   expect(html).not.toContain(assignmentCue("nd-014","investigate"));
   expect(html).toContain("Run the free checks");
  }
  expect(ticketDirection({context:"submit",checks:{verified:2,total:2,current:true}}).step).toBe(6);
 });
 it("uses the existing single documentation mount and forwards only supplied feedback",()=>{
  const html=renderToStaticMarkup(<TicketDocumentation application="Identity desk" jobId="nd-014" context="investigate" feedback={{kind:"rejected",message:"No operation was accepted."}}/>);
  expect(html).toContain(renderToStaticMarkup(<p>{assignmentCue("nd-014","investigate")}</p>));
  expect(html.match(/How to work a ticket/g)).toHaveLength(1);
  expect(html).toContain("No operation was accepted.");
  const empty=renderToStaticMarkup(<TicketDocumentation application="Identity desk" jobId="nd-014"/>);
  expect(empty).not.toContain("No operation was accepted.");
 });
 it("uses real patch verification results before suggesting submission",()=>{
  const fresh=initialState();
  const before=renderToStaticMarkup(<Patching initial={fresh}/>);
  expect(before).toContain(assignmentCue("patching-052","investigate"));
  expect(before).not.toContain("Review the current results before filing.");
  let progress=fresh;
  for(const device of job.devices){
   progress=act(job,progress,{type:"inspect",device:device.id});
   if(device.required)progress=act(job,progress,{type:"patch",device:device.id,patch:device.required});
   progress=act(job,progress,{type:"verify",device:device.id});
  }
  const after=renderToStaticMarkup(<Patching initial={progress}/>);
  expect(after).toContain("Review the current results before filing.");
  expect(after).toContain("3 of 3 checks verified");
 });
 it("retains all six steps and manual disclosure when automatic guidance is disabled",()=>{
  const html=renderToStaticMarkup(<TicketGuidance jobId="side-app-dependency" context="investigate" enabled={false}/>);
  expect(html).toContain("How to work a ticket");
  expect(html).not.toMatch(/<details[^>]*\sopen(?:=|\s|>)/);
  for(const step of ticketWorkflow)expect(html).toContain(step.title);
  expect(html).toContain(assignmentCue("side-app-dependency","investigate"));
 });
});
