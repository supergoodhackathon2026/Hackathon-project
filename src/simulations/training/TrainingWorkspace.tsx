import {useState,useRef,useEffect} from "react";
import {IdentityDesk,type IdentityCue} from "../identity/IdentityDesk";
import {WorkstationDesktop} from "../../workstation/desktop/WorkstationDesktop";
import {ClientCommunications} from "../../workstation/presentation/Presentation";
import {trainingIdentity,trainingTicket} from "./scenario";
import {canSubmit,checks,trainingObjectives,type TrainingState,type TrainingAction} from "./model";
import "./training.css";

export type TrainingExit="skip"|"pause"|"return";
export type TrainingWorkspaceProps={
 state:TrainingState; onAction:(action:TrainingAction)=>boolean;
 notice?:string; onExit:(reason:TrainingExit)=>void; onRestart:()=>void;
};
const apps=[
 {id:"identity",title:"Practice identity desk",description:"Inspect fictional sign-ins and manage practice accounts and sessions.",available:true},
 {id:"verify",title:"Practice verification",description:"Run free checks on the practice system, then file a practice-only report.",available:true},
];
const title=["","Open the ticket","Investigate authentication logs","Inspect the linked session","Make a security change","Verify the result","Recover legitimate access","Verify and submit practice report","Training complete"];
function instruction(s:TrainingState){
 switch(s.stage){
 case 1:return "Open the gallery ticket. Read the requested outcome and constraints.";
 case 2:return "Read the ticket, then open the identity desk. Inspect both loaner events: G-103 was denied; G-104 was accepted. Denied attempts create no session.";
 case 3:return "Open event G-104 and choose Inspect linked session. Compare the session ID, device and current access.";
 case 4:return "Revoke the returned loaner session. Leave the gallery display and booking desk available.";
 case 5:return "Run practice verification. If access was interrupted, return to the identity desk and restore legitimate access before checking again.";
 case 6:return s.exerciseStarted?"A simulated maintenance mistake disabled the bookings account. Select Visitor bookings in Accounts, enable the account, then restore the booking desk session. Notice the other verified checks remain visible.":"Your checks passed. Start the recovery exercise to introduce a reversible service interruption.";
 case 7:return "Run current verification again. File the practice report only when all checks pass. Real contracts affect your campaign; practice does not.";
 case 8:return "You completed a local practice incident. No money, career progress, reputation or rewards were awarded.";
 }
}
function cuesFor(s:TrainingState):IdentityCue[]{
 if(s.stage===2)return [{target:"event:"+(s.seenDenied?"G-104":"G-103"),text:"Inspect this recorded sign-in."},{target:"view:Authentication logs",text:"Open the authentication log."}];
 if(s.stage===3)return [{target:"linked:G-104",text:"Open the current session associated with this event."},{target:"event:G-104",text:"Inspect the accepted event."},{target:"view:Authentication logs",text:"Return to the authentication log."}];
 if(s.stage===4)return [{target:"session-action:loaner-07",text:"End only the returned loaner's access."},{target:"account-select",text:"Select Exhibit operations."},{target:"view:Sessions",text:"Open the session manager."}];
 if(s.stage===6&&s.exerciseStarted){
  const booking=s.identity.accounts.find(a=>a.id==="booking")!;
  return booking.enabled?[{target:"session-action:booking-03",text:"Restore the confirmed booking desk session."},{target:"account-select",text:"Select Visitor bookings."},{target:"view:Sessions",text:"Open the session manager."}]:
    [{target:"account-toggle:booking",text:"Enable the booking account first."},{target:"account-select",text:"Select Visitor bookings."},{target:"view:Accounts",text:"Open the account manager."}];
 }
 return [];
}
function initialApp(s:TrainingState):string|null{
 if(s.stage===1||s.stage===2)return null;
 return s.stage===3||s.stage===4||s.stage===6&&s.exerciseStarted?"identity":"verify";
}
/** Controlled practice UI. All security state and stage transitions belong to the isolated reducer. */
export function TrainingWorkspace({state:s,onAction,notice,onExit,onRestart}:TrainingWorkspaceProps){
 const [app,setApp]=useState<string|null>(()=>initialApp(s));
 const guide=useRef<HTMLElement>(null);
 const root=useRef<HTMLElement>(null);
 useEffect(()=>{if(s.stage===8)guide.current?.focus();},[s.stage]);
 const wanted=s.stage===1?null:s.stage<=4||s.stage===6&&s.exerciseStarted?"identity":"verify";
 const buttonRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(app===wanted&&wanted==="verify"&&s.stage>=5&&s.stage<=7)buttonRef.current?.scrollIntoView({block:"nearest"});},[app,wanted,s.stage,s.exerciseStarted]);
 const nextAction=()=>wanted==="identity"?"Open practice identity desk":"Open practice verification";
 return <section ref={root} className="training-workspace" aria-label="Interactive cybersecurity training">
  <header className="training-guide" ref={guide} tabIndex={-1}>
   <div className="training-header"><div><p className="identity-kicker">PRACTICE LAB · NO CAMPAIGN REWARDS</p><h1>{title[s.stage]}</h1></div>
    <div className="training-actions"><button type="button" onClick={()=>onExit("skip")}>Skip training</button><button type="button" onClick={()=>onExit("pause")}>Pause training</button><button type="button" onClick={()=>{onRestart();setApp(null);}}>Restart training</button></div>
   </div>
   <p aria-live="polite">{s.stage===8?"All seven stages complete":"Stage "+s.stage+" of 7"} · {instruction(s)}</p>
   <progress aria-label="Practice stages completed" value={s.stage-1} max={7}/>
   {s.stage<8&&app!==wanted&&<button type="button" className="training-highlight" onClick={()=>setApp(wanted)}>{wanted===null?"Return to practice ticket":nextAction()}</button>}
   <p className="training-message" role="status">{notice||s.message}</p>
  </header>
  {s.stage===8?<section className="training-result" aria-label="Practice report result">
    <h2>Practice report accepted</h2><p>All service checks passed and legitimate access was restored.</p>
    <ul>{checks(s.identity).map(c=><li key={c.id}>Verified · {c.title}</li>)}</ul>
    <p>No payment, reputation, campaign job, promotion, assistant income or plaque was awarded.</p>
    <div className="training-actions"><button type="button" className="primary" onClick={()=>onExit("return")}>Return to game</button><button type="button" onClick={()=>{onRestart();setApp(null);}}>Replay training</button></div>
  </section>:<WorkstationDesktop applications={apps} activeApplicationId={app} onApplicationChange={setApp}
    job={{title:"Gallery practice · not a paid job",status:"active",objectives:trainingObjectives(s)}}
    homeContent={<div className={s.stage===1?"training-ticket-cue":undefined}><ClientCommunications tickets={[trainingTicket]} selectedId={s.stage===1?null:trainingTicket.id} onSelect={id=>onAction({type:"openTicket",id})} onOpen={()=>setApp("identity")} openLabel="Open practice tools"/></div>}
    documentation={<details><summary>Practice reference</summary><p>Authentication is identity proof; authorization controls permitted access. Use the identity desk's free tool concepts to review sessions, recovery and credential rotation. Verification is free. Only real contracts have financial consequences.</p></details>}>
   {app==="identity"&&<IdentityDesk config={trainingIdentity} state={s.identity} onAction={action=>{onAction({type:"identity",action});}} onInspection={event=>{onAction(event);}} disabled={s.stage<4} cues={cuesFor(s)}/>}
   {app==="verify"&&<section className="training-verification" aria-label="Practice verification checks">
    <p>Checks are based on the actual practice configuration. Unchanged successes remain visible; changed checks need re-verification.</p>
    <button ref={s.stage===5||s.stage===7?buttonRef:undefined} type="button" className={s.stage===5||s.stage===7?"training-highlight":undefined} onClick={()=>onAction({type:"verify"})}>Verify practice configuration</button>
    <ul className="operation-verification">{trainingObjectives(s).map(o=><li key={o.id} data-practice-verification={o.verificationStatus}>{o.verificationStatus==="verified"?"Verified successfully":o.verificationStatus==="invalidated"?"Previously verified — recheck required":o.verificationStatus==="attention"?"Needs attention":"Not yet verified"} · {o.title}</li>)}</ul>
    {s.stage===6&&!s.exerciseStarted&&<div className="training-exercise"><p>The next exercise simulates an accidental service interruption. It does not affect your campaign.</p><button ref={buttonRef} className="training-highlight" type="button" onClick={()=>onAction({type:"startRecoveryExercise"})}>Start recovery exercise</button></div>}
    {s.stage===7&&<><p>{canSubmit(s)?"All checks are current. Ready to file the practice report.":"Run verification after correcting outstanding issues."}</p><button type="button" className={canSubmit(s)?"training-highlight":undefined} disabled={!canSubmit(s)} onClick={()=>onAction({type:"submit"})}>Submit practice report</button></>}
   </section>}
  </WorkstationDesktop>}
 </section>;
}
