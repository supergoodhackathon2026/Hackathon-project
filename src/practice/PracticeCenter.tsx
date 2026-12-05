import { useMemo, useRef, useState } from 'react';
import type { State, Action } from '../game';
import type { Campaign } from '../save';
import { findJob } from '../jobs';
import { OperationsDesk } from '../operations/OperationsDesk';
import { Patching } from '../simulations/patching/Patching';
import { eligiblePracticeJobs, startPractice, practiceOperation, practicePatch, practiceDeskState, type PracticeSession } from './model';
import { CampaignStatisticsView } from './CampaignStatisticsView';
import { campaignStatistics } from './statistics';
import './practice.css';

export interface PracticeCenterProps {
  state:State;
  campaign:Campaign;
  onExit:()=>void;
  initialTab?:'practice'|'statistics';
}
/** Mount under a campaign-ID key; RD3 pauses authoritative clock and navigation outside this component. */
export function PracticeCenter({state,campaign,onExit,initialTab='practice'}:PracticeCenterProps) {
  const [tab,setTab]=useState(initialTab);
  const [selected,setSelected]=useState('');
  const [session,setSession]=useState<PracticeSession|null>(null);
  const current=useRef<PracticeSession|null>(null);
  const generation=useRef(0);
  const [app,setApp]=useState<string|null>(null);
  const eligible=eligiblePracticeJobs(state);
  const selection=eligible.some(j=>j.id===selected)?selected:eligible[0]?.id??'';
  const statistics=useMemo(()=>campaignStatistics(state,campaign),[state,campaign]);
  const active=session&&eligible.some(j=>j.id===session.jobId)?session:null;
  const display=active?practiceDeskState(active):null;
  const definition=active?findJob(active.jobId):undefined;
  function publish(next:PracticeSession|null){current.current=next;setSession(next);}
  function launch(id:string){
    const next=startPractice(state,id,++generation.current);
    if(!next)return;
    setSelected(id);setApp(null);setTab('practice');publish(next);
  }
  function closeSession(){publish(null);setApp(null);}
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
  return <section className="ns-practice-center" aria-label="Practice and campaign statistics">
    <header className="ns-practice-header"><div><p className="ns-practice-kicker">Career workstation / read-only campaign</p><h1>{active?'Practice Mode':'Practice and statistics'}</h1></div>
      <button type="button" onClick={()=>{closeSession();onExit();}}>Exit practice</button>
    </header>
    <p className="ns-practice-notice">Practice is separate from your campaign. No money, hints, reputation, promotions, plaques, assistant work or career records are changed. Practice progress is discarded on exit or reload.</p>
    {!active&&<nav className="ns-practice-tabs" aria-label="Practice and statistics navigation">
      <button type="button" aria-pressed={tab==='practice'} onClick={()=>setTab('practice')}>Completed-job practice</button>
      <button type="button" aria-pressed={tab==='statistics'} onClick={()=>setTab('statistics')}>Campaign statistics</button>
    </nav>}
    {!active&&tab==='statistics'&&<CampaignStatisticsView statistics={statistics} eligibleIds={eligible.map(j=>j.id)} onPractice={launch}/>}
    {!active&&tab==='practice'&&<section className="ns-practice-panel">
      <h2>Completed assignments</h2>
      {eligible.length?<><label className="ns-practice-select">Choose a completed job <select value={selection} onChange={e=>setSelected(e.target.value)}>{eligible.map(j=><option value={j.id} key={j.id}>{j.title}</option>)}</select></label>
      <p>{findJob(selection)?.briefing}</p><button type="button" onClick={()=>launch(selection)}>Start practice</button></>:<p>{state.balance<=0?'Practice is unavailable after bankruptcy. Campaign restart rules still apply.':'Complete a campaign assignment to unlock its practice session.'}</p>}
      <p>Only jobs already accepted as completed are eligible. Practice uses the current hands-on versions of those jobs, including jobs completed under a historical format.</p>
    </section>}
    {active&&definition&&<><section className="ns-practice-panel ns-practice-session">
      <div><h2>{definition.title}</h2><p>Independent practice session · {active.report?'Report ready':'In progress'}</p></div>
      <div className="ns-practice-tabs"><button type="button" onClick={()=>launch(active.jobId)}>Restart practice</button><button type="button" onClick={closeSession}>Back to completed jobs</button></div>
    </section>
    <details className="ns-practice-panel"><summary>General practice guidance</summary><p>Read the client requirements, inspect records and configuration, make targeted changes, verify intended and legitimate behavior, and review the resulting report. For a patch rollout, compare versions and release notes before deployment, then verify each endpoint.</p><p>These are general tool instructions, not the paid campaign hint sequence. No campaign hints can be purchased or revealed here.</p></details>
    {active.report?<section className="ns-practice-panel" aria-label="Practice report"><h2>Practice report</h2><p><strong>{active.report.outcome} · {active.report.score}/100</strong></p><p>{active.report.summary}</p><ul>{active.report.objectives.map(o=><li key={o.id}>{o.achieved?'Passed':'Unresolved'} · {o.feedback}</li>)}</ul><p>No campaign settlement or completion credit.</p></section>:
      active.kind==='operations'&&display?<OperationsDesk key={active.attempt} practice state={display} act={dispatch} readCurrent={readCurrent} activeApplicationId={app} onApplicationChange={setApp}/>:active.kind==='patching'&&definition.kind==='simulation'?<Patching key={active.attempt} practice config={definition.config} controlled={active.progress} onAction={action=>{
        const old=current.current;if(old&&old.attempt===active.attempt&&eligible.some(j=>j.id===old.jobId)){const next=practicePatch(old,action);if(next!==old)publish(next);}
      }}/>:null}
    </>}
  </section>;
}
