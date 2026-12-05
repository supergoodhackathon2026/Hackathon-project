import {createRoot} from "react-dom/client";
import {useState} from "react";
import {begin,perform,inspect,objectiveVerification,type Operation} from "../../../operations/runtime";
import {evidenceFor,scenarios} from "../../../operations/scenarios";
import {EvidenceWorkstation,IncidentTimeline,IncidentContainment,IncidentSummary,planTimelineReorder} from "../index";

const id=new URLSearchParams(location.search).get("job")==="university-061"?"university-061":"breach-047";
const storageKey="rd4-isolated-test:"+id;
const records=evidenceFor(id),fields=scenarios[id].settings;
function replay(ops:Operation[]){return ops.reduce(perform,begin(id,1));}
function initialJournal():Operation[]{try{return JSON.parse(sessionStorage.getItem(storageKey)??"[]") as Operation[];}catch{return [];}}
function Fixture(){
  const [journal,setJournal]=useState(initialJournal);
  const [view,setView]=useState("Evidence vault");
  const session=replay(journal),s=session.state;
  function dispatch(ops:readonly Operation[]){
    setJournal(old=>{
      let current=replay(old), next=[...old];
      for(const op of ops){const result=perform(current,op);if(result===current)break;current=result;next.push(op);}
      sessionStorage.setItem(storageKey,JSON.stringify(next));
      return next;
    });
  }
  return <main><h1>Isolated incident response fixture · {id}</h1><p>Test harness only; production campaign save, navigation and settlement are not mounted.</p>
    <nav aria-label="Fixture applications">{["Evidence vault","Timeline","Containment","Summary"].map(v=><button key={v} onClick={()=>setView(v)}>{v}</button>)}
      <button onClick={()=>dispatch([{tool:"verify"}])}>Verify fixture</button>
      {id==="university-061"&&<button onClick={()=>dispatch([{tool:"Network map",action:{type:"inspectDevice",id:"staff-pc"}} as Operation])}>Inspect lab fixture</button>}
    </nav>
    {view==="Evidence vault"&&<EvidenceWorkstation records={records} state={s.evidence} onAction={action=>dispatch([{tool:"Evidence vault",action}])}/>}
    {view==="Timeline"&&<IncidentTimeline records={records} evidence={s.evidence} timeline={s.timeline} onAction={op=>dispatch([op])} onReorder={desired=>dispatch(planTimelineReorder(s.timeline,desired))}/>}
    {view==="Containment"&&<IncidentContainment fields={fields} settings={s.settings} records={records} evidence={s.evidence} onAction={op=>dispatch([op])}/>}
    {view==="Summary"&&<IncidentSummary records={records} evidence={s.evidence} timeline={s.timeline} fields={fields} settings={s.settings} verification={objectiveVerification(session)} finalVerified={inspect(session).readyToSubmit}/>}
    <output aria-label="Fixture runtime score">{inspect(session).score}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
