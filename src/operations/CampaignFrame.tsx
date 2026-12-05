import {useState,useEffect,useRef,type ReactNode} from "react";
import {WorkstationViews,type WorkstationView} from "../workstation/transitions/WorkstationViews";
import {mapWorkstationAppearance} from "../workstation/appearance/mapWorkstationAppearance";
import {AudioControls} from "../workstation/audio/AudioControls";
import type {Preferences} from "../preferences";
import {createWorkstationAudio,type AudioSettings,type WorkstationAudio} from "../workstation/audio/workstationAudio";
import {WorkstationPowerGate} from "../workstation/presentation/Presentation";
import {Office} from "../OfficeView";
import type {Action,State} from "../game";
import {WorkplaceInbox} from "../communications/Inbox";
import {deriveMessages,emptyInbox,selectMessage,unreadCount} from "../communications/messages";

export function CampaignFrame({enabled,paused=false,preferences,onPreferencesChange,state,act,children,recognition}:{recognition?:ReactNode;enabled:boolean;paused?:boolean;preferences:Preferences;onPreferencesChange:(p:Preferences)=>void;state:State;act:(a:Action)=>void;children:ReactNode}) {
  // Presentation only; the frame is keyed to campaign ID/import epoch by RD3.
  // Read flags live in this mounted session until RD3 elects to persist them.
  const [inbox,setInbox]=useState(emptyInbox);
  const messages=deriveMessages(state);
  const correspondence=<details className="wc-shell"><summary>Workplace inbox <small>{unreadCount(messages,inbox.readIds)} unread · local session</small></summary><WorkplaceInbox messages={messages} session={inbox} onSelect={id=>setInbox(previous=>selectMessage(previous,id,messages))}/></details>;
  const [view,setView]=useState<WorkstationView>(preferences.defaultView);
  const [phase,setPhase]=useState<"starting"|"ready">("starting");
  const settings=preferences.audio;
  useEffect(()=>{setView(preferences.defaultView);},[preferences.defaultView]);
  const audio=useRef<WorkstationAudio|null>(null);
  const last=useRef({career:state.career,completed:state.completed.length});
  useEffect(()=>{
    if(state.career!==last.current.career)audio.current?.play("promotion");
    else if(state.completed.length>last.current.completed)audio.current?.play("completion");
    last.current={career:state.career,completed:state.completed.length};
  },[state.career,state.completed.length]);
  useEffect(()=>()=>{audio.current?.dispose();},[]);
  useEffect(()=>{
    if(!enabled || paused || state.balance<=0)audio.current?.setSettings({...settings,muted:true});
    else audio.current?.setSettings(settings);
  },[enabled,paused,settings,state.balance<=0]);
  // A saved unmuted preference is not an autoplay permission. Unlock on a real player gesture.
  useEffect(()=>{if(!enabled||paused||state.balance<=0||settings.muted)return;const unlock=()=>{if(!audio.current)audio.current=createWorkstationAudio(settings);audio.current.setSettings(settings);void audio.current.unlock();};window.addEventListener("pointerdown",unlock,{once:true});window.addEventListener("keydown",unlock,{once:true});return()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);};},[enabled,paused,state.balance<=0,settings]);
  function changeAudio(value:AudioSettings){
    onPreferencesChange({...preferences,audio:value});
    if(!audio.current)audio.current=createWorkstationAudio(value);
    audio.current.setSettings(value);
    if(!value.muted)void audio.current.unlock().then(ready=>{if(ready)audio.current?.play("application");});
  }
  if(!enabled||state.balance<=0)return <>{recognition}{correspondence}{children}</>;
  return <WorkstationViews view={view} onViewChange={setView} appearance={mapWorkstationAppearance(state.office)}
    officeContent={<>{view==="office"&&recognition}{view==="office"&&correspondence}<Office balance={state.balance} office={state.office} act={act} economyVersion={state.economyVersion}/></>}>
    <WorkstationPowerGate phase={phase} reduceMotion={preferences.reducedMotion} autoAdvanceMs={650} onContinue={()=>setPhase("ready")}>
      <div className="live-monitor">{view!=="office"&&recognition}{view!=="office"&&correspondence}{children}
        <details className="panel"><summary>Workstation sound</summary><AudioControls settings={settings} onChange={changeAudio}/></details>
      </div>
    </WorkstationPowerGate>
  </WorkstationViews>;
}
