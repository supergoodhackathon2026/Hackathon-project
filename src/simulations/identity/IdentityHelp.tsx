import {articleById} from "../../education/content";
import type {IdentityAction,IdentityState,IdentityConfig} from "./model";
import {applyIdentity} from "./model";

const definition=(id:string)=>articleById(id)!.definition;
export const identityGlossary={
 authentication:{title:"Authentication and authorization",text:definition("authentication")+" "+definition("authorization")},
 sessions:{title:"Login attempts and active sessions",text:definition("sessions")},
 rotation:{title:"Credential rotation",text:definition("credentials")},
 revocation:{title:"Session revocation",text:definition("sessions")},
 mfa:{title:"Multifactor authentication (MFA)",text:definition("mfa")},
 recovery:{title:"Account recovery",text:definition("recovery")},
 leastPrivilege:{title:"Least privilege",text:definition("least-privilege")},
 scopes:{title:"Application access scopes",text:definition("permissions")},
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
