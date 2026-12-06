import {createContext,useContext,useRef,useState,useEffect,type ReactNode} from "react";
import {TrainingWorkspace,type TrainingExit} from "./TrainingWorkspace";
import {practiceFeedback} from "./guidance";
import type {GuidanceFeedback} from "../beginner/workflow";
import {loadPractice,newTraining,practiceKey,transitionTraining,type PracticeJournal,type TrainingAction,type TrainingState} from "./model";

// Existing preference key, retained so players who skipped the earlier guide
// are never forced through the new practice incident.
export const guidePreferenceKey="night-shift.identity.guide.v1";
export function readGuidePreference(value:string|null):{mode:"offer"|"dismissed";step:0}{
 return {mode:value==="dismissed"?"dismissed":"offer",step:0};
}
export function isGuideDismissed(){
 try{return readGuidePreference(typeof window==="undefined"?null:sessionStorage.getItem(guidePreferenceKey)).mode==="dismissed";}catch{return false;}
}
function dismissGuide(){try{sessionStorage.setItem(guidePreferenceKey,"dismissed");}catch{/* UI preference only */}}
function storeJournal(journal:PracticeJournal){
 try{sessionStorage.setItem(practiceKey,JSON.stringify(journal));}catch{/* Current tab state still works. */}
}
type Progress={journal:PracticeJournal;state:TrainingState};
function empty():Progress{return {journal:{version:1,events:[]},state:newTraining()};}

export type TrainingLauncher=(restart?:boolean)=>void;
/** RD3 supplies a route transition. The practice component never sees campaign data. */
export const TrainingEntryContext=createContext<TrainingLauncher|null>(null);
export function TrainingEntry({reference,offer=true,extraAction}:{reference?:ReactNode;offer?:boolean;extraAction?:ReactNode}){
 const start=useContext(TrainingEntryContext);
 const [skipped,setDismissed]=useState(isGuideDismissed);
 const progress=loadPractice();
 const replay=progress?.state.stage===8;
 // The underlying campaign stays mounted during practice. Re-read the existing
 // dismissal on return instead of relying on the launch-time state alone.
 const dismissed=skipped||isGuideDismissed()||replay||!offer;
 const resumable=!!progress&&progress.state.stage<8&&progress.journal.events.length>0;
 function skip(){dismissGuide();setDismissed(true);}
 return <section className={dismissed?"identity-guide-link":"identity-guide"} aria-label="Optional beginner tutorial">
  {!dismissed&&<><h3>Learn by doing</h3><p>Optional practice incident · six-step interactive ticket workflow · no campaign costs or rewards.</p></>}
  {replay&&<p className="identity-muted">Practice completed · replay whenever you like.</p>}
  <div className="identity-controls">
   {start&&<button type="button" onClick={()=>start(replay)}>{replay?"Replay training":resumable?"Resume training":dismissed?"Open beginner tutorial":"Start tutorial"}</button>}
   {extraAction}{!dismissed&&<button type="button" onClick={skip}>Skip tutorial</button>}
  </div>
  {!start&&!dismissed&&<p>Practice opens from the training route when it is connected. The tool reference remains available below.</p>}
  {reference}
 </section>;
}

export type TrainingRouteProps={
 /** Called only on an accepted practice report, once per completed run. */
 onComplete?:()=>void;
 /** Restore the route which opened training. Never settle a campaign job. */
 onExit:(reason:TrainingExit)=>void;
 restart?:boolean;
 /** Optional navigation owned by RD3. These are explicit completion-screen actions only. */
 onBeginCareer?:()=>void;
 onReturnToMenu?:()=>void;
 careerLabel?:string;
};
/** Isolated journal controller. RD3 must suspend campaign work time before mounting. */
export function TrainingRoute({onExit,onComplete,restart=false,onBeginCareer,onReturnToMenu,careerLabel}:TrainingRouteProps){
 const [progress,setProgress]=useState<Progress>(()=>restart?empty():loadPractice()??empty());
 const current=useRef(progress);
 useEffect(()=>{storeJournal(current.current.journal);},[]);
 const [feedback,setFeedback]=useState<GuidanceFeedback>();
 function commit(next:Progress){current.current=next;setProgress(next);storeJournal(next.journal);}
 function action(event:TrainingAction):boolean {
  const previous=current.current;
  if(previous.journal.events.length>=1000){setFeedback({kind:"rejected",message:"Practice event limit reached. Restart to continue."});return false;}
  const result=transitionTraining(previous.state,event);
  setFeedback(practiceFeedback(previous.state,event,result));
  if(!result.accepted)return false;
  commit({journal:{version:1,events:[...previous.journal.events,event]},state:result.state});
  if(result.state.stage===8){dismissGuide();onComplete?.();}
  return true;
 }
 function exit(reason:TrainingExit){if(reason!=="pause")dismissGuide();storeJournal(current.current.journal);onExit(reason);}
 return <TrainingWorkspace state={progress.state} feedback={feedback} onAction={action} onExit={exit} onBeginCareer={progress.state.stage===8?onBeginCareer:undefined} onReturnToMenu={progress.state.stage===8?onReturnToMenu:undefined} careerLabel={careerLabel} onRestart={()=>{commit(empty());setFeedback(undefined);}}/>;
}
