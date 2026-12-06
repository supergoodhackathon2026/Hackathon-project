/** Verification fixture: all state changes go through the existing campaign reducer. */
import {transition,type State,type Action} from "../game";
import {newCampaign,restore,recordAction} from "../save";
import {assistantScope,type DelegationAction} from "./delegation";
import type {Operation} from "../operations/runtime";
import type {Action as PatchAction} from "../simulations/patching/model";

export function delegationFixture(version:1|2|3=3){
 let campaign=newCampaign(version),state=restore(campaign);
 function step(action:Action){
  const next=transition(state,action);
  if(next===state)throw Error("Rejected fixture action: "+JSON.stringify(action));
  campaign=recordAction(campaign,state,action);state=next;
 }
 function op(payload:Operation){step({type:"operate",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision,moduleId:"operations",schemaVersion:1,payload})}
 function patch(action:PatchAction){step({type:"simulation",jobId:state.activeJobId!,attempt:state.attempt,step:state.simulationStep!,action})}
 function start(id:string){step({type:"start",jobId:id,experience:"operations-v1"})}
 function setting(key:string,value:string){op({tool:"settings",key,value})}
 function submit(){op({tool:"verify"});step({type:"submit",jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision})}
 function identity(personal=false){op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});if(personal){setting("mfa","Passkey");setting("grant","Revoked")}submit()}
 function network(){op({tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}});setting("vlan","Guest VLAN");setting("guest","Deny");submit()}
 function preserve(ids:string[]){for(const id of ids){op({tool:"Evidence vault",action:{type:"collect",id}});op({tool:"Evidence vault",action:{type:"preserve",id}});op({tool:"timeline",record:id,add:true})}}
 function throughJunior(){start("nd-014");identity();start("network-021");network();start("personal-033");identity(true)}
 function breach(){preserve(["I3","D2"]);setting("endpoint","Isolated");setting("session","Revoked");submit()}
 function patching(){for(const id of ["desk","server","office"]){if(!state.simulation!.inspected.includes(id))patch({type:"inspect",device:id});if(id!=="office")patch({type:"patch",device:id,patch:"stable"});patch({type:"verify",device:id})}patch({type:"submit"})}
 function university(){op({tool:"Network map",action:{type:"inspect-device",id:"staff-pc"}});preserve(["U03","U06","U08"]);setting("endpoint","Isolated");setting("session","Revoked");setting("exfil","Deny");setting("exam","Running");submit()}
 function command(employeeId:string,taskId:string,type:DelegationAction["type"]):DelegationAction{
  const scope=assistantScope(state);
  if(!scope||!state.activeJobId)throw Error("No active delegation scope");
  return {type,jobId:state.activeJobId,attempt:state.attempt,employeeId,taskId,...scope};
 }
 function delegate(employeeId:string,taskId:string){step(command(employeeId,taskId,"assignAssistantTask"));step(command(employeeId,taskId,"completeAssistantTask"))}
 return {get state():State{return state},get campaign(){return campaign},step,op,patch,start,setting,submit,identity,network,preserve,throughJunior,breach,patching,university,command,delegate};
}
