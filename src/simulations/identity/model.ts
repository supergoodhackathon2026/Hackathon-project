// Entirely fictional, local identity administration. No passwords, tokens,
// live targets, network requests, or financial side effects.
export type MfaMethod = "off" | "authenticator" | "passkey";
export type RecoveryOption = { id: string; label: string; ownerApproved: boolean };
export type AccountDefinition = {
  id: string; label: string; role: string; notes: string;
  recoveryOptions: readonly RecoveryOption[];
  initial: { enabled: boolean; credentialExposed: boolean; mfa: MfaMethod; recoveryId: string };
};
export type SessionDefinition = {
  id: string; accountId: string; device: string; location: string;
  started: string; initialActive: boolean; ownerApproved: boolean;
};
export type AuthLog = {
  id: string; time: string; accountId: string; sessionId?: string;
  device: string; outcome: "allowed" | "denied"; detail: string;
};
export type IdentityConfig = {
  id: string; title: string; briefing: string;
  accounts: readonly AccountDefinition[]; sessions: readonly SessionDefinition[];
  logs: readonly AuthLog[];
};
export type AccountState = {
  id: string; enabled: boolean; credentialExposed: boolean;
  credentialVersion: number; mfa: MfaMethod; recoveryId: string;
};
export type SessionState = { id: string; accountId: string; active: boolean };
export type IdentityState = {
  version: 1; configId: string; accounts: AccountState[]; sessions: SessionState[];
};
export type IdentityAction =
  | { type: "setAccountEnabled"; accountId: string; enabled: boolean }
  | { type: "resetCredentials"; accountId: string }
  | { type: "revokeSession"; sessionId: string }
  | { type: "restoreSession"; sessionId: string }
  | { type: "setRecovery"; accountId: string; recoveryId: string };
export type IdentityTransition = { state: IdentityState; accepted: boolean; message: string };
const nonempty = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;
const unique = (ids: string[]) => new Set(ids).size === ids.length && ids.every(nonempty);
const methods: readonly MfaMethod[] = ["off","authenticator","passkey"];

export function validateIdentityConfig(config: IdentityConfig): IdentityConfig {
  if (!nonempty(config.id) || !nonempty(config.title) || !nonempty(config.briefing) ||
    !config.accounts.length || !unique(config.accounts.map(a=>a.id)) ||
    !unique(config.sessions.map(s=>s.id)) || !unique(config.logs.map(l=>l.id)))
    throw Error("Invalid identity fixture");
  for (const a of config.accounts) {
    if (![a.label,a.role,a.notes].every(nonempty) ||
        !a.recoveryOptions.length || !unique(a.recoveryOptions.map(r=>r.id)) ||
        !a.recoveryOptions.every(r=>nonempty(r.label)&&typeof r.ownerApproved==="boolean") ||
        !a.recoveryOptions.some(r=>r.id===a.initial.recoveryId) ||
        !methods.includes(a.initial.mfa) || typeof a.initial.enabled!=="boolean" ||
        typeof a.initial.credentialExposed!=="boolean") throw Error("Invalid account: "+a.id);
  }
  for (const s of config.sessions) {
    if (!config.accounts.some(a=>a.id===s.accountId) ||
      ![s.device,s.location,s.started].every(nonempty) ||
      typeof s.ownerApproved!=="boolean" || typeof s.initialActive!=="boolean" ||
      (s.initialActive && !config.accounts.find(a=>a.id===s.accountId)!.initial.enabled))
      throw Error("Invalid session: "+s.id);
  }
  for (const l of config.logs) {
    if (!config.accounts.some(a=>a.id===l.accountId) ||
      ![l.time,l.device,l.detail].every(nonempty) || !["allowed","denied"].includes(l.outcome) ||
      (l.sessionId!==undefined && !config.sessions.some(s=>s.id===l.sessionId&&s.accountId===l.accountId)) ||
      (l.outcome==="denied" && l.sessionId!==undefined)) throw Error("Invalid authentication record: "+l.id);
  }
  return config;
}

export function initialIdentity(config: IdentityConfig): IdentityState {
  validateIdentityConfig(config);
  return {
    version:1,configId:config.id,
    accounts:config.accounts.map(a=>({id:a.id,...a.initial,credentialVersion:0})),
    sessions:config.sessions.map(s=>({id:s.id,accountId:s.accountId,active:s.initialActive})),
  };
}
export function validateIdentityState(config: IdentityConfig, state: IdentityState): boolean {
  return !!state && state.version===1 && state.configId===config.id &&
    Array.isArray(state.accounts) && state.accounts.length===config.accounts.length &&
    Array.isArray(state.sessions) && state.sessions.length===config.sessions.length &&
    state.accounts.every((a,i)=>!!a && a.id===config.accounts[i].id &&
      typeof a.enabled==="boolean" && typeof a.credentialExposed==="boolean" &&
      Number.isSafeInteger(a.credentialVersion) && a.credentialVersion>=0 &&
      a.credentialExposed===(a.credentialVersion===0 && config.accounts[i].initial.credentialExposed) &&
      methods.includes(a.mfa) && config.accounts[i].recoveryOptions.some(r=>r.id===a.recoveryId)) &&
    state.sessions.every((s,i)=>!!s && s.id===config.sessions[i].id &&
      s.accountId===config.sessions[i].accountId && typeof s.active==="boolean" &&
      (!s.active || state.accounts.some(a=>a.id===s.accountId&&a.enabled)));
}
export function restoreIdentity(config: IdentityConfig, value: unknown): IdentityState {
  validateIdentityConfig(config);
  const state=value as IdentityState;
  if(!validateIdentityState(config,state)) throw Error("Invalid identity progress");
  // Explicit fields keep snapshots independent and exclude untrusted extra data.
  return {version:1,configId:config.id,accounts:state.accounts.map(a=>({
    id:a.id,enabled:a.enabled,credentialExposed:a.credentialExposed,credentialVersion:a.credentialVersion,mfa:a.mfa,recoveryId:a.recoveryId
  })),sessions:state.sessions.map(s=>({id:s.id,accountId:s.accountId,active:s.active}))};
}
export function applyIdentity(config: IdentityConfig, state: IdentityState, action: IdentityAction): IdentityTransition {
  const reject=(message:string):IdentityTransition=>({state,accepted:false,message});
  const accept=(next:IdentityState,message:string):IdentityTransition=>({state:next,accepted:true,message});
  if(!validateIdentityState(config,state)||!action||typeof action!=="object")return reject("Invalid identity state or action.");
  if(action.type==="revokeSession"||action.type==="restoreSession"){
    const session=state.sessions.find(s=>s.id===action.sessionId);
    if(!session)return reject("Unknown session.");
    const definition=config.sessions.find(s=>s.id===session.id)!;
    const account=state.accounts.find(a=>a.id===session.accountId)!;
    const active=action.type==="restoreSession";
    if(session.active===active)return reject(active?"Session already active.":"Session already revoked.");
    if(active){
      if(!definition.ownerApproved)return reject("Owner confirmation is unavailable for this device. Access was not restored.");
      if(!account.enabled)return reject("Account access is disabled. Enable the account before restoring access.");
      if(account.credentialExposed)return reject("Credential reset is required before restoring a confirmed owner session.");
      if(!config.accounts.find(a=>a.id===account.id)!.recoveryOptions.some(r=>r.id===account.recoveryId&&r.ownerApproved))
        return reject("Recovery channel is not owner-approved. Correct recovery settings first.");
    }
    return accept({...state,sessions:state.sessions.map(s=>s.id===session.id?{...s,active}:s)},
      active?"Confirmed owner session restored in the simulation.":"Session revoked. This device no longer has access.");
  }
  if(action.type!=="setAccountEnabled"&&action.type!=="resetCredentials"&&action.type!=="setRecovery")
    return reject("Unknown identity action.");
  const account=state.accounts.find(a=>a.id===action.accountId);
  if(!account)return reject("Unknown account.");
  const definition=config.accounts.find(a=>a.id===account.id)!;
  let updated:AccountState, sessions=state.sessions, message:string;
  switch(action.type){
    case "setAccountEnabled":
      if(typeof action.enabled!=="boolean"||account.enabled===action.enabled)return reject("Invalid or unchanged account access.");
      updated={...account,enabled:action.enabled};
      if(!action.enabled)sessions=state.sessions.map(s=>s.accountId===account.id&&s.active?{...s,active:false}:s);
      message=action.enabled?"Account enabled. Revoked sessions remain revoked; restore confirmed owner access separately.":"Account disabled and all of its active sessions revoked. Legitimate users may lose access.";
      break;
    case "resetCredentials":
      if(!Number.isSafeInteger(account.credentialVersion+1))return reject("Credential version limit reached.");
      updated={...account,credentialExposed:false,credentialVersion:account.credentialVersion+1};
      message="Credentials rotated. Existing sessions were not revoked; review them separately.";
      break;
    case "setRecovery":
      if(!definition.recoveryOptions.some(r=>r.id===action.recoveryId)||account.recoveryId===action.recoveryId)
        return reject("Invalid or unchanged recovery option.");
      updated={...account,recoveryId:action.recoveryId};
      message="Recovery setting updated. Review the owner-approved recovery channel before restoring access.";
      break;
  }
  return accept({...state,accounts:state.accounts.map(a=>a.id===account.id?updated:a),sessions},message);
}
