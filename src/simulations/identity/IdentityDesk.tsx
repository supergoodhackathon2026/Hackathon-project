import { useState } from "react";
import { applyIdentity, type IdentityAction, type IdentityConfig, type IdentityState } from "./model";
import { defaultLogFilters, deviceLabel, filterAuthenticationLogs, type LogFilters } from "./authentication";
import "./identity.css";

export type IdentityDeskProps = {
  config: IdentityConfig; state: IdentityState;
  onAction: (action: IdentityAction) => void;
  feedback?: string; disabled?: boolean;
};
const views = ["Authentication logs","Accounts","Sessions","Recovery","Security settings"] as const;
type View = typeof views[number];
const method=(m:string)=>m==="off"?"Password only":m==="passkey"?"Passkey":"Authenticator";

export function IdentityDesk({config,state,onAction,feedback,disabled=false}:IdentityDeskProps) {
  const [view,setView]=useState<View>("Authentication logs");
  const [filters,setFilters]=useState<LogFilters>(defaultLogFilters);
  const [selected,setSelected]=useState(config.accounts[0]?.id ?? "");
  const [eventId,setEventId]=useState<string|null>(null);
  const [sessionId,setSessionId]=useState<string|null>(null);
  const [rejection,setRejection]=useState("");
  const account=state.accounts.find(a=>a.id===selected) ?? state.accounts[0];
  const definition=config.accounts.find(a=>a.id===account?.id);
  const records=filterAuthenticationLogs(config,filters);
  const event=records.find(l=>l.id===eventId);
  const eventSession=state.sessions.find(s=>s.id===event?.sessionId);
  const deviceOptions=[...new Set(config.logs.map(l=>l.device))].sort();
  function choose(id:string,target:View,session:string|null=null) {setSelected(id);setSessionId(session);setView(target);}
  function changeFilter<K extends keyof LogFilters>(key:K,value:LogFilters[K]) {setFilters(old=>({...old,[key]:value}));setEventId(null);}
  function dispatch(action:IdentityAction) {
    if(disabled)return;
    // Read-only preflight feedback; the caller remains the sole state authority.
    const preview=applyIdentity(config,state,action);
    setRejection(preview.accepted?"":preview.message);
    onAction(action);
  }
  return <section className="identity-desk" aria-label="Identity administration">
    <header><p className="identity-kicker">Identity administration · simulation</p><h2>{config.title}</h2>
      <details><summary>Assignment context</summary><p>{config.briefing}</p></details></header>
    <nav aria-label="Identity tools" className="identity-nav">
      {views.map(item=><button key={item} type="button" aria-pressed={view===item} onClick={()=>setView(item)}>{item}</button>)}
    </nav>
    {view==="Authentication logs" ? <section className="identity-panel" aria-label="Authentication log viewer">
      <h3>Authentication records</h3>
      <p>Inspect sign-in events, then compare devices and account information. A denied sign-in does not issue a session.</p>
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
        <button type="button" onClick={()=>{setFilters(defaultLogFilters);setEventId(null);}}>Clear filters</button>
      </div>
      <p className="identity-muted" role="status">{records.length} of {config.logs.length} records · UTC</p>
      <div className="identity-table-wrap"><table>
        <caption>Fictional authentication activity</caption>
        <thead><tr><th scope="col">Time (UTC)</th><th scope="col">Account</th><th scope="col">Device</th><th scope="col">Outcome</th><th scope="col">Session</th><th scope="col">Event</th></tr></thead>
        <tbody>{records.map(l=><tr key={l.id} data-event-id={l.id} className={eventId===l.id?"identity-selected":undefined}>
          <td><time>{l.time}</time></td><td><button type="button" onClick={()=>choose(l.accountId,"Accounts")}>{config.accounts.find(a=>a.id===l.accountId)?.label}</button></td>
          <td>{deviceLabel(config,l.device)}</td><td><span className="identity-status">{l.outcome==="allowed"?"Allowed":"Denied"}</span></td>
          <td>{l.sessionId??"None"}</td><td><button type="button" aria-pressed={eventId===l.id} onClick={()=>setEventId(l.id)}>Inspect event {l.id}</button></td>
        </tr>)}</tbody>
      </table></div>
      {!records.length&&<p>No records match the filter. Try clearing a filter.</p>}
      {event&&<article className="identity-event" aria-label="Selected authentication event">
        <h4>Event {event.id}</h4>
        <dl className="identity-facts"><div><dt>Timestamp (UTC)</dt><dd>{event.time}</dd></div><div><dt>Account</dt><dd>{config.accounts.find(a=>a.id===event.accountId)?.label}</dd></div>
          <div><dt>Device</dt><dd>{deviceLabel(config,event.device)}</dd></div><div><dt>Outcome</dt><dd>{event.outcome==="allowed"?"Authentication accepted":"Authentication denied"}</dd></div>
          <div><dt>Session ID</dt><dd>{event.sessionId??"Not issued"}</dd></div><div><dt>Current session</dt><dd>{eventSession?eventSession.active?"Active":"Revoked":"No session"}</dd></div></dl>
        <p><strong>Source record:</strong> {event.detail}</p>
        <div className="identity-controls"><button type="button" onClick={()=>choose(event.accountId,"Accounts")}>Inspect linked account</button>
          {eventSession&&<button type="button" onClick={()=>choose(event.accountId,"Sessions",eventSession.id)}>Inspect linked session</button>}</div>
      </article>}
      <details><summary>Log viewer guide</summary><p>Outcome records authentication at the event time, not whether access is still active. Use the session ID to find the current device. A successful sign-in alone is not proof of authorization.</p></details>
    </section>:<>
      <div className="identity-controls"><label>Inspect account <select value={account?.id??""} onChange={e=>{setSelected(e.target.value);setSessionId(null);}}>
        {config.accounts.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
      </select></label></div>
      {account&&definition&&<section className="identity-panel">
        <h3>{definition.label}</h3><p className="identity-muted">{definition.role} · Account {account.id}</p>
        <details><summary>Account owner notes</summary><p>{definition.notes}</p></details>
        {view==="Accounts"&&<>
          <dl className="identity-facts"><div><dt>Account access</dt><dd>{account.enabled?"Enabled":"Disabled"}</dd></div>
            <div><dt>Credential status</dt><dd>{account.credentialExposed?"Exposure reported":"No unresolved exposure"}</dd></div>
            <div><dt>Credential revision</dt><dd>{account.credentialVersion}</dd></div>
            <div><dt>Active sessions</dt><dd>{state.sessions.filter(s=>s.accountId===account.id&&s.active).length}</dd></div>
            <div><dt>Authentication</dt><dd>{method(account.mfa)}</dd></div></dl>
          <div className="identity-controls">
            <button type="button" disabled={disabled} onClick={()=>dispatch({type:"setAccountEnabled",accountId:account.id,enabled:!account.enabled})}>{account.enabled?"Disable account":"Enable account"}</button>
            <button type="button" disabled={disabled} onClick={()=>dispatch({type:"resetCredentials",accountId:account.id})}>Reset credentials</button>
            <button type="button" onClick={()=>setView("Sessions")}>Manage sessions</button>
          </div>
          <p className="identity-advice"><strong>Access impact:</strong> Disabling an account revokes all its sessions, including legitimate ones. Enabling it does not reconnect devices. Credential rotation protects future sign-ins but does not itself revoke existing sessions.</p>
        </>}
        {view==="Sessions"&&<>
          <p>Inspect current device access. Revocation ends only the selected session; restoring access requires owner confirmation and secure account settings.</p>
          <div className="identity-session-grid">{state.sessions.filter(s=>s.accountId===account.id).map(s=>{
            const detail=config.sessions.find(d=>d.id===s.id)!;
            const label=deviceLabel(config,detail.device);
            return <article key={s.id} className={"identity-session"+(sessionId===s.id?" identity-selected":"")} data-session-id={s.id}>
              <h4>{label}</h4><dl className="identity-facts"><div><dt>Location</dt><dd>{detail.location}</dd></div><div><dt>Signed in (UTC)</dt><dd>{detail.started}</dd></div><div><dt>Session</dt><dd>{s.id}</dd></div><div><dt>Current access</dt><dd>{s.active?"Active":"Revoked"}</dd></div></dl>
              <button type="button" disabled={disabled} onClick={()=>dispatch(s.active?{type:"revokeSession",sessionId:s.id}:{type:"restoreSession",sessionId:s.id})}>
                {s.active?"Revoke":"Restore owner access"} · {label}
              </button>
            </article>;
          })}</div>
          <details><summary>Session management guide</summary><p>Credentials and sessions are distinct. Revoking a session stops its current access without changing other sessions or the password. Compare the device and owner information before restoring a session.</p></details>
        </>}
        {view==="Recovery"&&<>
          <dl className="identity-facts"><div><dt>Current recovery channel</dt><dd>{definition.recoveryOptions.find(r=>r.id===account.recoveryId)?.label}</dd></div><div><dt>Account access</dt><dd>{account.enabled?"Enabled":"Disabled"}</dd></div></dl>
          <label>Recovery channel <select disabled={disabled} value={account.recoveryId} onChange={e=>dispatch({type:"setRecovery",accountId:account.id,recoveryId:e.target.value})}>
            {definition.recoveryOptions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
          </select></label>
          <p className="identity-advice"><strong>Recovery impact:</strong> Recovery is how an owner regains access if normal authentication fails. An incorrect recovery destination can prevent legitimate access or allow another party to regain it. Strong authentication and secure recovery address different risks.</p>
          <p>Recovery controls are simulated. No actual password, email or recovery message is sent.</p>
        </>}
        {view==="Security settings"&&<>
          <dl className="identity-facts"><div><dt>Authentication</dt><dd>{method(account.mfa)}</dd></div><div><dt>Credential status</dt><dd>{account.credentialExposed?"Exposure reported":"No unresolved exposure"}</dd></div><div><dt>Recovery</dt><dd>{definition.recoveryOptions.find(r=>r.id===account.recoveryId)?.label}</dd></div></dl>
          <p>Authentication establishes who is signing in. Recovery provides a separate way to regain account access. Review available controls for this assignment.</p>
          <div className="identity-controls"><button type="button" onClick={()=>setView("Accounts")}>Account controls</button><button type="button" onClick={()=>setView("Recovery")}>Recovery controls</button></div>
        </>}
      </section>}
    </>}
    <p className="identity-feedback" role="status" aria-live="polite">{rejection?"No change applied: "+rejection:feedback??"Select a tool to inspect or change the fictional system."}</p>
  </section>;
}
