import {describe,expect,it} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {EvidenceWorkstation,visibleEvidence,recordStatus} from "./EvidenceWorkstation";
import {IncidentTimeline,moveTimelineEvent,planTimelineReorder} from "./IncidentTimeline";
import {IncidentContainment,settingEffect} from "./IncidentContainment";
import {IncidentSummary} from "./IncidentSummary";
import {initialEvidenceState,applyEvidenceAction,type EvidenceRecord} from "./evidence";

const records:EvidenceRecord[]=[
  {id:"a",kind:"log",source:"Identity",time:"02:02",title:"Session event",detail:"Session S-2"},
  {id:"b",kind:"file",source:"Transfer",time:"02:04",title:"Receipt",detail:"Session S-2",path:"/case/r.txt",metadata:{size:"30 B"}},
  {id:"c",kind:"log",source:"Identity",time:"02:01",title:"Routine event",detail:"Session S-1"}
];
const empty=initialEvidenceState();
const evidence=records.reduce((s,r)=>applyEvidenceAction(records,applyEvidenceAction(records,s,{type:"collect",id:r.id}),{type:"preserve",id:r.id}),empty);
const fields={endpoint:{label:"Endpoint",options:["Connected","Isolated"],description:"Audit reference"},exam:{label:"Exam service",options:["Running","Stopped"],description:"Teaching dependency"}};
const settings={endpoint:"Connected",exam:"Stopped"};
describe("RD4 controlled refinements",()=>{
  it("searches across kinds, metadata and source with stable timestamp sorting",()=>{
    expect(visibleEvidence(records,evidence,"all","S-2","","",false).map(r=>r.id)).toEqual(["a","b"]);
    expect(visibleEvidence(records,evidence,"all","","Identity","",true).map(r=>r.id)).toEqual(["a","c"]);
    expect(visibleEvidence(records,evidence,"file","30 B","","/case",false).map(r=>r.id)).toEqual(["b"]);
    expect(visibleEvidence(records,empty,"collection","","","",false)).toEqual([]);
    expect(visibleEvidence(records,evidence,"preserved","","","",false).map(r=>r.id)).toEqual(["c","a","b"]);
    expect(visibleEvidence(records,empty,"preserved","","","",false)).toEqual([]);
    const collected=applyEvidenceAction(records,empty,{type:"collect",id:"a"});
    expect(visibleEvidence(records,collected,"collection","","","",false).map(r=>r.id)).toEqual(["a"]);
    expect(visibleEvidence(records,collected,"preserved","","","",false)).toEqual([]);
    expect(recordStatus(records,evidence,"a")).toBe("Preserved · intact");
    expect(recordStatus([{...records[0],detail:"changed"}],evidence,"a")).toBe("Preserved · changed");
  });
  it("plans deterministic reorders using existing append/remove actions, never sorts automatically",()=>{
    const start=["b","c","a"], desired=moveTimelineEvent(start,"a",-1);
    expect(desired).toEqual(["b","a","c"]);
    let result=[...start];
    for(const action of planTimelineReorder(start,desired)){
      expect(action.add).toBe(!result.includes(action.record));
      result=action.add?[...result,action.record]:result.filter(r=>r!==action.record);
    }
    expect(result).toEqual(desired);
    expect(planTimelineReorder(start,start)).toEqual([]);
    expect(()=>planTimelineReorder(start,["b","b","a"])).toThrow();
    expect(moveTimelineEvent(start,"b",-1)).toEqual(start);
  });
  it("renders controlled views without mutating caller state and describes mistakes",()=>{
    const before=JSON.stringify({evidence,settings});
    const vault=renderToStaticMarkup(createElement(EvidenceWorkstation,{records,state:evidence,onAction:()=>{}}));
    expect(vault).toContain("Timestamp order");expect(vault).toContain("Evidence custody views");expect(vault).toContain("Original records");expect(vault).toContain("Preserved evidence");expect(vault).toContain("Preserved · intact");
    const timeline=renderToStaticMarkup(createElement(IncidentTimeline,{records,evidence,timeline:["b","a"],onAction:()=>{},onReorder:()=>{}}));
    expect(timeline).toContain("Move a earlier");expect(timeline).toContain("Append c");
    const containment=renderToStaticMarkup(createElement(IncidentContainment,{records,evidence,fields,settings,onAction:()=>{}}));
    expect(containment).toContain("Endpoint remains connected");
    expect(settingEffect("exam","Stopped")).toContain("disrupted");
    const report=renderToStaticMarkup(createElement(IncidentSummary,{records,evidence,timeline:["b","a"],fields,settings,verification:[{id:"v",title:"Exam available",status:"invalidated"}],finalVerified:false}));
    expect(report).toContain("Recheck required");expect(report).toContain("Current final verification required");
    expect(JSON.stringify({evidence,settings})).toBe(before);
  });
});
