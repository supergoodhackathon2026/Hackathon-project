import { useState } from 'react';
import { WorkstationPowerGate, type PowerPhase } from '../presentation/Presentation';
import { ImmersionPreview, PreviewCommunications } from '../presentation/ImmersionPreview';
import { DEFAULT_AUDIO, type AudioSettings } from '../audio/workstationAudio';
import { WorkstationViews, type WorkstationView } from '../transitions/WorkstationViews';
import { WorkstationDesktop, type DesktopApplication } from '../desktop/WorkstationDesktop';
import { LayoutFixture, isLayoutId, layoutApplications } from '../desktop/LayoutFixture';

import { DEFAULT_EQUIPPED, type EquippedCosmetics, type CompletionPlaque } from '../../office';
import { mapWorkstationAppearance } from '../appearance/mapWorkstationAppearance';

const upgrades: EquippedCosmetics = {desk:'desk-carbon',monitor:'monitor-ultrawide',computer:'computer-neon',chair:'chair-leather',wall:'wall-sage',decoration:'decor-lamp'};
const premium: EquippedCosmetics = {desk:'desk-white',monitor:'monitor-amber',computer:'computer-retro',chair:'chair-violet',wall:'wall-midnight',decoration:'decor-books'};
const plaques: CompletionPlaque[] = [{id:'fixture-intern',level:1,title:'Intern',completedAt:'2026-12-05',placed:true,x:8,y:14},{id:'fixture-junior',level:2,title:'Junior',completedAt:'2026-12-05',placed:true,x:77,y:28}];
const apps: DesktopApplication[] = [
  {id:'logs',title:'Authentication logs',description:'Review fictional sign-in evidence.',available:true,category:'Investigation'},
  {id:'accounts',title:'Account manager',description:'Review the example account status.',available:true,category:'Identity'},
  {id:'network',title:'Network topology',description:'Review the example network.',available:false,unavailableReason:'Not assigned to this fixture'},
  ...layoutApplications,
  {id:'presentation',title:'Presentation preview',description:'Optional fictional client, notification, career and audio demonstrations.',available:true,category:'Layout preview'}
];

/** Isolated development fixture, not a campaign or authoritative simulation. */
export function WorkstationScenePreview() {
  const [power,setPower]=useState<PowerPhase>('ready');
  const [autoAdvance,setAutoAdvance]=useState<number|undefined>();
  const [audio,setAudio]=useState<AudioSettings>(DEFAULT_AUDIO);
  const [view,setView]=useState<WorkstationView>('seated');
  const [variant,setVariant]=useState<'starter'|'improved'|'premium'>('starter');
  const [showPlaques,setShowPlaques]=useState(true);
  const [movedPlaque,setMovedPlaque]=useState(false);
  const equipped=variant==='starter'?DEFAULT_EQUIPPED:variant==='improved'?upgrades:premium;
  const sample=mapWorkstationAppearance({equipped,ownedCosmeticIds:Object.values(equipped),plaques:showPlaques?plaques.map((plaque,index)=>index===0&&movedPlaque?{...plaque,x:72,y:28}:plaque):[]});
  const [active,setActive]=useState<string|null>('logs');
  const [notes,setNotes]=useState('');
  const [verified,setVerified]=useState(false);
  const [hint,setHint]=useState(false);
  const [accountReviewed,setAccountReviewed]=useState(false);
  const controls=<fieldset><legend>Fixture appearance</legend><label>Workspace <select value={variant} onChange={e=>setVariant(e.target.value as typeof variant)}><option value="starter">Starter</option><option value="improved">Improved</option><option value="premium">Premium</option></select></label><label><input type="checkbox" checked={showPlaques} onChange={e=>setShowPlaques(e.target.checked)} /> Show fixture plaques</label><button type="button" onClick={()=>setMovedPlaque(!movedPlaque)} disabled={!showPlaques}>Move fixture plaque</button></fieldset>;
  return <div className="wsf-preview-shell"><WorkstationViews appearance={sample} view={view} onViewChange={setView} officeContent={<><h1>Office management fixture</h1><p>Preview only. Changing appearance does not purchase equipment.</p>{controls}<button type="button" onClick={()=>setView('seated')}>Resume active fixture job</button></>}>
    <WorkstationPowerGate phase={power} onContinue={()=>setPower('ready')} autoAdvanceMs={autoAdvance}><WorkstationDesktop applications={apps} activeApplicationId={active} onApplicationChange={setActive}
      job={{title:'Northline · Demonstration',status:'active',objectives:[
        {id:'notes',title:'Record evidence',achieved:verified},{id:'account',title:'Review account',achieved:accountReviewed}
      ]}}
      homeContent={<><h1>Client communications</h1><p>Preview fixture — no actual job or campaign state.</p>
        <button type="button" onClick={()=>setView('office')}>Manage fixture office</button>
        <PreviewCommunications onOpen={()=>setActive('logs')}/></>}
      verification={<><button type="button" onClick={()=>setVerified(notes.trim().length>0)}>Verify fixture</button>
        <p role="status">{verified?'Fixture notes verified.':'Awaiting verification.'}</p></>}
      hints={<><button type="button" onClick={()=>setHint(true)} disabled={hint}>Reveal example hint</button>{hint&&<p>Record the event before verifying.</p>}</>}
      documentation={<details><summary>Fixture guide</summary><p>Switch apps using the launcher; progress here is local preview state.</p></details>}>
      {active==='logs'?<><p>Preview fixture — no actual job or campaign state.</p>
        <table style={{width:'100%',textAlign:'left'}}><caption>Fictional evidence</caption><thead><tr><th>Event</th><th>Account</th><th>Status</th></tr></thead><tbody><tr><td>Sign-in</td><td>Example-01</td><td>Review</td></tr></tbody></table>
        <label htmlFor="ws-preview-notes">Investigation notes</label>
        <textarea id="ws-preview-notes" style={{display:'block',width:'100%',minHeight:'6rem'}} value={notes} onChange={event=>{setNotes(event.target.value);setVerified(false);}} /></>
        :active==='presentation'?<ImmersionPreview onPower={(phase,ms)=>{setAutoAdvance(ms);setPower(phase)}} onOpen={()=>setActive(null)} settings={audio} onAudioChange={setAudio}/>:isLayoutId(active)?<LayoutFixture id={active}/>:<><h3>Example account</h3><p>Account: Example-01</p><button type="button" onClick={()=>setAccountReviewed(true)} disabled={accountReviewed}>{accountReviewed?'Reviewed':'Mark reviewed'}</button></>}
    </WorkstationDesktop></WorkstationPowerGate>
  </WorkstationViews></div>;
}
