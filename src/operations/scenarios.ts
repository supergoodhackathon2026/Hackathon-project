import {sideScenarios,sideJobFor,type ScenarioVersion} from "./side-jobs";
import { findJob } from "../jobs";
import { validateIdentityConfig, type IdentityConfig } from "../simulations/identity/model";
import { cedarGroveTopology } from "../simulations/network/fixture";
import { validateTopology, type NetworkTopology } from "../simulations/network/topology";
import type { SystemCatalog } from "../simulations/system-admin/model";
import type { EvidenceRecord } from "../simulations/incident-response/evidence";

export type Setting = {label:string; options:readonly string[]; initial:string; description:string};
const setting = (label:string,options:string[],initial:string,description:string):Setting => ({label,options,initial,description});
const mode = (label:string,initial:string,description:string) => setting(label,["Allow","Deny"],initial,description);
const link = (label:string,description:string) => setting(label,["Connected","Isolated"],"Connected",description);
const rules = {
  vlan:setting("Guest access port",["Business VLAN","Guest VLAN"],"Business VLAN","A port on the business VLAN bypasses the guest boundary."),
  guest:mode("Guest → inventory","Allow","Policy for inventory requests crossing the guest boundary."),
  staff:mode("Staff → inventory","Allow","Staff require access to the inventory service."),
  web:mode("Guest → public web","Allow","Visitors still need public connectivity."),
};
const breach = {
  endpoint:link("Remote export workstation","The export audit attributes the customer transfer to this workstation."),
  critical:link("Routing service","Dispatch depends on this service for delivery scheduling."),
  session:setting("Session HV-29",["Active","Revoked"],"Active","The account owner disputes this session."),
};
const campus = {
  endpoint:link("Lab administration console","C-77 was accepted on the lab management console."),
  exfil:mode("Research share → external transfer","Allow","Unapproved research transfers must be blocked."),
  backup:mode("Research share → institutional backup","Allow","Approved archive backups must continue."),
  exam:setting("Exam platform service",["Stopped","Running"],"Stopped","After emergency maintenance, the exam service needs a controlled restart."),
  session:setting("Session C-77",["Active","Revoked"],"Active","The support owner denies authorizing this session."),
};
const bot = {
  grant:mode("G-41 · external-send","Allow","The reviewer needs draft creation, never unrestricted external send."),
  policy:setting("External delivery policy",["Automatic","Human review"],"Automatic","External messages require an approved reviewer."),
  queue:setting("Unapproved outbound queue",["Released","Quarantined"],"Released","Isolate the pending items while preserving their audit receipts."),
};
const personal = {
  mfa:setting("Mailbox authentication",["Password only","Authenticator","Passkey"],"Password only","Keep the mailbox usable and require a second factor or passkey."),
  grant:setting("DocSort Demo",["Mail and contacts","Revoked"],"Mail and contacts","The client retired this application."),
  calendar:setting("Calendar Desk",["Calendar read","Full mailbox","Revoked"],"Calendar read","The approved scheduler only needs calendar read access."),
};
export interface Scenario {
  tools: string[]; brief:string; settings:Record<string,Setting>; hints:string[]; timeline:string[];
}
export const scenarios: Record<string,Scenario> = {
  ...sideScenarios,
  "nd-014":{tools:["Identity desk"],brief:"Northline Dispatch needs the remote planner session contained. Return the verified employee to work with secure credentials and approved recovery.",settings:{},timeline:[],hints:[
    "Compare allowed sign-ins with device ownership. A denied event issued no session.",
    "Rotate the exposed account credential. Existing sessions remain active until revoked.",
    "For Morgan, reset credentials, revoke the unfamiliar tablet, select the verified backup, and keep both managed sessions active. Verify before filing."
  ]},
  "network-021":{tools:["Network map","Firewall console"],brief:"Separate the guest wireless segment from Cedar Grove’s inventory service. Preserve staff inventory access and public web for visitors.",settings:rules,timeline:[],hints:[
    "Inspect the guest access point and its uplink. Check the effective connectivity tests.",
    "Separate the port first. A routed guest firewall rule cannot protect a flat business VLAN.",
    "Inspect the guest access point, assign Guest VLAN, deny guest-to-inventory, allow staff inventory and guest public web. Verify and file."
  ]},
  "personal-033":{tools:["Identity desk","Application grants"],brief:"Avery reports a lost device and an outdated recovery address in a follow-up to the security review. Secure the mailbox without locking out the owner or the calendar scheduler.",settings:personal,timeline:[],hints:[
    "Inspect the account owner notes, recovery destination and current grants.",
    "An approved calendar reader can stay; the unused mail and contacts grant can go.",
    "Revoke the lost tablet session, keep the managed laptop, switch to verified backup, choose Passkey or Authenticator, revoke DocSort and keep Calendar read. Verify and file."
  ]},
  "breach-047":{tools:["Evidence vault","Response console"],brief:"Preserve the sign-in and completed customer export records. Build their chronology and contain the remote workstation and session without interrupting dispatch.",settings:breach,timeline:["I3","D2"],hints:[
    "Distinguish completed transfers from denied attempts; inspect timestamps and session IDs.",
    "Collect and preserve the matching identity and transfer records before building the timeline.",
    "Preserve I3 and D2 and add them in that order. Isolate the remote export workstation, revoke HV-29 and leave Routing connected. Verify and file."
  ]},
  "university-061":{tools:["Network map","Evidence vault","Response console"],brief:"Following emergency maintenance, the previously healthy exam service is stopped. The campus needs research transfer containment and exam service restoration. Trace C-77 without disrupting institutional backups.",settings:campus,timeline:["U03","U06","U08"],hints:[
    "Compare backup and teaching activity to the unmanaged support session.",
    "Correlate session issue, administrative access and completed transfer. Preserve all three.",
    "Inspect the lab console. Preserve U03, U06 and U08 and add them in time order. Isolate lab administration, revoke C-77, deny external transfers, allow backup and start exams. Verify and file."
  ]},
  "ai-073":{tools:["Process manager","Policy console"],brief:"A deterministic review worker is sending without approval. Pause delivery, quarantine pending items and restore the human-review policy. Keep internal indexing and draft creation running.",settings:bot,timeline:[],hints:[
    "Read the approved R-16 policy and compare it with the currently running delivery process.",
    "Pausing the shared runtime takes legitimate indexing and drafts offline as well.",
    "Suspend the outbound worker only, deny G-41, quarantine the queue, set Human review, and leave the scheduler, indexer and draft worker running. Verify and file."
  ]},
};
export const scenarioFor=(id:string,version:ScenarioVersion=1):Scenario=>sideJobFor(id,version)??scenarios[id];
export function identityConfig(id:string,version:ScenarioVersion=1):IdentityConfig {
  const side=sideJobFor(id,version);if(side?.identity)return side.identity;
  const privateMail=id==="personal-033";
  const name=privateMail?"Avery / Personal mail":"Morgan Vale / Route planning";
  const user=privateMail?"Avery":"Morgan";
  const session=privateMail?"Lost tablet":"Unfamiliar tablet";
  return validateIdentityConfig({id,title:privateMail?"Personal account review":"Northline authentication desk",
    briefing:scenarioFor(id,version).brief,
    accounts:[{id:"owner",label:name,role:privateMail?"Mailbox owner":"Planner",notes:user+" confirms the managed laptop and backup mailbox, and disputes the tablet session.",
      recoveryOptions:[{id:"unknown",label:"Unverified mailbox",ownerApproved:false},{id:"backup",label:"Verified backup mailbox",ownerApproved:true}],
      initial:{enabled:true,credentialExposed:!privateMail,mfa:"off",recoveryId:"unknown"}},
      {id:"support",label:"Support desk",role:"Support",notes:"Owner confirms the help desk workstation. No reported exposure.",
      recoveryOptions:[{id:"backup",label:"Verified backup mailbox",ownerApproved:true}],initial:{enabled:true,credentialExposed:false,mfa:"passkey",recoveryId:"backup"}}],
    sessions:[{id:"owner-laptop",accountId:"owner",device:"Managed laptop",location:"Office",started:"08:01",initialActive:true,ownerApproved:true},
      {id:"tablet",accountId:"owner",device:session,location:"Remote",started:"02:14",initialActive:true,ownerApproved:false},
      {id:"desk",accountId:"support",device:"Help desk workstation",location:"Office",started:"08:05",initialActive:true,ownerApproved:true}],
    logs:[{id:"denied",time:"02:07",accountId:"support",device:"Expired client",outcome:"denied",detail:"No session issued."},
      {id:"remote",time:"02:14",accountId:"owner",device:session,outcome:"allowed",sessionId:"tablet",detail:privateMail?"Follow-up: lost tablet remains signed in.":"Session NX-41 issued. Morgan denies authorizing the remote sign-in."},
      {id:"office",time:"08:01",accountId:"owner",device:"Managed laptop",outcome:"allowed",sessionId:"owner-laptop",detail:"Verified owner device."}]});
}
export const automationCatalog:SystemCatalog={
  software:[{id:"review",name:"Review service",version:"R-17",publisher:"Client IT",purpose:"Prepare drafts and route them for approval."}],
  processes:[["core","Shared scheduler"],["index","Internal indexer"],["draft","Draft worker"],["send","Outbound worker"]].map(([id,name])=>({
    id,name,softwareId:"review",owner:id==="send"?"bot-review":"client-ops",description:id==="send"?"Queued external deliveries under grant G-41.":"Approved internal service.",requires:id==="core"?[]:["core"]}))
};
export const systemCatalogFor=(id:string,version:ScenarioVersion=1):SystemCatalog=>sideJobFor(id,version)?.systemCatalog??automationCatalog;
export function topologyFor(id:string,version:ScenarioVersion=1):NetworkTopology {
  const side=sideJobFor(id,version);if(side?.topology)return side.topology;
  if(id==="network-021")return cedarGroveTopology;
  const names:Record<string,string>={inventory:"Research share","staff-pc":"Lab administration console","guest-laptop":"Exam platform","guest-ap":"Teaching access point","business-switch":"Research switch"};
  return validateTopology({...cedarGroveTopology,id:"campus",title:"Campus service topology",
    zones:cedarGroveTopology.zones.map(z=>({...z,label:z.id==="guest"?"Teaching network":z.id==="business"?"Research network":z.label,description:z.id==="guest"?"Teaching and exam services.":z.id==="business"?"Research nodes and institutional backup.":z.description})),
    devices:[...cedarGroveTopology.devices.map(d=>({...d,label:names[d.id]??d.label,description:names[d.id]??d.label,services:[]})),
      {id:"backup",label:"Institutional backup",kind:"server",zoneId:"business",x:88,y:43,description:"Approved internal backup destination.",services:["Archive"]}],
    links:[...cedarGroveTopology.links.map(l=>({...l,label:({"guest-uplink":"Teaching uplink","business-uplink":"Research uplink","inventory-link":"Share access link","staff-link":"Administration access link","guest-wireless":"Teaching access link"} as Record<string,string>)[l.id]??l.label,description:"Simulated campus service link."})),{id:"archive",from:"business-switch",to:"backup",label:"Backup path",description:"Approved archive access."}]});
}
export function evidenceFor(id:string,version:ScenarioVersion=1):EvidenceRecord[] {
  const side=sideJobFor(id,version);if(side)return side.records;
  const j=findJob(id);
  if(j?.kind!=="investigation")return [];
  const records:EvidenceRecord[]=j.records.map(r=>({id:r.id,title:r.title,kind:"log",time:r.time,source:r.source,detail:r.detail}));
  const transfer=records.find(r=>r.id==="D2"||r.id==="U08");
  if(transfer)records.push({...transfer,id:transfer.id+"-receipt",kind:"file",title:"Transfer receipt",path:"/case/receipts/transfer.txt",metadata:{sourceRecord:transfer.id,category:"Completed transfer"}});
  return records;
}
