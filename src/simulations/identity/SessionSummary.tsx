import type {IdentityConfig,IdentityState} from "./model";
export type SessionCounts={total:number;active:number;recognizedActive:number;suspiciousActive:number;unclassifiedActive:number;inactive:number};
/** Read-only current-state projection; historical log rows are not current sessions. */
export function sessionSummary(config:IdentityConfig,state:IdentityState,accountId?:string):SessionCounts{
 const sessions=state.sessions.filter(s=>accountId===undefined||s.accountId===accountId);
 const counts:SessionCounts={total:sessions.length,active:0,recognizedActive:0,suspiciousActive:0,unclassifiedActive:0,inactive:0};
 for(const session of sessions){
  if(!session.active){counts.inactive++;continue;}
  counts.active++;
  const definition=config.sessions.find(s=>s.id===session.id&&s.accountId===session.accountId);
  if(!definition||state.configId!==config.id)counts.unclassifiedActive++;
  else if(definition.ownerApproved)counts.recognizedActive++;
  else counts.suspiciousActive++;
 }
 return counts;
}
export function SessionSummary({summary:s,scope}:{summary:SessionCounts;scope:string}){
 return <section className="identity-session-summary" aria-label="Current session summary" data-active={s.active} data-total={s.total} data-recognized={s.recognizedActive} data-suspicious={s.suspiciousActive} data-inactive={s.inactive}>
  <h4>Current sessions · {scope}</h4>
  <dl className="identity-facts">
   <div><dt>Total sessions</dt><dd>{s.total}</dd></div>
   <div><dt>Active sessions</dt><dd>{s.active} / {s.total}</dd></div>
   <div><dt>Recognized active</dt><dd>{s.recognizedActive}</dd></div>
   <div><dt>Suspicious active</dt><dd>{s.suspiciousActive}</dd></div>
   <div><dt>Inactive / revoked</dt><dd>{s.inactive}</dd></div>
   {s.unclassifiedActive>0&&<div><dt>Unclassified active</dt><dd>{s.unclassifiedActive}</dd></div>}
  </dl>
  <p className="identity-explanation" role="status">{s.suspiciousActive>0?"Suspicious active sessions found. Compare activity with owner notes.":s.unclassifiedActive>0?"Some active sessions could not be classified. Review the records.":"No suspicious active sessions."} This is a session finding, not a complete account security assessment.</p>
 </section>;
}
