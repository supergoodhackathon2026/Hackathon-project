import {useId} from "react";
import {connectedLinks,type NetworkTopology,type TopologyState,type TopologyAction,type DeviceKind} from "./topology";
import "./network.css";

const symbols:Record<DeviceKind,string>={internet:"◎",firewall:"▤",switch:"⇄","access-point":"◉",workstation:"▣",server:"▥"};
const kinds:Record<DeviceKind,string>={internet:"External network",firewall:"Firewall",switch:"Switch","access-point":"Access point",workstation:"Workstation",server:"Server"};

export interface NetworkTopologyProps {
  topology:NetworkTopology;
  state:TopologyState;
  onAction:(action:TopologyAction)=>void;
  /** Optional runtime status supplied by a future controlled firewall/job model. */
  deviceStatus?:Readonly<Record<string,string>>;
}
export function NetworkTopologyView({topology,state,onAction,deviceStatus}:NetworkTopologyProps){
  const heading=useId();
  const devices=new Map(topology.devices.map(d=>[d.id,d]));
  const selectedDevice=state.selection?.kind==="device"?devices.get(state.selection.id):undefined;
  const selectedLink=state.selection?.kind==="link"?topology.links.find(l=>l.id===state.selection?.id):undefined;
  const zoneFor=(id:string)=>topology.zones.find(z=>z.id===id)?.label??id;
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
          <div className="ns-map">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="ns-lines" aria-hidden="true">
              {topology.links.map(l=>{const from=devices.get(l.from)!,to=devices.get(l.to)!;
                return <line key={l.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={activeLink(l.id,l.from,l.to)?"ns-line ns-line-active":"ns-line"}/>;
              })}
            </svg>
            {topology.devices.map(d=><button key={d.id} type="button" className="ns-node"
              style={{left:d.x+"%",top:d.y+"%"}} aria-pressed={selectedDevice?.id===d.id}
              aria-label={"Inspect "+d.label} onClick={()=>selectDevice(d.id)}>
              <span className="ns-symbol" aria-hidden="true">{symbols[d.kind]}</span>
              <strong>{d.label}</strong><small>{zoneFor(d.zoneId)}</small>
              {state.inspectedDevices.includes(d.id)&&<small className="ns-seen">Inspected</small>}
              {deviceStatus?.[d.id]&&<small>{deviceStatus[d.id]}</small>}
            </button>)}
          </div>
        </div>
        <section className="ns-zones" aria-label="Network zones">
          {topology.zones.map(z=><div key={z.id}><strong>{z.label}</strong><small>{z.description}</small></div>)}
        </section>
      </section>
      <section className="ns-inspector" aria-label="Network inspector">
        <h3>Inspector</h3>
        {!selectedDevice&&!selectedLink&&<p>Select equipment or a connection to inspect its details.</p>}
        {selectedDevice&&<>
          <h4>{selectedDevice.label}</h4><p>{kinds[selectedDevice.kind]} · {zoneFor(selectedDevice.zoneId)}</p>
          <p>{selectedDevice.description}</p>
          <h4>Hosted services</h4>
          {selectedDevice.services.length?<ul>{selectedDevice.services.map(service=><li key={service}>{service}</li>)}</ul>:<p>No service advertised in this inventory.</p>}
          <h4>Direct connections</h4>
          <ul className="ns-inspector-links">{connectedLinks(topology,selectedDevice.id).map(l=><li key={l.id}><button type="button" onClick={()=>selectLink(l.id)}>{l.label}</button></li>)}</ul>
          {deviceStatus?.[selectedDevice.id]&&<p>Status: {deviceStatus[selectedDevice.id]}</p>}
        </>}
        {selectedLink&&<>
          <h4>{selectedLink.label}</h4>
          <p>{selectedLink.description}</p>
          <p>Physical connection between:</p>
          <div className="ns-inspector-links">
            {[selectedLink.from,selectedLink.to].map(id=><button key={id} type="button" onClick={()=>selectDevice(id)}>{devices.get(id)?.label}</button>)}
          </div>
          <p className="ns-note">A connection on this map does not prove that every service is reachable. Firewall and service checks are separate.</p>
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
