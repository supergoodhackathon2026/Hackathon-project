import {createRoot} from "react-dom/client";
import {useState} from "react";
import {JobDebrief} from "../JobDebrief";
import {exampleReports,exampleJournals} from "../examples";
import {restore} from "../../save";
// Fixture-only storage; production report components never touch storage.
const storageKey="rd4-debrief-test-journals";
const raw=sessionStorage.getItem(storageKey)??JSON.stringify(exampleJournals());
if(!sessionStorage.getItem(storageKey))sessionStorage.setItem(storageKey,raw);
const journals=JSON.parse(raw) as ReturnType<typeof exampleJournals>;
const reports=exampleReports(journals);
const storedLedger=JSON.stringify(restore(journals.campaign).ledger);
function Fixture(){
 const [selected,setSelected]=useState(reports[0].label);
 const row=reports.find(r=>r.label===selected)!;
 return <main><nav><label>Filed report <select value={selected} onChange={e=>setSelected(e.target.value)}>{reports.map(r=><option key={r.label} value={r.label}>{r.label}</option>)}</select></label><span>Isolated verification fixture · read-only filed reducer results</span></nav>
 <JobDebrief key={selected} {...row.props}/>
 <output aria-label="Fixture result">{JSON.stringify(row.props.result)}</output>
 <output aria-label="Fixture ledger" hidden>{storedLedger}</output>
 </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
