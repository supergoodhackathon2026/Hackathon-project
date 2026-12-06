import {createRoot} from "react-dom/client";
import {useState} from "react";
import {requirements,members,emptyPuzzle,type PuzzleProgress} from "../../puzzle/rules";
import {assignmentReading,knowledgeFor} from "../progression";
import {KnowledgeProvider} from "../Education";
import {ClientRecordPanel,TicketDocumentation} from "../TicketDocumentation";
const ids=requirements.flatMap(g=>members(g));
function Fixture(){
 const [mode,setMode]=useState<"campaign"|"developer">("campaign");
 const [id,setId]=useState(ids[0]),[app,setApp]=useState(""),[draft,setDraft]=useState("");
 const index=requirements.findIndex(g=>members(g).includes(id));
 const progress:PuzzleProgress={...emptyPuzzle(),credits:Object.fromEntries(requirements.slice(0,index).map((g,i)=>[g.id,{jobId:g.main,attempt:i+1,mode:"paid"}]))};
 const tools=assignmentReading[id].tools;
 return <main style={{maxWidth:850,margin:"auto",padding:10,boxSizing:"border-box"}}>
 <h1>Client record component verification</h1>
 <label>Verification mode<select aria-label="Verification mode" value={mode} onChange={e=>setMode(e.target.value as "campaign"|"developer")}><option value="campaign">Normal campaign</option><option value="developer">Developer Mode</option></select></label>
 <label>Assignment<select aria-label="Assignment" value={id} onChange={e=>{setId(e.target.value);setApp("");}}>{ids.map(i=><option key={i}>{i}</option>)}</select></label>
 <label>Tool<select aria-label="Tool" value={app} onChange={e=>setApp(e.target.value)}><option value="">Choose tool</option>{tools.map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Simulated active tool filter<input aria-label="Active tool filter" value={draft} onChange={e=>setDraft(e.target.value)}/></label>
 <KnowledgeProvider view={knowledgeFor(progress,id,mode)}><ClientRecordPanel jobId={id}/><TicketDocumentation application={app} key={id}/></KnowledgeProvider>
 </main>
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
