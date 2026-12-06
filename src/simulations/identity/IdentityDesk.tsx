import {ToolEducation} from "../../education/Education";
import { useState, useEffect, useRef } from "react";
import type { IdentityAction, IdentityConfig, IdentityState } from "./model";
import {IdentityHelp,FeedbackNotice,identityImpact,prepareIdentityAction,feedbackForState} from "./IdentityHelp";
import { defaultLogFilters, deviceLabel, filterAuthenticationLogs, type LogFilters } from "./authentication";
import "./identity.css";
import {sessionSummary,SessionSummary} from "./SessionSummary";

export type IdentityInspection={type:"inspectEvent"|"inspectSession";id:string};
export type IdentityCue={target:string;text:string};
export type IdentityDeskProps = {
  config: IdentityConfig; state: IdentityState;
  onAction: (action: IdentityAction) => void | Promise<boolean>;
  /** Optional current mailbox authentication from the authoritative operations setting. */
  authenticationLabel?: string;
  feedback?: string; disabled?: boolean; interactionMemory?:IdentityInteractionMemory;
  /** Optional practice-only observation and guidance. No operation is dispatched by inspection. */
  onInspection?: (event:IdentityInspection)=>void;
  cues?: readonly IdentityCue[];
  /** Training already provides guidance; do not consume campaign first-use preferences. */
  practice?: boolean;
};
const views = ["Authentication logs","Accounts","Sessions","Recovery","Security settings"] as const;
type View = typeof views[number];
/** Ephemeral presentation context scoped by the parent to job/attempt/scenario. */
export type IdentityInteraction={view:View;filters:LogFilters;account:string;event:string|null;session:string|null;notes:Record<string,boolean>;contextOpen:boolean;scroll:number;screenScroll:number;pageScroll:number;tableScroll:number};
export type IdentityInteractionMemory={current:IdentityInteraction|null};
const method=(m:string)=>m==="off"?"Password only":m==="passkey"?"Passkey":"Authenticator";

export function IdentityDesk({config,state,onAction,feedback,disabled=false,authenticationLabel,onInspection,cues,practice=false,interactionMemory}:IdentityDeskProps) {
  const remembered=interactionMemory?.current;
  const hadMemory=useRef(!!remembered);
  const [view,setView]=useState<View>(remembered?.view??"Authentication logs");
  const [filters,setFilters]=useState<LogFilters>(remembered?.filters??defaultLogFilters);
  const [selected,setSelected]=useState(config.accounts.some(a=>a.id===remembered?.account)?remembered!.account:config.accounts[0]?.id??"");
  const [eventId,setEventId]=useState<string|null>(config.logs.some(l=>l.id===remembered?.event)?remembered!.event:null);
  const [sessionId,setSessionId]=useState<string|null>(config.sessions.some(s=>s.id===remembered?.session&&s.accountId===remembered?.account)?remembered!.session:null);
  const [notes,setNotes]=useState<Record<string,boolean>>(remembered?.notes??{});
  const [contextOpen,setContextOpen]=useState(remembered?.contextOpen??false);
  const scroll=useRef(remembered?.scroll??0),screenScroll=useRef(remembered?.screenScroll??0),pageScroll=useRef(remembered?.pageScroll??0),tableScroll=useRef(remembered?.tableScroll??0);
  const [filterNotice,setFilterNotice]=useState("");
  const [receipt,setReceipt]=useState<ReturnType<typeof prepareIdentityAction>|null>(null);
  const [focusTarget,setFocusTarget]=useState<"event"|"session"|"account"|null>(null);
  const root=useRef<HTMLElement>(null);
  const eventRef=useRef<HTMLElement>(null),sessionRef=useRef<HTMLElement>(null),accountRef=useRef<HTMLElement>(null);
  useEffect(()=>{if(interactionMemory)interactionMemory.current={view,filters,account:selected,event:eventId,session:sessionId,notes,contextOpen,scroll:scroll.current,screenScroll:screenScroll.current,pageScroll:pageScroll.current,tableScroll:tableScroll.current};},[interactionMemory,view,filters,selected,eventId,sessionId,notes,contextOpen]);
  useEffect(()=>{
    if(!interactionMemory)return;
    const workspace=root.current?.closest<HTMLElement>(".wsd-workspace"),screen=root.current?.closest<HTMLElement>(".ws-screen"),page=document.scrollingElement;
    const initial={workspace:scroll.current,screen:screenScroll.current,page:pageScroll.current};
    const clamp=(el:Element|null|undefined,y:number)=>{if(el)el.scrollTop=Math.min(y,Math.max(0,el.scrollHeight-el.clientHeight));};
    const frame=requestAnimationFrame(()=>{if(hadMemory.current){clamp(workspace,initial.workspace);clamp(screen,initial.screen);clamp(page,initial.page);}});
    const remember=()=>{
      scroll.current=workspace?.scrollTop??0;screenScroll.current=screen?.scrollTop??0;pageScroll.current=page?.scrollTop??0;
      if(interactionMemory.current)Object.assign(interactionMemory.current,{scroll:scroll.current,screenScroll:screenScroll.current,pageScroll:pageScroll.current});
    };
    workspace?.addEventListener("scroll",remember,{passive:true});screen?.addEventListener("scroll",remember,{passive:true});window.addEventListener("scroll",remember,{passive:true});
    return()=>{cancelAnimationFrame(frame);workspace?.removeEventListener("scroll",remember);screen?.removeEventListener("scroll",remember);window.removeEventListener("scroll",remember);};
  },[interactionMemory]);
  useEffect(()=>{
    if(!interactionMemory||view!=="Authentication logs")return;
    const table=root.current?.querySelector<HTMLElement>(".identity-table-wrap");if(!table)return;
    table.scrollLeft=Math.min(tableScroll.current,Math.max(0,table.scrollWidth-table.clientWidth));
    const remember=()=>{tableScroll.current=table.scrollLeft;if(interactionMemory.current)interactionMemory.current.tableScroll=tableScroll.current;};
    table.addEventListener("scroll",remember,{passive:true});return()=>table.removeEventListener("scroll",remember);
  },[view,interactionMemory]);
  useEffect(()=>{if(focusTarget){const ref=focusTarget==="event"?eventRef:focusTarget==="session"?sessionRef:accountRef;ref.current?.focus();setFocusTarget(null);}},[focusTarget,view,eventId,sessionId,selected]);
  const account=state.accounts.find(a=>a.id===selected) ?? state.accounts[0];
  const definition=config.accounts.find(a=>a.id===account?.id);
  const records=filterAuthenticationLogs(config,filters);
  const event=records.find(l=>l.id===eventId);
  const eventSession=state.sessions.find(s=>s.id===event?.sessionId);
  // Choose one currently usable practice cue; exploration remains available.
  const desiredView=cues?.find(c=>c.target.startsWith("view:"))?.target.slice(5);
  function visibleCue(target:string){
    if(target.startsWith("view:"))return target.slice(5)!==view;
    if(target.startsWith("event:"))return view==="Authentication logs"&&records.some(l=>l.id===target.slice(6));
    if(target.startsWith("linked:"))return view==="Authentication logs"&&event?.id===target.slice(7)&&!!eventSession;
    if(target==="clear-filters")return view==="Authentication logs"&&records.length<config.logs.length;
    if(target.startsWith("inspect-session:")||target.startsWith("session-action:"))return view==="Sessions"&&state.sessions.some(s=>s.id===target.split(":")[1]&&s.accountId===account?.id);
    if(target.startsWith("account-toggle:")||target.startsWith("credential-reset:"))return view==="Accounts"&&account?.id===target.split(":")[1];
    if(target.startsWith("recovery:"))return view==="Recovery"&&account?.id===target.split(":")[1];
    if(target==="account-select")return view!=="Authentication logs"&&view===desiredView;
    return false;
  }
  const primary=practice?cues?.find(c=>visibleCue(c.target)):undefined;
  const activeCues=practice?(primary?[primary]:[]):cues;
  const cueTargets=activeCues?.map(c=>c.target).join("|");
  useEffect(()=>{if(cueTargets){
    const nodes=Array.from(root.current?.querySelectorAll<HTMLElement>("[data-practice-cue]")??[]);
    const target=cueTargets.split("|").map(id=>nodes.find(node=>node.dataset.practiceCue===id)).find(Boolean);
    const active=document.activeElement;
    if(active===eventRef.current||active===sessionRef.current||active instanceof HTMLSelectElement||active instanceof HTMLInputElement)return;
    target?.scrollIntoView({block:"nearest",inline:"nearest"});
  }},[cueTargets,view,eventId,sessionId,selected]);
  function guide(target:string){const cue=activeCues?.find(c=>c.target===target);return cue?{"data-practice-cue":target,title:cue.text}:{};}
  function tip(target:string){const cue=activeCues?.find(c=>c.target===target);return cue?<small className="practice-control-tip">{cue.text}</small>:null;}
  const deviceOptions=[...new Set(config.logs.map(l=>l.device))].sort();
  function choose(id:string,target:View,session:string|null=null) {setSelected(id);setSessionId(old=>session??(id===selected?old:null));setView(target);setReceipt(null);setFocusTarget(target==="Sessions"?"session":"account");if(session&&target==="Sessions")onInspection?.({type:"inspectSession",id:session});}
  const accountSessions=sessionSummary(config,state,account?.id);
  const logSessions=sessionSummary(config,state,filters.account==="all"?undefined:filters.account);
  const authentication=config.id==="personal-033"&&account?.id==="owner"?(authenticationLabel??"See Application grants"):method(account?.mfa??"off");
  function changeFilter<K extends keyof LogFilters>(key:K,value:LogFilters[K]) {const next={...filters,[key]:value};setFilters(next);if(eventId&&!filterAuthenticationLogs(config,next).some(l=>l.id===eventId)){setEventId(null);setFilterNotice("Selected event is outside the current filters. Clear or change the filters to inspect it again.");}else setFilterNotice("");}
  function dispatch(action:IdentityAction) {
    if(disabled)return;
    if(action.type==="revokeSession"||action.type==="restoreSession")setSessionId(action.sessionId);
    const next=prepareIdentityAction(config,state,action);
    setReceipt(next);
    // The parent remains authoritative. Never report predicted success as applied.
    const result=onAction(action);
    if(result)void result.then(ok=>{if(!ok&&next.expected)setReceipt(current=>current===next?{expected:null,feedback:{kind:"rejected",message:"The workstation did not accept the change. Review the current configuration."}}:current);}).catch(()=>setReceipt(current=>current===next?{expected:null,feedback:{kind:"rejected",message:"Change not confirmed. Review the current configuration."}}:current));
  }
  return <section ref={root} className="identity-desk" aria-label="Identity administration">
    <header><p className="identity-kicker">Identity administration · simulation</p><h2>{config.title}</h2>
      <details open={contextOpen} onToggle={e=>setContextOpen(e.currentTarget.open)}><summary>Assignment context</summary><p>{config.briefing}</p></details></header>
    <nav aria-label="Identity tools" className="identity-nav">
      {views.map(item=><button key={item} type="button" data-guide-key={"identity-view:"+item} {...guide("view:"+item)} aria-pressed={view===item} onClick={()=>{setView(item);setReceipt(null);}}>{item}</button>)}
    </nav>
    {!practice&&<ToolEducation key={view==="Authentication logs"?"auth-logs":"identity"} tool={view==="Authentication logs"?"auth-logs":"identity"}/>}
    {view==="Authentication logs" ? <section className="identity-panel" aria-label="Authentication log viewer">
      <h3>Authentication records</h3>
      <p className="identity-explanation">Inspect sign-in events, then compare devices and account information. A denied sign-in does not issue a session. An active session can be legitimate; compare it with the owner notes.</p>
      <SessionSummary summary={logSessions} scope={filters.account==="all"?"All accounts":config.accounts.find(a=>a.id===filters.account)?.label??"Selected account"}/>
      <p className="identity-explanation identity-muted">Session totals reflect current account state, not the number of historical log rows shown by device, outcome or search filters.</p>
      <div className="identity-controls identity-filters">
        <label>Account filter <select value={filters.account} onChange={e=>changeFilter("account",e.target.value)}>
          <option value="all">All accounts</option>{config.accounts.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
        </select></label>
        <label>Device filter <select value={filters.device} onChange={e=>changeFilter("device",e.target.value)}>
          <option value="all">All devices</option>{deviceOptions.map(d=><option key={d} value={d}>{deviceLabel(config,d)}</option>)}
        </select></label>
        <label>Login outcome <select value={filters.outcome} onChange={e=>changeFilter("outcome",e.target.value as LogFilters["outcome"])}>
          <option value="all">All outcomes</option><option value="allowed">Successful</option><option value="denied">Denied</option>
        </select></label>
        <label>Chronological order <select value={filters.order} onChange={e=>changeFilter("order",e.target.value as LogFilters["order"])}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select></label>
        <label>Search records <input type="search" value={filters.search} onChange={e=>changeFilter("search",e.target.value)} placeholder="Account, device or event ID"/></label>
        <button type="button" data-guide-key="identity-clear" {...(records.length<config.logs.length?guide("clear-filters"):{})} onClick={()=>{setFilters(defaultLogFilters);setEventId(null);setFilterNotice("");}}>Clear filters</button>
      </div>
      <p className="identity-muted" role="status">{records.length} of {config.logs.length} records · UTC</p>{filterNotice&&<p className="identity-muted" role="status">{filterNotice}</p>}
      <div className="identity-table-wrap" role="region" aria-label="Authentication records table, scroll horizontally if needed" tabIndex={0}><table>
        <caption>Fictional authentication activity</caption>
        <thead><tr><th scope="col" aria-sort={filters.order==="oldest"?"ascending":"descending"}>Time (UTC)</th><th scope="col">Account</th><th scope="col">Device</th><th scope="col">Outcome</th><th scope="col">Session now</th><th scope="col">Event</th></tr></thead>
        <tbody>{records.map(l=>{const linked=state.sessions.find(s=>s.id===l.sessionId);return <tr key={l.id} data-event-id={l.id} className={eventId===l.id?"identity-selected":undefined}>
          <td><time>{l.time}</time></td><td><button type="button" onClick={()=>choose(l.accountId,"Accounts")}>{config.accounts.find(a=>a.id===l.accountId)?.label}</button></td>
          <td>{deviceLabel(config,l.device)}</td><td><span className="identity-status" data-outcome={l.outcome}>{l.outcome==="allowed"?"Allowed":"Denied"}</span></td>
          <td>{l.sessionId??"Not issued"}{linked&&<small className="identity-session-state" data-active={linked.active}>{linked.active?"Active":"Revoked"}</small>}</td><td><button type="button" data-guide-key={"identity:event:"+l.id} {...guide("event:"+l.id)} aria-pressed={eventId===l.id} onClick={()=>{setEventId(l.id);setFilterNotice("");setFocusTarget("event");onInspection?.({type:"inspectEvent",id:l.id});}}>Inspect event {l.id}</button>{tip("event:"+l.id)}</td>
        </tr>;})}</tbody>
      </table></div>
      {!records.length&&<div className="identity-empty"><p>No matching records. Try another search or broaden the filters.</p><button type="button" onClick={()=>{setFilters(defaultLogFilters);setEventId(null);setFilterNotice("");}}>Reset search and filters</button></div>}
      {event&&<article ref={eventRef} tabIndex={-1} className="identity-event" aria-label="Selected authentication event">
        <h4>Event {event.id}</h4>
        <dl className="identity-facts"><div><dt>Timestamp (UTC)</dt><dd>{event.time}</dd></div><div><dt>Account</dt><dd>{config.accounts.find(a=>a.id===event.accountId)?.label}</dd></div>
          <div><dt>Device</dt><dd>{deviceLabel(config,event.device)}</dd></div><div><dt>Outcome</dt><dd>{event.outcome==="allowed"?"Authentication accepted":"Authentication denied"}</dd></div>
          <div><dt>Session ID</dt><dd>{event.sessionId??"Not issued"}</dd></div><div><dt>Current session</dt><dd>{eventSession?eventSession.active?"Active":"Revoked":"No session"}</dd></div></dl>
        <p><strong>Source record:</strong> {event.detail}</p>
        <div className="identity-controls"><button type="button" onClick={()=>choose(event.accountId,"Accounts")}>Inspect linked account</button>
          {eventSession&&<><button type="button" {...guide("linked:"+event.id)} onClick={()=>choose(event.accountId,"Sessions",eventSession.id)}>Inspect linked session</button>{tip("linked:"+event.id)}</>}</div>
      </article>}
      <IdentityHelp topics={["authentication","sessions"]}/>
    </section>:<>
      <div className="identity-controls"><label>Inspect account <select data-guide-key="identity-account" {...guide("account-select")} value={account?.id??""} onChange={e=>{setSelected(e.target.value);setSessionId(null);setReceipt(null);}}>
        {config.accounts.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
      </select></label>{tip("account-select")}</div>
      {account&&definition&&<section ref={accountRef} tabIndex={-1} className="identity-panel" aria-label={"Selected account "+definition.label}>
        <h3>{definition.label}</h3><p className="identity-muted">{definition.role} · Account {account.id}</p>
        <details open={notes[account.id]??true} onToggle={e=>{const expanded=e.currentTarget.open;setNotes(old=>old[account.id]===expanded?old:{...old,[account.id]:expanded});}}><summary>Account owner notes</summary><p className="identity-explanation">{definition.notes}</p></details>
        {view==="Accounts"&&<>
          <dl className="identity-facts"><div><dt>Account access</dt><dd>{account.enabled?"Enabled":"Disabled"}</dd></div>
            <div><dt>Credential status</dt><dd>{account.credentialExposed?"Exposure reported":"No unresolved exposure"}</dd></div>
            <div><dt>Credential revision</dt><dd>{account.credentialVersion}</dd></div>
            <div><dt>Authentication</dt><dd>{authentication}</dd></div></dl>
          <SessionSummary summary={accountSessions} scope={definition.label}/>
          <p className="identity-advice">{account.enabled?identityImpact(state,{type:"setAccountEnabled",accountId:account.id,enabled:false}):"Enabling the account does not automatically reconnect its devices."}</p>
          <div className="identity-controls">
            <button type="button" data-guide-key={"identity:toggle:"+account.id} {...guide("account-toggle:"+account.id)} disabled={disabled} onClick={()=>dispatch({type:"setAccountEnabled",accountId:account.id,enabled:!account.enabled})}>{account.enabled?"Disable account":"Enable account"}</button>{tip("account-toggle:"+account.id)}
            <button type="button" data-guide-key={"identity:reset:"+account.id} {...guide("credential-reset:"+account.id)} disabled={disabled} onClick={()=>dispatch({type:"resetCredentials",accountId:account.id})}>Reset credentials</button>{tip("credential-reset:"+account.id)}
            <button type="button" onClick={()=>setView("Sessions")}>Manage sessions</button><button type="button" onClick={()=>setView("Recovery")}>Review recovery</button>
          </div>
          <IdentityHelp topics={["rotation","revocation"]}/>
        </>}
        {view==="Sessions"&&<>
          <p className="identity-explanation">Inspect current device access. Revocation ends only the selected session; restoring access requires owner confirmation and secure account settings.</p>
          <SessionSummary summary={accountSessions} scope={definition.label}/>
          <div className="identity-session-grid">{state.sessions.filter(s=>s.accountId===account.id).map(s=>{
            const detail=config.sessions.find(d=>d.id===s.id)!;
            const label=deviceLabel(config,detail.device);
            return <article key={s.id} ref={sessionId===s.id?sessionRef:undefined} tabIndex={-1} aria-label={"Session "+s.id+" · "+label} className={"identity-session"+(sessionId===s.id?" identity-selected":"")} data-session-id={s.id}>
              <h4>{label} {sessionId===s.id&&<small className="identity-selected-label">Selected session</small>}</h4><dl className="identity-facts"><div><dt>Location</dt><dd>{detail.location}</dd></div><div><dt>Signed in (UTC)</dt><dd>{detail.started}</dd></div><div><dt>Session</dt><dd>{s.id}</dd></div><div><dt>Current access</dt><dd>{s.active?"Active":detail.initialActive?"Revoked":"Inactive"}</dd></div></dl>
              {practice&&<><button type="button" {...guide("inspect-session:"+s.id)} aria-pressed={sessionId===s.id} onClick={()=>choose(account.id,"Sessions",s.id)}>Inspect session · {label}</button>{tip("inspect-session:"+s.id)}</>}
              {s.active&&<p className="identity-muted">{identityImpact(state,{type:"revokeSession",sessionId:s.id})}</p>}
              <button type="button" data-guide-key={"identity:session:"+s.id} {...guide("session-action:"+s.id)} disabled={disabled} onClick={()=>dispatch(s.active?{type:"revokeSession",sessionId:s.id}:{type:"restoreSession",sessionId:s.id})}>
                {s.active?"Revoke":"Restore owner access"} · {label}
              </button>{tip("session-action:"+s.id)}
              {config.logs.some(l=>l.sessionId===s.id)&&<button type="button" onClick={()=>{setFilters({...defaultLogFilters,search:s.id});setEventId(config.logs.find(l=>l.sessionId===s.id)!.id);setView("Authentication logs");setReceipt(null);setFocusTarget("event");onInspection?.({type:"inspectEvent",id:config.logs.find(l=>l.sessionId===s.id)!.id});}}>View linked sign-in · {label}</button>}
            </article>;
          })}</div>
          <IdentityHelp topics={["sessions","revocation"]}/>
        </>}
        {view==="Recovery"&&<>
          <dl className="identity-facts"><div><dt>Current recovery channel</dt><dd>{definition.recoveryOptions.find(r=>r.id===account.recoveryId)?.label}</dd></div><div><dt>Account access</dt><dd>{account.enabled?"Enabled":"Disabled"}</dd></div></dl>
          <label>Recovery channel <select data-guide-key={"identity:recovery:"+account.id} {...guide("recovery:"+account.id)} disabled={disabled} value={account.recoveryId} onChange={e=>dispatch({type:"setRecovery",accountId:account.id,recoveryId:e.target.value})}>
            {definition.recoveryOptions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
          </select></label>{tip("recovery:"+account.id)}
          <p className="identity-advice">Changing this channel affects future account recovery, not existing sign-ins. Review the owner notes before editing.</p><IdentityHelp topics={["recovery"]}/>
          <p>Recovery controls are simulated. No actual password, email or recovery message is sent.</p>
        </>}
        {view==="Security settings"&&<>
          <dl className="identity-facts"><div><dt>Authentication</dt><dd>{authentication}</dd></div><div><dt>Credential status</dt><dd>{account.credentialExposed?"Exposure reported":"No unresolved exposure"}</dd></div><div><dt>Recovery</dt><dd>{definition.recoveryOptions.find(r=>r.id===account.recoveryId)?.label}</dd></div></dl>
          <IdentityHelp topics={["authentication","mfa","recovery"]}/>
          <div className="identity-controls"><button type="button" onClick={()=>setView("Accounts")}>Account controls</button><button type="button" onClick={()=>setView("Recovery")}>Recovery controls</button></div>
        </>}
      </section>}
    </>}
    {receipt?<FeedbackNotice value={feedbackForState(receipt.expected,state,receipt.feedback)}/>:<p className="identity-feedback" role="status" aria-live="polite">{feedback??"Select a tool to inspect or change the fictional system."}</p>}
  </section>;
}
