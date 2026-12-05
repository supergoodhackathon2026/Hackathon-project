import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PracticeCenter } from './PracticeCenter';
import { practiceFixture } from './verification-fixture';
import { campaignComplete } from '../game';
import '../style.css';

function Preview(){
  const [fixture]=useState(()=>practiceFixture(new URLSearchParams(location.search).has('partial')?2:7));
  const [open,setOpen]=useState(true);
  const {state,campaign}=fixture;
  return <main style={{maxWidth:1280,margin:'auto',padding:12}}>
    <p>Independent verification fixture · {campaignComplete(state)?'Campaign complete':'Career in progress'}</p>
    <output hidden data-testid="campaign-snapshot">{JSON.stringify({state,campaign})}</output>
    {open?<PracticeCenter key={campaign.id} state={state} campaign={campaign} onExit={()=>setOpen(false)}/>:<section><h1>Return to campaign fixture</h1><p>Practice closed. Original campaign unchanged.</p><button type="button" onClick={()=>setOpen(true)}>Open practice center</button></section>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview/>);
