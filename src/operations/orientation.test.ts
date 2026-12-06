import {describe,it,expect} from "vitest";
import {initial,transition,type Action} from "../game";
import {filingPreview,promotionProgress} from "./orientation";
describe("campaign orientation",()=>{
 it("counts only current career jobs toward the existing threshold",()=>{
  expect(promotionProgress(initial(2))).toEqual({completed:0,required:2,next:"Junior"});
  expect(promotionProgress({career:"Junior",completed:["nd-014","network-021","personal-033"]})).toEqual({completed:1,required:3,next:"Senior Analyst"});
  expect(promotionProgress({career:"Senior Analyst",completed:["nd-014","network-021","personal-033","breach-047","patching-052","university-061"]})).toEqual({completed:1,required:2,next:null});
 });
 it("previews exactly the verified failed settlement without changing state or ledger",()=>{
  let s=transition(initial(2),{type:"start",jobId:"nd-014",experience:"operations-v1"});
  expect(filingPreview(s)).toBeNull();
  const op:Action={type:"operate",jobId:"nd-014",attempt:s.attempt,revision:0,moduleId:"operations",schemaVersion:1,payload:{tool:"verify"}};
  s=transition(s,op);
  const before=JSON.stringify(s);
  const result=filingPreview(s);
  const actual=transition(s,{type:"submit",jobId:"nd-014",attempt:s.attempt,revision:s.operations!.revision});
  expect(result).toEqual({score:actual.result!.score,tier:"Failed",delta:-90,endsCampaign:false});
  expect(JSON.stringify(s)).toBe(before);
  expect(filingPreview(actual)).toBeNull();
 });
});
