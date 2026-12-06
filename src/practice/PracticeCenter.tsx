import { useMemo, useRef, useState, useEffect } from 'react';
import type { State, Action } from '../game';
import type { Campaign } from '../save';
import { findJob } from '../jobs';
import { OperationsDesk } from '../operations/OperationsDesk';
import { Patching } from '../simulations/patching/Patching';
import { eligiblePracticeJobs, startPractice, practiceOperation, practicePatch, practiceDeskState, type PracticeSession } from './model';
import { CampaignStatisticsView } from './CampaignStatisticsView';
import { campaignStatistics } from './statistics';
import { activeTimeStatistics, type ActiveTimeProjection } from './active-time';
import { practiceGroups, practiceDescription, practiceReferences, practiceFeedback } from './refinement';
import { EducationProvider, KnowledgeLibrary, useEducation } from '../education/Education';
import { introductions } from '../education/content';
import { changeEducation } from '../education/preferences';
import './practice.css';

export interface PracticeCenterProps {
  activeTime?:ActiveTimeProjection|null;
  state:State;
  campaign:Campaign;
  onExit:()=>void;
  onReviewReport?:(jobId:string,attempt?:number)=>void;
  initialTab?:'practice'|'statistics';
}
/** Mount under a campaign-ID key; RD3 pauses authoritative clock and navigation outside this component. */
export function PracticeCenter({state,campaign,onExit,onReviewReport,activeTime,initialTab='practice'}:PracticeCenterProps) {
  const [tab,setTab]=useState(state.puzzle?'statistics':initialTab);
  const [selected,setSelected]=useState('');
  const [session,setSession]=useState<PracticeSession|null>(null);
  const current=useRef<PracticeSession|null>(null);
  const generation=useRef(0);
  const [app,setApp]=useState<string|null>(null);
  const [library,setLibrary]=useState(false);
  const education=useEducation();
  const [preferences,setPreferences]=useState(()=>education.preferences);
  const libraryButton=useRef<HTMLButtonElement>(null);
  const groups=practiceGroups(state);
  const eligible=eligiblePracticeJobs(state);
  const selection=eligible.some(j=>j.id===selected)?selected:eligible[0]?.id??'';
  const statistics=useMemo(()=>campaignStatistics(state,campaign),[state,campaign]);
  const active=session&&eligible.some(j=>j.id===session.jobId)?session:null;
  const display=active?practiceDeskState(active):null;
  const definition=active?findJob(active.jobId):undefined;
  const selectedJob=findJob(selection);
  const latest=state.reports[selection];
  const feedback=active?practiceFeedback(active):null;
  useEffect(()=>{if(!active)setLibrary(false);},[active?.jobId]);
  function publish(next:PracticeSession|null){current.current=next;setSession(next);}
  function launch(id:string){
    const next=startPractice(state,id,++generation.current);
    if(!next)return;
    setSelected(id);setApp(null);setLibrary(false);setTab('practice');publish(next);
  }
  function closeSession(){publish(null);setApp(null);setLibrary(false);}
  async function dispatch(action:Action){
    const old=current.current;
    if(!old||!eligible.some(j=>j.id===old.jobId))return false;
    const next=practiceOperation(old,action);
    if(next===old)return false;
    publish(next);return true;
  }
  function readCurrent(){
    const p=current.current;
    return p?{campaignId:'practice:'+campaign.id+':'+p.attempt,state:practiceDeskState(p)}:null;
  }
  return <EducationProvider preferences={preferences} onAction={a=>setPreferences(p=>changeEducation(p,a))}><section className="ns-practice-center" aria-label="Practice and campaign statistics">
    <header className="ns-practice-header"><div><p className="ns-practice-kicker">Career workstation / read-only campaign</p><h1>{state.puzzle?'Career history':active?'Practice Mode':'Practice and statistics'}</h1>{active&&<span className="ns-practice-mode-label">TRAINING · NO CAMPAIGN SETTLEMENT</span>}</div>
      <button type="button" onClick={()=>{closeSession();onExit();}}>{state.puzzle?"Exit history":"Exit practice"}</button>
    </header>
    <p className="ns-practice-notice">{state.puzzle?"Read-only career records. Completed-job replay is disabled in puzzle campaigns.":"Practice is separate from your campaign. No money, hints, reputation, promotions, plaques, assistant work or career records are changed. Practice progress is discarded on exit or reload."}</p>
    {!active&&<nav className="ns-practice-tabs" aria-label="Practice and statistics navigation">
      {!state.puzzle&&<button type="button" aria-pressed={tab==='practice'} onClick={()=>setTab('practice')}>Completed-job practice</button>}
      <button type="button" aria-pressed={tab==='statistics'} onClick={()=>setTab('statistics')}>Campaign statistics</button>
    </nav>}
    {!active&&tab==='statistics'&&<CampaignStatisticsView statistics={activeTime===undefined?statistics:{...statistics,...activeTimeStatistics(activeTime)}} eligibleIds={eligible.map(j=>j.id)} onPractice={launch} onReviewReport={onReviewReport}/>}
    {!active&&tab==='practice'&&<section className="ns-practice-panel">
      <h2>Completed assignments</h2>
      {eligible.length?<><label className="ns-practice-select">Choose a completed job <select value={selection} onChange={e=>setSelected(e.target.value)}>{groups.map(g=><optgroup key={g.career} label={g.career}>{g.jobs.map(j=><option value={j.id} key={j.id}>{j.title}</option>)}</optgroup>)}</select></label>
      {selectedJob&&<article className="ns-practice-job-preview"><h3>{selectedJob.title}</h3><p className="ns-practice-meta">{selectedJob.company} · {selectedJob.career} · {selectedJob.difficulty}</p><p>{practiceDescription(selectedJob)}</p><p><strong>Previous campaign result:</strong> {latest?latest.tier+' · '+latest.score+'/100':'Report unavailable'}</p><p><strong>Skills:</strong> {selectedJob.concepts.join(' · ')}</p></article>}<button type="button" onClick={()=>launch(selection)}>Start practice</button></>:<p>{state.balance<=0?'Practice is unavailable after bankruptcy. Campaign restart rules still apply.':'Complete a campaign assignment to unlock its practice session.'}</p>}
      <p>Only jobs already accepted as completed are eligible. Practice uses the current hands-on versions of those jobs, including jobs completed under a historical format.</p>
    </section>}
    {active&&definition&&<><section className="ns-practice-panel ns-practice-session">
      <div><h2>{definition.title}</h2><p>{definition.career} · {definition.difficulty} · Independent session {active.attempt} · {active.report?'Report ready':'In progress'}</p></div>
      <div className="ns-practice-tabs"><button type="button" onClick={()=>launch(active.jobId)}>Restart practice</button><button type="button" onClick={closeSession}>Back to completed jobs</button><button type="button" ref={libraryButton} aria-expanded={library} onClick={()=>setLibrary(v=>!v)}>{library?'Close practice reference':'Open practice reference'}</button></div><p className="ns-practice-meta">Restart begins a fresh simulation; leaving discards this session only.</p>
    </section>
    {library&&<section className="ns-practice-panel" aria-label="Practice reference"><h2>Practice reference</h2><p>Free general reference and procedures; no paid hint sequence, incident answers or campaign changes. Guidance preferences here apply only to this practice center.</p>{practiceReferences(state,active.jobId).map(id=><details key={id}><summary>{introductions[id].title}</summary><p>{introductions[id].purpose} {introductions[id].controls}</p><p>{introductions[id].consequences}</p></details>)}<KnowledgeLibrary onClose={()=>{setLibrary(false);libraryButton.current?.focus();}}/></section>}
    <div hidden={library} inert={library}>
    <details className="ns-practice-panel"><summary>General practice guidance</summary><p>Read client requirements, inspect evidence and configuration, make targeted changes and verify required security and legitimate services. Check unresolved or invalidated objectives before filing.</p><p>Free procedural reference only; paid campaign hints are unavailable here.</p></details>
    {feedback&&<section className="ns-practice-panel ns-practice-feedback" aria-label="Practice verification feedback"><h3>Verification status</h3><p>{feedback.verified}/{feedback.total} checks verified · {active.kind==='patching'?(feedback.verified===feedback.total?'All device checks verified':'Complete device verification before filing'):feedback.finalCurrent?'Final checks current':'Final verification required'}</p>{feedback.rejectedDeployments!==null&&<p>Rejected deployments: {feedback.rejectedDeployments}. {feedback.rejectedDeployments>0?'Review release applicability before the next attempt.':'No rejected deployments recorded.'}</p>}{feedback.checks.some(c=>c.status==='attention'||c.status==='invalidated')&&<p>Review affected security or service checks. Correct configuration and verify again before filing.</p>}</section>}
    {active.report?<section className="ns-practice-panel" aria-label="Practice report"><h2>Practice report</h2><p><strong>{active.report.outcome} · {active.report.score}/100</strong></p><p>{active.report.summary}</p><h3>Successful remediation and preserved services</h3>{feedback?.strengths.length?<ul>{feedback.strengths.map((item,i)=><li key={i}>Passed · {item}</li>)}</ul>:<p>No successful checks recorded.</p>}<h3>Unresolved checks and next steps</h3>{feedback?.improvements.length?<ul>{feedback.improvements.map((item,i)=><li key={i}>Unresolved · {item}</li>)}</ul>:<p>No unresolved security checks in this report.</p>}<p>{feedback?.rejectedDeployments?'All required devices verified; rejected deployments reduced the existing practice score. Restart to improve deployment decisions.':active.report.outcome==='Failed'?'Restart practice to correct the unresolved checks and verify required services again.':'Review the verified results and repeat the assignment if desired.'}</p><p>No campaign settlement or completion credit.</p></section>:
      active.kind==='operations'&&display?<OperationsDesk key={active.attempt} practice state={display} act={dispatch} readCurrent={readCurrent} activeApplicationId={app} onApplicationChange={setApp}/>:active.kind==='patching'&&definition.kind==='simulation'?<Patching key={active.attempt} practice config={definition.config} controlled={active.progress} onAction={action=>{
        const old=current.current;if(old&&old.attempt===active.attempt&&eligible.some(j=>j.id===old.jobId)){const next=practicePatch(old,action);if(next!==old)publish(next);}
      }}/>:null}
    </div></>}
  </section></EducationProvider>
}
