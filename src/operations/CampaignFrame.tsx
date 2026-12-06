import {useState,useEffect,useRef,type ReactNode} from "react";
import {WorkstationViews,type WorkstationView} from "../workstation/transitions/WorkstationViews";
import {mapWorkstationAppearance} from "../workstation/appearance/mapWorkstationAppearance";
import {AudioControls} from "../workstation/audio/AudioControls";
import type {Preferences} from "../preferences";
import {createWorkstationAudio,type AudioSettings,type WorkstationAudio} from "../workstation/audio/workstationAudio";
import {WorkstationPowerGate} from "../workstation/presentation/Presentation";
import {Office} from "../OfficeView";
import {campaignComplete,type Action,type State} from "../game";
import {WorkplaceInbox} from "../communications/Inbox";
import {deriveMessages,emptyInbox,selectMessage,unreadCount} from "../communications/messages";
import {objectiveVerification} from "./runtime";
import {chooseCue,type CueSnapshot} from "../workstation/audio/cues";

export function CampaignFrame({enabled,paused=false,preferences,onPreferencesChange,state,act,children,recognition,recognitionIds=[],activeApplicationId=null}:{recognition?:ReactNode;recognitionIds?:readonly string[];activeApplicationId?:string|null;enabled:boolean;paused?:boolean;preferences:Preferences;onPreferencesChange:(p:Preferences)=>void;state:State;act:(a:Action)=>void;children:ReactNode}) {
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
  const snapshot:CueSnapshot={career:state.career,completed:state.completed.length,victory:campaignComplete(state),attempt:state.attempt,application:state.status==="active"?activeApplicationId:null,verified:state.operations&&state.status==="active"?objectiveVerification(state.operations).filter(o=>o.status==="verified").map(o=>o.id):[],recognition:recognitionIds};
  const last=useRef(snapshot);
  useEffect(()=>{
    const cue=chooseCue(last.current,snapshot);last.current={...snapshot,recognition:[...new Set([...last.current.recognition,...snapshot.recognition])]};
    if(!enabled||paused||state.balance<=0||settings.muted)return;
    audio.current?.setSettings(settings);
    if(cue)audio.current?.play(cue);
  });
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
  if(!enabled||state.balance<=0)return <>{recognition}{state.balance>0&&correspondence}{children}</>;
  return <WorkstationViews view={view} onViewChange={setView} appearance={mapWorkstationAppearance(state.office)}
    officeContent={<>{view==="office"&&recognition}{view==="office"&&correspondence}<Office balance={state.balance} office={state.office} act={act} economyVersion={state.economyVersion} developer={state.mode==="developer"}/></>}>
    <WorkstationPowerGate phase={phase} reduceMotion={preferences.reducedMotion} autoAdvanceMs={650} onContinue={()=>setPhase("ready")}>
      <div className="live-monitor">{view!=="office"&&recognition}{children}{view!=="office"&&correspondence}
        <details className="panel nsr-settings"><summary>Workstation sound</summary><AudioControls settings={settings} onChange={changeAudio}/><p className="nsx-audio-note">Sound is optional. Settings &amp; saves contains the same saved preferences.</p></details>
      </div>
    </WorkstationPowerGate>
  </WorkstationViews>;
}
