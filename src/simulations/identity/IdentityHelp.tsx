import type {IdentityAction,IdentityState,IdentityConfig} from "./model";
import {applyIdentity} from "./model";

export const identityGlossary={
  authentication:{title:"Authentication and authorization",text:"Authentication establishes identity. Authorization decides which resources that identity may use. A successful sign-in is not proof that a particular user or device was authorized."},
  sessions:{title:"Login attempts and active sessions",text:"A login record describes a past authentication attempt. A session represents continuing access. A denied attempt issues no session, and a successful event can point to a session that has since been revoked."},
  rotation:{title:"Credential rotation",text:"Replacing a credential protects future authentication. Existing sessions may remain active until they expire or are revoked."},
  revocation:{title:"Session revocation",text:"Revoking a session ends that device's current access without changing the credential or other sessions. An authorized user may need to sign in again."},
  mfa:{title:"Multifactor authentication (MFA)",text:"MFA combines different types of proof, such as a password and an authenticator. A passkey uses cryptographic proof, typically unlocked on a device. Neither automatically repairs recovery settings or ends existing sessions."},
  recovery:{title:"Account recovery",text:"Recovery restores access when the normal sign-in method is unavailable. An owner-controlled recovery channel is a separate security boundary; losing control of it can undermine strong authentication."},
  leastPrivilege:{title:"Least privilege",text:"Give accounts and applications only the access necessary for their purpose. Excessive access expands exposure; removing necessary access can interrupt work."},
  scopes:{title:"Application access scopes",text:"A scope defines which resources an application may access and what it may do with them. Read-only access differs from broader access; revoked grants provide no current access."},
} as const;
export type Concept=keyof typeof identityGlossary;
export type ActionFeedback={kind:"changed"|"rejected"|"unchanged"|"interruption"|"restored"|"pending";message:string};

export function IdentityHelp({topics}:{topics:readonly Concept[]}){
  return <details className="identity-help"><summary>Tool concepts · free reference</summary><dl>{topics.map(key=><div key={key}><dt>{identityGlossary[key].title}</dt><dd>{identityGlossary[key].text}</dd></div>)}</dl></details>;
}

export function identityImpact(state:IdentityState,action:IdentityAction):string {
  if(action.type==="setAccountEnabled"&&!action.enabled){
    const count=state.sessions.filter(s=>s.accountId===action.accountId&&s.active).length;
    return "Disabling this account will end "+count+" active session"+(count===1?"":"s")+". Legitimate work may be interrupted.";
  }
  if(action.type==="revokeSession")return "Ends this device's current access. A legitimate user may need to reconnect.";
  if(action.type==="resetCredentials")return "Changes future sign-ins; existing sessions remain active.";
  if(action.type==="setRecovery")return "Changes how access can be recovered, not the current sessions.";
  return "Changes access only when the simulation permits it.";
}
export function prepareIdentityAction(config:IdentityConfig,state:IdentityState,action:IdentityAction) {
  const preview=applyIdentity(config,state,action);
  if(!preview.accepted){
    const already=action.type==="setRecovery"&&state.accounts.some(a=>a.id===action.accountId&&a.recoveryId===action.recoveryId)||
      action.type==="setAccountEnabled"&&state.accounts.some(a=>a.id===action.accountId&&a.enabled===action.enabled)||
      (action.type==="revokeSession"||action.type==="restoreSession")&&state.sessions.some(s=>s.id===action.sessionId&&s.active===(action.type==="restoreSession"));
    return {expected:null,feedback:{kind:already?"unchanged":"rejected",message:preview.message} as ActionFeedback};
  }
  const kind=action.type==="restoreSession"?"restored":action.type==="setAccountEnabled"&&!action.enabled||action.type==="revokeSession"?"interruption":"changed";
  return {expected:preview.state,feedback:{kind,message:preview.message+" Run a current verification before filing."} as ActionFeedback};
}
export function feedbackForState(expected:IdentityState|null,actual:IdentityState,feedback:ActionFeedback):ActionFeedback {
  if(!expected)return feedback;
  return JSON.stringify(expected)===JSON.stringify(actual)?feedback:{kind:"pending",message:"Change requested. Review the current settings and workstation feedback for confirmation."};
}
export function FeedbackNotice({value}:{value:ActionFeedback}){
  const labels={changed:"Change applied",rejected:"No change applied",unchanged:"Already configured",interruption:"Access changed",restored:"Access restored",pending:"Awaiting confirmation"};
  return <p className="identity-feedback" data-feedback={value.kind} role="status" aria-live="polite"><strong>{labels[value.kind]}: </strong>{value.message}</p>;
}
