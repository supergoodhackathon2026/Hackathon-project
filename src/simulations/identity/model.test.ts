import {describe,expect,it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {IdentityDesk} from "./IdentityDesk";
import {identityFixture as config} from "./fixture";
import {applyIdentity,initialIdentity,restoreIdentity,validateIdentityConfig,validateIdentityState,type IdentityAction,type IdentityState} from "./model";

const revoke:IdentityAction={type:"revokeSession",sessionId:"staff-tablet"};
const rotate:IdentityAction={type:"resetCredentials",accountId:"staff"};
const recovery:IdentityAction={type:"setRecovery",accountId:"staff",recoveryId:"backup"};
const disable:IdentityAction={type:"setAccountEnabled",accountId:"staff",enabled:false};
const enable:IdentityAction={type:"setAccountEnabled",accountId:"staff",enabled:true};
const restoreOwner:IdentityAction={type:"restoreSession",sessionId:"staff-laptop"};
const fresh=()=>initialIdentity(config);
function apply(s:IdentityState,a:IdentityAction){
  const result=applyIdentity(config,s,a);
  expect(result.accepted).toBe(true);
  expect(result.state).not.toBe(s);
  expect(validateIdentityState(config,result.state)).toBe(true);
  return result.state;
}
function reject(s:IdentityState,a:IdentityAction){
  const result=applyIdentity(config,s,a);
  expect(result.accepted).toBe(false);
  expect(result.state).toBe(s);
  expect(result.message.length).toBeGreaterThan(0);
}
const account=(s:IdentityState,id="staff")=>s.accounts.find(a=>a.id===id)!;
const session=(s:IdentityState,id:string)=>s.sessions.find(a=>a.id===id)!;

describe("identity tool foundation",()=>{
  it("initializes independent, deterministic state from a validated fixture",()=>{
    const a=fresh(),b=fresh();
    expect(a).toEqual(b);
    expect(a.accounts).not.toBe(b.accounts);
    expect(account(a)).toMatchObject({enabled:true,credentialExposed:true,credentialVersion:0,mfa:"off",recoveryId:"unknown"});
    expect(session(a,"staff-tablet").active).toBe(true);
    expect(validateIdentityConfig(config)).toBe(config);
    expect(config.logs.filter(l=>l.outcome==="denied").every(l=>!l.sessionId)).toBe(true);
    expect(()=>initialIdentity({...config,sessions:[...config.sessions,{...config.sessions[0],id:"unknown",accountId:"missing"}]})).toThrow();
    expect(()=>initialIdentity({...config,logs:[...config.logs,{...config.logs[0],id:"wrong-log",accountId:"support"}]})).toThrow();
    expect(()=>initialIdentity({...config,accounts:[...config.accounts,config.accounts[0]]})).toThrow();
  });
  it("revokes only the selected unauthorized session and leaves legitimate users online",()=>{
    const s=fresh(),next=apply(s,revoke);
    expect(session(next,"staff-tablet").active).toBe(false);
    expect(session(next,"staff-laptop")).toBe(session(s,"staff-laptop"));
    expect(session(next,"support-desk")).toBe(session(s,"support-desk"));
    expect(next.accounts).toBe(s.accounts);
    expect(session(s,"staff-tablet").active).toBe(true);
    reject(next,revoke);
    reject(next,{type:"restoreSession",sessionId:"staff-tablet"});
  });
  it("rotates exposed credentials independently of session revocation",()=>{
    const s=fresh(),rotated=apply(s,rotate);
    expect(account(rotated)).toMatchObject({credentialExposed:false,credentialVersion:1});
    expect(rotated.sessions).toBe(s.sessions);
    expect(account(rotated,"support")).toBe(account(s,"support"));
    const contained=apply(rotated,revoke);
    expect(session(contained,"staff-tablet").active).toBe(false);
    expect(session(contained,"staff-laptop").active).toBe(true);
  });
  it("models disruption and correctable restoration without restoring unauthorized access",()=>{
    const s=fresh(),blocked=apply(s,disable);
    expect(blocked.sessions.filter(x=>x.accountId==="staff").every(x=>!x.active)).toBe(true);
    expect(session(blocked,"support-desk").active).toBe(true);
    reject(blocked,restoreOwner);
    const enabled=apply(blocked,enable);
    expect(session(enabled,"staff-laptop").active).toBe(false);
    reject(enabled,restoreOwner);
    const rotated=apply(enabled,rotate);
    reject(rotated,restoreOwner);
    const recovered=apply(rotated,recovery);
    const restored=apply(recovered,restoreOwner);
    expect(session(restored,"staff-laptop").active).toBe(true);
    expect(session(restored,"staff-tablet").active).toBe(false);
    reject(restored,restoreOwner);
    reject(restored,{type:"restoreSession",sessionId:"staff-tablet"});
  });
  it("permits correcting recovery configuration while preserving other account settings",()=>{
    const s=fresh(),corrected=apply(s,recovery);
    expect(account(corrected)).toMatchObject({recoveryId:"backup",credentialExposed:true,credentialVersion:0});
    expect(corrected.sessions).toBe(s.sessions);
    const wrong=apply(corrected,{type:"setRecovery",accountId:"staff",recoveryId:"unknown"});
    expect(account(wrong).recoveryId).toBe("unknown");
    expect(apply(wrong,recovery)).toEqual(corrected);
  });
  it("rejects invalid IDs, malformed actions and unchanged state without effects",()=>{
    const s=fresh();
    for(const a of [
      {type:"revokeSession",sessionId:"missing"},{type:"restoreSession",sessionId:"missing"},
      {type:"resetCredentials",accountId:"missing"},{type:"setRecovery",accountId:"staff",recoveryId:"missing"},
      {type:"setAccountEnabled",accountId:"staff",enabled:"false"},{type:"setAccountEnabled",accountId:"staff",enabled:true},
      {type:"setRecovery",accountId:"staff",recoveryId:"unknown"},{type:"unknown"},null
    ])reject(s,a as IdentityAction);
    expect(s).toEqual(fresh());
  });
  it("round-trips serializable progress and rejects inconsistent snapshots",()=>{
    const s=[disable,enable,rotate,recovery,restoreOwner].reduce(apply,fresh());
    const restored=restoreIdentity(config,JSON.parse(JSON.stringify(s)));
    expect(restored).toEqual(s);
    expect(restored.accounts).not.toBe(s.accounts);
    expect(restored.sessions).not.toBe(s.sessions);
    expect(()=>restoreIdentity(config,{...s,version:2})).toThrow();
    expect(()=>restoreIdentity(config,{...s,configId:"other"})).toThrow();
    expect(()=>restoreIdentity(config,{...s,sessions:s.sessions.slice(1)})).toThrow();
    expect(()=>restoreIdentity(config,{...s,accounts:s.accounts.map(a=>a.id==="staff"?{...a,enabled:false}:a)})).toThrow();
    expect(()=>restoreIdentity(config,{...fresh(),accounts:fresh().accounts.map(a=>a.id==="staff"?{...a,credentialExposed:false}:a)})).toThrow();
    expect([disable,enable,rotate,recovery,restoreOwner].reduce(apply,fresh())).toEqual(s);
  });
  it("renders an accessible graphical tool fixture without mutating the model",()=>{
    const s=fresh();
    const html=renderToStaticMarkup(createElement(IdentityDesk,{config,state:s,onAction:()=>{throw Error("Unexpected action");}}));
    for(const label of ["Authentication logs","Accounts","Sessions","Recovery","Security settings","Account filter","Search records","Fictional authentication activity","Unfamiliar tablet","Denied","Allowed"])
      expect(html).toContain(label);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('role="status"');
    expect(s).toEqual(fresh());
  });
});
