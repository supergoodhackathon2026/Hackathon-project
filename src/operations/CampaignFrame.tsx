import {useState,useEffect,useRef,type ReactNode} from "react";
import {WorkstationViews,type WorkstationView} from "../workstation/transitions/WorkstationViews";
import {mapWorkstationAppearance} from "../workstation/appearance/mapWorkstationAppearance";
import {AudioControls} from "../workstation/audio/AudioControls";
import {DEFAULT_AUDIO,createWorkstationAudio,type AudioSettings,type WorkstationAudio} from "../workstation/audio/workstationAudio";
import {WorkstationPowerGate} from "../workstation/presentation/Presentation";
import {Office} from "../OfficeView";
import type {Action,State} from "../game";

export function CampaignFrame({enabled,state,act,children,recognition}:{enabled:boolean;state:State;act:(a:Action)=>void;children:ReactNode;recognition?:ReactNode}) {
  const [view,setView]=useState<WorkstationView>("seated");
  const [phase,setPhase]=useState<"starting"|"ready">("starting");
  const [settings,setSettings]=useState(DEFAULT_AUDIO);
  const audio=useRef<WorkstationAudio|null>(null);
  const last=useRef({career:state.career,completed:state.completed.length});
  useEffect(()=>{
    if(state.career!==last.current.career)audio.current?.play("promotion");
    else if(state.completed.length>last.current.completed)audio.current?.play("completion");
    last.current={career:state.career,completed:state.completed.length};
  },[state.career,state.completed.length]);
  useEffect(()=>()=>{audio.current?.dispose();},[]);
  useEffect(()=>{
    if(!enabled || state.balance<=0)audio.current?.setSettings({...settings,muted:true});
    else audio.current?.setSettings(settings);
  },[enabled,settings,state.balance<=0]);
  function changeAudio(value:AudioSettings){
    setSettings(value);
    if(!audio.current)audio.current=createWorkstationAudio(value);
    audio.current.setSettings(value);
    if(!value.muted)void audio.current.unlock().then(ready=>{if(ready)audio.current?.play("application");});
  }
  if(!enabled||state.balance<=0)return <>{recognition}{children}</>;
  return <WorkstationViews view={view} onViewChange={setView} appearance={mapWorkstationAppearance(state.office)}
    officeContent={<>{view==="office"&&recognition}<Office balance={state.balance} office={state.office} act={act} economyVersion={state.economyVersion}/></>}>
    <WorkstationPowerGate phase={phase} autoAdvanceMs={650} onContinue={()=>setPhase("ready")}>
      <div className="live-monitor">{view!=="office"&&recognition}{children}
        <details className="panel nsr-settings"><summary>Workstation sound</summary><h2 className="nsr-settings-heading">Workstation preferences</h2><AudioControls settings={settings} onChange={changeAudio}/><dl className="nsr-settings-note"><div><dt>Motion</dt><dd><span className="nsr-motion-normal">Standard motion is enabled. </span><span className="nsr-motion-reduced">Reduced motion is enabled. </span>Follows your operating system or browser preference.</dd></div><div><dt>Display</dt><dd>Use Office management, Return to workstation or Expand computer above.</dd></div><div><dt>Guidance</dt><dd>Client instructions and supervisor hints are available within assignments. Hints retain their existing prices.</dd></div><div><dt>Local save</dt><dd>Your campaign is saved locally by the existing campaign system. Restart replaces the campaign; achievement recognition follows that campaign.</dd></div></dl></details>
      </div>
    </WorkstationPowerGate>
  </WorkstationViews>;
}
