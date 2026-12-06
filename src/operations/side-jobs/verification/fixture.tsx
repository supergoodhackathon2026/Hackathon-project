import {createRoot} from "react-dom/client";
import {useState} from "react";
import {begin,perform,inspect,automaticReport,type Operation} from "../../runtime";
import {sideJobs,sideJobFor,sideHarm,sideAssistantAction} from "../index";
import {SideJobTool,SideJobReport} from "../SideJobTool";
const id=new URLSearchParams(location.search).get("job")??sideJobs[0].id;
const job=sideJobFor(id)!;
const attempt=Number(new URLSearchParams(location.search).get("attempt")??"1");
const key="rd4-side-fixture:"+id+":"+attempt;
const replay=(ops:Operation[])=>ops.reduce(perform,begin(id,attempt));
function Fixture(){
 const [journal,setJournal]=useState<Operation[]>(()=>JSON.parse(sessionStorage.getItem(key)??"[]"));
 const [app,setApp]=useState("Client records"),[filed,setFiled]=useState(false);
 const session=replay(journal),evaluation=inspect(session);
 const harms=journal.reduce((acc,op)=>{const next=perform(acc.session,op);return {session:next,count:acc.count+Number(sideHarm(acc.session,next,op).length>0)}},{session:begin(id,attempt),count:0}).count;
 function dispatch(op:Operation){setJournal(old=>{const current=replay(old),next=perform(current,op);if(current===next)return old;const updated=[...old,op];sessionStorage.setItem(key,JSON.stringify(updated));return updated;});setFiled(false);}
 return <main><h1>{job.title}</h1><p>Isolated fixture · no campaign settlement or progression.</p><nav aria-label="Applications">{["Client records","Documentation",...job.tools,"Verify & file"].map(a=><button key={a} onClick={()=>{setApp(a);setFiled(false);}}>{a}</button>)}</nav>
 <SideJobTool key={app} session={session} applicationId={app} onAction={dispatch}/>
 {app==="Client records"&&<section><h3>Assistant task fixture</h3>{job.assistantTasks.map(t=><button key={t.id} onClick={()=>{const action=sideAssistantAction(id,t.employeeIds[0],t.id);if(action)dispatch(action);}}>{t.label} · {t.employeeIds[0]}</button>)}</section>}
 {app==="Verify & file"&&<button disabled={!session.state.verified} onClick={()=>setFiled(true)}>Review verified report</button>}
 {filed&&<SideJobReport jobId={id} report={automaticReport(session)} history={{jobId:id,attempt,operations:journal}}/>}
 <output aria-label="Fixture attempt">{attempt}</output><output aria-label="Fixture score">{evaluation.score}</output><output aria-label="Fixture revision">{session.revision}</output><output aria-label="Fixture harmful operations">{harms}</output>
 </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
