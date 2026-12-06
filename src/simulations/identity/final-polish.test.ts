import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {identityConfig} from "../../operations/scenarios";
import {initialIdentity,applyIdentity,type IdentityAction} from "./model";
import {identityGlossary,IdentityHelp,prepareIdentityAction,feedbackForState,identityImpact,FeedbackNotice} from "./IdentityHelp";
import {readGuidePreference} from "./IdentityExperience";

describe("identity final polish",()=>{
  it("retains all general concepts without incident identifiers or procedural answers",()=>{
    expect(Object.keys(identityGlossary)).toHaveLength(8);
    const markup=renderToStaticMarkup(createElement(IdentityHelp,{topics:["authentication","sessions","rotation","revocation","mfa","recovery","leastPrivilege","scopes"]}));
    expect(markup).toContain("Tool concepts · free reference");
    for(const term of ["Authentication and authorization","Login attempts and active sessions","Credential rotation","Session revocation","Multifactor authentication","Account recovery","Least privilege","Application access scopes"])expect(markup).toContain(term);
    for(const name of ["Northline","Morgan","Avery","DocSort","NX-41","Unfamiliar tablet","Lost tablet"])expect(markup).not.toContain(name);
    expect(markup).not.toContain("<details open");
  });
  it("preserves skipped preferences but does not treat legacy instructional steps as practice progress",()=>{
    expect(readGuidePreference(null)).toEqual({mode:"offer",step:0});
    expect(readGuidePreference("dismissed")).toEqual({mode:"dismissed",step:0});
    for(let n=0;n<7;n++)expect(readGuidePreference("step:"+n)).toEqual({mode:"offer",step:0});
    for(const invalid of ["step:-1","step:7","step:1.5","step:01","unknown"])expect(readGuidePreference(invalid)).toEqual({mode:"offer",step:0});
  });
  it("shows actual session impact and never reports uncommitted predicted state as success",()=>{
    const config=identityConfig("nd-014"),state=initialIdentity(config);
    const action:IdentityAction={type:"setAccountEnabled",accountId:"owner",enabled:false};
    const original=JSON.stringify(state);
    const proposal=prepareIdentityAction(config,state,action);
    expect(identityImpact(state,action)).toContain("2 active sessions");
    expect(proposal.feedback.kind).toBe("interruption");
    expect(feedbackForState(proposal.expected,state,proposal.feedback).kind).toBe("pending");
    const applied=applyIdentity(config,state,action);
    expect(applied.accepted).toBe(true);
    expect(feedbackForState(proposal.expected,applied.state,proposal.feedback)).toEqual(proposal.feedback);
    expect(proposal.feedback.message).toContain("verification");
    expect(JSON.stringify(state)).toBe(original);
    const unchanged=prepareIdentityAction(config,applied.state,action);
    expect(unchanged.expected).toBeNull();expect(unchanged.feedback.kind).toBe("unchanged");
    expect(prepareIdentityAction(config,state,{type:"revokeSession",sessionId:"missing"}).feedback.kind).toBe("rejected");
  });
  it("distinguishes rejected, restored and unchanged access without changing operation meanings",()=>{
    const config=identityConfig("nd-014");
    let state=initialIdentity(config);
    for(const a of [
      {type:"setAccountEnabled",accountId:"owner",enabled:false},
      {type:"setAccountEnabled",accountId:"owner",enabled:true},
      {type:"resetCredentials",accountId:"owner"},
      {type:"setRecovery",accountId:"owner",recoveryId:"backup"}
    ] as IdentityAction[]){const r=applyIdentity(config,state,a);expect(r.accepted).toBe(true);state=r.state;}
    const reject=prepareIdentityAction(config,state,{type:"restoreSession",sessionId:"tablet"});
    expect(reject.feedback.kind).toBe("rejected");expect(reject.expected).toBeNull();
    const restore=prepareIdentityAction(config,state,{type:"restoreSession",sessionId:"owner-laptop"});
    expect(restore.feedback.kind).toBe("restored");expect(restore.expected?.sessions.find(s=>s.id==="owner-laptop")?.active).toBe(true);
    expect(restore.expected?.sessions.find(s=>s.id==="tablet")?.active).toBe(false);
    const markup=renderToStaticMarkup(createElement(FeedbackNotice,{value:restore.feedback}));
    expect(markup).toContain("Access restored");expect(markup).toContain('role="status"');expect(markup).toContain('data-feedback="restored"');
  });
});
