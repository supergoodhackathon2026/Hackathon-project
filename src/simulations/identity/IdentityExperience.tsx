import {ToolEducation} from "../../education/Education";
import { useState, useRef, useEffect } from "react";
import {IdentityHelp,FeedbackNotice,type ActionFeedback} from "./IdentityHelp";
import "./identity.css";

// Retain the existing preference key and legacy "dismissed" value.
// A paused step is UI-only, never a campaign event or independent tutorial.
const preferenceKey="night-shift.identity.guide.v1";
type GuidePreference={mode:"offer"|"resume"|"dismissed";step:number};
export function readGuidePreference(value:string|null):GuidePreference {
  if(value==="dismissed")return {mode:"dismissed",step:0};
  if(value&&/^step:[0-6]$/.test(value))return {mode:"resume",step:Number(value.slice(5))};
  return {mode:"offer",step:0};
}
function preference():GuidePreference{
  try{return readGuidePreference(typeof window==="undefined"?null:window.sessionStorage.getItem(preferenceKey));}catch{return readGuidePreference(null);}
}
function remember(value:string){try{window.sessionStorage.setItem(preferenceKey,value);}catch{/* Optional browser preference only. */}}

export const beginnerSteps= [
  {title:"Read the client ticket",body:"Start on the Desktop. Read the briefing for context, business requirements for the requested outcome, and constraints for services or users that must remain available."},
  {title:"Open an application",body:"Choose a security application in the workstation's application list. Desktop returns to the client ticket. Switching tools or visiting the office does not undo your saved work."},
  {title:"Inspect authentication logs",body:"Open the identity desk. Use the account, device and outcome filters or search. Inspect an event for details. Successful and denied sign-ins tell you what happened, not whether a user authorized it."},
  {title:"Examine accounts and sessions",body:"Accounts show access, credentials and authentication. Sessions show currently connected devices. Open owner notes and compare them to the event and device records before changing access."},
  {title:"Make security changes",body:"Use the controls inside the applications. Read their effects first: a session revocation affects that session, while disabling an account affects all its sessions. Correct mistakes with the corresponding controls."},
  {title:"Verify results",body:"Open Verify & file and run Verify configuration for free. Review the objective statuses. Unchanged confirmed successes stay visible; changed checks can require re-verification."},
  {title:"File your work",body:"After reviewing all required checks, run a current final verification and choose File service report. Filing incomplete work may incur a penalty. Supervisor hints are separate, paid guidance for the actual assignment."},
] as const;

export function FirstJobGuide(){
  const [initial]=useState(preference);
  const [mode,setMode]=useState<"offer"|"resume"|"active"|"dismissed">(initial.mode);
  const [step,setStep]=useState(initial.step);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(mode==="active")heading.current?.focus();},[mode,step]);
  function start(){const next=mode==="resume"?step:0;setStep(next);remember("step:"+next);setMode("active");}
  function move(next:number){setStep(next);remember("step:"+next);}
  function close(){remember("dismissed");setMode("dismissed");}
  function pause(){remember("step:"+step);setMode("resume");}
  if(mode==="dismissed")return <div className="identity-guide-link"><button type="button" onClick={start}>Open beginner tutorial</button></div>;
  return <section className="identity-guide" aria-label="Optional beginner tutorial">
    <p className="identity-kicker">First assignment · optional training</p>
    {mode==="offer"||mode==="resume"?<>
      <h3>{mode==="resume"?"Continue learning when ready":"New to the workstation?"}</h3>
      <p>{mode==="resume"?"Your place is saved. Use the ticket and tools at any time.":"Optional, seven short steps on the controls—not the incident solution."}</p>
      <div className="identity-controls"><button type="button" onClick={start}>{mode==="resume"?"Resume tutorial":"Start tutorial"}</button><button type="button" onClick={close}>Skip tutorial</button></div>
    </>:<>
      <p className="identity-muted" aria-live="polite">Step {step+1} of {beginnerSteps.length}</p>
      <progress aria-label="Tutorial progress" value={step+1} max={beginnerSteps.length}/>
      <h3 ref={heading} tabIndex={-1}>{beginnerSteps[step].title}</h3><p>{beginnerSteps[step].body}</p>
      <div className="identity-controls">
        <button type="button" disabled={step===0} onClick={()=>move(step-1)}>Previous step</button>
        {step===beginnerSteps.length-1?<button type="button" onClick={close}>Finish tutorial</button>:<button type="button" onClick={()=>move(step+1)}>Next step</button>}
        <button type="button" onClick={pause}>Pause tutorial</button><button type="button" onClick={close}>Skip tutorial</button>
      </div>
    </>}
  </section>;
}

export type AccessField={label:string;options:readonly string[];description:string};
export type ApplicationAccessProps={
  fields:Readonly<Record<string,AccessField>>;
  settings:Readonly<Record<string,string>>;
  onChange:(key:string,value:string)=>void|Promise<boolean>;
  feedback?:string;disabled?:boolean;
};

function scopeDescription(value:string){
  switch(value){
    case "Revoked":return "No current application access";
    case "Mail and contacts":return "Mail data · contacts";
    case "Calendar read":return "Calendar data · read only";
    case "Full mailbox":return "Mailbox data · broad access";
    default:return value;
  }
}

/** Adapter for the existing controlled operations settings; no shadow state. */
export function ApplicationAccessPanel({fields,settings,onChange,feedback,disabled=false}:ApplicationAccessProps){
  const [request,setRequest]=useState<{key:string;value:string;notice:ActionFeedback}|null>(null);
  const authentication=fields.mfa;
  const grants=Object.entries(fields).filter(([key])=>key!=="mfa");
  function change(key:string,field:AccessField,value:string){
    if(disabled)return;
    if(!field.options.includes(value)){setRequest({key,value,notice:{kind:"rejected",message:"Unknown option. No setting changed."}});return;}
    if(value===settings[key]){setRequest({key,value,notice:{kind:"unchanged",message:field.label+" already uses "+value+"."}});return;}
    const notice:ActionFeedback={kind:value==="Revoked"?"interruption":"changed",message:field.label+" updated to "+value+". "+(value==="Revoked"?"The application no longer has access. Check service availability. ":"")+"Run a current verification before filing."};
    const next={key,value,notice};setRequest(next);
    const result=onChange(key,value);
    if(result)void result.then(ok=>{if(!ok)setRequest(current=>current===next?{key,value,notice:{kind:"rejected",message:"The workstation did not accept this change."}}:current);}).catch(()=>setRequest(current=>current===next?{key,value,notice:{kind:"rejected",message:"Change not confirmed. Review the current settings."}}:current));
  }
  const receipt=request&&(request.notice.kind==="rejected"||request.notice.kind==="unchanged"||settings[request.key]===request.value?request.notice:{kind:"pending",message:"Change requested. Review the current setting and workstation feedback for confirmation."} as ActionFeedback);
  const control=(key:string,field:AccessField)=><label className="identity-access-control">{field.label}
    <select aria-label={field.label} disabled={disabled} value={settings[key]} onChange={e=>{
      const value=e.target.value;
      change(key,field,value);
    }}>{field.options.map(value=><option key={value} value={value}>{value}</option>)}</select></label>;
  return <section className="identity-desk identity-access" aria-label="Account authentication and application access">
    <p className="identity-kicker">Account security · access management</p><h2>Authentication and connected applications</h2>
    <ToolEducation tool="permissions"/>
    {authentication&&<section className="identity-panel">
      <h3>Sign-in security</h3>
      <dl className="identity-facts"><div><dt>Current authentication</dt><dd>{settings.mfa}</dd></div></dl>
      {control("mfa",authentication)}
      <IdentityHelp topics={["mfa","recovery"]}/>
      <details><summary>Client authentication requirement</summary><p>{authentication.description}</p></details>
    </section>}
    <section className="identity-panel">
      <h3>Connected applications</h3><p>Review each application's purpose and granted data access. Permissions can be changed independently.</p>
      <div className="identity-grants">{grants.map(([key,field])=>{
        const value=settings[key],revoked=value==="Revoked";
        return <article className="identity-session" key={key} data-grant-id={key}>
          <header className="identity-grant-header"><div><h4>{field.label}</h4><p className="identity-muted">Application access grant</p></div><span className="identity-status" data-active={!revoked}>{revoked?"Revoked":"Connected"}</span></header>
          <dl className="identity-facts"><div><dt>Granted scope</dt><dd>{scopeDescription(value)}</dd></div></dl>
          <p className="identity-muted">Revoking access can interrupt this integration. Changing scope changes which data it can use.</p>
          {control(key,field)}
          <details><summary>Application purpose and client record</summary><p>{field.description}</p></details>
        </article>;
      })}</div>
      <IdentityHelp topics={["leastPrivilege","scopes"]}/>
    </section>
    {receipt?<FeedbackNotice value={receipt}/>:<p className="identity-feedback" role="status" aria-live="polite">{feedback??"Inspect the current settings and review the client requirements."}</p>}
  </section>;
}
