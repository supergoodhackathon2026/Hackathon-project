import {describe,it,expect} from "vitest";
import {begin,perform,inspect,objectiveVerification,type Operation} from "../../operations/runtime";
import {topologyFor} from "../../operations/scenarios";
import {effectiveZone,findPath,probesFor,isolated,type NetworkJobId} from "./connectivity";
const job2="network-021",job6="university-061";
function setup(id:NetworkJobId){let s=begin(id,1);const events:Operation[]=[];
 return {get session(){return s},events,edit(op:Operation){const n=perform(s,op);expect(n).not.toBe(s);s=n;events.push(op)},set(key:string,value:string){this.edit({tool:"settings",key,value})},probe(key:string){return probesFor(id,topologyFor(id),s.state.settings).find(p=>p.key===key)!}};
}
describe("network administration projection",()=>{
 it("shows a flat VLAN bypass, then correct segmentation and legitimate traffic",()=>{
  const a=setup(job2);a.set("guest","Deny");expect(a.probe("guest").allowed).toBe(true);expect(a.probe("guest").reason).toContain("bypasses");
  expect(effectiveZone(job2,a.session.state.settings,"guest-laptop","guest")).toBe("business");
  a.set("vlan","Guest VLAN");expect(a.probe("guest").allowed).toBe(false);expect(a.probe("guest").path?.devices).toContain("gateway");
  expect(a.probe("staff").allowed).toBe(true);expect(a.probe("web").allowed).toBe(true);
  a.edit({tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}});a.edit({tool:"verify"});expect(inspect(a.session).score).toBe(100);
  a.set("staff","Deny");expect(a.probe("staff").allowed).toBe(false);
  expect(objectiveVerification(a.session).find(o=>o.title==="Guest inventory probe blocked")?.status).toBe("verified");
  expect(objectiveVerification(a.session).find(o=>o.title==="Staff inventory probe delivered")?.status).toBe("invalidated");
  a.set("staff","Allow");a.edit({tool:"verify"});expect(inspect(a.session).score).toBe(100);
  expect(a.events.reduce(perform,begin(job2,1))).toEqual(a.session);
 });
 it("derives disconnected paths and campus service consequences from actual settings",()=>{
  const a=setup(job6);expect(a.probe("endpoint").allowed).toBe(true);expect(a.probe("exam").allowed).toBe(false);
  a.set("endpoint","Isolated");expect(isolated(job6,a.session.state.settings,"staff-pc")).toBe(true);expect(a.probe("endpoint").path).toBeNull();
  expect(a.probe("backup").allowed).toBe(true);a.set("backup","Deny");expect(a.probe("backup").allowed).toBe(false);
  a.set("backup","Allow");a.set("exfil","Deny");a.set("exam","Running");
  expect(a.probe("backup").allowed).toBe(true);expect(a.probe("exfil").allowed).toBe(false);expect(a.probe("exam").allowed).toBe(true);
  a.set("endpoint","Connected");expect(a.probe("endpoint").allowed).toBe(true);a.set("endpoint","Isolated");
  expect(a.events.reduce(perform,begin(job6,1))).toEqual(a.session);
 });
 it("does not invent a path through missing links or isolated intermediate equipment",()=>{
  const t=topologyFor(job2);
  expect(findPath(t,"guest-laptop","internet",["gateway"])).toBeNull();
  expect(findPath({...t,links:t.links.filter(l=>l.id!=="guest-uplink")},"guest-laptop","inventory")).toBeNull();
  expect(findPath(t,"staff-pc","inventory")?.devices).toEqual(["staff-pc","business-switch","inventory"]);
 });
});
