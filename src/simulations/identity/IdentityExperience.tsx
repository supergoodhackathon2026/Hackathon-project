import { useState } from "react";
import "./identity.css";

// Pure presentation preference, not part of the campaign or action journal.
// A skipped/finished guide remains dismissed when the workstation remounts.
const preferenceKey="night-shift.identity.guide.v1";
function dismissed():boolean {
  try{return typeof window!=="undefined"&&window.sessionStorage.getItem(preferenceKey)==="dismissed";}catch{return false;}
}
function rememberDismissal(){try{window.sessionStorage.setItem(preferenceKey,"dismissed");}catch{/* Optional browser preference only. */}}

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
  const [mode,setMode]=useState<"offer"|"active"|"dismissed">(()=>dismissed()?"dismissed":"offer");
  const [step,setStep]=useState(0);
  function start(){setStep(0);setMode("active");}
  function close(){rememberDismissal();setMode("dismissed");}
  if(mode==="dismissed")return <div className="identity-guide-link"><button type="button" onClick={start}>Open beginner tutorial</button></div>;
  return <section className="identity-guide" aria-label="Optional beginner tutorial">
    <p className="identity-kicker">First assignment · optional training</p>
    {mode==="offer"?<>
      <h3>New to the workstation?</h3>
      <p>Learn the controls before investigating. This guide explains the mechanics, not the solution, and does not change your campaign.</p>
      <div className="identity-controls"><button type="button" onClick={start}>Start tutorial</button><button type="button" onClick={close}>Skip tutorial</button></div>
    </>:<>
      <p className="identity-muted" aria-live="polite">Step {step+1} of {beginnerSteps.length}</p>
      <progress aria-label="Tutorial progress" value={step+1} max={beginnerSteps.length}/>
      <h3>{beginnerSteps[step].title}</h3><p>{beginnerSteps[step].body}</p>
      <div className="identity-controls">
        <button type="button" disabled={step===0} onClick={()=>setStep(n=>n-1)}>Previous step</button>
        {step===beginnerSteps.length-1?<button type="button" onClick={close}>Finish tutorial</button>:<button type="button" onClick={()=>setStep(n=>n+1)}>Next step</button>}
        <button type="button" onClick={close}>Skip tutorial</button>
      </div>
    </>}
  </section>;
}

export type AccessField={label:string;options:readonly string[];description:string};
export type ApplicationAccessProps={
  fields:Readonly<Record<string,AccessField>>;
  settings:Readonly<Record<string,string>>;
  onChange:(key:string,value:string)=>void;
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
  const authentication=fields.mfa;
  const grants=Object.entries(fields).filter(([key])=>key!=="mfa");
  const control=(key:string,field:AccessField)=><label className="identity-access-control">{field.label}
    <select aria-label={field.label} disabled={disabled} value={settings[key]} onChange={e=>{
      const value=e.target.value;
      if(!disabled&&field.options.includes(value)&&value!==settings[key])onChange(key,value);
    }}>{field.options.map(value=><option key={value} value={value}>{value}</option>)}</select></label>;
  return <section className="identity-desk identity-access" aria-label="Account authentication and application access">
    <p className="identity-kicker">Account security · access management</p><h2>Authentication and connected applications</h2>
    {authentication&&<section className="identity-panel">
      <h3>Sign-in security</h3>
      <dl className="identity-facts"><div><dt>Current authentication</dt><dd>{settings.mfa}</dd></div></dl>
      {control("mfa",authentication)}
      <p className="identity-advice">Stronger authentication limits the risk of password-only access. It does not by itself secure recovery channels or remove existing sessions.</p>
      <details><summary>Client authentication requirement</summary><p>{authentication.description}</p></details>
    </section>}
    <section className="identity-panel">
      <h3>Connected applications</h3><p>Review each application's purpose and granted data access. Permissions can be changed independently.</p>
      <div className="identity-grants">{grants.map(([key,field])=>{
        const value=settings[key],revoked=value==="Revoked";
        return <article className="identity-session" key={key} data-grant-id={key}>
          <header className="identity-grant-header"><div><h4>{field.label}</h4><p className="identity-muted">Application access grant</p></div><span className="identity-status">{revoked?"Revoked":"Connected"}</span></header>
          <dl className="identity-facts"><div><dt>Granted scope</dt><dd>{scopeDescription(value)}</dd></div></dl>
          {control(key,field)}
          <details><summary>Application purpose and client record</summary><p>{field.description}</p></details>
        </article>;
      })}</div>
      <p className="identity-advice"><strong>Permission impact:</strong> Limiting unnecessary access reduces data exposure. Removing a needed grant can interrupt a legitimate integration. Review the service requirements before changing permissions.</p>
    </section>
    <p className="identity-feedback" role="status" aria-live="polite">{feedback??"Inspect the current settings and review the client requirements."}</p>
  </section>;
}
