import {describe,it,expect} from "vitest";
import {parseBackup,serializeBackup,MAX_SAVE_BYTES,MAX_SAVE_EVENTS} from "./saveBackup";
import {newCampaign,restore,recordAction} from "./save";
import {parsePreferences,normalizePreferences,defaults} from "./preferences";
describe("portable campaign backups",()=>{
 it("round trips an active revised journal and preserves exact state",()=>{
  let c=newCampaign(2);c=recordAction(c,restore(c),{type:"start",jobId:"nd-014",experience:"operations-v1"});
  c=recordAction(c,restore(c),{type:"operate",jobId:"nd-014",attempt:1,revision:0,moduleId:"operations",schemaVersion:1,payload:{tool:"verify"}});
  const parsed=parseBackup(serializeBackup(c));expect(parsed.campaign).toEqual(c);expect(parsed.state).toEqual(restore(c));
 });
 it("exports actual historical UI scope and canonical report and hint events in v3 and v4",()=>{
  for(const version of [2,3] as const)for(const oldScope of [false,true]){
   let c=newCampaign(version);
   const append=(a:Parameters<typeof recordAction>[2])=>{const next=recordAction(c,restore(c),a);expect(next).not.toBe(c);c=next;};
   append({type:"start",jobId:"nd-014",experience:"operations-v1"});
   const extra=oldScope?{attempt:1,moduleId:"operations" as const,schemaVersion:1 as const}:{};
   append({type:"hint",index:0,jobId:"nd-014",revision:0,...extra});
   append({type:"operate",jobId:"nd-014",attempt:1,revision:0,moduleId:"operations",schemaVersion:1,payload:{tool:"verify"}});
   append({type:"submit",jobId:"nd-014",attempt:1,revision:1,...extra});
   expect(parseBackup(serializeBackup(c)).state).toEqual(restore(c));
   if(oldScope){
    const events=c.events.map((e,i)=>i===1?{...e,schemaVersion:2}:e);
    expect(()=>parseBackup(JSON.stringify({...c,events}))).toThrow("Malformed");
   }
  }
 });
 it("accepts raw historical versions without repricing",()=>{
  for(const c of [{version:1,id:"old",events:[{type:"start"}]},{version:2,id:"old",events:[{type:"start",jobId:"nd-014"}]}]){
   const p=parseBackup(JSON.stringify(c));expect(p.sourceVersion).toBe(c.version);expect(p.state).toEqual(restore(c));expect(p.state.economyVersion).toBeUndefined();
  }
 });
 it("rejects malformed, oversized, unsupported, extra and invalid histories",()=>{
  expect(()=>parseBackup("{")).toThrow("JSON");
  expect(()=>parseBackup(" ".repeat(MAX_SAVE_BYTES+1))).toThrow("limit");
  expect(()=>parseBackup(JSON.stringify({version:9,id:"x",events:[]}))).toThrow("version");
  const base={version:2,id:"x",events:[]};
  expect(()=>parseBackup(JSON.stringify({...base,events:Array(MAX_SAVE_EVENTS+1).fill({type:"start"})}))).toThrow("limit");
  for(const events of [[{type:"start",balance:99999}],[{type:"start"},{type:"start"}],[{type:"hire",employeeId:"bogus"}],[{type:"answer",id:"a",value:"b"}]]){
   expect(()=>parseBackup(JSON.stringify({...base,events}))).toThrow();
  }
  expect(()=>parseBackup(JSON.stringify({...base,ledger:[]}))).toThrow();
 });
});
describe("preferences",()=>{
 it("recovers missing or malformed values and rejects future versions",()=>{
  expect(parsePreferences(null)).toEqual(defaults);expect(parsePreferences("{")).toEqual(defaults);
  expect(normalizePreferences({version:99,audio:{muted:false}})).toEqual(defaults);
  expect(normalizePreferences({audio:{muted:"no",masterVolume:2},defaultView:"bad",reducedMotion:true})).toEqual({...defaults,reducedMotion:true});
 });
 it("round trips all settings",()=>{const p={...defaults,defaultView:"expanded" as const,interactiveTutorial:false,contextualGuidance:false,audio:{...defaults.audio,muted:false,masterVolume:.25}};expect(parsePreferences(JSON.stringify(p))).toEqual(p);});
});
