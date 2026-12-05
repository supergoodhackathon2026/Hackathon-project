import {createRoot} from "react-dom/client";
import {useState} from "react";
import {JobDebrief} from "../JobDebrief";
import {exampleReports} from "../examples";
const reports=exampleReports();
function Fixture(){
 const [selected,setSelected]=useState(reports[0].label);
 const row=reports.find(r=>r.label===selected)!;
 return <main><nav><label>Filed report <select value={selected} onChange={e=>setSelected(e.target.value)}>{reports.map(r=><option key={r.label} value={r.label}>{r.label}</option>)}</select></label><span>Isolated verification fixture · read-only filed reducer results</span></nav>
 <JobDebrief key={selected} {...row.props}/>
 <output aria-label="Fixture result">{JSON.stringify(row.props.result)}</output>
 </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
