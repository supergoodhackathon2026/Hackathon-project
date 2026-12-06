import {describe,it,expect} from "vitest";
import {elapsedWindow} from "./activeClock";
import {newCampaign,restore,recordAction,sameProgress} from "./save";
import {parseBackup,serializeBackup} from "./saveBackup";
describe("active time aggregate",()=>{
 it("counts only bounded foreground intervals before inactivity and rejects sleep gaps",()=>{
  expect(elapsedWindow(0,5000,5000,0,true)).toBe(5000);
  expect(elapsedWindow(58000,63000,5000,0,true)).toBe(2000);
  expect(elapsedWindow(63000,68000,5000,0,true)).toBe(0);
  expect(elapsedWindow(0,5000,5000,0,false)).toBe(0);
  expect(elapsedWindow(0,60000,60000,0,true)).toBe(0);
  expect(elapsedWindow(0,5000,60000,0,true)).toBe(0);
 });
 it("persists prospective timing for historical and new campaigns without replay changes",()=>{
  for(const version of [1,2,3,4] as const){const c=newCampaign(version),timed={...c,activeTimeMs:12000};expect(restore(timed)).toEqual(restore(c));expect(sameProgress(c,timed)).toBe(true);expect(parseBackup(serializeBackup(timed)).campaign.activeTimeMs).toBe(12000);const next=recordAction(timed,restore(timed),{type:"start",jobId:"nd-014"});expect(next.activeTimeMs).toBe(12000);}
  expect(()=>parseBackup(JSON.stringify({...newCampaign(4),activeTimeMs:-1}))).toThrow();
  expect(()=>parseBackup(JSON.stringify({...newCampaign(4,"developer"),activeTimeMs:5}))).toThrow();
 });
});
