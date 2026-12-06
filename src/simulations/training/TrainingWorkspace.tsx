import {useState,useRef,useEffect} from "react";
import {IdentityDesk} from "../identity/IdentityDesk";
import {WorkstationDesktop} from "../../workstation/desktop/WorkstationDesktop";
import {ClientCommunications} from "../../workstation/presentation/Presentation";
import {trainingIdentity,trainingTicket} from "./scenario";
import {canSubmit,checks,trainingObjectives,type TrainingState,type TrainingAction} from "./model";
import {practiceGuide,ticketStep} from "./guidance";
import {ticketWorkflow,outcomeLabels,type GuidanceFeedback} from "../beginner/workflow";
import "./training.css";

export type TrainingExit="skip"|"pause"|"return";
export type TrainingWorkspaceProps={
 state:TrainingState; onAction:(action:TrainingAction)=>boolean;
 notice?:string; feedback?:GuidanceFeedback; onExit:(reason:TrainingExit)=>void; onRestart:()=>void;
 onBeginCareer?:()=>void; onReturnToMenu?:()=>void; careerLabel?:string;
};
const apps=[
 {id:"identity",title:"Practice identity desk",description:"Inspect fictional sign-ins and manage practice accounts and sessions.",available:true},
 {id:"verify",title:"Practice verification",description:"Run free checks on the practice system, then file a practice-only report.",available:true},
];

/** Controlled practice UI. All security state and stage transitions belong to the isolated reducer. */
export function TrainingWorkspace({state:s,onAction,notice,feedback,onExit,onRestart,onBeginCareer,onReturnToMenu,careerLabel="Begin career"}:TrainingWorkspaceProps){
 const direction=practiceGuide(s),step=ticketStep(s),current=ticketWorkflow[step-1];
 const [app,setApp]=useState<string|null>(()=>s.stage===2?null:direction.app);
 const guide=useRef<HTMLElement>(null);
 const root=useRef<HTMLElement>(null);
 useEffect(()=>{if(s.stage===8)guide.current?.focus();},[s.stage]);
 const wanted=direction.app;
 const beforeFaultRecheck=s.stage===6&&!s.exerciseStarted&&s.verifiedRevision!==s.revision;
 const cueVerify=wanted==="verify"&&(s.stage===5||s.stage===7&&!canSubmit(s)||beforeFaultRecheck);
 const buttonRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(app===wanted&&wanted==="verify"&&s.stage>=5&&s.stage<=7)buttonRef.current?.scrollIntoView({block:"nearest"});},[app,wanted,s.stage,s.exerciseStarted,cueVerify]);
 const nextAction=()=>wanted==="identity"?"Open practice identity desk":"Open practice verification";
 return <section ref={root} className="training-workspace" aria-label="Interactive cybersecurity training">
  <header className="training-guide" ref={guide} tabIndex={-1} data-training-stage={s.stage}>
   <div className="training-header"><div><p className="identity-kicker">PRACTICE LAB · NO CAMPAIGN REWARDS</p><h1>{s.stage===8?"Training complete":current.title}</h1></div>
    {s.stage!==8&&<div className="training-actions"><button type="button" onClick={()=>onExit("skip")}>Skip training</button><button type="button" onClick={()=>onExit("pause")}>Pause training</button><button type="button" onClick={()=>{onRestart();setApp(null);}}>Restart training</button></div>}
   </div>
   <p className="training-step-label">{s.stage===8?"All six ticket steps complete":"Step "+step+" of 6 · "+current.short}</p>
   <ol className="training-steps" aria-label="Ticket workflow">{ticketWorkflow.map((item,index)=><li key={item.short} aria-label={item.title} data-stage-status={s.stage===8||index+1<step?"done":index+1===step?"current":"pending"} aria-current={s.stage!==8&&index+1===step?"step":undefined}><span aria-hidden="true">{s.stage===8||index+1<step?"✓":index+1}</span><small>{item.short}</small></li>)}</ol>
   <p className="training-instruction" aria-live="polite">{direction.instruction}</p>{s.stage!==8&&<p className="training-why">{current.why}</p>}
   {s.stage<8&&app!==wanted&&<button type="button" className="training-highlight" onClick={()=>setApp(wanted)}>{wanted===null?"Return to practice ticket":nextAction()}</button>}
   {s.stage!==8&&<p className="training-message" data-feedback={feedback?.kind??"inspection"} role="status">{feedback&&<strong>{outcomeLabels[feedback.kind]}: </strong>}{feedback?.message??notice??s.message}</p>}
  </header>
  {s.stage===8?<section className="training-result" aria-label="Practice report result">
    <h2>Practice report accepted</h2><p>All three checks passed and legitimate access was restored.</p>
    <ul className="training-summary">{checks(s.identity).map(c=><li key={c.id}>Verified · {c.title}</li>)}</ul>
    <h3>Skills you practiced</h3><p>Read, investigate, interpret, apply, verify, submit. You fixed an access problem and restored a working service.</p>
    <p>No payment or career progress was awarded. Real tickets use the same workflow, but mistakes and hints may cost money.</p>
    <div className="training-actions">{onBeginCareer&&<button type="button" className="primary" onClick={onBeginCareer}>{careerLabel}</button>}{onReturnToMenu&&<button type="button" onClick={onReturnToMenu}>Return to menu</button>}{(!onBeginCareer||!onReturnToMenu)&&<button type="button" onClick={()=>onExit("return")}>Return to game</button>}<button type="button" onClick={()=>{onRestart();setApp(null);}}>Replay training</button></div>
  </section>:<WorkstationDesktop applications={apps} activeApplicationId={app} onApplicationChange={setApp}
    job={{title:"Gallery practice · not a paid job",status:"active",objectives:trainingObjectives(s)}}
    homeContent={<div className={s.stage===1?"training-ticket-cue":undefined}><ClientCommunications tickets={[trainingTicket]} selectedId={s.stage===1?null:trainingTicket.id} onSelect={id=>onAction({type:"openTicket",id})} onOpen={()=>setApp("identity")} openLabel="Open practice tools"/></div>}
    documentation={<details><summary>Where to find help</summary><p>Read the client record on Desktop, then review the free tool documentation in the identity desk. Read the account owner notes before changing access. Verify security and service availability before submitting.</p></details>}>
   {app==="identity"&&<IdentityDesk config={trainingIdentity} state={s.identity} onAction={action=>{onAction({type:"identity",action});}} onInspection={event=>{onAction(event);}} disabled={s.stage<4} cues={direction.cues} practice/>}
   {app==="verify"&&<section className="training-verification" aria-label="Practice verification checks">
    <p>Verification is free. Changed checks need a fresh check.</p>
    <button ref={cueVerify?buttonRef:undefined} type="button" className={cueVerify?"training-highlight":undefined} onClick={()=>onAction({type:"verify"})}>Verify practice configuration</button>
    <ul className="operation-verification">{trainingObjectives(s).map(o=><li key={o.id} data-practice-verification={o.verificationStatus}>{o.verificationStatus==="verified"?"Verified successfully":o.verificationStatus==="invalidated"?"Previously verified — recheck required":o.verificationStatus==="attention"?"Needs attention":"Not yet verified"} · {o.title}</li>)}</ul>
    {s.stage===6&&!s.exerciseStarted&&<div className="training-exercise"><p>Try repairing an interruption without any penalty.</p><button ref={wanted==="verify"&&!beforeFaultRecheck?buttonRef:undefined} className={wanted==="verify"&&!beforeFaultRecheck?"training-highlight":undefined} type="button" onClick={()=>onAction({type:"startRecoveryExercise"})}>Start recovery exercise</button></div>}
    {s.stage===7&&<><p role="status">{canSubmit(s)?"Ready to submit.":wanted==="identity"?"Repair the unresolved access before submitting.":"Final verification required."}</p><button ref={canSubmit(s)?buttonRef:undefined} type="button" className={canSubmit(s)?"training-highlight":undefined} disabled={!canSubmit(s)} onClick={()=>onAction({type:"submit"})}>Submit practice report</button></>}
   </section>}
  </WorkstationDesktop>}
 </section>;
}
