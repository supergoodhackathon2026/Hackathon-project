import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {begin,perform,inspect,objectiveVerification} from "../../operations/runtime";
import {topologyFor} from "../../operations/scenarios";
import {probesFor,outcomeLabel} from "./connectivity";
import {NetworkAdministration} from "./NetworkAdministration";
import {NetworkReference} from "./NetworkReference";

describe("network diagnostic polish",()=>{
 it("separates configured action from effective guest path and policy denial",()=>{
  const t=topologyFor("network-021");
  let s=begin("network-021",1);
  s=perform(s,{tool:"settings",key:"guest",value:"Deny"});
  const before=JSON.stringify(s),check=inspect(s);
  const p=probesFor("network-021",t,s.state.settings).find(p=>p.key==="guest")!;
  expect(p.configuredAction).toBe("Deny");expect(p.outcome).toBe("permitted");
  expect(p.dependency).toContain("bypass");expect(JSON.stringify(s)).toBe(before);expect(inspect(s)).toEqual(check);
  s=perform(s,{tool:"settings",key:"vlan",value:"Guest VLAN"});
  expect(probesFor("network-021",t,s.state.settings).find(p=>p.key==="guest")!.outcome).toBe("policy-denied");
  const broken={...t,links:t.links.filter(l=>l.id!=="guest-uplink")};
  expect(probesFor("network-021",broken,s.state.settings).find(p=>p.key==="guest")!.outcome).toBe("unavailable");
 });
 it("distinguishes stopped application from disconnected equipment and restores services",()=>{
  const t=topologyFor("university-061");let s=begin("university-061",1);
  const get=(key:string)=>probesFor("university-061",t,s.state.settings).find(p=>p.key===key)!;
  expect(get("exam").outcome).toBe("service-stopped");expect(get("exam").path).not.toBeNull();
  s=perform(s,{tool:"settings",key:"endpoint",value:"Isolated"});
  expect(get("endpoint").outcome).toBe("isolated");expect(get("endpoint").path).toBeNull();
  expect(get("backup").outcome).toBe("permitted");
  s=perform(s,{tool:"settings",key:"backup",value:"Deny"});expect(get("backup").outcome).toBe("policy-denied");
  s=perform(s,{tool:"settings",key:"backup",value:"Allow"});s=perform(s,{tool:"settings",key:"exam",value:"Running"});
  expect(get("backup").outcome).toBe("permitted");expect(get("exam").outcome).toBe("permitted");
  expect(objectiveVerification(s).every(o=>o.status==="unverified")).toBe(true);
  expect(outcomeLabel("isolated")).not.toBe(outcomeLabel("policy-denied"));
 });
 it("renders real rule controls, fixed selectors and free general guidance",()=>{
  const s=begin("network-021",1);
  const html=renderToStaticMarkup(<NetworkAdministration jobId="network-021" topology={topologyFor("network-021")} settings={s.state.settings} onChange={()=>{}}/>);
  expect(html).toContain('aria-label="Inspect rule Guest → inventory"');
  expect(html).toContain("Effective result");expect(html).toContain("Enabled");
  expect(html).toContain("Only the action is editable");
  const reference=renderToStaticMarkup(<NetworkReference/>);
  for(const term of ["Network segmentation","VLAN","Firewall","Least privilege","Device isolation","Service availability","Why not block everything?"])expect(reference).toContain(term);
  for(const answer of ["Guest VLAN","C-77","Inventory server","Lab administration console"])expect(reference).not.toContain(answer);
 });
});
