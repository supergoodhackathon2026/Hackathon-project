import {useState,useEffect,useRef,type ReactNode} from "react";
import {WorkstationViews,type WorkstationView} from "../workstation/transitions/WorkstationViews";
import {mapWorkstationAppearance} from "../workstation/appearance/mapWorkstationAppearance";
import {AudioControls} from "../workstation/audio/AudioControls";
import {DEFAULT_AUDIO,createWorkstationAudio,type AudioSettings,type WorkstationAudio} from "../workstation/audio/workstationAudio";
import {WorkstationPowerGate} from "../workstation/presentation/Presentation";
import {Office} from "../OfficeView";
import type {Action,State} from "../game";

export function CampaignFrame({enabled,state,act,children}:{enabled:boolean;state:State;act:(a:Action)=>void;children:ReactNode}) {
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
  if(!enabled||state.balance<=0)return <>{children}</>;
  return <WorkstationViews view={view} onViewChange={setView} appearance={mapWorkstationAppearance(state.office)}
    officeContent={<Office balance={state.balance} office={state.office} act={act} economyVersion={state.economyVersion}/>}>
    <WorkstationPowerGate phase={phase} autoAdvanceMs={650} onContinue={()=>setPhase("ready")}>
      <div className="live-monitor">{children}
        <details className="panel"><summary>Workstation sound</summary><AudioControls settings={settings} onChange={changeAudio}/></details>
      </div>
    </WorkstationPowerGate>
  </WorkstationViews>;
}
