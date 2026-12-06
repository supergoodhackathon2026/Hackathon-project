import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {requirements,members,emptyPuzzle} from "../puzzle/rules";
import {evidenceFor,identityConfig} from "../operations/scenarios";
import {job as patchJob} from "../simulations/patching/model";
import {initialEvidenceState} from "../simulations/incident-response/evidence";
import {originalRecordsFor,ownerNotesFor,requiredOwnerNotes,patchInventoryRecords,expandedFor,changeExpansion} from "./desktop-records";
import {clientRecordFor,revisedClientRecords} from "./clientRecords";
import {DesktopInformation} from "./DesktopInformation";
import {knowledgeFor,libraryResults,validateKnowledgeCoverage} from "./progression";
import {KnowledgeLibrary} from "./Education";
const ids=requirements.flatMap(g=>members(g));
const filters={query:"",category:"All categories",level:"all",relevantOnly:false} as const;
describe("consolidated Desktop",()=>{
 it("preserves all original records and required visible owner notes, without hidden configuration",()=>{
  expect(ids).toHaveLength(13);
  expect(Object.keys(requiredOwnerNotes).sort()).toEqual([...ids].sort());
  for(const id of ids){
   const original=evidenceFor(id),identity=requiredOwnerNotes[id].length?identityConfig(id):undefined;
   const notes=ownerNotesFor(id,identity),records=id==="patching-052"?patchInventoryRecords(patchJob):originalRecordsFor(original,identity);
   const before=structuredClone({original,identity}),evidence=initialEvidenceState();
   expect(notes.filter(n=>n.required).map(n=>n.id)).toEqual(requiredOwnerNotes[id]);
   expect(new Set(records.map(r=>r.id)).size).toBe(records.length);
   expect(records.length).toBeGreaterThan(0);
   for(const r of original)expect(records.find(x=>x.id==="evidence/"+r.id)?.detail).toBe(r.detail);
   const html=renderToStaticMarkup(<DesktopInformation jobId={id} scope={id+"/1"} records={records} ownerNotes={notes}/>);
   for(const label of ["Client Records","Summary","Original Records and Evidence","Reported problem","Business requirements","Services that must remain available","Expand All","Collapse All"])expect(html).toContain(label);
   for(const n of notes.filter(n=>n.required))expect(html).toContain(n.text.replaceAll("&","&amp;").replaceAll("'","&#x27;"));
   expect(html).not.toContain("Collect evidence</button>");expect(html).not.toContain("Preserve snapshot</button>");
   expect(JSON.stringify({notes,records})).not.toMatch(/ownerApproved|initialActive|credentialExposed|requiredPatch|expectedSettings/);
   expect({original,identity}).toEqual(before);expect(evidence).toEqual({collected:[],preserved:[]});
  }
  expect(JSON.stringify(patchInventoryRecords(patchJob))).not.toContain(patchJob.devices[0].vulnerability);
 });
 it("expands and collapses in source order, ignores invalid IDs and clears across assignment or attempt scope",()=>{
  const records=originalRecordsFor(evidenceFor("nd-014"),identityConfig("nd-014")),scope="nd-014/1";
  const initial={scope,ids:[]},first=changeExpansion(initial,scope,records,{type:"toggle",id:records[1].id,open:true});
  expect(first.ids).toEqual([records[1].id]);
  const all=changeExpansion(first,scope,records,{type:"all"});
  expect(all.ids).toEqual(records.map(r=>r.id));
  const one=changeExpansion(all,scope,records,{type:"toggle",id:records[0].id,open:false});
  expect(one.ids).toEqual(records.slice(1).map(r=>r.id));
  expect(changeExpansion(one,scope,records,{type:"toggle",id:"unknown",open:true})).toEqual(one);
  expect(changeExpansion(one,scope,records,{type:"none"}).ids).toEqual([]);
  expect(expandedFor(all,"nd-014/2",records)).toEqual([]);
  expect(expandedFor(all,"network-021/1",records)).toEqual([]);
  expect(initial.ids).toEqual([]);
 });
 it("selects revised client facts only for an explicit validated scenario version",()=>{
  expect(Object.keys(revisedClientRecords).sort()).toEqual(["side-app-dependency","side-basic-connectivity","side-network-outage"]);
  for(const id of Object.keys(revisedClientRecords)){
   expect(clientRecordFor(id,{},1)).toEqual(clientRecordFor(id));
   expect(clientRecordFor(id,{},2)).toEqual(revisedClientRecords[id]);
   expect(clientRecordFor(id,{},1)).not.toEqual(revisedClientRecords[id]);
   expect(renderToStaticMarkup(<DesktopInformation jobId={id} scenarioVersion={2} records={[]} scope={id+"/2"}/>)).toContain(revisedClientRecords[id].problem);
  }
  expect(clientRecordFor("nd-014",{},2)).toEqual(clientRecordFor("nd-014"));
 });
 it("uses the authoritative mode projection without persisting or leaking Developer Mode access",()=>{
  const p=emptyPuzzle(),before=structuredClone(p),normal=knowledgeFor(p,"nd-014","campaign"),sandbox=knowledgeFor(p,"nd-014","developer");
  expect(libraryResults(normal,filters)).toHaveLength(25);expect(libraryResults(sandbox,filters)).toHaveLength(44);
  expect(sandbox.developer).toBe(true);expect(sandbox.legacy).toBeUndefined();
  expect(renderToStaticMarkup(<KnowledgeLibrary knowledge={sandbox}/>)).toContain("Developer Mode");
  expect(libraryResults(knowledgeFor(p,"nd-014","campaign"),filters)).toEqual(libraryResults(normal,filters));
  expect(knowledgeFor(undefined,"nd-014").legacy).toBe(true);
  expect(p).toEqual(before);expect(validateKnowledgeCoverage()).toEqual([]);
 });
});
