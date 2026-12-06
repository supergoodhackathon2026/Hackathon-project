import {describe,it,expect} from "vitest";
import {emptyPuzzle,requirements,members,canStartPaid,canStartRecovery,filePuzzleResult,puzzleCareer,puzzleComplete,careerMap,creditedMainIds,type PuzzleProgress,type AttemptMode} from "./rules";
import type {Result} from "../game";
const result=(ok:boolean,delta=0):Result=>({tier:ok?"Exceptional":"Failed",score:ok?100:0,delta,reputation:0});
const ctx=(p:PuzzleProgress,balance=1000,status:"available"|"active"|"result"="result")=>({puzzle:p,balance,status,activeJobId:null});
let attempt=0;
const file=(p:PuzzleProgress,id:string,ok:boolean,mode:AttemptMode="paid")=>filePuzzleResult({...p,mode},{jobId:id,attempt:++attempt,mode,result:result(ok)});
describe("puzzle campaign progression projection",()=>{
 it("defines exactly seven non-overlapping requirements and six optional side identities",()=>{
  const ids=requirements.flatMap(members);expect(ids).toHaveLength(13);expect(new Set(ids).size).toBe(13);
  expect(requirements.filter(g=>g.side)).toHaveLength(6);
 });
 it("alternative credits advance without replay or duplicate credit",()=>{
  let p=emptyPuzzle();expect(canStartPaid(ctx(p),"nd-014")).toBe(true);expect(canStartPaid(ctx(p),"network-021")).toBe(false);
  p=file(p,"nd-014",false);expect(canStartPaid(ctx(p),"nd-014")).toBe(false);expect(canStartRecovery(ctx(p),"nd-014")).toBe(false);
  expect(canStartPaid(ctx(p),"side-account-recovery")).toBe(true);
  p=file(p,"side-account-recovery",true);expect(canStartPaid(ctx(p),"network-021")).toBe(true);
  p=file(p,"network-021",true);expect(puzzleCareer(p)).toBe("Junior");
  p=file(p,"side-basic-connectivity",true);expect(Object.keys(p.credits)).toHaveLength(2);
 });
 it("recovery is repeatable only after all paid alternatives fail and never overwrites original reports",()=>{
  let p=file(emptyPuzzle(),"nd-014",false);expect(canStartRecovery(ctx(p),"nd-014")).toBe(false);
  p=file(p,"side-account-recovery",false);expect(canStartRecovery(ctx(p),"nd-014")).toBe(true);
  const paid=p.paid;p=file(p,"nd-014",false,"recovery");expect(p.paid).toBe(paid);expect(canStartRecovery(ctx(p),"nd-014")).toBe(true);
  p=file(p,"nd-014",true,"recovery");expect(p.paid).toBe(paid);expect(canStartRecovery(ctx(p),"nd-014")).toBe(false);
  expect(canStartPaid(ctx(p),"nd-014")).toBe(false);expect(creditedMainIds(p)).toEqual(["nd-014"]);
  expect(careerMap(ctx(p),["nd-014"]).find(x=>x.id==="nd-014")?.status).toBe("recovered");
 });
 it("all seven credits allow victory via alternatives, with singleton recovery, no global count",()=>{
  let p=emptyPuzzle();for(const g of requirements){if(g.side){p=file(p,g.main,false);p=file(p,g.side,true)}else{p=file(p,g.main,false);expect(canStartRecovery(ctx(p),g.main)).toBe(true);p=file(p,g.main,true,"recovery")}}
  expect(puzzleCareer(p)).toBe("Senior Analyst");expect(puzzleComplete(p)).toBe(true);
  expect(careerMap(ctx(p),requirements.flatMap(members)).every(x=>!x.canStartPaid&&!x.canStartRecovery)).toBe(true);
 });
 it("bankruptcy and current active attempts block paid/recovery entry",()=>{
  let p=file(file(emptyPuzzle(),"nd-014",false),"side-account-recovery",false);
  expect(canStartRecovery(ctx(p,0),"nd-014")).toBe(false);expect(canStartRecovery(ctx(p,1000,"active"),"nd-014")).toBe(false);
  expect(careerMap(ctx(emptyPuzzle()),[]).every(x=>!x.canStartPaid&&!x.canStartRecovery)).toBe(true);
 });
});
