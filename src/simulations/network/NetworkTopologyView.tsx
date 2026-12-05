import {useId,useState,type ReactNode} from "react";
import {connectedLinks,type NetworkTopology,type TopologyState,type TopologyAction,type DeviceKind} from "./topology";
import type {Probe} from "./connectivity";
import "./network.css";

function DeviceIcon({kind}:{kind:DeviceKind}){
 return <svg viewBox="0 0 32 24" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
 {kind==="workstation"?<><rect x="3" y="2" width="26" height="15" rx="2"/><path d="M16 17v4m-6 0h12"/></>:kind==="server"?<><rect x="5" y="1" width="22" height="10" rx="2"/><rect x="5" y="13" width="22" height="10" rx="2"/><path d="M9 6h9M9 18h9"/><circle cx="23" cy="6" r="1"/><circle cx="23" cy="18" r="1"/></>:kind==="switch"?<><rect x="2" y="6" width="28" height="13" rx="2"/>{[7,13,19,25].map(x=><rect key={x} x={x-2} y="10" width="4" height="4"/>)}</>:kind==="access-point"?<><path d="M5 9a16 16 0 0 1 22 0M9 13a10 10 0 0 1 14 0m-10 4a4 4 0 0 1 6 0"/><circle cx="16" cy="21" r="1"/></>:kind==="firewall"?<><rect x="3" y="2" width="26" height="20" rx="2"/><path d="M3 8h26M3 15h26M11 2v6m10 0v7m-10 0v7"/></>:<><ellipse cx="16" cy="12" rx="11" ry="11"/><ellipse cx="16" cy="12" rx="5" ry="11"/><path d="M5 12h22"/></>}
 </svg>
}
const kinds:Record<DeviceKind,string>={internet:"External network",firewall:"Firewall",switch:"Switch","access-point":"Access point",workstation:"Workstation",server:"Server"};

export interface NetworkTopologyProps {
  topology:NetworkTopology;
  state:TopologyState;
  onAction:(action:TopologyAction)=>void;
  /** Optional runtime status supplied by a future controlled firewall/job model. */
  deviceStatus?:Readonly<Record<string,string>>;
  effectiveZones?:Readonly<Record<string,string>>;
  isolatedDevices?:readonly string[];
  inspectorActions?:(id:string)=>ReactNode;
  traffic?:readonly Probe[];
}
export function NetworkTopologyView({topology,state,onAction,deviceStatus,effectiveZones,isolatedDevices=[],inspectorActions,traffic=[]}:NetworkTopologyProps){
  const heading=useId();
  const [probeKey,setProbeKey]=useState<string|null>(null);
  const probe=traffic.find(p=>p.key===probeKey);
  const devices=new Map(topology.devices.map(d=>[d.id,d]));
  const selectedDevice=state.selection?.kind==="device"?devices.get(state.selection.id):undefined;
  const selectedLink=state.selection?.kind==="link"?topology.links.find(l=>l.id===state.selection?.id):undefined;
  const zoneFor=(id:string)=>topology.zones.find(z=>z.id===id)?.label??id;
  const actualZone=(d:{id:string;zoneId:string})=>effectiveZones?.[d.id]??d.zoneId;
  const activeLink=(id:string,from:string,to:string)=>selectedLink?.id===id||selectedDevice?.id===from||selectedDevice?.id===to;
  const selectDevice=(id:string)=>onAction({type:"inspect-device",id});
  const selectLink=(id:string)=>onAction({type:"inspect-link",id});
  return <section className="ns-topology" aria-labelledby={heading}>
    <header><h2 id={heading}>{topology.title}</h2>
      <p>Inspect the fictional equipment and its connections. All actions are local simulations.</p>
      <p className="ns-count" role="status">Inspected devices: {state.inspectedDevices.length}/{topology.devices.length} · Connections: {state.inspectedLinks.length}/{topology.links.length}</p>
    </header>
    <div className="ns-layout">
      <section aria-label="Network map" className="ns-map-region">
        <p className="ns-note">Select a device on the map, or a connection below. On narrow screens, scroll the map horizontally.</p>
        <div className="ns-map-scroll" tabIndex={0} aria-label="Scrollable graphical network topology">
          <div className="ns-map" data-campus={topology.id==="campus"}>
            <div className="ns-segment ns-segment-left"><span>{zoneFor("guest")}</span></div><div className="ns-segment ns-segment-right"><span>{zoneFor("business")}</span></div>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="ns-lines" aria-hidden="true">
              {topology.links.map(l=>{const from=devices.get(l.from)!,to=devices.get(l.to)!;
                return <line key={l.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={"ns-line"+(activeLink(l.id,l.from,l.to)?" ns-line-active":"")+(probe?.path?.links.includes(l.id)?probe.allowed?" ns-line-permitted":" ns-line-blocked":"")+(isolatedDevices.includes(l.from)||isolatedDevices.includes(l.to)?" ns-line-isolated":"")}/>;
              })}
            </svg>
            {topology.devices.map(d=><button key={d.id} type="button" className="ns-node" data-kind={d.kind} data-isolated={isolatedDevices.includes(d.id)} data-zone={actualZone(d)}
              style={{left:d.x+"%",top:d.y+"%"}} aria-pressed={selectedDevice?.id===d.id}
              aria-label={"Inspect "+d.label} onClick={()=>selectDevice(d.id)}>
              <span className="ns-symbol" aria-hidden="true"><DeviceIcon kind={d.kind}/></span>
              <strong>{d.label}</strong><small>{zoneFor(actualZone(d))}</small>
              {state.inspectedDevices.includes(d.id)&&<small className="ns-seen">Inspected</small>}
              {deviceStatus?.[d.id]&&<small>{deviceStatus[d.id]}</small>}
            </button>)}
          </div>
        </div>
        {traffic.length>0&&<section className="ns-traffic" aria-label="Traffic path overlay"><h3>Service paths</h3><p className="ns-note">Choose a fictional probe to highlight its physical route. A blocked route is not proof of a delivered packet.</p><div className="ns-traffic-buttons">{traffic.map(p=><button key={p.key} type="button" aria-pressed={probeKey===p.key} onClick={()=>setProbeKey(k=>k===p.key?null:p.key)}>{p.service} · {p.source}<small data-allowed={p.allowed}>{p.allowed?"Permitted":"Blocked"}</small></button>)}</div>{probe&&<p role="status">{probe.source} → {probe.destination}: {probe.reason}</p>}</section>}
        <p className="ns-note ns-legend"><span>━ Connected link</span><span>┄ Isolated link</span>{probe&&<span>{probe.allowed?"Green · permitted path":"Orange · blocked path"}</span>}<span>Effective segment shown on each device; positions represent physical wiring.</span></p>
        <section className="ns-zones" aria-label="Network zones">
          {topology.zones.map(z=><div key={z.id}><strong>{z.label}</strong><small>{z.description}</small></div>)}
        </section>
      </section>
      <section className="ns-inspector" aria-label="Network inspector">
        <h3>Inspector</h3>
        {!selectedDevice&&!selectedLink&&<p>Select equipment or a connection to inspect its details.</p>}
        {selectedDevice&&<>
          <h4>{selectedDevice.label}</h4><p>{kinds[selectedDevice.kind]} · {zoneFor(actualZone(selectedDevice))}</p>
          <p>{selectedDevice.description}</p>
          <h4>Hosted services</h4>
          {selectedDevice.services.length?<ul>{selectedDevice.services.map(service=><li key={service}>{service}</li>)}</ul>:<p>No service advertised in this inventory.</p>}
          <h4>Direct connections</h4>
          <ul className="ns-inspector-links">{connectedLinks(topology,selectedDevice.id).map(l=><li key={l.id}><button type="button" onClick={()=>selectLink(l.id)}>{l.label}</button></li>)}</ul>
          {deviceStatus?.[selectedDevice.id]&&<p>Status: {deviceStatus[selectedDevice.id]}</p>}
          {inspectorActions?.(selectedDevice.id)}
        </>}
        {selectedLink&&<>
          <h4>{selectedLink.label}</h4>
          <p>{selectedLink.description}</p>
          <p>Physical connection between:</p>
          <div className="ns-inspector-links">
            {[selectedLink.from,selectedLink.to].map(id=><button key={id} type="button" onClick={()=>selectDevice(id)}>{devices.get(id)?.label}</button>)}
          </div>
          <p className="ns-note">Physical links are shown in solid lines. Dashed red links are disconnected by isolation. Service access depends on the managed rules.</p>
        </>}
        {state.selection&&<button type="button" onClick={()=>onAction({type:"clear-selection"})}>Clear selection</button>}
      </section>
    </div>
    <section aria-label="Connection inventory"><h3>Connections</h3>
      <ul className="ns-connections">{topology.links.map(l=><li key={l.id}><button type="button" aria-pressed={selectedLink?.id===l.id} onClick={()=>selectLink(l.id)}>
        <strong>{l.label}</strong><small>{devices.get(l.from)?.label} ↔ {devices.get(l.to)?.label}</small>
        {state.inspectedLinks.includes(l.id)&&<small className="ns-seen">Inspected</small>}
      </button></li>)}</ul>
    </section>
  </section>
}
