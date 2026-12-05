import { useState } from "react";
import type { IdentityAction, IdentityConfig, IdentityState } from "./model";
import "./identity.css";

export type IdentityDeskProps = {
  config: IdentityConfig; state: IdentityState;
  onAction: (action: IdentityAction) => void;
  feedback?: string; disabled?: boolean;
};
const views = ["Authentication logs","Accounts","Sessions","Recovery","Security settings"] as const;
type View = typeof views[number];

export function IdentityDesk({config,state,onAction,feedback,disabled=false}:IdentityDeskProps) {
  const [view,setView]=useState<View>("Authentication logs");
  const [filter,setFilter]=useState("all");
  const [selected,setSelected]=useState(config.accounts[0]?.id ?? "");
  const [search,setSearch]=useState("");
  const account=state.accounts.find(a=>a.id===selected) ?? state.accounts[0];
  const definition=config.accounts.find(a=>a.id===account?.id);
  const records=config.logs.filter(l=>(filter==="all"||l.accountId===filter)&&
    [l.id,l.time,l.device,l.outcome,l.detail,l.accountId,l.sessionId??""].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  function choose(id:string,target:View) {setSelected(id);setView(target);}
  return <section className="identity-desk" aria-label="Identity administration">
    <header><p className="identity-kicker">Identity administration · simulation</p><h2>{config.title}</h2><p>{config.briefing}</p></header>
    <nav aria-label="Identity tools" className="identity-nav">
      {views.map(item=><button key={item} type="button" aria-pressed={view===item} onClick={()=>setView(item)}>{item}</button>)}
    </nav>
    {view==="Authentication logs" ? <section className="identity-panel" aria-label="Authentication log viewer">
      <h3>Authentication records</h3>
      <p>Compare allowed and denied sign-ins with owner notes. A denied attempt does not create a session.</p>
      <div className="identity-controls">
        <label>Account filter <select value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="all">All accounts</option>{config.accounts.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
        </select></label>
        <label>Search records <input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Device, session or event"/></label>
      </div>
      <div className="identity-table-wrap"><table>
        <caption>Fictional authentication activity</caption>
        <thead><tr><th scope="col">Time</th><th scope="col">Account</th><th scope="col">Device</th><th scope="col">Outcome</th><th scope="col">Session</th><th scope="col">Details</th></tr></thead>
        <tbody>{records.map(l=><tr key={l.id}>
          <td>{l.time}</td><td><button type="button" onClick={()=>choose(l.accountId,"Accounts")}>{config.accounts.find(a=>a.id===l.accountId)?.label}</button></td>
          <td>{l.device}</td><td>{l.outcome==="allowed"?"Allowed":"Denied"}</td><td>{l.sessionId??"None"}</td><td>{l.detail}</td>
        </tr>)}</tbody>
      </table></div>
      {!records.length&&<p>No records match the filter.</p>}
    </section>:<>
      <div className="identity-controls"><label>Inspect account <select value={account?.id??""} onChange={e=>setSelected(e.target.value)}>
        {config.accounts.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
      </select></label></div>
      {account&&definition&&<section className="identity-panel">
        <h3>{definition.label}</h3><p className="identity-muted">{definition.role}</p><p>{definition.notes}</p>
        {view==="Accounts"&&<>
          <dl className="identity-facts"><div><dt>Account access</dt><dd>{account.enabled?"Enabled":"Disabled"}</dd></div><div><dt>Credential revision</dt><dd>{account.credentialVersion}</dd></div><div><dt>Active sessions</dt><dd>{state.sessions.filter(s=>s.accountId===account.id&&s.active).length}</dd></div></dl>
          <div className="identity-controls">
            <button type="button" disabled={disabled} onClick={()=>onAction({type:"setAccountEnabled",accountId:account.id,enabled:!account.enabled})}>{account.enabled?"Disable account":"Enable account"}</button>
            <button type="button" disabled={disabled} onClick={()=>onAction({type:"resetCredentials",accountId:account.id})}>Reset credentials</button>
            <button type="button" onClick={()=>setView("Sessions")}>Manage sessions</button>
          </div>
          <p>Disabling access revokes all sessions for this account. Credential rotation does not by itself revoke existing sessions.</p>
        </>}
        {view==="Sessions"&&<>
          <p>Inspect devices, revoke individual sessions and restore confirmed owner access if a legitimate session was interrupted.</p>
          <div className="identity-session-grid">{state.sessions.filter(s=>s.accountId===account.id).map(s=>{
            const detail=config.sessions.find(d=>d.id===s.id)!;
            return <article key={s.id} className="identity-session">
              <h4>{detail.device}</h4><p>{detail.location} · {detail.started}</p><p>Session {s.id} · <strong>{s.active?"Active":"Revoked"}</strong></p>
              <button type="button" disabled={disabled} onClick={()=>onAction(s.active?{type:"revokeSession",sessionId:s.id}:{type:"restoreSession",sessionId:s.id})}>
                {s.active?"Revoke":"Restore owner access"} · {detail.device}
              </button>
            </article>;
          })}</div>
        </>}
        {view==="Recovery"&&<>
          <p>Choose a recovery channel using the account owner's confirmation. Restoring a session requires an enabled account, rotated exposed credentials and an approved recovery channel.</p>
          <label>Recovery channel <select disabled={disabled} value={account.recoveryId} onChange={e=>onAction({type:"setRecovery",accountId:account.id,recoveryId:e.target.value})}>
            {definition.recoveryOptions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
          </select></label>
          <p>Recovery controls are simulated. No actual password, email or recovery message is sent.</p>
        </>}
        {view==="Security settings"&&<>
          <dl className="identity-facts"><div><dt>Authentication</dt><dd>{account.mfa==="off"?"Password only":account.mfa==="passkey"?"Passkey":"Authenticator"}</dd></div><div><dt>Credential status</dt><dd>{account.credentialExposed?"Exposure reported":"No unresolved exposure"}</dd></div><div><dt>Recovery</dt><dd>{definition.recoveryOptions.find(r=>r.id===account.recoveryId)?.label}</dd></div></dl>
          <p>Review credential and recovery settings in their respective tools. MFA and app-permission management are the next identity-tool checkpoint.</p>
          <div className="identity-controls"><button type="button" onClick={()=>setView("Accounts")}>Account controls</button><button type="button" onClick={()=>setView("Recovery")}>Recovery controls</button></div>
        </>}
      </section>}
    </>}
    <p className="identity-feedback" role="status" aria-live="polite">{feedback??"Select a tool to inspect or change the fictional system."}</p>
  </section>;
}
