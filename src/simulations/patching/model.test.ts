import {describe,it,expect} from 'vitest';
import {act,evaluate,initialState,job} from './model';
describe('patching',()=>{
 it('loads three devices',()=>expect(job.devices).toHaveLength(3));
 it('rejects premature submission and uninspected patches',()=>{const s=initialState();expect(act(job,s,{type:'submit'}).submitted).toBe(false);expect(act(job,s,{type:'patch',device:'desk',patch:'stable'}).installed).toEqual({})});
 it('penalizes unnecessary and invalid patches',()=>{let s=act(job,initialState(),{type:'inspect',device:'office'});s=act(job,s,{type:'patch',device:'office',patch:'feature'});s=act(job,s,{type:'patch',device:'office',patch:'missing'});expect(s.mistakes).toBe(2);expect(s.installed).toEqual({})});
 it('completes and restores deterministic progress',()=>{let s=initialState();for(const d of job.devices){s=act(job,s,{type:'inspect',device:d.id});if(d.required)s=act(job,s,{type:'patch',device:d.id,patch:d.required});s=act(job,s,{type:'verify',device:d.id})}s=act(job,s,{type:'submit'});expect(s.submitted).toBe(true);expect(evaluate(job,s)).toEqual({complete:true,secured:3,total:3,score:100,reward:300,hintCost:0});expect(evaluate(job,JSON.parse(JSON.stringify(s)))).toEqual(evaluate(job,s))});
 it('offers ordered bounded hints',()=>{let s=initialState();for(const h of job.hints){s=act(job,s,{type:'hint'});expect(s.feedback).toBe(h.text)}expect(act(job,s,{type:'hint'}).hints).toBe(4);expect(evaluate(job,s).hintCost).toBe(100)});
});

it("retains verified devices during unrelated inspection and rejected deployments",()=>{
 let s=initialState();
 for(const action of [{type:"inspect",device:"desk"},{type:"patch",device:"desk",patch:"stable"},{type:"verify",device:"desk"}] as const)s=act(job,s,action);
 expect(s.verified).toEqual(["desk"]);
 s=act(job,s,{type:"inspect",device:"office"});s=act(job,s,{type:"patch",device:"office",patch:"feature"});
 expect(s.verified).toEqual(["desk"]);expect(evaluate(job,s).secured).toBe(1);
 s=act(job,s,{type:"verify",device:"office"});expect(s.verified).toEqual(["desk","office"]);
 expect(JSON.parse(JSON.stringify(s)).verified).toEqual(s.verified);
});
