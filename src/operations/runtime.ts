import type { AutomaticReport, Evaluation, SimulationSession } from "../simulations/contract";
import { applyIdentity, initialIdentity, type IdentityAction, type IdentityState } from "../simulations/identity/model";
import { initialTopologyState, inspectTopology, type TopologyAction, type TopologyState } from "../simulations/network/topology";
import { initialEvidenceState, applyEvidenceAction, type EvidenceAction, type EvidenceState } from "../simulations/incident-response/evidence";
import { createSystemState, applyProcessAction, processStatuses, type ProcessAction, type SystemState } from "../simulations/system-admin/model";
import { scenarioFor, identityConfig, evidenceFor, topologyFor, automationCatalog, systemCatalogFor } from "./scenarios";

import {sideJobFor,type ScenarioVersion} from "./side-jobs";

export type ObjectiveVerificationStatus = "unverified" | "verified" | "attention" | "invalidated";
type ObjectiveSnapshot = { signature:string; passed:boolean; invalidated:boolean };
type VerificationHistory = { attempt:number; objectives:Record<string,ObjectiveSnapshot> };
type OperationState={settings:Record<string,string>;identity:IdentityState|null;evidence:EvidenceState;network:TopologyState;system:SystemState;timeline:string[];verified:boolean;verification:VerificationHistory|null;message:string};
function initialProgress(id:string,version:ScenarioVersion=1):OperationState {
  const config=scenarioFor(id,version);
  return {
    settings:Object.fromEntries(Object.entries(config.settings).map(([key,s])=>[key,s.initial])),
    identity:config.tools.includes("Identity desk")?initialIdentity(identityConfig(id,version)):null,
    evidence:initialEvidenceState(),network:initialTopologyState(),system:sideJobFor(id,version)?.initialSuspended?{version:1,suspended:[...sideJobFor(id,version)!.initialSuspended!]}:createSystemState(),
    timeline:[] as string[], verified:false, verification:null as VerificationHistory|null, message:"Review the client requirements, then inspect the systems."
  };
}
export type Session = SimulationSession<ReturnType<typeof initialProgress>> & {scenarioVersion?:ScenarioVersion};
export function begin(id:string,attempt:number,version:ScenarioVersion=1):Session {
  return {jobId:id,attempt,revision:0,moduleId:"operations",schemaVersion:1,abiVersion:1,...(version===2?{scenarioVersion:version}:{}),state:initialProgress(id,version)};
}
export type Operation =
  | {tool:"Identity desk";action:IdentityAction}
  | {tool:"Network map";action:TopologyAction}
  | {tool:"Evidence vault";action:EvidenceAction}
  | {tool:"Process manager";action:ProcessAction}
  | {tool:"settings";key:string;value:string}
  | {tool:"timeline";record:string;add:boolean}
  | {tool:"verify"};
export function perform(session:Session,op:Operation):Session {
  if (!op || typeof op!=="object")return session;
  const {jobId:id,state:s}=session,version=session.scenarioVersion??1,c=scenarioFor(id,version);
  let updated=s;
  if(op.tool==="verify"){
    if(s.verified)return session;
    updated={...s,verified:true,message:"Verification complete. Review the service checks before filing."};
  }else if(op.tool==="settings"){
    const field=Object.hasOwn(c.settings,op.key)?c.settings[op.key]:undefined;
    if(!field?.options.includes(op.value)||s.settings[op.key]===op.value)return session;
    updated={...s,identity:op.key==="mfa" && s.identity ? {...s.identity,accounts:s.identity.accounts.map(a=>a.id==="owner"?{...a,mfa:op.value==="Passkey"?"passkey":op.value==="Authenticator"?"authenticator":"off"}:a)}:s.identity,settings:{...s.settings,[op.key]:op.value},message:field.label+" changed to "+op.value+"."};
  }else if(op.tool==="timeline"){
    if(!c.timeline.length||typeof op.add!=="boolean"||!s.evidence.preserved.some(r=>r.id===op.record)||s.timeline.includes(op.record)===op.add)return session;
    updated={...s,timeline:op.add?[...s.timeline,op.record]:s.timeline.filter(r=>r!==op.record),message:"Timeline updated."};
  }else{
    if(!c.tools.includes(op.tool)||!op.action||typeof op.action!=="object")return session;
    switch(op.tool){
      case "Identity desk":{
        if(!s.identity)return session;
        const result=applyIdentity(identityConfig(id,version),s.identity,op.action);
        if(!result.accepted)return session;
        updated={...s,identity:result.state,message:result.message};break;
      }
      case "Network map":{
        const network=inspectTopology(topologyFor(id,version),s.network,op.action);
        if(network===s.network)return session;
        updated={...s,network,message:"Topology selection updated."};break;
      }
      case "Evidence vault":{
        const evidence=applyEvidenceAction(evidenceFor(id,version),s.evidence,op.action);
        if(evidence===s.evidence)return session;
        updated={...s,evidence,message:"Evidence notebook updated."};break;
      }
      case "Process manager":{
        const result=applyProcessAction(systemCatalogFor(id,version),s.system,op.action);
        if(!result.ok || JSON.stringify(result.state)===JSON.stringify(s.system))return session;
        updated={...s,system:result.state,message:"Service dependencies recalculated."};break;
      }
      default:return session;
    }
  }
  // Keep the historical final-verification gate and accepted-event/revision
  // semantics intact. Objective confirmations are independent of that gate.
  const previous=s.verification?.attempt===session.attempt?s.verification.objectives:{};
  const current=objectiveChecks({...session,state:updated});
  const objectives:Record<string,ObjectiveSnapshot>={};
  for(const check of current){
    const old=previous[check.id];
    if(op.tool==="verify")objectives[check.id]={signature:check.signature,passed:check.achieved,invalidated:false};
    else if(old) objectives[check.id]=old.passed && (old.signature!==check.signature || !check.achieved)
      ? {...old,invalidated:true}:old;
  }
  return {...session,revision:session.revision+1,state:{...updated,verified:op.tool==="verify",
    verification:{attempt:session.attempt,objectives}}};
}
// Relevant values are deliberately scoped to each service check, not the
// entire tool state. A changed passing configuration (e.g. MFA method or
// credential version) requires another verification even if still acceptable.
// Do not include navigation/feedback/inspection unrelated to this objective.
function objectiveChecks(session:Session) {
  const {jobId:id,state:s}=session,version=session.scenarioVersion??1,p=s.settings,owner=s.identity?.accounts[0];
  const side=sideJobFor(id,version);
  if(side)return side.checks(s).map(c=>({id:id+"/"+c.key,feedback:c.label,achieved:c.passed,signature:c.signature}));
  const checks:{id:string;feedback:string;achieved:boolean;signature:string}[]=[];
  const check=(feedback:string,achieved:boolean,...values:unknown[])=>{
    checks.push({id:id+"/"+checks.length,feedback,achieved,signature:JSON.stringify(values)});
  };
  if(s.identity && owner){
    const tablet=s.identity.sessions.find(x=>x.id==="tablet")!;
    const managed=s.identity.sessions.filter(x=>x.id!=="tablet");
    check("Unrecognized device has no access",!tablet.active,tablet.active);
    check("Verified devices retain access",managed.every(x=>x.active),managed.map(x=>[x.id,x.active]));
    check("Owner controls account recovery",owner.enabled&&owner.recoveryId==="backup",owner.enabled,owner.recoveryId);
    if(id==="nd-014")check("Exposed credential rotated",!owner.credentialExposed,owner.credentialExposed,owner.credentialVersion);
    else{
      check("Mailbox requires strong authentication",p.mfa==="Passkey"||p.mfa==="Authenticator",p.mfa,owner.mfa);
      check("Retired app has no grant",p.grant==="Revoked",p.grant);
      check("Approved calendar sync works",p.calendar==="Calendar read",p.calendar);
    }
  }
  if(id==="network-021"){
    const inspected=s.network.inspectedDevices.includes("guest-ap");
    check("Wireless access point inspected",inspected,inspected);
    check("Guests use a separate segment",p.vlan==="Guest VLAN",p.vlan);
    check("Guest inventory probe blocked",p.vlan==="Guest VLAN"&&p.guest==="Deny",p.vlan,p.guest);
    check("Staff inventory probe delivered",p.staff==="Allow",p.staff);
    check("Visitor web probe delivered",p.web==="Allow",p.web);
  }
  const required=scenarioFor(id,version).timeline;
  if(required.length){
    const preserved=required.map(id=>s.evidence.preserved.find(r=>r.id===id)?.snapshot??null);
    check("Incident evidence preserved",required.every(id=>s.evidence.preserved.some(r=>r.id===id)),preserved);
    check("Chronology matches the linked incident",s.timeline.length===required.length&&required.every((r,i)=>s.timeline[i]===r),s.timeline);
    check("Compromised endpoint isolated",p.endpoint==="Isolated",p.endpoint);
    check("Unauthorized session revoked",p.session==="Revoked",p.session);
    if(id==="breach-047")check("Dispatch routing remains available",p.critical==="Connected",p.critical);
    else{
      const inspected=s.network.inspectedDevices.includes("staff-pc");
      check("Lab console inspected",inspected,inspected);
      check("External transfer blocked",p.exfil==="Deny",p.exfil);
      check("Institutional backup available",p.backup==="Allow",p.backup);
      check("Exams available",p.exam==="Running",p.exam);
    }
  }
  if(id==="ai-073"){
    const status=processStatuses(automationCatalog,s.system);
    check("Unsafe outbound process suspended",status.send==="suspended",status.send);
    check("Approved drafting and indexing available",status.index==="running"&&status.draft==="running",status.index,status.draft);
    check("External delivery permission removed",p.grant==="Deny",p.grant);
    check("Human approval required",p.policy==="Human review",p.policy);
    check("Unapproved queue contained",p.queue==="Quarantined",p.queue);
  }
  return checks;
}
export function inspect(session:Session):Evaluation {
  const checks=objectiveChecks(session);
  const objectives=checks.map(({id,feedback,achieved},i)=>({id,achieved,feedback,
    earnedPoints:achieved?Math.floor(100/checks.length)+(i<100%checks.length?1:0):0}));
  return {objectives,score:objectives.reduce((sum,o)=>sum+o.earnedPoints,0),readyToSubmit:session.state.verified,feedback:[]};
}
/** Presentation only: never substitute stored successes for current evaluation. */
export function objectiveVerification(session:Session):{id:string;title:string;status:ObjectiveVerificationStatus}[] {
  const history=session.state.verification;
  return objectiveChecks(session).map(check=>{
    // The authoritative retry increments attempt and resets the final gate.
    // Ignore the prior attempt's history even before the first new action.
    const old=history?.attempt===session.attempt?history.objectives[check.id]:undefined;
    const status:ObjectiveVerificationStatus=!old?"unverified":!old.passed?"attention":
      old.invalidated||old.signature!==check.signature||!check.achieved?"invalidated":"verified";
    return {id:check.id,title:check.feedback,status};
  });
}

export function automaticReport(session:Session):AutomaticReport {
  const {objectives}=inspect(session), s=session.state;
  const details=[];
  if(s.timeline.length)details.push("Timeline: "+s.timeline.join(" → ")+".");
  if(s.evidence.preserved.length)details.push("Preserved: "+s.evidence.preserved.map(r=>r.id).join(", ")+".");
  if(s.identity)details.push("Revoked sessions: "+(s.identity.sessions.filter(r=>!r.active).map(r=>r.id).join(", ")||"none")+".");
  if(s.system.suspended.length)details.push("Suspended processes: "+s.system.suspended.join(", ")+".");
  for(const [key,field] of Object.entries(scenarioFor(session.jobId,session.scenarioVersion).settings))details.push(field.label+": "+s.settings[key]+".");
  const side=sideJobFor(session.jobId,session.scenarioVersion);
  if(side&&s.identity)details.push("Account status: "+s.identity.accounts.map(a=>a.id+" "+(a.enabled?"enabled":"disabled")+", recovery "+a.recoveryId).join("; ")+".");
  if(side?.systemCatalog)details.push("Service status: "+Object.entries(processStatuses(side.systemCatalog,s.system)).map(([k,v])=>k+" "+v).join("; ")+".");
  return {summary:details.join(" "),objectives,strengths:objectives.filter(o=>o.achieved).map(o=>o.feedback),
    improvements:objectives.filter(o=>!o.achieved).map(o=>o.feedback)};
}
