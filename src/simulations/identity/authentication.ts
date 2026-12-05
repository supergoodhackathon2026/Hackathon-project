import type { AuthLog, IdentityConfig } from "./model";

/** Read-only display aliases; the original event, account and session IDs are unchanged. */
export function deviceLabel(config: IdentityConfig, device: string): string {
  return (config.id==="nd-014"||config.id==="personal-033") &&
    (device==="Unfamiliar tablet"||device==="Lost tablet") ? "Tablet browser" : device;
}
export type LogFilters = {
  account:string; device:string; outcome:"all"|"allowed"|"denied"; search:string; order:"newest"|"oldest";
};
export const defaultLogFilters:LogFilters={account:"all",device:"all",outcome:"all",search:"",order:"newest"};
export function filterAuthenticationLogs(config:IdentityConfig, filters:LogFilters):AuthLog[] {
  const terms=filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return config.logs.filter(l=>{
    if(filters.account!=="all"&&l.accountId!==filters.account)return false;
    if(filters.device!=="all"&&l.device!==filters.device)return false;
    if(filters.outcome!=="all"&&l.outcome!==filters.outcome)return false;
    const account=config.accounts.find(a=>a.id===l.accountId);
    const session=config.sessions.find(s=>s.id===l.sessionId);
    const text=[l.id,l.time,l.accountId,account?.label,l.device,deviceLabel(config,l.device),l.outcome,
      l.outcome==="allowed"?"successful sign-in":"denied sign-in",l.sessionId,l.detail,session?.location].join(" ").toLowerCase();
    return terms.every(term=>text.includes(term));
  }).sort((a,b)=>{
    const time=a.time<b.time?-1:a.time>b.time?1:0;
    return (filters.order==="oldest"?time:-time)||(a.id<b.id?-1:a.id>b.id?1:0);
  });
}
