import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {identityConfig,scenarios} from "../../operations/scenarios";
import {initialIdentity,applyIdentity} from "./model";
import {IdentityDesk} from "./IdentityDesk";
import {deviceLabel,defaultLogFilters,filterAuthenticationLogs} from "./authentication";
import {ApplicationAccessPanel,FirstJobGuide,beginnerSteps} from "./IdentityExperience";
import {TrainingEntryContext} from "../training/TrainingRoute";

describe("identity presentation polish",()=>{
  for(const id of ["nd-014","personal-033"])it("filters and orders original "+id+" records without changing simulation state",()=>{
    const config=identityConfig(id),state=initialIdentity(config);
    const before=JSON.stringify({config,state});
    const query=(patch:Partial<typeof defaultLogFilters>)=>filterAuthenticationLogs(config,{...defaultLogFilters,...patch});
    expect(query({order:"oldest"}).map(l=>l.time)).toEqual(["02:07","02:14","08:01"]);
    expect(query({order:"newest"}).map(l=>l.time)).toEqual(["08:01","02:14","02:07"]);
    expect(query({account:"owner",outcome:"allowed"}).map(l=>l.id)).toEqual(["office","remote"]);
    expect(query({account:"support",outcome:"denied"}).map(l=>l.id)).toEqual(["denied"]);
    expect(query({outcome:"denied"})[0].sessionId).toBeUndefined();
    const device=config.sessions.find(s=>s.id==="tablet")!.device;
    expect(deviceLabel(config,device)).toBe("Tablet browser");
    expect(query({device,search:"tablet 02:14"}).map(l=>l.sessionId)).toEqual(["tablet"]);
    expect(query({search:config.accounts[0].label.split(" / ")[0].toLowerCase(),outcome:"allowed"})).toHaveLength(2);
    expect(query({search:"nonexistent"})).toEqual([]);
    expect(JSON.stringify({config,state})).toBe(before);
    const html=renderToStaticMarkup(createElement(IdentityDesk,{config,state,onAction:()=>{throw Error("Unexpected action");}}));
    for(const label of ["Device filter","Login outcome","Chronological order","Inspect event remote","Tablet browser","Clear filters"])expect(html).toContain(label);
    // The original device ID/value remains in the filter, but its visible label is neutral.
    expect(html).not.toContain(">"+device+"<");
    expect(html).not.toContain(config.logs.find(l=>l.id==="remote")!.detail);
  });
  it("keeps event and current session IDs linked; rejected restores do not change the model",()=>{
    const config=identityConfig("nd-014"),state=initialIdentity(config);
    const event=filterAuthenticationLogs(config,{...defaultLogFilters,search:"02:14"})[0];
    const revoked=applyIdentity(config,state,{type:"revokeSession",sessionId:event.sessionId!});
    expect(revoked.accepted).toBe(true);
    expect(revoked.state.sessions.find(s=>s.id===event.sessionId)?.active).toBe(false);
    expect(event.outcome).toBe("allowed");
    const rejected=applyIdentity(config,revoked.state,{type:"restoreSession",sessionId:event.sessionId!});
    expect(rejected.accepted).toBe(false);expect(rejected.state).toBe(revoked.state);
  });
  it("offers a skippable seven-step mechanics guide with no incident-specific identifiers or answers",()=>{
    expect(beginnerSteps).toHaveLength(7);
    const content=beginnerSteps.map(s=>s.title+" "+s.body).join(" ");
    for(const word of ["Northline","Morgan","NX-41","tablet","DocSort","Avery"])expect(content).not.toContain(word);
    for(const topic of ["client ticket","application","authentication logs","accounts and sessions","security changes","Verify configuration","File service report"])expect(content.toLowerCase()).toContain(topic.toLowerCase());
    const html=renderToStaticMarkup(createElement(TrainingEntryContext.Provider,{value:()=>{}},createElement(FirstJobGuide)));
    expect(html).toContain("Start tutorial");expect(html).toContain("Skip tutorial");
  });
  it("renders controlled personal authentication and grants with current scopes and no dispatch at render",()=>{
    const fields=scenarios["personal-033"].settings;
    const settings=Object.fromEntries(Object.entries(fields).map(([key,field])=>[key,field.initial]));
    const onChange=()=>{throw Error("Unexpected dispatch");};
    const html=renderToStaticMarkup(createElement(ApplicationAccessPanel,{fields,settings,onChange}));
    for(const label of ["Sign-in security","Connected applications","Mailbox authentication","DocSort Demo","Calendar Desk","Mail data · contacts","Calendar data · read only","Application purpose and client record"])expect(html).toContain(label);
    const updated=renderToStaticMarkup(createElement(ApplicationAccessPanel,{fields,settings:{...settings,grant:"Revoked",mfa:"Passkey"},onChange}));
    expect(updated).toContain("No current application access");
    expect(updated).toContain("Passkey");
    expect(settings.grant).toBe("Mail and contacts");
    expect(settings.mfa).toBe("Password only");
  });
});
