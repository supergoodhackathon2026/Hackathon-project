import {basicConnectivity} from "./basic-connectivity";
import {check,setting,log,preserved,inspected,type SideJob} from "./types";
import {validateTopology} from "../../simulations/network/topology";
import {findPath,type Probe} from "../../simulations/network/connectivity";

// Candidate scenarioVersion 2 ONLY. The existing scenarioVersion 1 registry is unchanged.
const topology=validateTopology({id:"maple-label-workshop-v2",title:"Maple Print label workshop",zones:[
{id:"production",label:"Production LAN",description:"Private label production equipment."},{id:"guest",label:"Visitor LAN",description:"Separate public access."}],
devices:[
{id:"label-station",label:"Label workstation",kind:"workstation",zoneId:"production",description:"Label layout application; wired connection to the bench switch.",services:[],x:14,y:28},
{id:"bench-switch",label:"Bench switch",kind:"switch",zoneId:"production",description:"Port L4 connects the label workstation.",services:[],x:45,y:28},
{id:"label-printer",label:"Label printer",kind:"server",zoneId:"production",description:"Shared label queue; remains usable by the packing desk.",services:["Label queue"],x:83,y:28},
{id:"packing-desk",label:"Packing desk",kind:"workstation",zoneId:"production",description:"Second authorized printer client.",services:[],x:45,y:65},
{id:"guest-router",label:"Visitor router",kind:"firewall",zoneId:"guest",description:"Separate visitor network boundary.",services:[],x:83,y:65},
{id:"guest-kiosk",label:"Visitor kiosk",kind:"workstation",zoneId:"guest",description:"Not authorized to use label printing.",services:[],x:83,y:88}],
links:[
{id:"l4",from:"label-station",to:"bench-switch",label:"L4 access link",description:"Wired workstation interface; check administrative link state."},
{id:"queue-link",from:"bench-switch",to:"label-printer",label:"Printer uplink",description:"Shared queue path."},
{id:"packing-link",from:"packing-desk",to:"bench-switch",label:"Packing uplink",description:"Existing working station path."},
{id:"boundary",from:"bench-switch",to:"guest-router",label:"Visitor boundary",description:"Managed boundary, not a workstation link."},
{id:"kiosk-link",from:"guest-router",to:"guest-kiosk",label:"Visitor access",description:"Public kiosk link."}]});
function probes(s:Parameters<SideJob["checks"]>[0]):Probe[]{
 const p=s.settings,excluded=p.link==="Disabled"?["label-station"]:[];
 return ([["label","label-station","Allow"],["packing","packing-desk","Allow"],["visitor","guest-kiosk","Deny"]] as const).map(([key,from,expected])=>{
 const path=findPath(topology,from,"label-printer",excluded),allowed=!!path&&p.queue==="Running"&&(key!=="visitor"||p.visitor==="Allow");
 return {key,source:topology.devices.find(d=>d.id===from)!.label,destination:"Label printer",service:"Label queue",allowed,expected,configuredAction:key==="visitor"?p.visitor as "Allow"|"Deny":null,dependency:"Wired interface, running queue and visitor rule",outcome:allowed?"permitted":!path?"unavailable":p.queue!=="Running"?"service-stopped":"policy-denied",reason:allowed?"Request reaches the label queue.":!path?"The workstation has no enabled wired path.":p.queue!=="Running"?"The shared queue is stopped.":"The visitor boundary denies access.",path};
 });
}
export const basicConnectivityV2:SideJob={...basicConnectivity,
 brief:"The label workstation lost its wired connection after bench maintenance; the packing desk still prints.",
 ticket:{briefing:"The label workstation cannot submit labels after bench maintenance. The packing desk continues printing.",requirements:["Restore the affected wired workstation without interrupting the shared label queue."],constraints:["Keep packing access available and visitor access restricted."],objectives:["Compare the link inventory and maintenance closeout with connectivity diagnostics."]},
 topology,settings:{link:setting("L4 administrative link",["Enabled","Disabled"],"Disabled","Wired access interface for the label workstation."),queue:setting("Label queue service",["Running","Stopped"],"Running","Shared queue used by both production desks."),visitor:setting("Visitor → label queue",["Allow","Deny"],"Deny","Public boundary access policy.")},
 records:[log("MV21","08:11","Service ticket","Label requests time out","The label workstation has no link indication; packing desk label requests succeed."),log("MV22","08:15","Maintenance closeout","Bench maintenance complete","L4 was administratively disabled while the bench was serviced. Maintenance is complete and the workstation may reconnect."),log("MV23","08:18","Queue monitor","Packing desk request","Packing desk submitted a label successfully. Visitor access is not authorized.")],
 documentation:[{title:"Link versus application failure",text:"A disabled workstation interface can prevent any request from reaching a healthy shared service. Compare a failing client with a working client."},{title:"Business continuity",text:"Restore only the affected path, then test both authorized clients and the restricted visitor boundary."}],
 hints:["Compare the two workstations' symptoms.","Inspect the workstation and its wired link, then compare the maintenance closeout with current link state.","Enable L4, keep Label queue Running and visitor access Deny."],
 checks:s=>{const q=probes(s);return [check("inspect-link","Label workstation and access link inspected",inspected(s,"label-station")&&s.network.inspectedLinks.includes("l4"),false,inspected(s,"label-station"),s.network.inspectedLinks.includes("l4")),check("maintenance","Maintenance closeout preserved",preserved(s,"MV22"),false,preserved(s,"MV22")),check("label-access","Label workstation can print",q[0].allowed,true,s.settings.link,s.settings.queue),check("packing-access","Packing desk can print",q[1].allowed,true,s.settings.queue),check("visitor-boundary","Visitor printing restricted",s.settings.visitor==="Deny",true,s.settings.visitor)]},probes,
 assistantTasks:[{id:"inspect-label-station",employeeIds:["kit","dev"],label:"Inspect label workstation",action:{tool:"Network map",action:{type:"inspect-device",id:"label-station"}}},{id:"collect-bench-closeout",employeeIds:["kit","dev"],label:"Collect bench maintenance closeout",action:{tool:"Evidence vault",action:{type:"collect",id:"MV22"}}}],
 lessons:["A failed wired link differs from a segmentation error.","A working comparison client helps isolate a shared-service failure."],
 concepts:["connectivity verification","troubleshooting","availability"]
};
