import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {cedarGroveTopology as topology} from "./fixture";
import {connectedLinks,initialTopologyState,inspectTopology,restoreTopologyState,validateTopology,type TopologyAction} from "./topology";
import {NetworkTopologyView} from "./NetworkTopologyView";

describe("fictional network topology",()=>{
 it("contains external, edge, guest and business zones and valid connected equipment",()=>{
  expect(validateTopology(topology)).toBe(topology);
  expect(topology.devices).toHaveLength(7);expect(topology.links).toHaveLength(6);
  expect(connectedLinks(topology,"gateway").map(l=>l.id)).toEqual(["wan","guest-uplink","business-uplink"]);
  expect(connectedLinks(topology,"missing")).toEqual([]);
 });
 it("rejects duplicate devices, unknown zones, invalid coordinates and broken links",()=>{
  expect(()=>validateTopology({...topology,devices:[...topology.devices,topology.devices[0]]})).toThrow();
  expect(()=>validateTopology({...topology,devices:[{...topology.devices[0],zoneId:"unknown"},...topology.devices.slice(1)]})).toThrow();
  expect(()=>validateTopology({...topology,devices:[{...topology.devices[0],x:NaN},...topology.devices.slice(1)]})).toThrow();
  expect(()=>validateTopology({...topology,links:[{...topology.links[0],to:"unknown"}]})).toThrow();
  expect(()=>validateTopology({...topology,links:[...topology.links,{...topology.links[0],id:"reverse",from:"gateway",to:"internet"}]})).toThrow();
 });
 it("tracks unique device and connection inspections without mutating initial state",()=>{
  const initial=initialTopologyState();let s=inspectTopology(topology,initial,{type:"inspect-device",id:"inventory"});
  expect(s.selection).toEqual({kind:"device",id:"inventory"});
  expect(inspectTopology(topology,s,{type:"inspect-device",id:"inventory"})).toBe(s);
  s=inspectTopology(topology,s,{type:"inspect-link",id:"inventory-link"});
  s=inspectTopology(topology,s,{type:"inspect-device",id:"inventory"});
  expect(s.inspectedDevices).toEqual(["inventory"]);expect(s.inspectedLinks).toEqual(["inventory-link"]);
  expect(initial).toEqual(initialTopologyState());
  expect(inspectTopology(topology,s,{type:"clear-selection"}).selection).toBeNull();
 });
 it("ignores unknown and invalid actions",()=>{
  const s=initialTopologyState();
  expect(inspectTopology(topology,s,{type:"inspect-device",id:"missing"})).toBe(s);
  expect(inspectTopology(topology,s,{type:"inspect-link",id:"inventory"})).toBe(s);
  expect(inspectTopology(topology,s,{type:"unknown"} as unknown as TopologyAction)).toBe(s);
 });
 it("replays deterministically and validates restored progress",()=>{
  const actions:TopologyAction[]=[{type:"inspect-device",id:"guest-laptop"},{type:"inspect-link",id:"guest-wireless"},{type:"clear-selection"}];
  const replay=()=>actions.reduce((s,a)=>inspectTopology(topology,s,a),initialTopologyState());
  expect(replay()).toEqual(replay());
  expect(restoreTopologyState(topology,JSON.parse(JSON.stringify(replay())))).toEqual(replay());
  expect(()=>restoreTopologyState(topology,{...replay(),inspectedDevices:["guest-laptop","guest-laptop"]})).toThrow();
  expect(()=>restoreTopologyState(topology,{...replay(),selection:{kind:"device",id:"inventory"}})).toThrow();
 });
 it("renders labeled device buttons, zones, connection inspection and selected state",()=>{
  const state=inspectTopology(topology,initialTopologyState(),{type:"inspect-device",id:"inventory"});
  const html=renderToStaticMarkup(createElement(NetworkTopologyView,{topology,state,onAction:()=>{}}));
  expect(html).toContain('aria-label="Inspect Inventory server"');expect(html).toContain("Business network");
  expect(html).toContain("aria-pressed=\"true\"");expect(html).toContain("Hosted services");
  expect(html).toContain("Guest wireless link");
 });
});
