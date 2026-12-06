import {useReadingState} from "../../education/reading-session";
import {ToolEducation} from "../../education/Education";
import {useRef} from "react";
import {type NetworkTopology} from "./topology";
import {type NetworkJobId,type NetworkSettings,probesFor,rulesFor,outcomeLabel} from "./connectivity";
import {NetworkReference} from "./NetworkReference";
import "./administration.css";
export type ChangeSetting=(key:string,value:string)=>void;
export function NetworkInterfaceControls({jobId,deviceId,settings,onChange}:{jobId:NetworkJobId;deviceId:string;settings:NetworkSettings;onChange:ChangeSetting}){
 if(jobId==="network-021"&&deviceId==="guest-ap")return <div className="nwa-interface"><h4>Uplink configuration</h4><label>Guest access port<select aria-label="Guest access port" value={settings.vlan} onChange={e=>onChange("vlan",e.target.value)}><option>Business VLAN</option><option>Guest VLAN</option></select></label><p>Connected clients inherit the access point's segment. Moving the port changes which boundary rules apply.</p></div>;
 if(jobId==="university-061"&&deviceId==="staff-pc")return <div className="nwa-interface"><h4>Management interface</h4><button type="button" onClick={()=>onChange("endpoint",settings.endpoint==="Isolated"?"Connected":"Isolated")}>{settings.endpoint==="Isolated"?"Reconnect console":"Isolate console"}</button><p>Isolation disconnects the console from the research network without deleting evidence or stopping the research share.</p></div>;
 if(jobId==="university-061"&&deviceId==="guest-laptop")return <div className="nwa-interface"><h4>Service control</h4><button type="button" onClick={()=>onChange("exam",settings.exam==="Running"?"Stopped":"Running")}>{settings.exam==="Running"?"Stop exam service":"Start exam service"}</button><p>Changing the service does not disconnect the teaching network.</p></div>;
 return null;
}
export function NetworkAdministration({jobId,topology,settings,onChange}:{jobId:NetworkJobId;topology:NetworkTopology;settings:NetworkSettings;onChange:ChangeSetting}){
 const [selected,setSelected]=useReadingState<string|null>("network-admin/"+topology.id+"/probe",null);
 const resultRef=useRef<HTMLElement>(null);
 const [inspected,setInspected]=useReadingState<string|null>("network-admin/"+topology.id+"/rule",null);
 const probes=probesFor(jobId,topology,settings),result=probes.find(p=>p.key===selected);
 const rule=rulesFor(jobId).find(r=>r.key===inspected);
 const effective=probes.find(p=>p.key===inspected);
 const device=(id:string)=>topology.devices.find(d=>d.id===id)?.label??id;
 return <section className="nwa" aria-label="Network administration">
 <header className="nwa-head"><div><small>LOCAL SIMULATION / POLICY ENGINE</small><h2>{jobId==="network-021"?"Firewall administration":"Campus network operations"}</h2></div><span className="nwa-live">● Configuration live</span></header>
 <p>Review each managed service rule and test the resulting traffic. Edits apply immediately; verification and filing remain separate.</p>
 {jobId==="network-021"?<div className="nwa-interface"><h3>Access port assignment</h3><label>Guest access port<select aria-label="Guest access port" value={settings.vlan} onChange={e=>onChange("vlan",e.target.value)}><option>Business VLAN</option><option>Guest VLAN</option></select></label><p>On the business VLAN, guest inventory traffic bypasses the routed guest rule.</p></div>:<div className="nwa-control-grid">
 <div className="nwa-interface"><h3>Endpoint isolation</h3><label>Lab administration console<select aria-label="Lab administration console" value={settings.endpoint} onChange={e=>onChange("endpoint",e.target.value)}><option>Connected</option><option>Isolated</option></select></label></div>
 <div className="nwa-interface"><h3>Service restoration</h3><label>Exam platform service<select aria-label="Exam platform service" value={settings.exam} onChange={e=>onChange("exam",e.target.value)}><option>Stopped</option><option>Running</option></select></label></div></div>}
 <ToolEducation tool="firewall"/>
 <h3>Managed rules</h3><p className="nwa-note">Select a rule number to inspect its dependencies. Only the action is editable in this profile; source, destination, service, order and enabled state are fixed.</p>
 <div className="nwa-table-wrap" tabIndex={0} aria-label="Scrollable firewall rules"><table className="nwa-table"><thead><tr><th scope="col">Order</th><th scope="col">Source</th><th scope="col">Destination</th><th scope="col">Service</th><th scope="col">Action</th><th scope="col">Effective result</th></tr></thead><tbody>
 {rulesFor(jobId).map((r,i)=>{const p=probes.find(p=>p.key===r.key)!;return <tr key={r.key} data-selected={inspected===r.key}><td data-label="Rule"><button type="button" aria-label={"Inspect rule "+r.label} aria-pressed={inspected===r.key} onClick={()=>setInspected(r.key)}>{(i+1)*10}</button><small className="nwa-enabled">Enabled</small></td><td data-label="Source">{r.source}</td><td data-label="Destination">{r.destination}</td><td data-label="Service">{r.service}</td><td data-label="Action"><select className={settings[r.key]==="Deny"?"nwa-deny":"nwa-allow"} aria-label={r.label} value={settings[r.key]} onChange={e=>{setInspected(r.key);onChange(r.key,e.target.value)}}><option>Allow</option><option>Deny</option></select></td><td data-label="Effective result"><span className="nw-outcome" data-outcome={p.outcome}>{outcomeLabel(p.outcome)}</span></td></tr>})}
 </tbody></table></div>
 {rule&&effective&&<section className="nwa-result" aria-label="Rule inspection" role="status"><h4>{rule.label}</h4><p>Configured action: <strong>{effective.configuredAction}</strong> · Effective result: <strong>{outcomeLabel(effective.outcome)}</strong></p><p>{effective.reason}</p><p>Dependency: {effective.dependency}.</p><button type="button" onClick={()=>{setSelected(rule.key);requestAnimationFrame(()=>{resultRef.current?.focus({preventScroll:true});resultRef.current?.scrollIntoView({block:"nearest"});});}}>Inspect diagnostic route</button></section>}
 <ToolEducation tool="diagnostics"/>
 <h3>Connectivity diagnostics</h3><p className="nwa-note">These are fictional service probes, not network requests. Select a probe to inspect the path and decision. Results update when configuration changes; this does not confirm the report objective.</p>
 <div className="nwa-probes">{probes.map(p=><button type="button" key={p.key} className="nwa-probe" aria-pressed={selected===p.key} onClick={()=>setSelected(p.key)} aria-label={"Test "+p.service+" from "+p.source}><span><strong>{p.source} → {p.destination}</strong><small>{p.service}</small></span><span className="nw-outcome" data-outcome={p.outcome}>{outcomeLabel(p.outcome)}</span></button>)}</div>
 {result&&<article ref={resultRef} tabIndex={-1} className="nwa-result" aria-label="Connectivity test result" role="status" data-outcome={result.outcome}><h4>{result.service} · {result.allowed?"Permitted":result.outcome==="policy-denied"?"Blocked":outcomeLabel(result.outcome)}</h4><dl className="nwa-diagnostic"><div><dt>Source</dt><dd>{result.source}</dd></div><div><dt>Destination</dt><dd>{result.destination}</dd></div><div><dt>Requested service</dt><dd>{result.service}</dd></div><div><dt>Decision</dt><dd className="nw-outcome" data-outcome={result.outcome}>{outcomeLabel(result.outcome)}</dd></div></dl><p>{result.reason}</p><p>Dependency: {result.dependency}.</p><p>Physical path (not a packet trace): {result.path?result.path.devices.map(device).join(" → "):"Unavailable"}</p><p>Client requirement: {result.expected==="Allow"?"Service reachable":"Traffic blocked"} · {result.allowed===(result.expected==="Allow")?"Diagnostic matches":"Needs attention"}</p><small>Diagnostic only. Run authoritative verification before filing.</small></article>}
 <NetworkReference/>
 </section>
}
