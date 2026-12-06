import type {NetworkTopology} from "./topology";
export type NetworkJobId="network-021"|"university-061";
export type NetworkSettings=Readonly<Record<string,string>>;
export type TrafficRule={key:string;label:string;source:string;destination:string;service:string;from:string;to:string;expected:"Allow"|"Deny"};
export const isNetworkJob=(id:string):id is NetworkJobId=>id==="network-021"||id==="university-061";
export const rulesFor=(id:NetworkJobId):readonly TrafficRule[]=>id==="network-021"?[
 {key:"guest",label:"Guest → inventory",source:"Guest network",destination:"Inventory server",service:"Inventory",from:"guest-laptop",to:"inventory",expected:"Deny"},
 {key:"staff",label:"Staff → inventory",source:"Staff workstation",destination:"Inventory server",service:"Inventory",from:"staff-pc",to:"inventory",expected:"Allow"},
 {key:"web",label:"Guest → public web",source:"Guest network",destination:"Internet",service:"Public web",from:"guest-laptop",to:"internet",expected:"Allow"}
]:[
 {key:"exfil",label:"Research share → external transfer",source:"Research share",destination:"External network",service:"External transfer",from:"inventory",to:"internet",expected:"Deny"},
 {key:"backup",label:"Research share → institutional backup",source:"Research share",destination:"Institutional backup",service:"Archive",from:"inventory",to:"backup",expected:"Allow"}
];
export function effectiveZone(id:NetworkJobId,p:NetworkSettings,deviceId:string,defaultZone:string){
 return id==="network-021"&&(deviceId==="guest-ap"||deviceId==="guest-laptop")?(p.vlan==="Guest VLAN"?"guest":"business"):defaultZone;
}
export function isolated(id:NetworkJobId,p:NetworkSettings,deviceId:string){
 return id==="university-061"&&deviceId==="staff-pc"&&p.endpoint==="Isolated";
}
export type Path={devices:string[];links:string[]};
export function findPath(t:NetworkTopology,from:string,to:string,excluded:readonly string[]=[]):Path|null{
 if(!t.devices.some(d=>d.id===from)||!t.devices.some(d=>d.id===to)||excluded.includes(from)||excluded.includes(to))return null;
 const queue:Path[]=[{devices:[from],links:[]}],seen=new Set([from]);
 for(let i=0;i<queue.length;i++){
  const path=queue[i],last=path.devices.at(-1)!;
  if(last===to)return path;
  for(const l of t.links){
   const next=l.from===last?l.to:l.to===last?l.from:null;
   if(next&&!seen.has(next)&&!excluded.includes(next)){seen.add(next);queue.push({devices:[...path.devices,next],links:[...path.links,l.id]});}
  }
 }
 return null;
}
export type ProbeOutcome="permitted"|"policy-denied"|"unavailable"|"isolated"|"service-stopped";
export const outcomeLabel=(outcome:ProbeOutcome)=>({"permitted":"Permitted","policy-denied":"Blocked by policy","unavailable":"Path unavailable","isolated":"Endpoint isolated","service-stopped":"Service stopped"}[outcome]);
export type Probe={outcome:ProbeOutcome;configuredAction:"Allow"|"Deny"|null;dependency:string;key:string;source:string;destination:string;service:string;allowed:boolean;expected:"Allow"|"Deny";reason:string;path:Path|null};
export function probesFor(id:NetworkJobId,t:NetworkTopology,p:NetworkSettings):Probe[]{
 const excluded=t.devices.filter(d=>isolated(id,p,d.id)).map(d=>d.id);
 const probe=(r:TrafficRule):Probe=>{
  const path=findPath(t,r.from,r.to,excluded);
  let allowed=false,reason="No connected path. Check device isolation and physical links.";
  let outcome:ProbeOutcome=excluded.includes(r.from)||excluded.includes(r.to)?"isolated":"unavailable";
  let dependency="Physical path and managed service rule";
  if(path){
   if(id==="network-021"&&r.key==="guest"&&p.vlan!=="Guest VLAN"){
    allowed=true;outcome="permitted";dependency="Effective access-port VLAN (boundary bypass)";reason="Guest access port is on the business VLAN. Same-segment traffic bypasses the guest boundary rule.";
   }else{
    allowed=p[r.key]==="Allow";outcome=allowed?"permitted":"policy-denied";
    if(id==="network-021"&&r.key==="guest")dependency="Effective access-port VLAN and guest boundary rule";
    reason=allowed?"Matching managed service rule permits this traffic.":"Matching managed service rule denies this traffic.";
   }
  }
  return {outcome,configuredAction:p[r.key]==="Allow"?"Allow":"Deny",dependency,key:r.key,source:r.source,destination:r.destination,service:r.service,allowed,expected:r.expected,reason,path};
 };
 const results=rulesFor(id).map(probe);
 if(id==="university-061"){
  const path=findPath(t,"guest-ap","guest-laptop",excluded),allowed=!!path&&p.exam==="Running";
  results.push({outcome:!path?"unavailable":allowed?"permitted":"service-stopped",configuredAction:null,dependency:"Teaching network path and exam application state",key:"exam",source:"Teaching access point",destination:"Exam platform",service:"Exams",allowed,expected:"Allow",path,reason:!path?"Teaching network has no connected path.":allowed?"Exam service is running and connected.":"Exam service is stopped; restore the service to recover availability."});
  const labPath=findPath(t,"business-switch","staff-pc",excluded);
  results.push({outcome:labPath?"permitted":excluded.includes("staff-pc")?"isolated":"unavailable",configuredAction:null,dependency:"Management interface and research network path",key:"endpoint",source:"Research switch",destination:"Lab administration console",service:"Management connectivity",allowed:!!labPath,expected:"Deny",path:labPath,reason:labPath?"The console is still connected to the research network.":excluded.includes("staff-pc")?"The console is isolated from the research network.":"No connected management path; inspect physical links."});
 }
 return results;
}
export function statusFor(id:NetworkJobId,t:NetworkTopology,p:NetworkSettings){
 return Object.fromEntries(t.devices.map(d=>[d.id,isolated(id,p,d.id)?"Isolated":id==="university-061"&&d.id==="guest-laptop"?p.exam==="Running"?"Service running":"Service stopped":"Connected"]));
}
