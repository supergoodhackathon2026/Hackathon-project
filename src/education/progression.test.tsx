import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {articles} from "./content";
import {articleLevel,canRead,isRelevant,knowledgeFor,libraryResults,validateKnowledgeCoverage,assignmentReading} from "./progression";
import {emptyPuzzle,requirements,members,unlocked,type PuzzleProgress} from "../puzzle/rules";
import {clientRecordFor,ticketSteps,mainClientRecords,sideClientRecords} from "./clientRecords";
import {KnowledgeLibrary,KnowledgeProvider} from "./Education";
import {ClientRecordPanel,TicketDocumentation,toolMap} from "./TicketDocumentation";
const filters={query:"",category:"All categories",level:"all",relevantOnly:false} as const;
function credit(count:number):PuzzleProgress{
 return {...emptyPuzzle(),credits:Object.fromEntries(requirements.slice(0,count).map((g,i)=>[g.id,{jobId:g.main,attempt:i+1,mode:"paid"}]))};
}
describe("progressive reference and client records",()=>{
 it("covers every authoritative group and all 44 articles before relevant jobs are available",()=>{
  expect(validateKnowledgeCoverage()).toEqual([]);
  expect(articles).toHaveLength(44);
  expect([1,2,3].map(l=>articles.filter(a=>articleLevel(a.id)===l).length)).toEqual([25,14,5]);
  expect(Object.keys(mainClientRecords)).toHaveLength(7);expect(Object.keys(sideClientRecords)).toHaveLength(6);
  for(const g of requirements)for(const id of members(g)){
   const record=clientRecordFor(id)!;expect(record).toBeDefined();
   for(const v of Object.values(record))expect(v.length).toBeGreaterThan(0);
   const html=renderToStaticMarkup(<ClientRecordPanel jobId={id}/>);
   for(const label of ["Reported problem","Client background","Known circumstances","Relevant observations","Business requirements","Services that must remain available","General assignment goal"])expect(html).toContain(label);
  }
  expect(clientRecordFor("unknown")).toBeUndefined();
 });
 it("uses RD7 levels, retains earlier material and keeps legacy all-access",()=>{
  const intern=knowledgeFor(credit(0),"nd-014"),junior=knowledgeFor(credit(2),"personal-033"),senior=knowledgeFor(credit(5),"ai-073");
  expect(intern.unlockedLevels).toEqual([1]);expect(junior.unlockedLevels).toEqual([1,2]);expect(senior.unlockedLevels).toEqual([1,2,3]);
  expect(libraryResults(intern,filters)).toHaveLength(25);expect(libraryResults(junior,filters)).toHaveLength(39);expect(libraryResults(senior,filters)).toHaveLength(44);
  expect(libraryResults(knowledgeFor(undefined),filters)).toHaveLength(44);
  for(const a of libraryResults(intern,filters))expect(canRead(junior,a.id)).toBe(true);
  expect(libraryResults(intern,{...filters,query:"approval gates"})).toEqual([]);
  expect(libraryResults(junior,{...filters,level:3})).toEqual([]);
 });
 it("makes every prerequisite accessible at earliest group availability, including side alternatives and recovery",()=>{
  for(const [index,g] of requirements.entries()){
   const progress=credit(index);
   for(const id of members(g)){
    expect(unlocked(progress,id)).toBe(true);
    const audit=assignmentReading[id],view=knowledgeFor(progress,id);
    expect(audit.starred.length).toBeGreaterThanOrEqual(4);expect(audit.starred.length).toBeLessThanOrEqual(5);
    expect(audit.required.every(a=>canRead(view,a))).toBe(true);
    expect(audit.starred.every(a=>audit.required.includes(a))).toBe(true);
    expect(audit.tools.every(t=>Object.prototype.hasOwnProperty.call(toolMap,t))).toBe(true);
    const recovery={...progress,mode:"recovery" as const};
    expect(knowledgeFor(recovery,id)).toEqual(view);
    expect(libraryResults(view,{...filters,relevantOnly:true}).length).toBe(audit.starred.length);
    const docs=renderToStaticMarkup(<TicketDocumentation application={audit.tools[0]}/>);
    expect(docs).toContain("Six ticket steps");
   }
  }
 });
 it("stars authored general concepts only, supports related links and blocks locked deep links",()=>{
  const view=knowledgeFor(credit(1),"network-021");
  expect(isRelevant(view,"routing")).toBe(true);expect(isRelevant(view,"approval")).toBe(false);
  expect(libraryResults(view,{...filters,relevantOnly:true,category:"Network security"}).map(a=>a.id)).toEqual(expect.arrayContaining(["segments","firewall","routing"]));
  const html=renderToStaticMarkup(<KnowledgeProvider view={view}><KnowledgeLibrary initialArticleId="approval"/></KnowledgeProvider>);
  expect(html).toContain("Relevant reading");expect(html).toContain("Locked material");
  expect(html).not.toContain(articles.find(a=>a.id==="approval")!.definition);
  expect(renderToStaticMarkup(<KnowledgeLibrary knowledge={view} initialArticleId="routing"/>)).toContain("Relevant reading — not a solution");
 });
 it("provides six non-mutating steps, no incident answer identifiers",()=>{
  expect(ticketSteps.map(([title])=>title)).toEqual(["Read the client record","Investigate the reported problem","Interpret relevant evidence","Apply an appropriate solution","Verify security and business functionality","Submit the ticket"]);
  const html=renderToStaticMarkup(<TicketDocumentation application="Identity desk"/>);
  expect(html).toContain("How to work a ticket");expect(html).toContain("Documentation for this tool");
  expect(JSON.stringify({mainClientRecords,sideClientRecords,ticketSteps})).not.toMatch(/C-77|HV-29|U03|U06|U08|Guest VLAN|NX-41|R-16|OR2|BA1|LM2/);
 });
});
