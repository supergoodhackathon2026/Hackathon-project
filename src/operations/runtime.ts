import type { AutomaticReport, Evaluation, SimulationSession } from "../simulations/contract";
import { applyIdentity, initialIdentity, type IdentityAction } from "../simulations/identity/model";
import { initialTopologyState, inspectTopology, type TopologyAction } from "../simulations/network/topology";
import { initialEvidenceState, applyEvidenceAction, type EvidenceAction } from "../simulations/incident-response/evidence";
import { createSystemState, applyProcessAction, processStatuses, type ProcessAction } from "../simulations/system-admin/model";
import { scenarios, identityConfig, evidenceFor, topologyFor, automationCatalog } from "./scenarios";

function initialProgress(id:string) {
  const config=scenarios[id];
  return {
    settings:Object.fromEntries(Object.entries(config.settings).map(([key,s])=>[key,s.initial])),
    identity:config.tools.includes("Identity desk")?initialIdentity(identityConfig(id)):null,
    evidence:initialEvidenceState(),network:initialTopologyState(),system:createSystemState(),
    timeline:[] as string[], verified:false, message:"Review the client requirements, then inspect the systems."
  };
}
export type Session = SimulationSession<ReturnType<typeof initialProgress>>;
export function begin(id:string,attempt:number):Session {
  return {jobId:id,attempt,revision:0,moduleId:"operations",schemaVersion:1,abiVersion:1,state:initialProgress(id)};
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
  const {jobId:id,state:s}=session,c=scenarios[id];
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
        const result=applyIdentity(identityConfig(id),s.identity,op.action);
        if(!result.accepted)return session;
        updated={...s,identity:result.state,message:result.message};break;
      }
      case "Network map":{
        const network=inspectTopology(topologyFor(id),s.network,op.action);
        if(network===s.network)return session;
        updated={...s,network,message:"Topology selection updated."};break;
      }
      case "Evidence vault":{
        const evidence=applyEvidenceAction(evidenceFor(id),s.evidence,op.action);
        if(evidence===s.evidence)return session;
        updated={...s,evidence,message:"Evidence notebook updated."};break;
      }
      case "Process manager":{
        const result=applyProcessAction(automationCatalog,s.system,op.action);
        if(!result.ok || JSON.stringify(result.state)===JSON.stringify(s.system))return session;
        updated={...s,system:result.state,message:"Service dependencies recalculated."};break;
      }
      default:return session;
    }
  }
  return {...session,revision:session.revision+1,state:{...updated,verified:op.tool==="verify"}};
}
export function inspect(session:Session):Evaluation {
  const {jobId:id,state:s}=session,p=s.settings,owner=s.identity?.accounts[0];
  const checks:[string,boolean][]=[];
  const check=(label:string,ok:boolean)=>{checks.push([label,ok]);};
  if(s.identity && owner){
    check("Unrecognized device has no access",!s.identity.sessions.find(x=>x.id==="tablet")!.active);
    check("Verified devices retain access",s.identity.sessions.filter(x=>x.id!=="tablet").every(x=>x.active));
    check("Owner controls account recovery",owner.enabled&&owner.recoveryId==="backup");
    if(id==="nd-014")check("Exposed credential rotated",!owner.credentialExposed);
    else{
      check("Mailbox requires strong authentication",p.mfa==="Passkey"||p.mfa==="Authenticator");
      check("Retired app has no grant",p.grant==="Revoked");
      check("Approved calendar sync works",p.calendar==="Calendar read");
    }
  }
  if(id==="network-021"){
    check("Wireless access point inspected",s.network.inspectedDevices.includes("guest-ap"));
    check("Guests use a separate segment",p.vlan==="Guest VLAN");
    check("Guest inventory probe blocked",p.vlan==="Guest VLAN"&&p.guest==="Deny");
    check("Staff inventory probe delivered",p.staff==="Allow");
    check("Visitor web probe delivered",p.web==="Allow");
  }
  const required=scenarios[id].timeline;
  if(required.length){
    check("Incident evidence preserved",required.every(id=>s.evidence.preserved.some(r=>r.id===id)));
    check("Chronology matches the linked incident",s.timeline.length===required.length&&required.every((r,i)=>s.timeline[i]===r));
    check("Compromised endpoint isolated",p.endpoint==="Isolated");
    check("Unauthorized session revoked",p.session==="Revoked");
    if(id==="breach-047")check("Dispatch routing remains available",p.critical==="Connected");
    else{
      check("Lab console inspected",s.network.inspectedDevices.includes("staff-pc"));
      check("External transfer blocked",p.exfil==="Deny");
      check("Institutional backup available",p.backup==="Allow");
      check("Exams available",p.exam==="Running");
    }
  }
  if(id==="ai-073"){
    const status=processStatuses(automationCatalog,s.system);
    check("Unsafe outbound process suspended",status.send==="suspended");
    check("Approved drafting and indexing available",status.index==="running"&&status.draft==="running");
    check("External delivery permission removed",p.grant==="Deny");
    check("Human approval required",p.policy==="Human review");
    check("Unapproved queue contained",p.queue==="Quarantined");
  }
  const objectives=checks.map(([label,ok],i)=>({id:id+"/"+i,achieved:ok,feedback:label,
    earnedPoints:ok?Math.floor(100/checks.length)+(i<100%checks.length?1:0):0}));
  return {objectives,score:objectives.reduce((sum,o)=>sum+o.earnedPoints,0),readyToSubmit:s.verified,feedback:[]};
}

export function automaticReport(session:Session):AutomaticReport {
  const {objectives}=inspect(session), s=session.state;
  const details=[];
  if(s.timeline.length)details.push("Timeline: "+s.timeline.join(" → ")+".");
  if(s.evidence.preserved.length)details.push("Preserved: "+s.evidence.preserved.map(r=>r.id).join(", ")+".");
  if(s.identity)details.push("Revoked sessions: "+(s.identity.sessions.filter(r=>!r.active).map(r=>r.id).join(", ")||"none")+".");
  if(s.system.suspended.length)details.push("Suspended processes: "+s.system.suspended.join(", ")+".");
  for(const [key,field] of Object.entries(scenarios[session.jobId].settings))details.push(field.label+": "+s.settings[key]+".");
  return {summary:details.join(" "),objectives,strengths:objectives.filter(o=>o.achieved).map(o=>o.feedback),
    improvements:objectives.filter(o=>!o.achieved).map(o=>o.feedback)};
}
