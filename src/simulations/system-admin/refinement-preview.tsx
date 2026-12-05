import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { automationCatalog, evidenceFor } from '../../operations/scenarios';
import { begin, perform, inspect, objectiveVerification, type Operation } from '../../operations/runtime';
import { SystemAdminWorkspace } from './SystemAdminWorkspace';
import { AutomationPolicyConsole } from './AutomationPolicyConsole';
import { Patching } from '../patching/Patching';

function Preview() {
  const [session,setSession]=useState(()=>begin('ai-073',1));
  const [view,setView]=useState<'process'|'policy'|'verify'|'patching'>('process');
  const act=(operation:Operation)=>setSession(old=>perform(old,operation));
  const s=session.state;
  return <main style={{maxWidth:1100,margin:'auto',padding:16}}>
    <h1>Job 7 administration review fixture</h1>
    <p>Isolated browser verification using the existing operations reducer; no campaign or settlement writes.</p>
    <nav aria-label="Tool selection" className="ns-system-actions">
      {(['process','policy','verify','patching'] as const).map(v=><button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)}>{v==='process'?'Process manager':v==='policy'?'Policy console':v==='verify'?'Verify configuration':'Patching review fixture'}</button>)}
      <button type="button" onClick={()=>setSession(old=>JSON.parse(JSON.stringify(old)))}>Round-trip snapshot</button>
    </nav>
    {view==='process'&&<SystemAdminWorkspace catalog={automationCatalog} state={s.system} onAction={action=>act({tool:'Process manager',action})}/>}
    {view==='policy'&&<AutomationPolicyConsole catalog={automationCatalog} system={s.system} settings={s.settings} records={evidenceFor('ai-073')} onAction={action=>act({tool:'settings',...action})}/>}
    {view==='patching'&&<Patching/>}
    {view==='verify'&&<section className="ns-system-admin">
      <h2>Existing objective checks</h2><button type="button" onClick={()=>act({tool:'verify'})}>Run verification</button>
      <ul>{objectiveVerification(session).map(o=><li key={o.id} data-verification={o.status}>{o.title} · {o.status}</li>)}</ul>
      <p role="status">{inspect(session).score}/100 · {inspect(session).readyToSubmit?'Current final verification':'Final verification required'}</p>
    </section>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
