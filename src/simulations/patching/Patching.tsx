import {GuidedTesting} from "../beginner/GuidedTesting";
import {patchTasks} from "../beginner/developerGuide";
import {ReadingSession} from "../../education/reading-session";
import {TicketDocumentation} from "../../education/TicketDocumentation";
import {DesktopInformation} from "../../education/DesktopInformation";
import {patchInventoryRecords} from "../../education/desktop-records";
import {ToolEducation} from "../../education/Education";
import {useState} from 'react';
import {act,evaluate,initialState,job,secured} from './model';
import type {Action,JobConfig,Progress,Completion} from './model';
import './patching-presentation.css';

function PatchingContent({config=job,initial=initialState(),onProgress,onComplete,onHint,controlled,onAction,practice=false,developerMode=false,guidedTesting=true,onGuidedTestingChange}: {developerMode?:boolean;guidedTesting?:boolean;onGuidedTestingChange?:(v:boolean)=>void;practice?:boolean;config?:JobConfig;initial?:Progress;onProgress?:(s:Progress)=>void;onComplete?:(r:Completion)=>void;onHint?:(cost:number)=>boolean;controlled?:Progress;onAction?:(a:Action)=>void}) {
 const [localGuided,setLocalGuided]=useState(true);
 const [local,set]=useState(initial); const s=controlled??local; const [selected,select]=useState(config.devices[0]?.id);
 const d=config.devices.find(x=>x.id===selected); const result=evaluate(config,s);
 function dispatch(a:Action){if(practice&&a.type==='hint')return;if(onAction){onAction(a);return;}if(a.type==='hint'&&config.hints[s.hints]&&onHint&&!onHint(config.hints[s.hints].cost))return;const next=act(config,s,a);set(next);onProgress?.(next);if(!s.submitted&&next.submitted)onComplete?.(evaluate(config,next))}
 const version=d?(d.patches.find(p=>p.id===s.installed[d.id])?.version??d.version):'';
 return <section className="ns-patch-console">
   <header><p className="ns-patch-kicker">Endpoint maintenance / change control</p><h1>Local business — Security rollout</h1><p>Inspect the fleet, deploy only required approved security updates, and verify every device.</p></header>
   <TicketDocumentation onClientRecords={developerMode&&!practice?()=>{const el=document.getElementById("client-records");el?.focus({preventScroll:true});el?.scrollIntoView({block:"start"});}:undefined} application="Security patching" jobId="patching-052" context={result.complete&&result.total>0?"submit":d&&s.inspected.includes(d.id)?"interpret":"investigate"} checks={{verified:result.secured,total:result.total,current:result.complete}}/>
   {developerMode&&!practice&&controlled&&<GuidedTesting enabled={onGuidedTestingChange?guidedTesting:localGuided} onEnabled={onGuidedTestingChange??setLocalGuided} app="Security patching" started={s.inspected.length>0} tasks={()=>patchTasks("developer",config,s)}/>}
   <div className="patch-reading-actions"><button type="button" onClick={()=>{const target=document.getElementById("patch-device-management");target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"});}}>Go to device management</button></div>
   <DesktopInformation jobId="patching-052" scope="patching-052" records={patchInventoryRecords(config)}/>
   <ToolEducation tool="patching"/>
   <div className="ns-patch-summary" aria-label="Rollout progress"><span>Verified: <strong>{result.secured}/{result.total}</strong></span><span>Score: <strong>{result.score}</strong></span><span>{practice?"Rejected deployments: ":"Penalties: "}<strong>{s.mistakes}</strong></span></div>
   <fieldset id="patch-device-management" tabIndex={-1} disabled={s.submitted}><legend>Device management</legend>
     <div className="ns-patch-actions">{!practice&&<button type="button" disabled={s.hints>=config.hints.length} onClick={()=>dispatch({type:'hint'})}>Hint ({config.hints[s.hints]?.cost??0} credits)</button>}<button type="button" data-guide-key='patch-submit' onClick={()=>dispatch({type:'submit'})}>{practice?"File practice report":"Submit job"}</button></div>
     <div className="ns-patch-layout">
       <section className="ns-patch-fleet" aria-label="Device inventory">
         <h2>Device inventory</h2>
         {config.devices.map(x=><button type="button" key={x.id} onClick={()=>select(x.id)} data-guide-key={"patch-device:"+x.id} aria-pressed={selected===x.id}>{x.name} — {s.verified.includes(x.id)?'Verified':'Pending'}</button>)}
       </section>
       {d&&<section className="ns-patch-device" aria-label="Device details">
         <h2>{d.name}</h2>
         <dl><dt>Software</dt><dd>{d.software}</dd><dt>Original version</dt><dd>{d.version}</dd><dt>Installed version</dt><dd>{version}</dd><dt>Inspection</dt><dd>{s.inspected.includes(d.id)?'Completed':'Not inspected'}</dd><dt>Security verification</dt><dd>{s.verified.includes(d.id)?'Verified':'Pending'}</dd></dl>
         <div className="ns-patch-actions"><button type="button" data-guide-key={'patch-inspect:'+d.id} onClick={()=>dispatch({type:'inspect',device:d.id})}>Inspect device</button>{s.inspected.includes(d.id)&&<button type="button" data-guide-key={'patch-verify:'+d.id} onClick={()=>dispatch({type:'verify',device:d.id})}>Verify security</button>}</div>
     <section className="ns-patch-feedback" aria-label="Latest maintenance feedback"><h3>Latest operation</h3><p role="status">{practice?s.feedback.replace("Penalty recorded.","Practice score affected."):s.feedback}</p></section>
         {s.inspected.includes(d.id)&&<>
           <section className="ns-patch-advisory"><h3>Security advisory</h3><p>{d.vulnerability}</p><p>Status: {secured(d,s)?'Secure':'Update required'}</p></section>
           <h3>Available updates</h3>
           <p className="ns-patch-note">Release approval does not guarantee that a patch is required for this endpoint. Compare its advisory and release notes before deployment.</p>
           <div className="ns-patch-releases">{d.patches.map(p=><section key={p.id}><h4>{p.version} <span className="ns-patch-release-status">{p.approved?'Approved release':'Unapproved release'}</span></h4><p>{p.note}</p><button type="button" data-guide-key={'patch-deploy:'+d.id+':'+p.id} onClick={()=>dispatch({type:'patch',device:d.id,patch:p.id})}>Deploy {p.version}</button></section>)}</div>
           <p className="ns-patch-note">{practice?"Rejected deployments reduce the practice score, not campaign funds.":"Rejected deployments record a penalty."} Successful installation still requires a separate security verification.</p>
         </>}
       </section>}
     </div>
   </fieldset>
   {!practice&&config.hints.slice(0,s.hints).map((h,i)=><p key={i}>Hint {i+1}: {h.text}</p>)}
   {!practice&&<><p>Hint charges: {result.hintCost} credits</p>{s.submitted&&<p>Completed — reward {result.reward} credits before hint charges.</p>}</>}{practice&&s.submitted&&<p>Practice completed — no campaign payment.</p>}
 </section>
}

export function Patching(props:Parameters<typeof PatchingContent>[0]){return <ReadingSession scope="patching-052"><PatchingContent {...props}/></ReadingSession>}
