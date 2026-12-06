import {inspect,type Session} from "../../operations/runtime";
import {identityConfig,scenarioFor,topologyFor,systemCatalogFor} from "../../operations/scenarios";
import {sideJobFor} from "../../operations/side-jobs";
import {deviceLabel} from "../identity/authentication";
import {evaluate,secured,type JobConfig,type Progress} from "../patching/model";

export type GuideTask={app:string;kind:"control"|"identity"|"evidence"|"device"|"link"|"process"|"setting"|"patch";key:string;text:string;account?:string;accountLabel?:string;view?:string;value?:string;label?:string;action?:string};
const control=(app:string,key:string,text:string):GuideTask=>({app,kind:"control",key,text});
/** Read-only educational suggestions. The actual accepted session is the sole source of completed work. */
export function operationTasks(mode:string|undefined,session:Session,visited:ReadonlySet<string>=new Set()):GuideTask[]{
 if(mode!=="developer")return [];
 const id=session.jobId,v=session.scenarioVersion??1,s=session.state,c=scenarioFor(id,v),side=sideJobFor(id,v);
 const tasks:GuideTask[]=[];
 const setting=(app:string,key:string,value:string,allowed:readonly string[]=[value])=>{
  if(!allowed.includes(s.settings[key])&&c.settings[key]?.options.includes(value))tasks.push({app,kind:"setting",key,label:c.settings[key].label,value,text:"Set "+c.settings[key].label+" to "+value+"."});
 };
 const evidence=(ids:string[])=>{for(const key of ids)if(!s.evidence.preserved.some(p=>p.id===key))tasks.push({app:"Evidence vault",kind:"evidence",key,action:s.evidence.collected.includes(key)?"preserve":"collect",text:(s.evidence.collected.includes(key)?"Preserve record ":"Inspect and collect record ")+key+"."});};
 const device=(key:string)=>{if(!s.network.inspectedDevices.includes(key)){const label=(side?.topology??topologyFor(id,v)).devices.find(d=>d.id===key)?.label??key;tasks.push({app:"Network map",kind:"device",key,label,text:"Inspect "+label+"."});}};
 const link=(key:string)=>{if(!s.network.inspectedLinks.includes(key)){const label=(side?.topology??topologyFor(id,v)).links.find(d=>d.id===key)?.label??key;tasks.push({app:"Network map",kind:"link",key,label,text:"Inspect connection "+label+"."});}};
 const process=(key:string,suspended:boolean)=>{if(s.system.suspended.includes(key)!==suspended){const label=systemCatalogFor(id,v).processes.find(p=>p.id===key)?.name??key;tasks.push({app:"Process manager",kind:"process",key,label,action:suspended?"suspend":"restore",text:(suspended?"Suspend ":"Restore ")+label+"."});}};
 const config=(key:string,value:string)=>setting("Configuration console",key,value);
 if(s.identity){
  const cfg=identityConfig(id,v),current=s.identity;
  const identity=(account:string,view:string,key:string,text:string,value?:string)=>tasks.push({app:"Identity desk",kind:"identity",account,accountLabel:cfg.accounts.find(a=>a.id===account)?.label,view,key,text,value});
  for(const def of cfg.sessions.filter(d=>!d.ownerApproved)){
   if(!current.sessions.some(x=>x.id===def.id&&x.active))continue;
   const event=cfg.logs.find(l=>l.sessionId===def.id);
   if(event&&!visited.has("event:"+event.id))identity(def.accountId,"Authentication logs","event:"+event.id,"Inspect authentication event "+event.id+" and compare it with the owner notes.");
   identity(def.accountId,"Sessions","session:"+def.id,"Revoke the disputed "+deviceLabel(cfg,def.device)+" session.");
  }
  if(id==="side-account-recovery"){
   evidence(["OR2"]);
   const denied=cfg.logs.find(l=>l.outcome==="denied");
   if(denied&&!visited.has("event:"+denied.id)&&current.accounts.some(a=>a.id===denied.accountId&&!a.enabled))identity(denied.accountId,"Authentication logs","event:"+denied.id,"Inspect the denied sign-in and compare the manager authorization.");
  }
  for(const a of current.accounts){
   const def=cfg.accounts.find(d=>d.id===a.id)!;
   const required=cfg.sessions.filter(d=>d.accountId===a.id&&d.ownerApproved);
   if(!required.length)continue;
   if(!a.enabled){identity(a.id,"Accounts","toggle:"+a.id,"Enable "+def.label+" to restore authorized access.");continue;}
   if(a.credentialExposed){identity(a.id,"Accounts","reset:"+a.id,"Rotate the exposed credentials for "+def.label+".");continue;}
   const approved=def.recoveryOptions.find(o=>o.ownerApproved);
   if(approved&&!def.recoveryOptions.some(o=>o.id===a.recoveryId&&o.ownerApproved)){identity(a.id,"Recovery","recovery:"+a.id,"Choose "+approved.label+" for "+def.label+".",approved.id);continue;}
   for(const d of required)if(!current.sessions.some(x=>x.id===d.id&&x.active))identity(a.id,"Sessions","session:"+d.id,"Restore confirmed access for "+deviceLabel(cfg,d.device)+".");
  }
  if(id==="personal-033"){setting("Application grants","mfa","Passkey",["Passkey","Authenticator"]);setting("Application grants","grant","Revoked");setting("Application grants","calendar","Calendar read");}
 }
 switch(id){
 case "network-021":device("guest-ap");setting("Firewall console","vlan","Guest VLAN");setting("Firewall console","guest","Deny");setting("Firewall console","staff","Allow");setting("Firewall console","web","Allow");break;
 case "breach-047":case "university-061":{
  if(id==="university-061")device("staff-pc");
  evidence(c.timeline);
  const extra=s.timeline.find(key=>!c.timeline.includes(key));
  const missing=c.timeline.find(key=>!s.timeline.includes(key));
  if(extra)tasks.push(control("Response console","timeline-remove:"+extra,"Remove unrelated record "+extra+" from the chronology."));
  else if(missing&&s.evidence.preserved.some(p=>p.id===missing))tasks.push(control("Response console","timeline-append:"+missing,"Append preserved record "+missing+" to the chronology."));
  else if(!missing){const incorrect=c.timeline.findIndex((key,i)=>s.timeline[i]!==key);if(incorrect>=0)tasks.push(control("Response console","timeline-earlier:"+c.timeline[incorrect],"Move "+c.timeline[incorrect]+" earlier to restore chronological order."));}
  setting("Response console","endpoint","Isolated");setting("Response console","session","Revoked");
  if(id==="breach-047")setting("Response console","critical","Connected");
  else{setting("Response console","exfil","Deny");setting("Response console","backup","Allow");setting("Response console","exam","Running");}
  break;}
 case "ai-073":process("send",true);process("core",false);process("index",false);process("draft",false);setting("Policy console","grant","Deny");setting("Policy console","policy","Human review");setting("Policy console","queue","Quarantined");break;
 case "side-basic-connectivity":
  if(v===2){device("label-station");link("l4");evidence(["MV22"]);config("link","Enabled");config("queue","Running");config("visitor","Deny");}
  else{device("reception");link("r7");evidence(["MP2"]);config("port","Office");config("print","Running");config("visitor","Deny");}break;
 case "side-folder-permissions":evidence(["BA1","BA2"]);config("designer","Edit");config("reviewer","Read");config("finance","None");config("backup","Read");break;
 case "side-service-configuration":evidence(["JW1"]);process("storage",false);process("intake",false);process("audit",false);config("binding","Internal only");config("queue","Accepting");break;
 case "side-network-outage":
  if(v===2){device("primary-router");device("reserve-router");link("reserve-core");evidence(["RV21","RV23"]);config("outbound","Reserve");config("returnRoute","Reserve");config("booking","Running");config("public","Deny");}
  else{device("diagnostics");link("diagnostics-uplink");evidence(["RC2","RC3"]);config("uplink","Connected");config("archive","Allow");config("schedule","Allow");config("visitor","Deny");config("archiveService","Running");}break;
 case "side-app-dependency":
  if(v===2){evidence(["LV22"]);for(const key of ["identity-store","lookup","image-index","condition-report","access-audit"])process(key,false);config("lookupGrant","Inventory read");config("indexGrant","Image read");config("reportGrant","Reports write");}
  else{evidence(["LM2","LM3"]);process("export",true);for(const key of ["broker","catalogue","sync","audit"])process(key,false);config("export","Denied");config("catalogue","Catalogue read");config("archive","Archive write");}break;
 }
 if(tasks.length)return tasks;
 const complete=inspect(session).objectives.every(o=>o.achieved);
 if(!complete)return [control("Verify & file",s.verified?"review-checks":"verify",s.verified?"Review the unresolved objective checks; change the affected configuration before verifying again.":"Review the unresolved objective checks. Verify the current configuration.")];
 return [control("Verify & file",s.verified?"submit":"verify",s.verified?"All required checks are current. File the service report.":"Run current verification before filing.")];
}
export function patchTasks(mode:string|undefined,config:JobConfig,s:Progress):GuideTask[]{
 if(mode!=="developer"||s.submitted)return [];
 if(evaluate(config,s).complete)return [control("Security patching","patch-submit","All devices are verified. Submit the job.")];
 return config.devices.filter(d=>!secured(d,s)||!s.verified.includes(d.id)).map(d=>{
  const action=!s.inspected.includes(d.id)?"inspect":!secured(d,s)?"deploy":"verify";
  const release=d.patches.find(p=>p.id===d.required);
  return {app:"Security patching",kind:"patch",key:d.id,action,value:release?.id,text:action==="inspect"?"Inspect "+d.name+".":action==="deploy"?"Deploy approved "+release?.version+" on "+d.name+".":"Verify security on "+d.name+"."};
 });
}
