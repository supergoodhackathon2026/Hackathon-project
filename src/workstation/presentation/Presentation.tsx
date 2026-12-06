import { useEffect, useRef, type ReactNode } from 'react';
import './presentation.css';

export type NoticeTone = 'info' | 'success' | 'warning' | 'error';
export interface WorkstationNotice { id: string; tone: NoticeTone; title: string; message: string; actionLabel?: string }
export function NightShiftBrand({ subtitle='Security operations' }: {subtitle?:string}) {
  return <div className="wsi-brand"><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false"><path d="M16 2 28 7v10c0 6-7 11-12 13C11 28 4 23 4 17V7Z" fill="#263e4b" stroke="#a2c1d1" strokeWidth="1.4"/><path d="M10 11v10m12-10v10M10 16h12" stroke="#e6eff3" strokeWidth="2" fill="none" strokeLinejoin="round"/></svg><div><strong>Help Desk</strong><small>{subtitle}</small></div></div>;
}
export function WorkstationNotices({notices,onDismiss,onAction}:{notices:readonly WorkstationNotice[];onDismiss:(id:string)=>void;onAction?:(id:string)=>void}) {
  return <section className="wsi-notices" aria-label="Workstation notifications" aria-live="polite">
    {notices.map(n=><article key={n.id} className="wsi-notice" data-tone={n.tone}><span className="wsi-tone">{n.tone==='info'?'Information':n.tone==='success'?'Success':n.tone==='warning'?'Warning':'Error'}</span><h3>{n.title}</h3><p>{n.message}</p><div className="wsi-actions">{n.actionLabel&&onAction&&<button type="button" onClick={()=>onAction(n.id)}>{n.actionLabel}</button>}<button type="button" aria-label={'Dismiss '+n.title} onClick={()=>onDismiss(n.id)}>Dismiss</button></div></article>)}
  </section>;
}
export type PowerPhase = 'ready' | 'starting' | 'locked';
/** Controlled gate: no change to job state and no automatic replay on tool switching.
 * A parent can request autoAdvanceMs; by default the player explicitly continues.
 */
export function WorkstationPowerGate({phase,onContinue,autoAdvanceMs,reduceMotion=false,children}:{reduceMotion?:boolean;phase:PowerPhase;onContinue:()=>void;autoAdvanceMs?:number;children:ReactNode}) {
  const button=useRef<HTMLButtonElement>(null);
  const prior=useRef<HTMLElement|null>(null);
  const continued=useRef(false);
  const aperture=useRef<HTMLElement|null>(null);
  const callback=useRef(onContinue);
  useEffect(()=>{callback.current=onContinue},[onContinue]);
  useEffect(()=>{
    if(phase==='ready'){if(prior.current?.isConnected&&prior.current!==document.body)prior.current.focus({preventScroll:true});else aperture.current?.focus({preventScroll:true});prior.current=null;aperture.current=null;continued.current=false;return;}
    continued.current=false;
    aperture.current=button.current?.closest<HTMLElement>('.ws-screen')??null;
    if(!prior.current&&document.activeElement instanceof HTMLElement)prior.current=document.activeElement;
    button.current?.focus({preventScroll:true});
    if(phase!=='starting'||autoAdvanceMs===undefined||!Number.isFinite(autoAdvanceMs))return;
    const reduced=reduceMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer=window.setTimeout(()=>{if(!continued.current){continued.current=true;callback.current();}},reduced?0:Math.max(250,Math.min(2000,autoAdvanceMs)));
    return ()=>window.clearTimeout(timer);
  },[phase,autoAdvanceMs,reduceMotion]);
  return <><div className="wsi-power-content" inert={phase!=='ready'} aria-hidden={phase!=='ready'?true:undefined}>{children}</div>
    {phase!=='ready'&&<section className="wsi-power" data-phase={phase} aria-label={phase==='starting'?'Workstation startup':'Workstation locked'}>
      <div className="wsi-power-inner"><NightShiftBrand subtitle="Local training workstation"/><p className="wsi-eyebrow">{phase==='starting'?'SYSTEM STARTUP':'WORKSTATION LOCKED'}</p>
      <h2>{phase==='starting'?'Preparing your desktop':'Ready when you are'}</h2><p>{phase==='starting'?'Local tools and assignments are available.':'Continue to your existing session.'}</p>
      {phase==='starting'&&<div className="wsi-start-indicator" aria-hidden="true"><i/></div>}
      <button type="button" ref={button} onClick={()=>{if(!continued.current){continued.current=true;onContinue();}}}>{phase==='starting'?'Skip startup':'Unlock workstation'}</button></div>
    </section>}
  </>;
}
export interface ClientTicket {
  id:string; organization:string; contact:string; title:string; summary:string;
  priority:'routine'|'elevated'|'urgent'; requirements:readonly string[]; constraints:readonly string[];
  objectives:readonly string[]; followUps?:readonly {id:string;from:string;message:string}[];
  evidence?:readonly {id:string;label:string}[];
}
export function ClientCommunications({tickets,selectedId,onSelect,onOpen,onEvidence,openLabel='Open assignment'}:{
  tickets:readonly ClientTicket[];selectedId:string|null;onSelect:(id:string)=>void;onOpen?:(id:string)=>void;onEvidence?:(id:string)=>void;openLabel?:string;
}){
  const ticket=tickets.find(t=>t.id===selectedId);
  return <section className="wsi-communications" aria-label="Client inbox">
    <div className="wsi-section-heading"><NightShiftBrand subtitle="Client communications"/><span className="wsi-eyebrow">Assignment desk</span></div>
    <div className="wsi-inbox"><nav aria-label="Client tickets">{tickets.map(t=><button type="button" key={t.id} aria-current={ticket?.id===t.id?'true':undefined} onClick={()=>onSelect(t.id)}><strong>{t.organization}</strong><span>{t.title}</span><small data-priority={t.priority}>{t.priority}</small></button>)}</nav>
    <article className="wsi-ticket">{ticket?<><div className="wsi-ticket-meta"><span data-priority={ticket.priority}>{ticket.priority} priority</span><span>Ticket {ticket.id}</span></div><h2>{ticket.title}</h2><p className="wsi-muted">{ticket.organization} · {ticket.contact}</p><p>{ticket.summary}</p>
      <h3>Business requirements</h3><ul>{ticket.requirements.map((t,i)=><li key={i}>{t}</li>)}</ul>
      <h3>Constraints</h3><ul>{ticket.constraints.map((t,i)=><li key={i}>{t}</li>)}</ul>
      <h3>Job objectives</h3><ul>{ticket.objectives.map((t,i)=><li key={i}>{t}</li>)}</ul>
      {!!ticket.followUps?.length&&<section><h3>Follow-up messages</h3>{ticket.followUps.map(m=><div className="wsi-message" key={m.id}><strong>{m.from}</strong><p>{m.message}</p></div>)}</section>}
      {!!ticket.evidence?.length&&<section><h3>Evidence references</h3><ul>{ticket.evidence.map(e=><li key={e.id}>{onEvidence?<button type="button" onClick={()=>onEvidence(e.id)}>{e.label}</button>:e.label}</li>)}</ul></section>}
      {onOpen&&<button type="button" onClick={()=>onOpen(ticket.id)}>{openLabel}</button>}</>:<p>Select a client ticket.</p>}</article></div>
  </section>;
}
export type JobStatus='unverified'|'verified'|'issues'|'completed';
const statusLabels:Record<JobStatus,string>={unverified:'Not verified',verified:'Verified successfully',issues:'Verified with unresolved issues',completed:'Completed'};
export interface FeedbackObjective {id:string;title:string;status:'pending'|'achieved'|'issue';detail?:string}
export interface JobFeedback {status:JobStatus;objectives:readonly FeedbackObjective[];concerns:readonly string[];services:readonly {id:string;label:string;status:string}[];evidenceStatus:string;readyToSubmit:boolean}
export function JobFeedbackPanel({feedback,onVerify,onSubmit}:{feedback:JobFeedback;onVerify?:()=>void;onSubmit?:()=>void}){
  return <section className="wsi-feedback" aria-label="Job verification status"><div className="wsi-section-heading"><h2>Security assessment</h2><span className="wsi-status" data-status={feedback.status}>{statusLabels[feedback.status]}</span></div>
    <ul className="wsi-objectives">{feedback.objectives.map(o=><li key={o.id}><span data-objective={o.status}>{o.status==='achieved'?'Verified':o.status==='issue'?'Concern':'Pending'}</span><div><strong>{o.title}</strong>{o.detail&&<small>{o.detail}</small>}</div></li>)}</ul>
    <h3>Outstanding concerns</h3>{feedback.concerns.length?<ul>{feedback.concerns.map((c,i)=><li key={i}>{c}</li>)}</ul>:<p>No concerns reported.</p>}
    <h3>Service availability</h3><dl>{feedback.services.map(s=><div key={s.id}><dt>{s.label}</dt><dd>{s.status}</dd></div>)}</dl><p><strong>Evidence:</strong> {feedback.evidenceStatus}</p><p><strong>Submission:</strong> {feedback.readyToSubmit?'Ready':'Not ready'}</p>
    <div className="wsi-actions">{onVerify&&<button type="button" onClick={onVerify}>Verify security</button>}{onSubmit&&<button type="button" disabled={!feedback.readyToSubmit} onClick={onSubmit}>Submit job</button>}</div></section>;
}
export interface CompletionDetails {outcome:string;clientSatisfaction:string;improvements:readonly string[];concerns:readonly string[];compensation:string;reputationChange:string;educationalFeedback:string}
export function CompletionSummary({details,onContinue}:{details:CompletionDetails;onContinue?:()=>void}){
  return <section className="wsi-completion" aria-label="Job completion summary"><NightShiftBrand subtitle="Assignment report"/><h2>{details.outcome}</h2><dl><div><dt>Client satisfaction</dt><dd>{details.clientSatisfaction}</dd></div><div><dt>Compensation</dt><dd>{details.compensation}</dd></div><div><dt>Reputation</dt><dd>{details.reputationChange}</dd></div></dl><h3>Security improvements</h3><ul>{details.improvements.map((s,i)=><li key={i}>{s}</li>)}</ul><h3>Remaining concerns</h3>{details.concerns.length?<ul>{details.concerns.map((s,i)=><li key={i}>{s}</li>)}</ul>:<p>None reported.</p>}<h3>Learning feedback</h3><p>{details.educationalFeedback}</p>{onContinue&&<button type="button" onClick={onContinue}>Continue</button>}</section>;
}
export interface CareerRecognition {title:string;description:string;tools:readonly string[];plaqueLabel?:string;final?:boolean}
export function CareerRecognitionPanel({recognition,onContinue}:{recognition:CareerRecognition;onContinue:()=>void}){
  return <section className="wsi-career" aria-label="Career recognition"><NightShiftBrand subtitle={recognition.final?'Campaign recognition':'Career advancement'}/><h2>{recognition.title}</h2><p>{recognition.description}</p>{recognition.plaqueLabel&&<div className="wsi-award"><span aria-hidden="true">◆</span><strong>{recognition.plaqueLabel}</strong><small>Completion plaque</small></div>}{!!recognition.tools.length&&<><h3>Newly available tool categories</h3><ul>{recognition.tools.map((t,i)=><li key={i}>{t}</li>)}</ul></>}<button type="button" onClick={onContinue}>Continue / skip recognition</button></section>;
}
