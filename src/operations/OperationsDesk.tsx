import {sideJobFor} from "./side-jobs";
import {SideJobTool} from "./side-jobs/SideJobTool";
import {findCampaignJob} from "../jobs";
import {useState,useRef,useEffect} from "react";
import type {State,Action} from "../game";
import {money,findJob} from "../game";
import {IdentityDesk,type IdentityInteraction} from "../simulations/identity/IdentityDesk";
import {FirstJobGuide,ApplicationAccessPanel} from "../simulations/identity/IdentityExperience";
import {EvidenceWorkstation,IncidentTimeline,IncidentContainment,IncidentSummary,planTimelineReorder} from "../simulations/incident-response";
import {NetworkTopologyView} from "../simulations/network/NetworkTopologyView";
import {NetworkAdministration,NetworkInterfaceControls} from "../simulations/network/NetworkAdministration";
import {isNetworkJob,effectiveZone,isolated,statusFor,probesFor} from "../simulations/network/connectivity";
import {SystemAdminWorkspace} from "../simulations/system-admin/SystemAdminWorkspace";
import {AutomationPolicyConsole} from "../simulations/system-admin/AutomationPolicyConsole";
import {WorkstationDesktop} from "../workstation/desktop/WorkstationDesktop";
import {TicketDocumentation} from "../education/TicketDocumentation";
import {ReadingSession} from "../education/reading-session";
import {DesktopInformation} from "../education/DesktopInformation";
import {originalRecordsFor,ownerNotesFor} from "../education/desktop-records";
import {KnowledgeProvider,useKnowledge} from "../education/Education";
import {knowledgeFor} from "../education/progression";
import {automationCatalog,evidenceFor,identityConfig,scenarioFor,topologyFor} from "./scenarios";
import {inspect,objectiveVerification,type Operation} from "./runtime";
import {applicationDescriptions} from "./clientBriefings";
import {policyFor,priceOfHint} from "../economy/policy";
import {filingPreview} from "./orientation";
import {GuidedTesting} from "../simulations/beginner/GuidedTesting";
import {operationTasks} from "../simulations/beginner/developerGuide";

function OperationsDeskContent({state,act,readCurrent,activeApplicationId,onApplicationChange,practice=false,interactiveTutorial=true,guidedTesting=true,onGuidedTestingChange}:{guidedTesting?:boolean;onGuidedTestingChange?:(value:boolean)=>void;interactiveTutorial?:boolean;practice?:boolean;state:State;act:(a:Action)=>Promise<boolean>;readCurrent:()=>{campaignId:string;state:State}|null;activeApplicationId:string|null;onApplicationChange:(id:string|null)=>void}) {
  const session=state.operations!, id=session.jobId, version=session.scenarioVersion??1,c=scenarioFor(id,version), job=findCampaignJob(id,state.rulesVersion)!,side=sideJobFor(id,version);
  const app=activeApplicationId==="Client records"?null:activeApplicationId,open=onApplicationChange;
  const [notice,say]=useState("");
  const [localGuided,setLocalGuided]=useState(true);
  const identityInteraction=useRef<IdentityInteraction|null>(null);
  const focusRecords=useRef(false);
  function readClientRecords(){focusRecords.current=true;if(app!==null)open(null);else focusDesktopRecord();}
  function focusDesktopRecord(){const section=document.getElementById("client-records");if(section){section.focus({preventScroll:true});section.scrollIntoView({block:"start"});focusRecords.current=false;}}
  useEffect(()=>{if(app===null&&focusRecords.current)focusDesktopRecord();},[app]);
  const [pending,setPending]=useState(false);
  const operationLock=useRef(false),routeEpoch=useRef(0);
  useEffect(()=>{return ()=>{routeEpoch.current++;};},[app,id,state.attempt]);
  const s=session.state, verification=objectiveVerification(session);
  const scope={jobId:id,revision:session.revision,attempt:state.attempt,moduleId:"operations" as const,schemaVersion:1 as const};
  async function edit(payload:Operation) {
    if(operationLock.current)return false;
    operationLock.current=true;setPending(true);
    try {
    const accepted=await act({type:"operate",...scope,payload});
    say(accepted?"":payload.tool==="verify"?"Checks still current.":"No change applied. Check the selected item and its prerequisites.");
    return accepted;
    } finally {operationLock.current=false;setPending(false); }
  }
  async function commitAction(action:Action,rejected:string){
    if(operationLock.current)return;
    operationLock.current=true;setPending(true);
    try {say(await act(action)?"":rejected);} finally {operationLock.current=false;setPending(false);}
  }
  async function reorder(desired:readonly string[]){
    if(operationLock.current)return;
    const start=readCurrent(),epoch=routeEpoch.current;
    if(!start||start.state.operations?.revision!==session.revision||start.state.attempt!==state.attempt||start.state.operations.jobId!==id)return;
    operationLock.current=true;setPending(true);
    let expectedRevision=start.state.operations.revision,expected=[...start.state.operations.state.timeline];
    const fail=()=>say("Timeline reorder stopped. Review the current chronology and retry.");
    try{
      const plan=planTimelineReorder(expected,desired);
      for(const payload of plan){
        const fresh=readCurrent(),current=fresh?.state.operations;
        if(routeEpoch.current!==epoch||!fresh||fresh.campaignId!==start.campaignId||fresh.state.status!=="active"||fresh.state.attempt!==state.attempt||!current||current.jobId!==id||current.revision!==expectedRevision||JSON.stringify(current.state.timeline)!==JSON.stringify(expected)){fail();return;}
        const accepted=await act({type:"operate",jobId:id,attempt:fresh.state.attempt,revision:current.revision,moduleId:"operations",schemaVersion:1,payload});
        if(!accepted){fail();return;}
        const next=readCurrent(),committed=next?.state.operations;
        expected=payload.add?[...expected,payload.record]:expected.filter(record=>record!==payload.record);
        if(routeEpoch.current!==epoch||!next||next.campaignId!==start.campaignId||next.state.status!=="active"||next.state.attempt!==state.attempt||!committed||committed.jobId!==id||committed.revision<=expectedRevision||JSON.stringify(committed.state.timeline)!==JSON.stringify(expected)){fail();return;}
        expectedRevision=committed.revision;
      }
      say("Timeline reordered. Run current verification before filing.");
    }catch{fail();}finally{operationLock.current=false;setPending(false);}
  }
  const incident=id==="breach-047"||id==="university-061";
  const records=evidenceFor(id,version);
  const identity=s.identity?identityConfig(id,version):undefined;
  const previousTool=useRef<string|null>(null);
  useEffect(()=>{if(app&&c.tools.includes(app))previousTool.current=app;},[app,c]);
  const returnTool=previousTool.current&&c.tools.includes(previousTool.current)?previousTool.current:null;
  const information=<DesktopInformation jobId={id} title={job.title} scenarioVersion={version} scope={id+"/"+state.attempt+"/"+version} records={originalRecordsFor(records,identity)} ownerNotes={ownerNotesFor(id,identity)} resumeReading={!focusRecords.current} returnTool={returnTool?{label:returnTool,onReturn:()=>open(returnTool)}:undefined}/>;
  const inheritedKnowledge=useKnowledge();
  const networkId=isNetworkJob(id)?id:null;
  const topology=networkId?topologyFor(networkId,version):null;
  const map=topology?.id==="campus"?{...topology,devices:topology.devices.map(d=>d.id==="backup"?{...d,x:85,y:29,description:"Approved internal archive destination. Preserve the research backup path."}:d.id==="business-switch"?{...d,x:72,y:54,description:"Research network distribution switch."}:d.id==="staff-pc"?{...d,x:53,y:79,description:"Lab management endpoint associated with disputed session C-77.",services:["Lab administration"]}:d.id==="inventory"?{...d,x:85,y:79,description:"Restricted research share. External delivery and institutional backups have distinct policies.",services:["Research files","Archive transfer"]}:d.id==="guest-laptop"?{...d,description:"Exam application on the teaching network; restart the service without disturbing backups.",services:["Exams"]}:d)}:topology;
  const changeSetting=(key:string,value:string)=>void edit({tool:"settings",key,value});
  const statusText={unverified:"Not yet verified",verified:"Verified successfully",attention:"Needs attention",invalidated:"Previously verified — recheck required"} as const;
  const checkList=<ul className="operation-verification" aria-label="Objective verification results">{verification.map(o=><li key={o.id} data-verification={o.status}>{statusText[o.status]} · {o.title}</li>)}</ul>;
  const policy=policyFor(state.economyVersion??1),preview=practice?null:filingPreview(state);
  const practiceAssessment=practice&&s.verified?inspect(session):null;
  const hints=c.hints,price=state.mode==="developer"||state.puzzle?.mode==="recovery"?0:state.hints<hints.length?priceOfHint(policy,id,state.hints,true):0;
  const apps=[...c.tools,"Verify & file",...(practice?[]:["Supervisor hints"])].map(title=>({id:title,title,available:true,description:title==="Verify & file"?(practice?"Check the configuration and file a practice report without campaign settlement.":"Verify for free. Unchanged successes stay visible; filing requires a current final check."):applicationDescriptions[title]}));
  return <KnowledgeProvider view={knowledgeFor(state.puzzle,id,inheritedKnowledge.developer?"developer":"campaign",version)}><WorkstationDesktop readingScope={id+"/"+state.attempt+"/"+version} applications={apps} activeApplicationId={app} onApplicationChange={x=>{open(x);say("")}}
    job={{title:job.title,status:"active",objectives:verification.map(o=>({id:o.id,title:o.title,achieved:o.status==="verified",verificationStatus:o.status}))}}
    documentation={<><TicketDocumentation application={app} jobId={id} scenarioVersion={version} onClientRecords={readClientRecords} context={!app||app==="Client records"?"record":app==="Verify & file"?(s.verified&&verification.every(o=>o.status==="verified")?"submit":"verify"):app==="Evidence vault"?"interpret":"investigate"} checks={{verified:verification.filter(o=>o.status==="verified").length,total:verification.length,current:s.verified}}/>{state.mode==="developer"&&!practice&&<GuidedTesting enabled={onGuidedTestingChange?guidedTesting:localGuided} onEnabled={onGuidedTestingChange??setLocalGuided} app={app} started={session.revision>0} tasks={visited=>operationTasks(state.mode,session,visited)}/>}</>}
    homeContent={<><div className="hd-desktop-actions">{id==="nd-014"&&!practice&&interactiveTutorial&&state.mode!=="developer"?<FirstJobGuide extraAction={<button type="button" className="hd-launch" onClick={()=>open(c.tools[0])}>Launch tools</button>}/>:<button type="button" className="hd-launch" onClick={()=>open(c.tools[0])}>Launch tools</button>}</div>{information}</>}>
    <fieldset className="operation-controls" disabled={pending}>
    {side&&app&&side.tools.includes(app)&&<SideJobTool identityInteraction={identityInteraction} session={session} applicationId={app} onAction={op=>void edit(op)} disabled={pending}/>}
    {!side&&<>
    {app==="Identity desk"&&s.identity&&<IdentityDesk interactionMemory={identityInteraction} config={identityConfig(id,version)} state={s.identity} feedback={s.message} onAction={action=>edit({tool:"Identity desk",action})}/>}
    {app==="Evidence vault"&&<EvidenceWorkstation records={records} state={s.evidence} disabled={pending} onAction={action=>void edit({tool:"Evidence vault",action})}/>}
    {app==="Network map"&&networkId&&map&&<NetworkTopologyView topology={map} state={s.network}
      traffic={probesFor(networkId,map,s.settings)}
      deviceStatus={statusFor(networkId,map,s.settings)}
      effectiveZones={Object.fromEntries(map.devices.map(d=>[d.id,effectiveZone(networkId,s.settings,d.id,d.zoneId)]))}
      isolatedDevices={map.devices.filter(d=>isolated(networkId,s.settings,d.id)).map(d=>d.id)}
      inspectorActions={deviceId=><NetworkInterfaceControls jobId={networkId} deviceId={deviceId} settings={s.settings} onChange={changeSetting}/>}
      onAction={action=>void edit({tool:"Network map",action})}/>}
    {networkId&&topology&&(app==="Firewall console"||app==="Response console")&&<NetworkAdministration jobId={networkId} topology={topology} settings={s.settings} onChange={changeSetting}/>}
    {app==="Process manager"&&<SystemAdminWorkspace catalog={automationCatalog} state={s.system} onAction={action=>void edit({tool:"Process manager",action})}/>}
    {app==="Policy console"&&id==="ai-073"&&<AutomationPolicyConsole catalog={automationCatalog} system={s.system} settings={s.settings} records={records} disabled={pending} onAction={action=>void edit({tool:"settings",...action})}/>}
    {app==="Application grants"&&id==="personal-033"&&<ApplicationAccessPanel fields={c.settings} settings={s.settings} feedback={s.message} disabled={pending} onChange={(key,value)=>edit({tool:"settings",key,value})}/>}
    {app==="Response console"&&incident&&<><IncidentContainment fields={networkId?{session:c.settings.session}:c.settings} settings={s.settings} records={records} evidence={s.evidence} pending={pending} onAction={op=>void edit(op)}/><IncidentTimeline records={records} evidence={s.evidence} timeline={s.timeline} pending={pending} onAction={op=>void edit(op)} onReorder={desired=>void reorder(desired)}/></>}
    {app && c.tools.includes(app)&&!(app==="Response console"&&incident)&&!["Identity desk","Network map","Process manager","Evidence vault","Application grants"].includes(app)&&!(app==="Policy console"&&id==="ai-073")&&<section>
      {Object.entries(c.settings).filter(([key])=>!networkId||key==="session").map(([key,field])=><div className="review" key={key}><label>{field.label} <select aria-label={field.label} value={s.settings[key]} onChange={e=>void edit({tool:"settings",key,value:e.target.value})}>{field.options.map(o=><option key={o}>{o}</option>)}</select></label><p>{field.description}</p></div>)}
      {c.timeline.length>0&&<section><h3>Incident timeline</h3><p>Collect and preserve relevant records in the evidence vault. Add them here in event order.</p>
        {s.evidence.preserved.filter(r=>!s.timeline.includes(r.id)).map(r=><button key={r.id} onClick={()=>void edit({tool:"timeline",record:r.id,add:true})}>Append {r.id}</button>)}
        <ol>{s.timeline.map(r=><li key={r}>{r} · {records.find(x=>x.id===r)?.title} <button onClick={()=>void edit({tool:"timeline",record:r,add:false})}>Remove {r}</button></li>)}</ol></section>}
      <p role="status">{s.message}</p></section>}
    </>}
    {app==="Verify & file"&&<><div className="hd-verification-actions"><button data-guide-key="verify" onClick={()=>void edit({tool:"verify"})}>Verify configuration</button>
      {practiceAssessment?<><p>{practiceAssessment.objectives.every(o=>o.achieved)?practiceAssessment.score:Math.min(59,practiceAssessment.score)}/100 practice report score. No campaign payment or penalty.</p><button onClick={()=>void commitAction({type:"submit",jobId:id,attempt:state.attempt,revision:session.revision},"Practice report not filed. Verify again.")}>File practice report</button></>:preview?<><p>{preview.score}/100 report score · {preview.tier}. {state.mode==="developer"||state.puzzle?.mode==="recovery"?state.mode==="developer"?"Developer Mode: no actual settlement.":"Unpaid recovery: no additional settlement.":preview.delta<0?"Filing now deducts "+money(-preview.delta)+".":"Filing now pays "+money(preview.delta)+"."} {preview.endsCampaign?"This would end your campaign.":preview.tier==="Failed"?"Correct the unresolved checks before filing if possible.":"All required checks passed."}</p>
      <button data-guide-key="submit" onClick={()=>void commitAction({type:"submit",jobId:id,attempt:state.attempt,revision:session.revision},"Report not filed. Review the current assignment and run verification again.")}>File service report</button></>:<p role="status">Run a current final verification before filing. Retained successes are not a submission authorization.</p>}</div>
      {checkList}
      {incident&&<IncidentSummary records={records} evidence={s.evidence} timeline={s.timeline} fields={c.settings} settings={s.settings} verification={verification} finalVerified={s.verified}/>}
    </>}

    {!practice&&app==="Supervisor hints"&&<>{hints.slice(0,state.hints).map((h,i)=><p key={h}>Hint {i+1} · {h}</p>)}
      {state.hints>=hints.length&&<p>All guidance for this assignment has been purchased.</p>}
      {state.hints<hints.length&&state.balance<price&&<p>Not enough funds for the next hint ({money(price)}).</p>}
      {state.hints<hints.length&&<button disabled={state.balance<price} onClick={()=>{if(window.confirm("Purchase the next hint for "+money(price)+"?"+(price===state.balance?" This ends your campaign.":"")))void commitAction({type:"hint",index:state.hints,jobId:id,revision:session.revision},"Hint not purchased. Review your balance and the available hint.")}}>Buy hint · {money(price)}</button>}</>}
    {notice&&<p role="status">{notice}</p>}
    </fieldset>
  </WorkstationDesktop></KnowledgeProvider>;
}

/** Transient presentation cache survives switching applications, not attempts or campaigns. */
export function OperationsDesk(props:Parameters<typeof OperationsDeskContent>[0]){
 const s=props.state,scope=[props.readCurrent()?.campaignId??"",s.mode??"campaign",s.activeJobId,s.attempt,s.scenarioVersion??1].join("/");
 return <ReadingSession scope={scope}><OperationsDeskContent {...props}/></ReadingSession>;
}
