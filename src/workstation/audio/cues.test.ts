import {describe,it,expect} from "vitest";
import {chooseCue,type CueSnapshot} from "./cues";
const base:CueSnapshot={career:"Intern",completed:0,victory:false,attempt:1,application:null,verified:[],recognition:[]};
describe("local audio cue priority",()=>{
 it("does not play for unchanged state or new attempt reset",()=>{expect(chooseCue(base,{...base})).toBeNull();expect(chooseCue({...base,verified:["a"]},{...base,attempt:2})).toBeNull();});
 it("selects only actual application transitions and successful verification changes",()=>{expect(chooseCue(base,{...base,application:"Identity"})).toBe("application");expect(chooseCue(base,{...base,verified:["a"],application:"Verify"})).toBe("verification");expect(chooseCue({...base,verified:["a"]},{...base,verified:["a"]})).toBeNull();});
 it("prioritizes milestones over overlapping recognition",()=>{expect(chooseCue(base,{...base,recognition:["first"]})).toBe("achievement");expect(chooseCue(base,{...base,completed:1,recognition:["first"]})).toBe("completion");expect(chooseCue(base,{...base,completed:2,career:"Junior",recognition:["rank"]})).toBe("promotion");expect(chooseCue(base,{...base,completed:7,career:"Senior Analyst",victory:true,recognition:["career"]})).toBe("victory");});
});
