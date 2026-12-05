/** Pure fictional network inventory. No sockets, HTTP requests, or host operations. */
export type DeviceKind = "workstation" | "server" | "switch" | "firewall" | "internet" | "access-point";
export interface NetworkZone { id: string; label: string; description: string }
export interface NetworkDevice {
  id: string; label: string; kind: DeviceKind; zoneId: string;
  description: string; services: readonly string[];
  /** Normalized map coordinates in a 100 by 100 view box. */
  x: number; y: number;
}
export interface NetworkLink { id: string; from: string; to: string; label: string; description: string }
export interface NetworkTopology {
  id: string; title: string; zones: readonly NetworkZone[];
  devices: readonly NetworkDevice[]; links: readonly NetworkLink[];
}
export type TopologySelection = {kind:"device"|"link";id:string} | null;
export interface TopologyState {
  selection: TopologySelection;
  inspectedDevices: readonly string[];
  inspectedLinks: readonly string[];
}
export type TopologyAction = {type:"inspect-device"|"inspect-link";id:string} | {type:"clear-selection"};
const deviceKinds: readonly DeviceKind[] = ["workstation","server","switch","firewall","internet","access-point"];
const validId = (v:unknown):v is string => typeof v==="string" && /^[a-z0-9][a-z0-9-]*$/.test(v);
const nonempty = (v:unknown):v is string => typeof v==="string" && v.trim().length>0;
const unique = (ids:readonly string[]) => new Set(ids).size===ids.length;
export function validateTopology(t:NetworkTopology): NetworkTopology {
  if(!validId(t.id)||!nonempty(t.title)||!t.zones.length||!t.devices.length)throw Error("Invalid topology metadata");
  for(const z of t.zones)if(!validId(z.id)||!nonempty(z.label)||!nonempty(z.description))throw Error("Invalid network zone");
  if(!unique(t.zones.map(z=>z.id)))throw Error("Duplicate zone ID");
  const zones=new Set(t.zones.map(z=>z.id));
  const devices=new Set<string>();
  for(const d of t.devices){
    if(!validId(d.id)||devices.has(d.id)||!nonempty(d.label)||!deviceKinds.includes(d.kind)||!zones.has(d.zoneId)||
      !nonempty(d.description)||!d.services.every(nonempty)||!unique(d.services)||
      !Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<8||d.x>92||d.y<8||d.y>92)throw Error("Invalid network device: "+d.id);
    devices.add(d.id);
  }
  const pairs=new Set<string>(),links=new Set<string>();
  for(const l of t.links){
    const pair=[l.from,l.to].sort().join("/");
    if(!validId(l.id)||links.has(l.id)||pairs.has(pair)||l.from===l.to||!devices.has(l.from)||!devices.has(l.to)||
       !nonempty(l.label)||!nonempty(l.description))throw Error("Invalid network link: "+l.id);
    pairs.add(pair);links.add(l.id);
  }
  return t;
}
export function initialTopologyState():TopologyState{return {selection:null,inspectedDevices:[],inspectedLinks:[]}}
/** Only the supplied inventory may be inspected; invalid and duplicate actions are no-ops. */
export function inspectTopology(t:NetworkTopology,s:TopologyState,a:TopologyAction):TopologyState {
  if(!a||typeof a!=="object")return s;
  if(a.type==="clear-selection")return s.selection===null?s:{...s,selection:null};
  if(a.type==="inspect-device"&&t.devices.some(d=>d.id===a.id)){
    if(s.selection?.kind==="device"&&s.selection.id===a.id)return s;
    return {...s,selection:{kind:"device",id:a.id},inspectedDevices:s.inspectedDevices.includes(a.id)?s.inspectedDevices:[...s.inspectedDevices,a.id]};
  }
  if(a.type==="inspect-link"&&t.links.some(l=>l.id===a.id)){
    if(s.selection?.kind==="link"&&s.selection.id===a.id)return s;
    return {...s,selection:{kind:"link",id:a.id},inspectedLinks:s.inspectedLinks.includes(a.id)?s.inspectedLinks:[...s.inspectedLinks,a.id]};
  }
  return s;
}
/** Restore validated UI progress. RD3 may instead replay the actions in the shared journal. */
export function restoreTopologyState(t:NetworkTopology,value:unknown):TopologyState {
  if(!value||typeof value!=="object")throw Error("Invalid topology progress");
  const s=value as TopologyState;
  const validList=(list:unknown,ids:readonly string[]):list is string[]=>Array.isArray(list)&&list.every(id=>typeof id==="string"&&ids.includes(id))&&unique(list);
  if(!validList(s.inspectedDevices,t.devices.map(d=>d.id))||!validList(s.inspectedLinks,t.links.map(l=>l.id)))throw Error("Invalid inspection history");
  if(s.selection!==null&&(!s.selection||!(
    (s.selection.kind==="device"&&s.inspectedDevices.includes(s.selection.id))||
    (s.selection.kind==="link"&&s.inspectedLinks.includes(s.selection.id)))))throw Error("Invalid inspection selection");
  return {selection:s.selection===null?null:{kind:s.selection.kind,id:s.selection.id},inspectedDevices:[...s.inspectedDevices],inspectedLinks:[...s.inspectedLinks]};
}
export function connectedLinks(t:NetworkTopology,deviceId:string):readonly NetworkLink[]{
  return t.links.filter(l=>l.from===deviceId||l.to===deviceId);
}
